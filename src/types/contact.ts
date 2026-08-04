export interface Contact {
  id?: number;
  phone: string;
  name: string;
  city?: string;
  email?: string;
  company?: string;
  tags: string[];
  notes: string;
  leadSource?: string;
  score?: number;
  customFields?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}
