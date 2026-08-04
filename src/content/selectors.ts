// WhatsApp Web DOM selectors
// Uses data-testid attributes (most stable) with fallbacks for data-tab/other attributes.
// WhatsApp frequently changes data-tab indices, so we try multiple selectors.

export const SELECTORS = {
  // Search - primary: data-testid, fallbacks: contenteditable with various data-tab values
  searchInput: [
    '[data-testid="chat-list-search"]',
    '[data-testid="chat-list-search-container"] [contenteditable="true"]',
    'div[contenteditable="true"][data-tab="3"]',
    'div[contenteditable="true"][data-tab="2"]',
    '#side div[contenteditable="true"]',
  ],

  // New Chat flow
  newChatButton: [
    'div[title="New chat"]',
    'span[data-icon="chat"]',
    '[data-testid="chat"]'
  ],
  searchResultItem: [
    'div[data-testid^="list-item-"]',
    'div[role="listitem"]',
    'div[role="row"]'
  ],

  // Message compose input - comprehensive fallbacks for WhatsApp DOM changes
  messageInput: [
    'div[aria-placeholder="Type a message"]',
    'div[title="Type a message"]',
    '[data-testid="conversation-compose-box-input"]',
    '[data-testid="compose-box"] [contenteditable="true"]',
    '#main footer div[contenteditable="true"][role="textbox"]',
    '#main div[contenteditable="true"][role="textbox"]',
    'footer div[contenteditable="true"]',
    '#main div[contenteditable="true"][data-tab="10"]',
    '#main div[contenteditable="true"][data-tab="6"]',
    '#main div[contenteditable="true"][data-tab="1"]',
    '#main footer div[contenteditable="true"]',
    '#main div[data-lexical-editor="true"]',
  ],

  // Send button - comprehensive fallbacks
  sendButton: [
    '[data-testid="send"]',
    'button[data-testid="compose-btn-send"]',
    'button[aria-label="Send"]',
    'span[data-icon="send"]',
    'button span[data-icon="send"]',
    'footer button[aria-label="Send"]',
  ],

  // "Continue to chat" / confirmation popup buttons (shown for numbers not in contacts)
  confirmPopupButton: [
    '[data-testid="popup-controls-ok"]',
    '[data-testid="popup-controls-ok-button"]',
    'div[data-testid="popup-controls"] button',
    'div[role="dialog"] div[role="button"]',
    'div[role="dialog"] button',
  ],

  // Invalid number / error popup
  invalidNumberPopup: [
    '[data-testid="popup-contents"]',
  ],

  // Attach
  attachButton: [
    '[data-testid="attach-menu-plus"]',
    'span[data-icon="plus"]',
    'span[data-icon="attach-menu-plus"]',
  ],
  attachImage: [
    'input[accept="image/*,video/mp4,video/3gpp,video/quicktime"]',
    '[data-testid="attach-image"] input[type="file"]',
  ],
  attachDocument: [
    'input[accept="*"]',
    '[data-testid="attach-document"] input[type="file"]',
  ],

  // Media preview
  mediaCaption: [
    'div[aria-placeholder="Add a caption"]',
    '[data-testid="media-caption-input-container"] [contenteditable="true"]',
    'div[contenteditable="true"][data-tab="10"]',
    'div[data-lexical-editor="true"]',
  ],
  mediaSendButton: [
    '[data-testid="send"]',
    'span[data-icon="send"]',
  ],

  // General / app state detection
  mainPanel: '#main',
  appWrapper: '#app',
  sidePanel: '#side',
  startup: '._aigs',

  // WhatsApp ready indicators (any of these = app is loaded and user is logged in)
  readyIndicators: [
    '#side',                                          // Side panel with chat list
    '[data-testid="chatlist-header"]',               // Chat list header
    '[data-testid="menu-bar-menu"]',                 // Menu bar
    'header [data-testid="chat-list-search"]',       // Search in header
    '[data-testid="default-user"]',                  // Default user avatar
  ],
} as const;

/**
 * Try multiple selectors and return the first matching element.
 * This handles WhatsApp Web DOM changes gracefully.
 */
export function querySelectorFallback(selectors: readonly string[] | string, isMessageInput = false): Element | null {
  if (typeof selectors === 'string') {
    return document.querySelector(selectors);
  }
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) return el;
  }
  
  if (isMessageInput) {
    // Strictly restrict to #main to avoid grabbing the search drawer text box while waiting
    const editables = document.querySelectorAll('#main [contenteditable="true"]');
    if (editables.length > 0) {
      return editables[editables.length - 1];
    }
  }
  
  return null;
}

/**
 * Check if any of the ready indicator selectors match,
 * meaning WhatsApp Web is loaded and the user is logged in.
 */
export function isAppReady(): boolean {
  // #app must exist
  if (!document.querySelector(SELECTORS.appWrapper)) return false;
  // At least one ready indicator must exist
  for (const selector of SELECTORS.readyIndicators) {
    if (document.querySelector(selector)) return true;
  }
  return false;
}
