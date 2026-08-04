import type { Contact } from '../types/contact';

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9+]/g, '').replace(/^00/, '+');
}

export function deduplicateContacts(
  newContacts: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[],
  existingPhones: Set<string>
): { unique: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[]; duplicates: number } {
  const seen = new Set<string>(existingPhones);
  const unique: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[] = [];
  let duplicates = 0;

  for (const contact of newContacts) {
    const normalized = normalizePhone(contact.phone);
    if (seen.has(normalized)) {
      duplicates++;
    } else {
      seen.add(normalized);
      unique.push({ ...contact, phone: normalized });
    }
  }

  return { unique, duplicates };
}
