import { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardContent } from '../ui/Card';
import { Plus, Trash2, Users, AlertCircle, AlertTriangle, Image, FileText, Video, X, Paperclip } from 'lucide-react';
import { db } from '../../../db/database';
import type { Contact } from '../../../types/contact';
import type { Campaign, MessageVariation, CampaignSettings } from '../../../types/campaign';
import type { AppSettings } from '../../../types/settings';
import { DEFAULT_SETTINGS } from '../../../types/settings';
import { getAvailableTokens } from '../../../services/personalization';
import { validateRequired, validateMessage, validateCampaignSettings } from '../../../utils/validation';
import { v4 as uuid } from 'uuid';

interface CampaignCreatorProps {
  onCreated: () => void;
}

export function CampaignCreator({ onCreated }: CampaignCreatorProps) {
  const [step, setStep] = useState<'details' | 'contacts' | 'settings'>('details');
  const [name, setName] = useState('');
  const [variations, setVariations] = useState<MessageVariation[]>([
    { id: uuid(), text: '', weight: 1 },
  ]);
  const [mediaFile, setMediaFile] = useState<{ dataUrl: string; type: 'image' | 'pdf' | 'video'; name: string; size: number } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [settings, setSettings] = useState<CampaignSettings>({
    minDelay: 30,
    maxDelay: 90,
    maxPerDay: 100,
    warmUpMode: true,
    warmUpDays: 5,
  });
  const [error, setError] = useState('');

  useEffect(() => {
    db.contacts.toArray().then(setAllContacts);
    chrome.storage.local.get('app_settings', (result) => {
      const stored = (result.app_settings || {}) as Partial<AppSettings>;
      const appSettings: AppSettings = { ...DEFAULT_SETTINGS, ...stored };
      setSettings({
        minDelay: appSettings.defaultMinDelay,
        maxDelay: appSettings.defaultMaxDelay,
        maxPerDay: appSettings.defaultMaxPerDay,
        warmUpMode: appSettings.defaultWarmUpMode,
        warmUpDays: appSettings.defaultWarmUpDays,
      });
    });
  }, []);

  const addVariation = () => {
    setVariations([...variations, { id: uuid(), text: '', weight: 1 }]);
  };

  const removeVariation = (id: string) => {
    if (variations.length > 1) {
      setVariations(variations.filter((v) => v.id !== id));
    }
  };

  const updateVariation = (id: string, text: string) => {
    setVariations(variations.map((v) => (v.id === id ? { ...v, text } : v)));
  };

  const toggleContact = (id: number) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    const filtered = filteredContacts;
    const allIds = filtered.map((c) => c.id!);
    const allSelected = allIds.every((id) => selectedContactIds.includes(id));
    if (allSelected) {
      setSelectedContactIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedContactIds((prev) => [...new Set([...prev, ...allIds])]);
    }
  };

  const filteredContacts = allContacts.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'pdf' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 64 * 1024 * 1024) {
      setError('File is too large. Maximum size is 64MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMediaFile({ dataUrl: reader.result as string, type, name: file.name, size: file.size });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleCreate = async () => {
    const errors: string[] = [];

    // Validate name
    const nameCheck = validateRequired(name, 'Campaign name');
    if (!nameCheck.valid) errors.push(nameCheck.error!);

    // Validate messages
    const nonEmptyVariations = variations.filter((v) => v.text.trim());
    if (nonEmptyVariations.length === 0) {
      errors.push('At least one message variation is required.');
    } else {
      for (let i = 0; i < nonEmptyVariations.length; i++) {
        const msgCheck = validateMessage(nonEmptyVariations[i].text);
        if (!msgCheck.valid) errors.push(`Message ${i + 1}: ${msgCheck.error}`);
      }
    }

    // Validate contacts
    if (selectedContactIds.length === 0) {
      errors.push('Select at least one contact.');
    }

    // Validate settings
    const settingsCheck = validateCampaignSettings(settings);
    if (!settingsCheck.valid) errors.push(...settingsCheck.errors);

    if (errors.length > 0) {
      setError(errors.join(' '));
      return;
    }

    const campaign: Campaign = {
      name: name.trim(),
      status: 'draft',
      messages: nonEmptyVariations,
      mediaUrl: mediaFile?.dataUrl,
      mediaType: mediaFile?.type,
      contactIds: selectedContactIds,
      settings,
      progress: { sent: 0, failed: 0, total: selectedContactIds.length },
      createdAt: new Date(),
    };

    await db.campaigns.add(campaign);
    onCreated();
  };

  const tokens = getAvailableTokens();

  return (
    <div className="space-y-4">
      {/* Step tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {(['details', 'contacts', 'settings'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStep(s)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              step === s
                ? 'border-whatsapp-green text-whatsapp-dark'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {step === 'details' && (
        <div className="space-y-4">
          <Input
            label="Campaign Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., January Promo Blast"
          />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Message Variations ({variations.length})
              </label>
              <Button variant="ghost" size="sm" onClick={addVariation}>
                <Plus className="w-4 h-4" /> Add Variation
              </Button>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 flex flex-wrap gap-1">
              Tokens:{' '}
              {tokens.map((t) => (
                <code key={t.token} className="bg-gray-100 dark:bg-gray-700 px-1 rounded">{t.token}</code>
              ))}
            </div>

            <div className="space-y-3">
              {variations.map((v, i) => (
                <div key={v.id} className="relative">
                  <textarea
                    rows={3}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none resize-none dark:bg-gray-700 dark:text-gray-100"
                    placeholder={`Message variation ${i + 1}...`}
                    value={v.text}
                    onChange={(e) => updateVariation(v.id, e.target.value)}
                  />
                  {variations.length > 1 && (
                    <button
                      onClick={() => removeVariation(v.id)}
                      className="absolute top-2 right-2 p-1 text-gray-400 dark:text-gray-500 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Media Attachment */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5 mb-2">
              <Paperclip className="w-4 h-4" /> Media Attachment
            </label>

            <input ref={imageInputRef} type="file" accept=".jpg,.jpeg,.png,.gif" className="hidden" onChange={(e) => handleFileSelect(e, 'image')} />
            <input ref={pdfInputRef} type="file" accept=".pdf" className="hidden" onChange={(e) => handleFileSelect(e, 'pdf')} />
            <input ref={videoInputRef} type="file" accept=".mp4,.3gp,.mov" className="hidden" onChange={(e) => handleFileSelect(e, 'video')} />

            {!mediaFile ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:border-whatsapp-green hover:text-whatsapp-green dark:hover:text-whatsapp-green transition-colors bg-white dark:bg-gray-700"
                >
                  <Image className="w-3.5 h-3.5" /> Add Image
                </button>
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:border-whatsapp-green hover:text-whatsapp-green dark:hover:text-whatsapp-green transition-colors bg-white dark:bg-gray-700"
                >
                  <FileText className="w-3.5 h-3.5" /> Add PDF
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:border-whatsapp-green hover:text-whatsapp-green dark:hover:text-whatsapp-green transition-colors bg-white dark:bg-gray-700"
                >
                  <Video className="w-3.5 h-3.5" /> Add Video
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700">
                {mediaFile.type === 'image' ? (
                  <img src={mediaFile.dataUrl} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                ) : mediaFile.type === 'pdf' ? (
                  <div className="w-10 h-10 rounded bg-red-50 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-red-500" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                    <Video className="w-5 h-5 text-blue-500" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{mediaFile.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(mediaFile.size)}</p>
                </div>
                {mediaFile.size > 16 * 1024 * 1024 && (
                  <span className="text-xs text-amber-600 flex-shrink-0">Large file</span>
                )}
                <button
                  type="button"
                  onClick={() => setMediaFile(null)}
                  className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 rounded flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {!name.trim() && (
            <p className="text-xs text-amber-600 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Campaign name is required
            </p>
          )}

          <div className="flex justify-end">
            <Button
              onClick={() => {
                if (!name.trim()) { setError('Campaign name is required before proceeding.'); return; }
                if (variations.every((v) => !v.text.trim())) { setError('Add at least one message before proceeding.'); return; }
                setError('');
                setStep('contacts');
              }}
            >
              Next: Select Contacts
            </Button>
          </div>
        </div>
      )}

      {step === 'contacts' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <Users className="inline w-4 h-4 mr-1" />
              {selectedContactIds.length} of {allContacts.length} selected
            </p>
            <Button variant="ghost" size="sm" onClick={selectAll}>
              Toggle All
            </Button>
          </div>

          <input
            type="text"
            placeholder="Search contacts..."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-700 dark:text-gray-100"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="max-h-64 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg divide-y dark:divide-gray-700">
            {filteredContacts.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-4 text-sm">No contacts found</p>
            ) : (
              filteredContacts.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedContactIds.includes(c.id!)}
                    onChange={() => toggleContact(c.id!)}
                    className="w-4 h-4 text-whatsapp-green rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{c.phone}</p>
                  </div>
                </label>
              ))
            )}
          </div>

          {selectedContactIds.length === 0 && (
            <p className="text-xs text-amber-600 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Select at least one contact
            </p>
          )}

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep('details')}>Back</Button>
            <Button
              onClick={() => {
                if (selectedContactIds.length === 0) { setError('Select at least one contact before proceeding.'); return; }
                setError('');
                setStep('settings');
              }}
            >
              Next: Settings
            </Button>
          </div>
        </div>
      )}

      {step === 'settings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min Delay (seconds)"
              type="number"
              min={10}
              value={settings.minDelay}
              onChange={(e) => setSettings({ ...settings, minDelay: Number(e.target.value) })}
            />
            <Input
              label="Max Delay (seconds)"
              type="number"
              min={10}
              value={settings.maxDelay}
              onChange={(e) => setSettings({ ...settings, maxDelay: Number(e.target.value) })}
            />
          </div>
          <Input
            label="Max Messages Per Day"
            type="number"
            min={1}
            value={settings.maxPerDay}
            onChange={(e) => setSettings({ ...settings, maxPerDay: Number(e.target.value) })}
          />
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="camp-warmup"
              checked={settings.warmUpMode}
              onChange={(e) => setSettings({ ...settings, warmUpMode: e.target.checked })}
              className="w-4 h-4 text-whatsapp-green rounded"
            />
            <label htmlFor="camp-warmup" className="text-sm text-gray-700 dark:text-gray-300">Enable Warm-up Mode</label>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep('contacts')}>Back</Button>
            <Button onClick={handleCreate}>Create Campaign</Button>
          </div>
        </div>
      )}
    </div>
  );
}
