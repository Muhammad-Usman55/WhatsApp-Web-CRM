import { SELECTORS, querySelectorFallback } from './selectors';
import { simulateTyping } from './whatsapp-automator';

function waitForElement(
  selectors: readonly string[] | string,
  timeout = 10000
): Promise<Element> {
  return new Promise((resolve, reject) => {
    const existing = querySelectorFallback(selectors);
    if (existing) {
      resolve(existing);
      return;
    }
    const observer = new MutationObserver(() => {
      const el = querySelectorFallback(selectors);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element not found within ${timeout}ms`));
    }, timeout);
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function dataUrlToFile(dataUrl: string, fileName: string): File {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], fileName, { type: mime });
}

export async function sendMedia(
  dataUrl: string,
  fileName: string,
  caption?: string
): Promise<boolean> {
  try {
    // Click attach button
    const attachBtn = await waitForElement(SELECTORS.attachButton, 5000);
    (attachBtn as HTMLElement).click();
    await delay(500);

    // Determine input selector based on file type
    const isImage = fileName.match(/\.(jpg|jpeg|png|gif|mp4|3gp|mov)$/i);
    const inputSelectors = isImage ? SELECTORS.attachImage : SELECTORS.attachDocument;

    const fileInput = await waitForElement(inputSelectors, 3000) as HTMLInputElement;

    // Create file from data URL and set on input
    const file = dataUrlToFile(dataUrl, fileName);
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));

    await delay(2000); // Wait for preview to load

    // Type caption if provided
    if (caption) {
      try {
        const captionInput = await waitForElement(SELECTORS.mediaCaption, 3000);
        simulateTyping(captionInput, caption);
        await delay(300);
      } catch {
        // Caption input may not be available for documents
      }
    }

    // Click send
    const sendBtn = await waitForElement(SELECTORS.mediaSendButton, 3000);
    (sendBtn as HTMLElement).click();

    await delay(2000);
    return true;
  } catch (error) {
    console.error('[WA-CRM] Failed to send media:', error);
    return false;
  }
}
