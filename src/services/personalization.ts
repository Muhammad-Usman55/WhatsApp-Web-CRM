import type { Contact } from '../types/contact';

const TOKEN_REGEX = /\{\{(\w+)\}\}/g;

export function personalizeMessage(template: string, contact: Contact): string {
  return template.replace(TOKEN_REGEX, (match, key: string) => {
    const lowerKey = key.toLowerCase();
    switch (lowerKey) {
      case 'name': return contact.name || match;
      case 'firstname': return (contact.name || '').split(' ')[0] || match;
      case 'phone': return contact.phone || match;
      case 'city': return contact.city || match;
      case 'email': return contact.email || match;
      case 'company': return contact.company || match;
      default:
        return contact.customFields?.[lowerKey] || match;
    }
  });
}

export function getAvailableTokens(): { token: string; description: string }[] {
  return [
    { token: '{{name}}', description: 'Full name' },
    { token: '{{firstname}}', description: 'First name' },
    { token: '{{phone}}', description: 'Phone number' },
    { token: '{{city}}', description: 'City' },
    { token: '{{email}}', description: 'Email address' },
    { token: '{{company}}', description: 'Company name' },
  ];
}
