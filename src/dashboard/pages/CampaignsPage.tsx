import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Plus, Play, Pause, Eye, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type { Campaign } from '../../types/campaign';
import { CampaignCreator } from '../components/campaigns/CampaignCreator';
import { CampaignDetail } from '../components/campaigns/CampaignDetail';

const statusColors: Record<string, string> = {
  draft: '#6b7280',
  running: '#22c55e',
  paused: '#f59e0b',
  completed: '#3b82f6',
  failed: '#ef4444',
};

export function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [showCreator, setShowCreator] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  const load = useCallback(async () => {
    const all = await db.campaigns.orderBy('createdAt').reverse().toArray();
    setCampaigns(all);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStart = async (id: number) => {
    await chrome.runtime.sendMessage({ type: 'START_CAMPAIGN', payload: { campaignId: id } });
    load();
  };

  const handlePause = async (id: number) => {
    await chrome.runtime.sendMessage({ type: 'PAUSE_CAMPAIGN', payload: { campaignId: id } });
    load();
  };

  const handleResume = async (id: number) => {
    await chrome.runtime.sendMessage({ type: 'RESUME_CAMPAIGN', payload: { campaignId: id } });
    load();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this campaign and all its message logs?')) {
      await db.campaignMessages.where('campaignId').equals(id).delete();
      await db.campaigns.delete(id);
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{campaigns.length} Campaigns</h1>
        <Button size="sm" onClick={() => setShowCreator(true)}>
          <Plus className="w-4 h-4" /> New Campaign
        </Button>
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">No campaigns yet. Create your first campaign to start sending messages.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <Card key={c.id}>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{c.name}</h3>
                      <Badge color={statusColors[c.status]}>{c.status}</Badge>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {c.progress.sent} / {c.progress.total} sent
                      {c.progress.failed > 0 && (
                        <span className="text-red-500 ml-2">({c.progress.failed} failed)</span>
                      )}
                    </p>
                    {c.progress.total > 0 && (
                      <div className="mt-2 w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-whatsapp-green h-2 rounded-full transition-all"
                          style={{ width: `${Math.round((c.progress.sent / c.progress.total) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-4">
                    {c.status === 'draft' && (
                      <Button variant="ghost" size="sm" onClick={() => handleStart(c.id!)}>
                        <Play className="w-4 h-4" />
                      </Button>
                    )}
                    {c.status === 'running' && (
                      <Button variant="ghost" size="sm" onClick={() => handlePause(c.id!)}>
                        <Pause className="w-4 h-4" />
                      </Button>
                    )}
                    {c.status === 'paused' && (
                      <Button variant="ghost" size="sm" onClick={() => handleResume(c.id!)}>
                        <Play className="w-4 h-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => setSelectedCampaign(c)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    {c.status !== 'running' && (
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(c.id!)}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showCreator} onClose={() => setShowCreator(false)} title="Create Campaign" size="lg">
        <CampaignCreator
          onCreated={() => {
            setShowCreator(false);
            load();
          }}
        />
      </Modal>

      <Modal
        isOpen={!!selectedCampaign}
        onClose={() => setSelectedCampaign(null)}
        title={selectedCampaign?.name || 'Campaign Details'}
        size="lg"
      >
        {selectedCampaign && <CampaignDetail campaign={selectedCampaign} />}
      </Modal>
    </div>
  );
}
