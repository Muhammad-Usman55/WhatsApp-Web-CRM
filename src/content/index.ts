import { isWhatsAppReady, openChat, sendTextMessage } from './whatsapp-automator';
import { sendMedia } from './media-sender';
import type { ChromeMessage, MediaPayload } from '../types/messages';

// Listen for messages from background script
chrome.runtime.onMessage.addListener(
  (message: ChromeMessage | { type: string; payload?: any }, _sender, sendResponse) => {
    switch (message.type) {
      case 'CHECK_WHATSAPP_READY':
        isWhatsAppReady().then((ready) => {
          sendResponse({ type: 'WHATSAPP_STATUS', payload: { ready } });
        });
        return true;

      case 'SEND_MESSAGE':
        // Only types and sends in the CURRENTLY OPEN chat.
        // Navigation (opening the chat) is handled by the background script
        // BEFORE this message is sent.
        handleSendMessage((message as any).payload).then((result) => {
          sendResponse(result);
        });
        return true;

      case 'OPEN_CHAT':
        openChat((message as any).payload.phone).then((result) => {
          sendResponse({ type: 'OPEN_CHAT_RESULT', payload: result });
        });
        return true;

      case 'PING':
        sendResponse({ type: 'PONG' });
        return false;

      default:
        return false;
    }
  }
);

async function handleSendMessage(payload: {
  phone?: string;
  message: string;
  media?: MediaPayload;
}): Promise<{ type: 'SEND_MESSAGE_RESULT'; payload: { success: boolean; error?: string } }> {
  const { message, media } = payload;

  // Just type and send the message in the currently open chat
  const result = await sendTextMessage(message);

  if (result.success && media) {
    const mediaSent = await sendMedia(media.dataUrl, media.fileName);
    if (!mediaSent) {
      return {
        type: 'SEND_MESSAGE_RESULT',
        payload: { success: true, error: 'Message sent but media failed' },
      };
    }
  }

  return {
    type: 'SEND_MESSAGE_RESULT',
    payload: result,
  };
}

// Wait for WhatsApp Web to be ready, then notify background
async function waitAndNotifyReady(): Promise<void> {
  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i++) {
    const ready = await isWhatsAppReady();
    if (ready) {
      chrome.runtime.sendMessage({ type: 'CONTENT_SCRIPT_READY', payload: { ready: true } }).catch(() => {});
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  chrome.runtime.sendMessage({ type: 'CONTENT_SCRIPT_READY', payload: { ready: false } }).catch(() => {});
}

waitAndNotifyReady();
