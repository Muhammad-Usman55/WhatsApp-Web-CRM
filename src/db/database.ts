import Dexie, { type Table } from 'dexie';
import type { Contact } from '../types/contact';
import type { Campaign, CampaignMessage } from '../types/campaign';

export interface Tag {
  id?: number;
  name: string;
  color: string;
}

class WhatsAppCRMDatabase extends Dexie {
  contacts!: Table<Contact>;
  campaigns!: Table<Campaign>;
  campaignMessages!: Table<CampaignMessage>;
  tags!: Table<Tag>;

  constructor() {
    super('whatsapp-crm');
    this.version(1).stores({
      contacts: '++id, phone, name, *tags, leadSource, createdAt',
      campaigns: '++id, status, createdAt',
      campaignMessages: '++id, campaignId, contactId, status, sentAt',
      tags: '++id, &name, color',
    });

    this.version(2).stores({
      campaignMessages: '++id, campaignId, contactId, status, sentAt, [campaignId+status]',
    });
  }
}

export const db = new WhatsAppCRMDatabase();
