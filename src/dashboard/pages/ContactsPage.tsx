import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import {
  Plus,
  Upload,
  Search,
  Edit2,
  Trash2,
  Tag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { db } from '../../db/database';
import type { Contact } from '../../types/contact';
import type { Tag as TagType } from '../../db/database';
import { CsvImport } from '../components/contacts/CsvImport';
import { ContactDetail } from '../components/contacts/ContactDetail';
import { TagManager } from '../components/contacts/TagManager';
import { DEFAULT_TAGS } from '../../utils/constants';

const PAGE_SIZE = 20;

export function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [showImport, setShowImport] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const loadContacts = useCallback(async () => {
    let query = db.contacts.orderBy('createdAt').reverse();

    const allContacts = await query.toArray();

    let filtered = allContacts;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.company?.toLowerCase().includes(q)
      );
    }
    if (filterTag) {
      filtered = filtered.filter((c) => c.tags.includes(filterTag));
    }

    setTotal(filtered.length);
    setContacts(filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));
  }, [searchQuery, filterTag, page]);

  const loadTags = useCallback(async () => {
    let allTags = await db.tags.toArray();
    if (allTags.length === 0) {
      await db.tags.bulkAdd(DEFAULT_TAGS.map((t) => ({ ...t })));
      allTags = await db.tags.toArray();
    }
    setTags(allTags);
  }, []);

  useEffect(() => {
    loadContacts();
    loadTags();
  }, [loadContacts, loadTags]);

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this contact?')) {
      await db.contacts.delete(id);
      loadContacts();
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{total} Contacts</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowTagManager(true)}>
            <Tag className="w-4 h-4" /> Tags
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4" /> Import CSV
          </Button>
          <Button size="sm" onClick={() => { setSelectedContact(null); setShowAddContact(true); }}>
            <Plus className="w-4 h-4" /> Add Contact
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search contacts..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
          />
        </div>
        <select
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none"
          value={filterTag || ''}
          onChange={(e) => { setFilterTag(e.target.value || null); setPage(0); }}
        >
          <option value="">All Tags</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.name}>{tag.name}</option>
          ))}
        </select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Phone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Tags</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Source</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {contacts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No contacts yet. Import a CSV or add contacts manually.
                  </td>
                </tr>
              ) : (
                contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 dark:text-gray-100">{contact.name}</p>
                      {contact.email && <p className="text-xs text-gray-500 dark:text-gray-400">{contact.email}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{contact.phone}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {contact.tags.map((tagName) => {
                          const tag = tags.find((t) => t.name === tagName);
                          return (
                            <Badge key={tagName} color={tag?.color || '#6b7280'}>
                              {tagName}
                            </Badge>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{contact.leadSource || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setSelectedContact(contact); setShowAddContact(true); }}
                          className="p-1.5 text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 rounded"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(contact.id!)}
                          className="p-1.5 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setPage(page - 1)} disabled={page === 0}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages - 1}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal isOpen={showImport} onClose={() => setShowImport(false)} title="Import Contacts from CSV" size="lg">
        <CsvImport
          onComplete={() => {
            setShowImport(false);
            loadContacts();
          }}
        />
      </Modal>

      <Modal
        isOpen={showAddContact}
        onClose={() => setShowAddContact(false)}
        title={selectedContact ? 'Edit Contact' : 'Add Contact'}
      >
        <ContactDetail
          contact={selectedContact}
          tags={tags}
          onSave={() => {
            setShowAddContact(false);
            loadContacts();
          }}
        />
      </Modal>

      <Modal isOpen={showTagManager} onClose={() => setShowTagManager(false)} title="Manage Tags">
        <TagManager
          tags={tags}
          onUpdate={loadTags}
        />
      </Modal>
    </div>
  );
}
