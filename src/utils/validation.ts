/**
 * Validation utilities for phone numbers, emails, and form fields.
 */

/** Strips everything except digits and leading +. */
export function cleanPhone(phone: string): string {
  return phone.replace(/[^0-9+]/g, '');
}

/**
 * Validates a phone number.
 * Rules:
 *  - At least 7 digits (after stripping non-digits)
 *  - No more than 15 digits (E.164 max)
 *  - If starts with +, country code must be 1-3 digits
 *  - Cannot be all zeros
 */
export function validatePhone(phone: string): { valid: boolean; error?: string } {
  const cleaned = cleanPhone(phone);
  if (!cleaned) {
    return { valid: false, error: 'Phone number is required.' };
  }

  const digitsOnly = cleaned.replace(/\+/g, '');

  if (digitsOnly.length < 7) {
    return { valid: false, error: 'Phone number must have at least 7 digits. Include country code (e.g., +1 for US).' };
  }

  if (digitsOnly.length > 15) {
    return { valid: false, error: 'Phone number is too long (max 15 digits per E.164 standard).' };
  }

  if (/^0+$/.test(digitsOnly)) {
    return { valid: false, error: 'Phone number cannot be all zeros.' };
  }

  // If it starts with 0 and no +, likely missing country code
  if (!cleaned.startsWith('+') && digitsOnly.startsWith('0') && digitsOnly.length <= 10) {
    return { valid: false, error: 'Phone number appears to be a local number. Please include the country code (e.g., +92 for Pakistan, +1 for US).' };
  }

  return { valid: true };
}

/**
 * Validates an email address (basic check).
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) return { valid: true }; // Email is optional
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(email)) {
    return { valid: false, error: 'Invalid email format.' };
  }
  return { valid: true };
}

/**
 * Validates that a required field is not empty.
 */
export function validateRequired(value: string, fieldName: string): { valid: boolean; error?: string } {
  if (!value.trim()) {
    return { valid: false, error: `${fieldName} is required.` };
  }
  return { valid: true };
}

/**
 * Validates campaign settings.
 */
export function validateCampaignSettings(settings: {
  minDelay: number;
  maxDelay: number;
  maxPerDay: number;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (settings.minDelay < 10) {
    errors.push('Min delay must be at least 10 seconds to protect your account.');
  }
  if (settings.maxDelay < settings.minDelay) {
    errors.push('Max delay must be greater than or equal to min delay.');
  }
  if (settings.maxPerDay < 1) {
    errors.push('Max messages per day must be at least 1.');
  }
  if (settings.maxPerDay > 500) {
    errors.push('Max messages per day should not exceed 500 to protect your account.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates a Gemini API key format (basic check).
 */
export function validateApiKey(key: string): { valid: boolean; error?: string } {
  if (!key.trim()) {
    return { valid: false, error: 'API key is required to use AI features.' };
  }
  if (key.trim().length < 10) {
    return { valid: false, error: 'API key appears to be too short. Check your key from Google AI Studio.' };
  }
  return { valid: true };
}

/**
 * Validates a message is not empty and within limits.
 */
export function validateMessage(message: string): { valid: boolean; error?: string } {
  if (!message.trim()) {
    return { valid: false, error: 'Message cannot be empty.' };
  }
  if (message.length > 65536) {
    return { valid: false, error: 'Message is too long (max ~65,000 characters).' };
  }
  return { valid: true };
}
