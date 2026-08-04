import type { ChromeMessage, MediaPayload } from '../types/messages';
import {
  startCampaign,
  pauseCampaign,
  resumeCampaign,
  processNextMessage,
  getActiveCampaignId,
} from './campaign-processor';
import { isCampaignAlarm } from './alarms';
import { db } from '../db/database';

// ── Helpers: tab navigation & content-script communication ──

/** Wait for a tab to reach "complete" status after navigation. */
function waitForTabLoad(tabId: number, timeout = 15000): Promise<void> {
  return new Promise((resolve) => {
    const listener = (id: number, info: { status?: string }) => {
      if (id === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
    setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }, timeout);
  });
}

/**
 * Send a message to the content script with automatic retries.
 * After a page navigation the content script needs time to re-inject.
 */
async function sendToContentScript(
  tabId: number,
  msg: Record<string, unknown>,
  retries = 10,
  delayMs = 2000
): Promise<any> {
  for (let i = 0; i < retries; i++) {
    try {
      const resp = await chrome.tabs.sendMessage(tabId, msg);
      return resp;
    } catch (err: any) {
      const errMsg = err?.message || String(err);

      // If the port was closed during processing, it means the content script started processing
      // but the page was refreshed or closed. Retrying WILL cause duplicate messages!
      if (errMsg.includes('message port closed before a response was received')) {
        throw new Error('WhatsApp tab refreshed mid-flight. Avoiding retry to prevent duplicate messages.');
      }

      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw new Error('Content script not responding after multiple retries.');
    }
  }
}

/**
 * Navigate a WhatsApp Web tab to a specific chat and wait for it to be ready.
 * Returns the tabId on success.
 */
export async function navigateToChat(
  phone: string
): Promise<{ success: boolean; tabId?: number; error?: string }> {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone || cleanPhone.length < 7) {
    return { success: false, error: `Invalid phone number: "${phone}".` };
  }

  const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
  if (tabs.length === 0 || !tabs[0].id) {
    return {
      success: false,
      error: 'WhatsApp Web is not open. Please open web.whatsapp.com and log in.',
    };
  }
  const tabId = tabs[0].id;

  // If content script is already alive, open chat via WhatsApp UI (no page reload)
  try {
    const ping = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    if (ping && ping.type === 'PONG') {
      const openResult = await chrome.tabs.sendMessage(tabId, {
        type: 'OPEN_CHAT',
        payload: { phone: cleanPhone },
      });
      if (openResult?.payload?.success) {
        return { success: true, tabId };
      }
      if (openResult?.payload?.error && openResult.payload.error !== 'UI_FLOW_FAILED') {
        return { success: false, error: openResult.payload.error };
      }
      // UI_FLOW_FAILED: fall through to URL navigation below
    }
  } catch {
    // Content script not alive yet, fall through to URL navigation
  }

  // Navigate the tab to open the chat
  await chrome.tabs.update(tabId, {
    url: `https://web.whatsapp.com/send?phone=${cleanPhone}`,
  });

  // Wait for the page to finish loading
  await waitForTabLoad(tabId);

  // Verify the content script is alive by pinging it.
  // This replaces the old hardcoded 5s delay with actual verification.
  const maxPingAttempts = 15;
  const pingDelay = 2000;
  let contentScriptReady = false;

  for (let i = 0; i < maxPingAttempts; i++) {
    try {
      const resp = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
      if (resp && resp.type === 'PONG') {
        contentScriptReady = true;
        break;
      }
    } catch {
      // content script not ready yet, keep waiting
    }
    await new Promise((r) => setTimeout(r, pingDelay));
  }

  if (!contentScriptReady) {
    console.error('[WA-CRM] Content script never responded to PING after navigation');
    return {
      success: false,
      error: 'WhatsApp Web content script not responding after navigation. Try refreshing the tab.',
    };
  }

  // Small extra delay for WhatsApp SPA to finish rendering the chat UI
  await new Promise((r) => setTimeout(r, 2000));

  return { success: true, tabId };
}

// ── Message router ──

chrome.runtime.onMessage.addListener(
  (message: ChromeMessage | { type: string; payload?: any }, _sender, sendResponse) => {
    switch (message.type) {
      case 'CONTENT_SCRIPT_READY':
        sendResponse({ success: true });
        return false;

      case 'START_CAMPAIGN':
        startCampaign((message as any).payload.campaignId)
          .then(() => sendResponse({ success: true }))
          .catch((err: Error) => sendResponse({ success: false, error: String(err) }));
        return true;

      case 'PAUSE_CAMPAIGN':
        pauseCampaign((message as any).payload.campaignId)
          .then(() => sendResponse({ success: true }))
          .catch((err: Error) => sendResponse({ success: false, error: String(err) }));
        return true;

      case 'RESUME_CAMPAIGN':
        resumeCampaign((message as any).payload.campaignId)
          .then(() => sendResponse({ success: true }))
          .catch((err: Error) => sendResponse({ success: false, error: String(err) }));
        return true;

      case 'GET_CAMPAIGN_STATUS':
        handleGetStatus().then(sendResponse);
        return true;

      case 'GET_STATS':
        handleGetStats().then(sendResponse);
        return true;

      case 'QUICK_SEND':
        handleQuickSend((message as any).payload)
          .then(sendResponse)
          .catch((err: Error) =>
            sendResponse({ payload: { success: false, error: String(err) } })
          );
        return true;

      case 'DELETE_CAMPAIGN':
        handleDeleteCampaign((message as any).payload.campaignId)
          .then(sendResponse)
          .catch((err: Error) => sendResponse({ success: false, error: String(err) }));
        return true;
    }
  }
);

// ── Quick Send (from popup) ──

async function handleQuickSend(payload: {
  phone: string;
  message: string;
  media?: MediaPayload;
}): Promise<{ payload: { success: boolean; error?: string } }> {
  // 1. Navigate the WhatsApp tab to the chat
  const nav = await navigateToChat(payload.phone);
  if (!nav.success || !nav.tabId) {
    return { payload: { success: false, error: nav.error || 'Navigation failed' } };
  }

  // 2. Tell the (newly injected) content script to type and send
  let response;
  try {
    response = await sendToContentScript(nav.tabId, {
      type: 'SEND_MESSAGE',
      payload: { message: payload.message, media: payload.media },
    });
  } catch (err) {
    return {
      payload: {
        success: false,
        error: 'Cannot connect to WhatsApp Web after navigation. Try refreshing the tab.',
      },
    };
  }

  if (!response || !response.payload) {
    return {
      payload: {
        success: false,
        error: 'No response from WhatsApp Web. Try refreshing the tab.',
      },
    };
  }

  return { payload: response.payload };
}

// ── Delete Campaign ──

async function handleDeleteCampaign(campaignId: number) {
  const campaign = await db.campaigns.get(campaignId);
  if (!campaign) {
    return { success: false, error: 'Campaign not found' };
  }
  if (campaign.status === 'running') {
    return { success: false, error: 'Cannot delete a running campaign. Pause it first.' };
  }
  await db.campaignMessages.where('campaignId').equals(campaignId).delete();
  await db.campaigns.delete(campaignId);
  return { success: true };
}

// ── Dashboard data handlers ──

async function handleGetStatus() {
  const campaignId = getActiveCampaignId();
  let activeCampaign = null;

  if (campaignId) {
    const campaign = await db.campaigns.get(campaignId);
    if (campaign) {
      activeCampaign = {
        id: campaign.id!,
        name: campaign.name,
        status: campaign.status,
        sent: campaign.progress.sent,
        failed: campaign.progress.failed,
        total: campaign.progress.total,
      };
    }
  }

  const allCampaigns = await db.campaigns.orderBy('createdAt').reverse().limit(5).toArray();
  const recentCampaigns = allCampaigns
    .filter((c) => c.status !== 'draft')
    .map((c) => ({
      id: c.id!,
      name: c.name,
      status: c.status,
      sent: c.progress.sent,
      failed: c.progress.failed,
      total: c.progress.total,
    }));

  return {
    type: 'CAMPAIGN_STATUS_RESPONSE',
    payload: { activeCampaign, recentCampaigns },
  };
}

async function handleGetStats() {
  const totalContacts = await db.contacts.count();
  const totalCampaigns = await db.campaigns.count();
  const messagesSent = await db.campaignMessages.where('status').equals('sent').count();

  return {
    payload: { totalContacts, totalCampaigns, messagesSent },
  };
}

// ── Alarms ──

chrome.alarms.onAlarm.addListener((alarm) => {
  if (isCampaignAlarm(alarm.name)) {
    processNextMessage();
  }
});

// ── Startup recovery ──

async function recoverCampaigns(): Promise<void> {
  try {
    const running = await db.campaigns.where('status').equals('running').first();
    if (running && running.id) {
      await startCampaign(running.id);
    }
  } catch (error) {
    console.error('[WA-CRM] Failed to recover campaigns:', error);
  }
}

recoverCampaigns();
