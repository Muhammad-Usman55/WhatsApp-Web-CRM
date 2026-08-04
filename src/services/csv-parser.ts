import Papa from 'papaparse';
import type { Contact } from '../types/contact';

export interface ColumnMapping {
  phone: string;
  name: string;
  city?: string;
  email?: string;
  company?: string;
  tags?: string;
  leadSource?: string;
}

export function parseCsvFile(file: File): Promise<{ data: Record<string, string>[]; headers: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || [];
        resolve({ data: results.data as Record<string, string>[], headers });
      },
      error: (error) => reject(error),
    });
  });
}

export function mapCsvToContacts(
  data: Record<string, string>[],
  mapping: ColumnMapping
): Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[] {
  return data
    .filter((row) => row[mapping.phone]?.trim())
    .map((row) => ({
      phone: row[mapping.phone]?.trim() || '',
      name: row[mapping.name]?.trim() || '',
      city: mapping.city ? row[mapping.city]?.trim() : undefined,
      email: mapping.email ? row[mapping.email]?.trim() : undefined,
      company: mapping.company ? row[mapping.company]?.trim() : undefined,
      tags: mapping.tags
        ? row[mapping.tags]?.split(',').map((t) => t.trim()).filter(Boolean) || []
        : [],
      notes: '',
      leadSource: mapping.leadSource ? row[mapping.leadSource]?.trim() : undefined,
    }));
}
