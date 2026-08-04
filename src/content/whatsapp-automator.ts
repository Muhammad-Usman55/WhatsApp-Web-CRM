import { SELECTORS, querySelectorFallback, isAppReady } from './selectors';

/**
 * Wait for an element matching any of the given selectors to appear in the DOM.
 * Supports both a single selector string and an array of fallback selectors.
 */
function waitForElement(
  selectors: readonly string[] | string,
  timeout = 10000,
  isMessageInput = false
): Promise<Element> {
  return new Promise((resolve, reject) => {
    const existing = querySelectorFallback(selectors, isMessageInput);

    if (existing) {
      resolve(existing);
      return;
    }

    const observer = new MutationObserver(() => {
      const el = querySelectorFallback(selectors, isMessageInput);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      const selectorStr = typeof selectors === 'string' ? selectors : selectors.join(' | ');
      reject(new Error(`Timed out waiting for element (${timeout}ms). Selectors: ${selectorStr}`));
    }, timeout);
  });
}

export function simulateTyping(element: Element, text: string): void {
  const el = element as HTMLElement;
  el.focus();

  // Primary method for modern Lexical Editor: Clipboard paste event
  try {
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    dt.setData('text/html', text);
    const pasteEvent = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    el.dispatchEvent(pasteEvent);
  } catch (err) {
    console.warn('[WA-CRM] simulateTyping paste failed', err);
    // Fallback for older WhatsApp versions
    document.execCommand('insertText', false, text);
  }

  // Dispatch standard input events just in case
  el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function isWhatsAppReady(): Promise<boolean> {
  try {
    return isAppReady();
  } catch {
    return false;
  }
}

export async function openChat(phone: string): Promise<{ success: boolean; error?: string }> {
  try {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 7) {
      return { success: false, error: `Invalid phone number: "${phone}". Must be at least 7 digits with country code.` };
    }

    if (!isAppReady()) {
      return { success: false, error: 'WhatsApp Web is not fully loaded. Please wait for it to load and try again.' };
    }

    try {
      // 1. Click "New Chat" button
      const newChatBtn = await waitForElement(SELECTORS.newChatButton, 5000);
      const btnEl = newChatBtn.closest('button') || newChatBtn.closest('div[role="button"]') || newChatBtn;
      (btnEl as HTMLElement).click();
      await delay(1000);

      // 2. Focus search and type number
      let searchInput;
      const inputs = document.querySelectorAll(SELECTORS.searchInput.join(', '));
      if (inputs.length > 0) {
        searchInput = inputs[inputs.length - 1]; // Pick the newest input (drawer)
      } else {
        searchInput = await waitForElement(SELECTORS.searchInput, 5000);
      }

      (searchInput as HTMLElement).focus();

      // Attempt to clear any existing search using WhatsApp's built-in clear button if present
      const clearBtn = document.querySelector('span[data-icon="x-alt"]') || document.querySelector('button[aria-label="Cancel search"]');
      if (clearBtn) {
        (clearBtn.closest('button') || clearBtn as HTMLElement).click();
        await delay(500);
      } else {
        document.execCommand('selectAll');
        document.execCommand('delete');
      }

      await delay(300);

      // Re-acquire input in case the DOM rebuilt it after clearing
      const inputsAgain = document.querySelectorAll(SELECTORS.searchInput.join(', '));
      if (inputsAgain.length > 0) {
        searchInput = inputsAgain[inputsAgain.length - 1];
      }

      (searchInput as HTMLElement).focus();
      simulateTyping(searchInput, phone.includes('+') ? phone : `+${cleanPhone}`); // WhatsApp search recognizes formatting better with +
      await delay(3000); // Wait for WhatsApp global API check

      // 3. Find and click the top result corresponding to the number
      const listItems = document.querySelectorAll(SELECTORS.searchResultItem.join(', '));
      let clicked = false;

      // Look from the bottom of DOM up (drawer items render last)
      const itemsArr = Array.from(listItems).reverse();
      for (const item of itemsArr) {
        const textContent = (item.textContent || '').replace(/[^0-9+]/g, '');
        if (textContent.includes(cleanPhone) || item.textContent?.includes('Chat with')) {
          const clickTarget = item.closest('div[role="button"]') || item.closest('div[aria-label]') || item;
          (clickTarget as HTMLElement).click();
          clicked = true;
          break;
        }
      }

      if (!clicked && itemsArr.length > 0) {
        // Ultimate fallback: click the first matching raw list element in the drawer
        const clickTarget = itemsArr[0].closest('div[role="button"]') || itemsArr[0];
        (clickTarget as HTMLElement).click();
        clicked = true;
      }

      if (!clicked) {
        throw new Error('NOT_ON_WHATSAPP');
      }

      await delay(1500);
    } catch (uiErr: any) {
      if (uiErr?.message === 'NOT_ON_WHATSAPP') {
        console.warn(`[WA-CRM] UI search returned zero results for +${cleanPhone}. Skipping.`);
        // Close the drawer by clicking the back button or clear search to reset UI state
        const backBtn = document.querySelector('span[data-icon="back"]') || document.querySelector('button[aria-label="Back"]');
        if (backBtn) (backBtn.closest('button') || backBtn as HTMLElement).click();

        return { success: false, error: `Phone number +${cleanPhone} does not appear to be registered on WhatsApp.` };
      }
      console.warn('[WA-CRM] UI-based New Chat flow failed. Requesting URL fallback from background.', uiErr);
      return { success: false, error: 'UI_FLOW_FAILED' };
    }

    try {
      await waitForElement(SELECTORS.messageInput, 15000, true);
    } catch {
      const invalidIndicator = querySelectorFallback(SELECTORS.invalidNumberPopup);
      if (invalidIndicator) {
        const okBtn = querySelectorFallback(SELECTORS.confirmPopupButton);
        if (okBtn) { (okBtn as HTMLElement).click(); await delay(500); }
        return { success: false, error: `Phone number +${cleanPhone} is not registered on WhatsApp.` };
      }
      return { success: false, error: `Could not open chat with +${cleanPhone}. The number may not be on WhatsApp, or WhatsApp Web is unresponsive.` };
    }

    await delay(1000);
    return { success: true };
  } catch (error) {
    return { success: false, error: `Unexpected error opening chat: ${String(error)}` };
  }
}

/**
 * Check if a popup is specifically about an invalid/unregistered phone number.
 * Returns true only if the popup text indicates the number is invalid,
 * NOT for "Continue to chat" or other benign popups.
 */
function isInvalidNumberPopup(): boolean {
  const popup = querySelectorFallback(SELECTORS.invalidNumberPopup);
  if (!popup) return false;
  const text = ((popup as HTMLElement).textContent || '').toLowerCase();
  // Match known WhatsApp invalid-number messages across languages
  return (
    text.includes("phone number shared via url is invalid") ||
    text.includes("isn't on whatsapp") ||
    text.includes("is not on whatsapp") ||
    text.includes("invalid phone") ||
    text.includes("not registered") ||
    text.includes("doesn't have a whatsapp") ||
    text.includes("does not have a whatsapp")
  );
}

export async function sendTextMessage(message: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Check for invalid number popup before waiting for input
    // Only treat as invalid if the popup text specifically says so
    if (isInvalidNumberPopup()) {
      const okBtn = querySelectorFallback(SELECTORS.confirmPopupButton);
      if (okBtn) { (okBtn as HTMLElement).click(); await delay(500); }
      return { success: false, error: 'This phone number is not registered on WhatsApp.' };
    }

    let input: Element;
    try {
      input = await waitForElement(SELECTORS.messageInput, 30000, true);
    } catch (err) {
      // Check for invalid number popup (may have appeared during wait)
      if (isInvalidNumberPopup()) {
        const okBtn = querySelectorFallback(SELECTORS.confirmPopupButton);
        if (okBtn) { (okBtn as HTMLElement).click(); await delay(500); }
        return { success: false, error: 'This phone number is not registered on WhatsApp.' };
      }

      const retryInput = querySelectorFallback(SELECTORS.messageInput, true);
      if (retryInput) {
        input = retryInput;
      } else {
        return {
          success: false,
          error: 'Message input box not found. The chat may not have loaded yet.',
        };
      }
    }

    // Clear any existing text using execCommand (safer than innerHTML = '' for React)
    (input as HTMLElement).focus();
    await delay(300);
    document.execCommand('selectAll');
    document.execCommand('delete');
    await delay(300);

    // Re-acquire the input reference in case React re-rendered it after clearing
    const freshInput = querySelectorFallback(SELECTORS.messageInput, true);
    if (freshInput) {
      input = freshInput;
    }
    (input as HTMLElement).focus();
    await delay(200);

    // Type message 
    // New WhatsApp version handles multiline naturally with paste, which we try first
    (input as HTMLElement).focus();
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', message);
      dt.setData('text/html', message);
      input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      await delay(600);
    } catch (pasteErr) {
      console.error('[WA-CRM] Initial paste failed:', pasteErr);
    }

    // Verify text was entered by checking deeply
    // Lexical wraps text in multiple spans/paragraphs
    let inputContent = (input as HTMLElement).innerText || (input as HTMLElement).textContent || '';

    if (inputContent.length === 0) {
      // Type message line by line as fallback
      const lines = message.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) {
          // Shift+Enter for newline without sending
          input.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter', code: 'Enter', keyCode: 13, shiftKey: true, bubbles: true,
          }));
          await delay(150);
        }
        simulateTyping(input, lines[i]);
        await delay(150);
      }
      await delay(600);
    }

    // Try to click the send button
    let sent = false;
    try {
      const sendBtn = await waitForElement(SELECTORS.sendButton, 5000);
      const clickTarget = (sendBtn as HTMLElement).closest('button') || sendBtn;
      const btnEl = clickTarget as HTMLElement;

      // Wait for the button to become enabled (WhatsApp disables it when input is empty)
      let waitAttempts = 0;
      while (waitAttempts < 10) {
        const isDisabled =
          btnEl.getAttribute('aria-disabled') === 'true' ||
          (btnEl as HTMLButtonElement).disabled === true ||
          btnEl.classList.contains('disabled');
        if (!isDisabled) break;
        await delay(300);
        waitAttempts++;
      }

      btnEl.click();
      sent = true;
    } catch {
      // send button not found, fall through to Enter key
    }

    // Fallback: press Enter key to send if button click didn't work
    if (!sent) {
      (input as HTMLElement).focus();
      await delay(200);
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, shiftKey: false, bubbles: true,
      }));
      input.dispatchEvent(new KeyboardEvent('keypress', {
        key: 'Enter', code: 'Enter', keyCode: 13, shiftKey: false, bubbles: true,
      }));
      input.dispatchEvent(new KeyboardEvent('keyup', {
        key: 'Enter', code: 'Enter', keyCode: 13, shiftKey: false, bubbles: true,
      }));
      sent = true;
    }

    await delay(1000);
    return { success: true };
  } catch (error) {
    return { success: false, error: `Failed to type/send message: ${String(error)}` };
  }
}
