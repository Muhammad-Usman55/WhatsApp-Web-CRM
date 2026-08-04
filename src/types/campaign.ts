export interface Campaign {
  id?: number;
  name: string;
  status: 'draft' | 'running' | 'paused' | 'completed' | 'failed';
  messages: MessageVariation[];
  mediaUrl?: string;
  mediaType?: 'image' | 'pdf' | 'video';
  contactIds: number[];
  settings: CampaignSettings;
  progress: CampaignProgress;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface MessageVariation {
  id: string;
  text: string;
  weight: number;
}

export interface CampaignSettings {
  minDelay: number;
  maxDelay: number;
  maxPerDay: number;
  warmUpMode: boolean;
  warmUpDays: number;
}

export interface CampaignProgress {
  sent: number;
  failed: number;
  total: number;
}

export interface CampaignMessage {
  id?: number;
  campaignId: number;
  contactId: number;
  status: 'pending' | 'sent' | 'failed';
  message: string;
  sentAt?: Date;
  error?: string;
}
