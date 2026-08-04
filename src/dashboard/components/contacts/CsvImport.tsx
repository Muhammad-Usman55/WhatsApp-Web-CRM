import { useState } from 'react';
import { Button } from '../ui/Button';
import { Upload, FileText, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { parseCsvFile, mapCsvToContacts, type ColumnMapping } from '../../../services/csv-parser';
import { deduplicateContacts, normalizePhone } from '../../../utils/dedup';
import { db } from '../../../db/database';
import { validatePhone, validateRequired } from '../../../utils/validation';

interface CsvImportProps {
  onComplete: () => void;
}

export function CsvImport({ onComplete }: CsvImportProps) {
  const [step, setStep] = useState<'upload' | 'map' | 'result'>('upload');
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({ phone: '', name: '' });
  const [result, setResult] = useState({ imported: 0, duplicates: 0, invalidPhones: 0, emptyNames: 0 });
  const [error, setError] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setError('Please select a CSV file (.csv extension).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large (max 10 MB).');
      return;
    }

    try {
      setError('');
      const parsed = await parseCsvFile(file);

      if (parsed.data.length === 0) {
        setError('CSV file is empty or has no data rows.');
        return;
      }

      if (parsed.headers.length === 0) {
        setError('CSV file has no headers. The first row should contain column names.');
        return;
      }

      setHeaders(parsed.headers);
      setData(parsed.data);

      // Auto-detect columns
      const autoMapping: ColumnMapping = { phone: '', name: '' };
      for (const h of parsed.headers) {
        const lower = h.toLowerCase();
        if (lower.includes('phone') || lower.includes('mobile') || lower.includes('number') || lower.includes('whatsapp')) {
          autoMapping.phone = h;
        } else if (lower.includes('name') || lower.includes('contact')) {
          autoMapping.name = h;
        } else if (lower.includes('city') || lower.includes('location')) {
          autoMapping.city = h;
        } else if (lower.includes('email') || lower.includes('mail')) {
          autoMapping.email = h;
        } else if (lower.includes('company') || lower.includes('business') || lower.includes('org')) {
          autoMapping.company = h;
        } else if (lower.includes('tag') || lower.includes('label') || lower.includes('group')) {
          autoMapping.tags = h;
        } else if (lower.includes('source') || lower.includes('lead')) {
          autoMapping.leadSource = h;
        }
      }
      setMapping(autoMapping);
      setStep('map');
    } catch (err) {
      setError('Failed to parse CSV file. Please check the format.');
    }
  };

  const handleImport = async () => {
    if (!mapping.phone) {
      setError('Phone column is required. Select which column contains phone numbers.');
      return;
    }
    if (!mapping.name) {
      setError('Name column is required. Select which column contains contact names.');
      return;
    }

    try {
      setError('');
      const contacts = mapCsvToContacts(data, mapping);

      // Validate phone numbers and names, separate valid from invalid
      let invalidPhones = 0;
      let emptyNames = 0;
      const validContacts = contacts.filter((c) => {
        const nameCheck = validateRequired(c.name, 'Name');
        if (!nameCheck.valid) {
          emptyNames++;
          return false;
        }
        const phoneCheck = validatePhone(c.phone);
        if (!phoneCheck.valid) {
          invalidPhones++;
          return false;
        }
        return true;
      });

      if (validContacts.length === 0) {
        setError(
          `No valid contacts found. ${invalidPhones} had invalid phone numbers, ${emptyNames} had empty names. Phone numbers must have at least 7 digits with country code.`
        );
        return;
      }

      // Get existing phones
      const existingContacts = await db.contacts.toArray();
      const existingPhones = new Set(existingContacts.map((c) => normalizePhone(c.phone)));

      const { unique, duplicates } = deduplicateContacts(validContacts, existingPhones);

      // Add to database
      const now = new Date();
      await db.contacts.bulkAdd(
        unique.map((c) => ({
          ...c,
          tags: c.tags || [],
          notes: c.notes || '',
          createdAt: now,
          updatedAt: now,
        }))
      );

      setResult({ imported: unique.length, duplicates, invalidPhones, emptyNames });
      setStep('result');
    } catch (err) {
      setError('Failed to import contacts: ' + String(err));
    }
  };

  if (step === 'upload') {
    return (
      <div className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center hover:border-whatsapp-green transition-colors">
          <FileText className="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Select a CSV file to import contacts</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">Phone numbers must include country code (e.g., +92, +1). Max 10 MB.</p>
          <label className="inline-block">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-whatsapp-green text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-whatsapp-teal transition-colors">
              <Upload className="w-4 h-4" /> Choose File
            </span>
          </label>
        </div>
        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}
      </div>
    );
  }

  if (step === 'map') {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Found {data.length} rows. Map the columns to contact fields:
        </p>

        <div className="space-y-3">
          {[
            { key: 'phone' as const, label: 'Phone *', required: true },
            { key: 'name' as const, label: 'Name *', required: true },
            { key: 'city' as const, label: 'City', required: false },
            { key: 'email' as const, label: 'Email', required: false },
            { key: 'company' as const, label: 'Company', required: false },
            { key: 'tags' as const, label: 'Tags', required: false },
            { key: 'leadSource' as const, label: 'Lead Source', required: false },
          ].map((field) => (
            <div key={field.key} className="flex items-center gap-3">
              <label className="w-28 text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</label>
              <select
                className={`flex-1 px-3 py-2 border rounded-lg text-sm ${
                  field.required && !mapping[field.key] ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/30' : 'border-gray-300 dark:border-gray-600'
                } dark:bg-gray-700 dark:text-gray-100`}
                value={mapping[field.key] || ''}
                onChange={(e) =>
                  setMapping({ ...mapping, [field.key]: e.target.value || undefined })
                }
              >
                <option value="">-- Skip --</option>
                {headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {(!mapping.phone || !mapping.name) && (
          <div className="flex items-center gap-2 text-amber-600 text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            {!mapping.phone && !mapping.name
              ? 'Select columns for Phone and Name (required).'
              : !mapping.phone
                ? 'Select a column for Phone (required).'
                : 'Select a column for Name (required).'}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setStep('upload')}>Back</Button>
          <Button onClick={handleImport} disabled={!mapping.phone || !mapping.name}>
            Import {data.length} Contacts
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center py-6 space-y-3">
      <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
      <h3 className="text-lg font-semibold">Import Complete</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        {result.imported} contacts imported
      </p>
      {(result.duplicates > 0 || result.invalidPhones > 0 || result.emptyNames > 0) && (
        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-0.5">
          {result.duplicates > 0 && <p>{result.duplicates} duplicates skipped</p>}
          {result.invalidPhones > 0 && <p>{result.invalidPhones} skipped (invalid phone number)</p>}
          {result.emptyNames > 0 && <p>{result.emptyNames} skipped (missing name)</p>}
        </div>
      )}
      <Button onClick={onComplete}>Done</Button>
    </div>
  );
}
