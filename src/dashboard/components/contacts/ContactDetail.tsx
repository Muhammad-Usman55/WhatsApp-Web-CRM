import { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Save, AlertCircle } from 'lucide-react';
import { db } from '../../../db/database';
import type { Contact } from '../../../types/contact';
import type { Tag } from '../../../db/database';
import { normalizePhone } from '../../../utils/dedup';
import { validatePhone, validateEmail, validateRequired } from '../../../utils/validation';

interface ContactDetailProps {
  contact: Contact | null;
  tags: Tag[];
  onSave: () => void;
}

export function ContactDetail({ contact, tags, onSave }: ContactDetailProps) {
  const [form, setForm] = useState({
    name: contact?.name || '',
    phone: contact?.phone || '',
    city: contact?.city || '',
    email: contact?.email || '',
    company: contact?.company || '',
    notes: contact?.notes || '',
    leadSource: contact?.leadSource || '',
    selectedTags: contact?.tags || [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleTag = (tagName: string) => {
    setForm((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tagName)
        ? prev.selectedTags.filter((t) => t !== tagName)
        : [...prev.selectedTags, tagName],
    }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    const nameCheck = validateRequired(form.name, 'Name');
    if (!nameCheck.valid) newErrors.name = nameCheck.error!;

    const phoneCheck = validatePhone(form.phone);
    if (!phoneCheck.valid) newErrors.phone = phoneCheck.error!;

    if (form.email.trim()) {
      const emailCheck = validateEmail(form.email.trim());
      if (!emailCheck.valid) newErrors.email = emailCheck.error!;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const now = new Date();
    const data = {
      name: form.name.trim(),
      phone: normalizePhone(form.phone.trim()),
      city: form.city.trim() || undefined,
      email: form.email.trim() || undefined,
      company: form.company.trim() || undefined,
      notes: form.notes,
      leadSource: form.leadSource.trim() || undefined,
      tags: form.selectedTags,
      updatedAt: now,
    };

    try {
      if (contact?.id) {
        await db.contacts.update(contact.id, data);
      } else {
        // Check for duplicate phone
        const existing = await db.contacts
          .where('phone')
          .equals(normalizePhone(form.phone.trim()))
          .first();
        if (existing) {
          setErrors({ phone: `A contact with this phone number already exists (${existing.name}).` });
          return;
        }
        await db.contacts.add({ ...data, createdAt: now, updatedAt: now } as Contact);
      }
      onSave();
    } catch (err) {
      setErrors({ _form: String(err) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Input
            label="Name *"
            value={form.name}
            onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors((p) => ({ ...p, name: '' })); }}
            placeholder="John Doe"
          />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
        </div>
        <div>
          <Input
            label="Phone * (with country code)"
            value={form.phone}
            onChange={(e) => { setForm({ ...form, phone: e.target.value }); setErrors((p) => ({ ...p, phone: '' })); }}
            placeholder="+923001234567"
          />
          {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors((p) => ({ ...p, email: '' })); }}
          />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
        </div>
        <Input
          label="City"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Company"
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
        />
        <Input
          label="Lead Source"
          value={form.leadSource}
          onChange={(e) => setForm({ ...form, leadSource: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tags</label>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => toggleTag(tag.name)}
              className={`transition-all ${
                form.selectedTags.includes(tag.name) ? 'ring-2 ring-offset-1' : 'opacity-60 hover:opacity-100'
              }`}
              style={{ '--tw-ring-color': tag.color } as React.CSSProperties}
            >
              <Badge color={tag.color}>{tag.name}</Badge>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
        <textarea
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none resize-none dark:bg-gray-700 dark:text-gray-100"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Add notes about this contact..."
        />
      </div>

      {errors._form && (
        <div className="flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4" /> {errors._form}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave}>
          <Save className="w-4 h-4" /> Save Contact
        </Button>
      </div>
    </div>
  );
}
