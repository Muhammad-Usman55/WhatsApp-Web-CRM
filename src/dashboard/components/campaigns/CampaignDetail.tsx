import { useState, useEffect } from 'react';
import { Badge } from '../ui/Badge';
import { Card, CardContent } from '../ui/Card';
import { Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { db } from '../../../db/database';
import type { Campaign, CampaignMessage } from '../../../types/campaign';
import type { Contact } from '../../../types/contact';

interface CampaignDetailProps {
  campaign: Campaign;
}

interface MessageLog extends CampaignMessage {
  contactName?: string;
  contactPhone?: string;
}

export function CampaignDetail({ campaign }: CampaignDetailProps) {
  const [messages, setMessages] = useState<MessageLog[]>([]);

  useEffect(() => {
    async function load() {
      const msgs = await db.campaignMessages
        .where('campaignId')
        .equals(campaign.id!)
        .toArray();

      const contactIds = [...new Set(msgs.map((m) => m.contactId))];
      const contacts = await db.contacts.bulkGet(contactIds);
      const contactMap = new Map<number, Contact>();
      contacts.forEach((c) => {
        if (c) contactMap.set(c.id!, c);
      });

      const logs: MessageLog[] = msgs.map((m) => {
        const contact = contactMap.get(m.contactId);
        return {
          ...m,
          contactName: contact?.name,
          contactPhone: contact?.phone,
        };
      });

      logs.sort((a, b) => {
        if (a.sentAt && b.sentAt) return b.sentAt.getTime() - a.sentAt.getTime();
        return 0;
      });

      setMessages(logs);
    }
    load();
  }, [campaign.id]);

  const statusIcon = {
    pending: <Clock className="w-4 h-4 text-gray-400 dark:text-gray-500" />,
    sent: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    failed: <XCircle className="w-4 h-4 text-red-500" />,
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="text-center py-3">
            <p className="text-2xl font-bold text-green-600">{campaign.progress.sent}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sent</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center py-3">
            <p className="text-2xl font-bold text-red-500">{campaign.progress.failed}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Failed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center py-3">
            <p className="text-2xl font-bold text-gray-600 dark:text-gray-400">
              {campaign.progress.total - campaign.progress.sent - campaign.progress.failed}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Pending</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Message Variations</h4>
        <div className="space-y-2">
          {campaign.messages.map((v, i) => (
            <div key={v.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
              <span className="text-xs text-gray-400 dark:text-gray-500">Variation {i + 1}</span>
              <p className="mt-1 whitespace-pre-wrap">{v.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Message Log ({messages.length})
        </h4>
        <div className="max-h-64 overflow-y-auto space-y-1">
          {messages.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-2">No messages logged yet.</p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="flex items-start gap-2 py-2 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 text-sm">
                {statusIcon[msg.status]}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{msg.contactName || 'Unknown'}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{msg.contactPhone}</span>
                  </div>
                  {msg.message && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{msg.message}</p>
                  )}
                  {msg.error && (
                    <p className="text-xs text-red-500 mt-0.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {msg.error}
                    </p>
                  )}
                </div>
                {msg.sentAt && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                    {new Date(msg.sentAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="text-xs text-gray-400 dark:text-gray-500 space-y-1">
        <p>Delay: {campaign.settings.minDelay}-{campaign.settings.maxDelay}s | Max/day: {campaign.settings.maxPerDay}</p>
        <p>Warm-up: {campaign.settings.warmUpMode ? `On (${campaign.settings.warmUpDays} days)` : 'Off'}</p>
        {campaign.startedAt && <p>Started: {new Date(campaign.startedAt).toLocaleString()}</p>}
        {campaign.completedAt && <p>Completed: {new Date(campaign.completedAt).toLocaleString()}</p>}
      </div>
    </div>
  );
}
