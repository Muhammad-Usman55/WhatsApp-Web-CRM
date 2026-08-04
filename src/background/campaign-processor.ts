import { db } from '../db/database';
import type { Campaign } from '../types/campaign';
import { personalizeMessage } from '../services/personalization';
import { pickVariation } from '../services/message-variation';
import { canSendMessage, recordMessageSent } from './rate-limiter';
import { startCampaignAlarm, stopCampaignAlarm } from './alarms';
import { randomDelay } from '../utils/delay';
import { navigateToChat } from './index';

let activeCampaignId: number | null = null;
let isPaused = false;
let isProcessing = false;

export function getActiveCampaignId(): number | null {
  return activeCampaignId;
}

export async function startCampaign(campaignId: number): Promise<void> {
  const campaign = await db.campaigns.get(campaignId);
  if (!campaign) throw new Error('Campaign not found');

  await db.campaigns.update(campaignId, {
    status: 'running',
    startedAt: new Date(),
  });

  // Create pending messages for all contacts that don't have one yet
  const existingMessages = await db.campaignMessages
    .where('campaignId')
    .equals(campaignId)
    .toArray();
  const existingContactIds = new Set(existingMessages.map((m) => m.contactId));

  const newMessages = campaign.contactIds
    .filter((id) => !existingContactIds.has(id))
    .map((contactId) => ({
      campaignId,
      contactId,
      status: 'pending' as const,
      message: '',
    }));

  if (newMessages.length > 0) {
    await db.campaignMessages.bulkAdd(newMessages);
  }

  activeCampaignId = campaignId;
  isPaused = false;
  startCampaignAlarm();
}

export async function pauseCampaign(campaignId: number): Promise<void> {
  if (activeCampaignId === campaignId) {
    isPaused = true;
    await db.campaigns.update(campaignId, { status: 'paused' });
    stopCampaignAlarm();
    activeCampaignId = null;
  }
}

export async function resumeCampaign(campaignId: number): Promise<void> {
  await db.campaigns.update(campaignId, { status: 'running' });
  activeCampaignId = campaignId;
  isPaused = false;
  startCampaignAlarm();
}

export async function processNextMessage(): Promise<void> {
  if (isProcessing || isPaused || !activeCampaignId) return;
  isProcessing = true;

  try {
    const campaign = await db.campaigns.get(activeCampaignId);
    if (!campaign || campaign.status !== 'running') {
      stopCampaignAlarm();
      activeCampaignId = null;
      return;
    }

    // Check rate limit
    const allowed = await canSendMessage(
      campaign.settings.maxPerDay,
      campaign.settings.warmUpMode,
      campaign.settings.warmUpDays
    );
    if (!allowed) {
      await db.campaigns.update(activeCampaignId, { status: 'paused' });
      stopCampaignAlarm();
      return;
    }

    // Get next pending message
    const pendingMsg = await db.campaignMessages
      .where(['campaignId', 'status'])
      .equals([activeCampaignId, 'pending'])
      .first();

    if (!pendingMsg) {
      await db.campaigns.update(activeCampaignId, {
        status: 'completed',
        completedAt: new Date(),
      });
      stopCampaignAlarm();
      activeCampaignId = null;
      return;
    }

    // Get contact
    const contact = await db.contacts.get(pendingMsg.contactId);
    if (!contact) {
      await db.campaignMessages.update(pendingMsg.id!, {
        status: 'failed',
        error: 'Contact not found',
      });
      await updateProgress(campaign);
      return;
    }

    // Pick variation and personalize
    const variation = pickVariation(campaign.messages);
    const personalizedMessage = personalizeMessage(variation.text, contact);

    // Send message via content script
    const result = await sendViaContentScript(contact.phone, personalizedMessage, campaign);

    if (result.success) {
      await db.campaignMessages.update(pendingMsg.id!, {
        status: 'sent',
        message: personalizedMessage,
        sentAt: new Date(),
      });
      await recordMessageSent();
    } else {
      await db.campaignMessages.update(pendingMsg.id!, {
        status: 'failed',
        message: personalizedMessage,
        error: result.error,
      });
    }

    await updateProgress(campaign);

    // Random delay before next message
    await randomDelay(campaign.settings.minDelay, campaign.settings.maxDelay);
  } catch (error: any) {
    const errorDetails = error?.message || error?.stack || JSON.stringify(error) || String(error);
    console.error('[WA-CRM] Error processing message:', errorDetails);
  } finally {
    isProcessing = false;
  }
}

async function sendViaContentScript(
  phone: string,
  message: string,
  campaign: Campaign
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Navigate the WhatsApp tab to the chat (background handles this)
    const nav = await navigateToChat(phone);
    if (!nav.success || !nav.tabId) {
      return { success: false, error: nav.error || 'Failed to navigate to chat' };
    }

    const tabId = nav.tabId;

    // 2. Build the payload (just message + optional media, no phone needed)
    const payload: Record<string, unknown> = { message };
    if (campaign.mediaUrl && campaign.mediaType) {
      payload.media = {
        dataUrl: campaign.mediaUrl,
        fileName: `media.${campaign.mediaType === 'pdf' ? 'pdf' : campaign.mediaType === 'video' ? 'mp4' : 'jpg'}`,
        mimeType: campaign.mediaType === 'pdf' ? 'application/pdf' : campaign.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
      };
    }

    // 3. Send type-and-send command with retries (content script needs time to inject after navigation)
    let response;
    const maxRetries = 10;
    const retryDelay = 2000;
    for (let i = 0; i < maxRetries; i++) {
      try {
        response = await chrome.tabs.sendMessage(tabId, {
          type: 'SEND_MESSAGE',
          payload,
        });
        break;
      } catch (err: any) {
        const errMsg = err?.message || String(err);

        if (errMsg.includes('message port closed before a response was received')) {
          return {
            success: false,
            error: 'WhatsApp tab refreshed mid-flight. Marking as failed to prevent duplicate send.',
          };
        }

        if (i < maxRetries - 1) {
          await new Promise((r) => setTimeout(r, retryDelay));
          continue;
        }
        return {
          success: false,
          error: 'Cannot connect to WhatsApp Web after navigation. Try refreshing the tab.',
        };
      }
    }

    if (!response || !response.payload) {
      return {
        success: false,
        error: 'No response from WhatsApp Web. Try refreshing the tab.',
      };
    }

    return response.payload;
  } catch (error) {
    return { success: false, error: `Campaign processor error: ${String(error)}` };
  }
}

async function updateProgress(campaign: Campaign): Promise<void> {
  const messages = await db.campaignMessages
    .where('campaignId')
    .equals(campaign.id!)
    .toArray();

  const sent = messages.filter((m) => m.status === 'sent').length;
  const failed = messages.filter((m) => m.status === 'failed').length;
  const total = messages.length;

  await db.campaigns.update(campaign.id!, {
    progress: { sent, failed, total },
  });
}
