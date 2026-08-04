import { useState, useEffect, useMemo, useRef } from 'react';
import { validatePhone, validateMessage, cleanPhone } from '../utils/validation';

interface CampaignInfo {
  id: number;
  name: string;
  status: string;
  sent: number;
  failed: number;
  total: number;
}

interface Stats {
  totalContacts: number;
  totalCampaigns: number;
  messagesSent: number;
}

// ── SVG Icon components ──

const Icon = {
  Overview: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  Send: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Campaign: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  Users: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  Megaphone: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11l18-5v12L3 13v-2z" /><path d="M11.6 16.8a3 3 0 11-5.8-1.6" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  AlertCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  ExternalLink: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Settings: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  Contacts: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Bot: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="10" rx="2" /><circle cx="12" cy="5" r="2" /><path d="M12 7v4" /><line x1="8" y1="16" x2="8" y2="16" /><line x1="16" y1="16" x2="16" y2="16" />
    </svg>
  ),
  Pause: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
  ),
  Play: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
  ),
  Phone: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
    </svg>
  ),
  Message: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  Trash: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  ),
};

const Spinner = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="p-spin" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2" />
    <path fill="currentColor" opacity="0.8" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

// ── CSS ──

const popupCSS = `
@keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes slideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes scaleIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
@keyframes pulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.4); opacity: 0.6; } }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes glow { 0%,100% { box-shadow: 0 0 4px rgba(74,222,128,0.4); } 50% { box-shadow: 0 0 10px rgba(74,222,128,0.6); } }
@keyframes countUp { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 380px; overflow-x: hidden; }

.p-fadein { animation: fadeIn 0.25s ease-out both; }
.p-slideup { animation: slideUp 0.3s ease-out both; }
.p-scalein { animation: scaleIn 0.2s ease-out both; }
.p-pulse { animation: pulse 2s ease-in-out infinite; }
.p-glow { animation: glow 2s ease-in-out infinite; }
.p-spin { animation: spin 0.8s linear infinite; }
.p-count { animation: countUp 0.35s ease-out both; }
.p-d1 { animation-delay: 0.03s; } .p-d2 { animation-delay: 0.06s; } .p-d3 { animation-delay: 0.09s; }
.p-d4 { animation-delay: 0.12s; } .p-d5 { animation-delay: 0.15s; }

.p-btn { transition: all 0.15s ease; }
.p-btn:hover { transform: translateY(-1px); }
.p-btn:active { transform: translateY(0) scale(0.98); }

.p-card { transition: all 0.2s ease; }
.p-card:hover { transform: translateY(-1px); }

.p-input { transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.p-input:focus { box-shadow: 0 0 0 3px rgba(37,211,102,0.08); }

.p-primary-btn { transition: all 0.2s ease; position: relative; overflow: hidden; }
.p-primary-btn:hover:not(:disabled) { box-shadow: 0 4px 16px rgba(37,211,102,0.3); transform: translateY(-1px); }
.p-primary-btn:active:not(:disabled) { transform: translateY(0) scale(0.98); }
.p-primary-btn:disabled { cursor: not-allowed; }

.p-nav { transition: all 0.15s ease; }
.p-nav:hover { transform: translateY(-1px); }
`;

function injectStyles() {
  if (document.getElementById('popup-css')) return;
  const el = document.createElement('style');
  el.id = 'popup-css';
  el.textContent = popupCSS;
  document.head.appendChild(el);
}

// ── Component ──

export default function Popup() {
  const [whatsappReady, setWhatsappReady] = useState<boolean | null>(null);
  const [activeCampaign, setActiveCampaign] = useState<CampaignInfo | null>(null);
  const [recentCampaigns, setRecentCampaigns] = useState<CampaignInfo[]>([]);
  const [stats, setStats] = useState<Stats>({ totalContacts: 0, totalCampaigns: 0, messagesSent: 0 });
  const [quickPhone, setQuickPhone] = useState('');
  const [quickMessage, setQuickMessage] = useState('');
  const [sendStatus, setSendStatus] = useState<{ type: 'success' | 'error' | 'sending'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'status' | 'send' | 'campaigns'>('status');
  const [mediaFile, setMediaFile] = useState<{ dataUrl: string; type: string; name: string; size: number } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    injectStyles();
    checkWhatsAppStatus();
    loadCampaignData();
    loadStats();
    const interval = setInterval(() => { checkWhatsAppStatus(); loadCampaignData(); loadStats(); }, 5000);
    return () => clearInterval(interval);
  }, []);



  const checkWhatsAppStatus = async () => {
    try {
      const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
      if (tabs.length === 0 || !tabs[0].id) { setWhatsappReady(false); return; }
      try {
        const r = await chrome.tabs.sendMessage(tabs[0].id, { type: 'CHECK_WHATSAPP_READY' });
        setWhatsappReady(r?.payload?.ready ?? false);
      } catch { setWhatsappReady(false); }
    } catch { setWhatsappReady(false); }
  };
  const loadCampaignData = async () => {
    try {
      const r = await chrome.runtime.sendMessage({ type: 'GET_CAMPAIGN_STATUS' });
      setActiveCampaign(r?.payload?.activeCampaign ?? null);
      if (r?.payload?.recentCampaigns) setRecentCampaigns(r.payload.recentCampaigns);
    } catch { setActiveCampaign(null); }
  };
  const loadStats = async () => {
    try {
      const r = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
      if (r?.payload) setStats(r.payload);
    } catch {}
  };
  const handlePause = async () => {
    if (!activeCampaign) return;
    await chrome.runtime.sendMessage({ type: 'PAUSE_CAMPAIGN', payload: { campaignId: activeCampaign.id } });
    loadCampaignData();
  };
  const handleResume = async (id: number) => {
    await chrome.runtime.sendMessage({ type: 'RESUME_CAMPAIGN', payload: { campaignId: id } });
    loadCampaignData();
  };
  const handleDelete = async (id: number) => {
    if (!confirm('Delete this campaign and all its message logs?')) return;
    await chrome.runtime.sendMessage({ type: 'DELETE_CAMPAIGN', payload: { campaignId: id } });
    loadCampaignData();
    loadStats();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 64 * 1024 * 1024) {
      setSendStatus({ type: 'error', text: 'File is too large. Maximum size is 64MB.' });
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

  const getMimeType = (type: string): string => {
    switch (type) {
      case 'image': return 'image/jpeg';
      case 'pdf': return 'application/pdf';
      case 'video': return 'video/mp4';
      default: return 'application/octet-stream';
    }
  };

  const phoneValidation = useMemo(() => {
    if (!quickPhone.trim()) return null;
    return validatePhone(quickPhone.trim());
  }, [quickPhone]);
  const messageValidation = useMemo(() => {
    if (!quickMessage.trim()) return null;
    return validateMessage(quickMessage.trim());
  }, [quickMessage]);
  const canSend = !!(quickPhone.trim() && quickMessage.trim() && phoneValidation?.valid && messageValidation?.valid && sendStatus?.type !== 'sending');

  const handleQuickSend = async () => {
    const pv = validatePhone(quickPhone.trim());
    if (!pv.valid) { setSendStatus({ type: 'error', text: pv.error || 'Invalid phone' }); return; }
    const mv = validateMessage(quickMessage.trim());
    if (!mv.valid) { setSendStatus({ type: 'error', text: mv.error || 'Invalid message' }); return; }
    if (!whatsappReady) { setSendStatus({ type: 'error', text: 'WhatsApp Web is not connected' }); return; }
    setSendStatus({ type: 'sending', text: 'Sending message...' });
    try {
      const r = await chrome.runtime.sendMessage({ type: 'QUICK_SEND', payload: {
        phone: cleanPhone(quickPhone.trim()),
        message: quickMessage.trim(),
        media: mediaFile ? { dataUrl: mediaFile.dataUrl, fileName: mediaFile.name, mimeType: getMimeType(mediaFile.type) } : undefined,
      } });
      if (r?.payload?.success) {
        setSendStatus({ type: 'success', text: 'Message sent successfully!' });
        setQuickPhone(''); setQuickMessage(''); setMediaFile(null);
        setTimeout(() => setSendStatus(null), 3000);
      } else {
        setSendStatus({ type: 'error', text: r?.payload?.error || 'Failed to send' });
      }
    } catch { setSendStatus({ type: 'error', text: 'Send failed. Check WhatsApp Web.' }); }
  };

  const openDashboard = (path = '') => chrome.tabs.create({ url: chrome.runtime.getURL(`src/dashboard/index.html#${path}`) });
  const openWhatsApp = () => chrome.tabs.create({ url: 'https://web.whatsapp.com' });

  const progress = activeCampaign && activeCampaign.total > 0 ? Math.round((activeCampaign.sent / activeCampaign.total) * 100) : 0;

  // ── Styles ──
  const font = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif';

  // ── Color map ──
  const c = {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceHover: '#f1f5f9',
    surfaceBorder: '#e2e8f0',
    divider: '#e2e8f0',
    inputBg: '#ffffff',
    inputBorder: '#e2e8f0',
    text: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#94a3b8',
    textTertiary: '#64748b',
    accent: '#128C7E',
    accentSoft: '#f0fdf4',
    accentBorder: '#bbf7d0',
    accentText: '#128C7E',
    dangerSoft: '#fef2f2',
    dangerBorder: '#fecaca',
    dangerText: '#dc2626',
    campaignText: '#166534',
    campaignSubtext: '#6b7280',
    progressTrack: '#dcfce7',
    warningSoft: '#fffbeb',
    warningText: '#d97706',
    statBlueBg: '#eff6ff',
    statPurpleBg: '#f5f3ff',
    statGreenBg: '#f0fdf4',
    navIconBg: 'rgba(37,211,102,0.08)',
    disabledBg: '#e2e8f0',
    disabledText: '#94a3b8',
    shadow: '0 1px 2px rgba(0,0,0,0.04)',
    shadowLg: '0 4px 12px rgba(0,0,0,0.06)',
    tabBg: '#f1f5f9',
    tabActiveBg: '#ffffff',
    segmentBorder: '#e2e8f0',
    headerBorder: '#e2e8f0',
  };

  const tabData = [
    { id: 'status' as const, label: 'Overview', icon: <Icon.Overview /> },
    { id: 'send' as const, label: 'Quick Send', icon: <Icon.Send /> },
    { id: 'campaigns' as const, label: 'Campaigns', icon: <Icon.Campaign /> },
  ];

  const statItems = [
    { value: stats.totalContacts, label: 'Contacts', color: '#3b82f6' },
    { value: stats.totalCampaigns, label: 'Campaigns', color: '#8b5cf6' },
    { value: stats.messagesSent, label: 'Sent', color: '#25D366' },
  ];

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <Icon.Dashboard />, desc: 'Overview & stats' },
    { label: 'Contacts', path: '/contacts', icon: <Icon.Contacts />, desc: 'Manage contacts' },
    { label: 'Campaigns', path: '/campaigns', icon: <Icon.Campaign />, desc: 'Bulk messaging' },
    { label: 'AI Assistant', path: '/ai', icon: <Icon.Bot />, desc: 'AI messages' },
  ];

  return (
    <div style={{ fontFamily: font, background: c.bg, minHeight: 300 }}>

      {/* ── Header ── */}
      <div className="p-fadein" style={{
        background: c.surface,
        padding: '14px 18px',
        borderBottom: `1px solid ${c.headerBorder}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#25D366">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: c.text, letterSpacing: '-0.02em' }}>WhatsApp CRM</div>
              <div style={{ fontSize: 10, color: c.textMuted, fontWeight: 500 }}>AI Sales System</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Status indicator */}
            <div
              onClick={!whatsappReady ? openWhatsApp : undefined}
              style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: !whatsappReady ? 'pointer' : 'default' }}
            >
              <div className={whatsappReady ? 'p-glow' : whatsappReady === null ? 'p-pulse' : ''} style={{
                width: 7, height: 7, borderRadius: '50%',
                background: whatsappReady === null ? '#fbbf24' : whatsappReady ? '#4ade80' : '#f87171',
              }} />
              <span style={{ fontSize: 10, color: whatsappReady ? '#4ade80' : whatsappReady === null ? c.textMuted : '#f87171', fontWeight: 600 }}>
                {whatsappReady === null ? 'Checking' : whatsappReady ? 'Online' : 'Offline'}
              </span>
            </div>
            {/* Settings */}
            <button
              className="p-btn"
              onClick={() => openDashboard('/settings')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 32, height: 32, borderRadius: 8,
                background: 'none', border: `1px solid ${c.surfaceBorder}`,
                color: c.textMuted, cursor: 'pointer',
              }}
            >
              <Icon.Settings />
            </button>
          </div>
        </div>
      </div>

      {/* ── Segment Tabs ── */}
      <div style={{ padding: '10px 16px 0' }}>
        <div style={{
          display: 'flex', gap: 4, padding: 3,
          background: c.tabBg, borderRadius: 10,
          border: `1px solid ${c.segmentBorder}`,
        }}>
          {tabData.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                padding: '8px 4px', fontSize: 11, fontWeight: activeTab === t.id ? 600 : 500,
                color: activeTab === t.id ? c.accentText : c.textMuted,
                background: activeTab === t.id ? c.tabActiveBg : 'transparent',
                border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: font,
                boxShadow: activeTab === t.id ? c.shadow : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ padding: 16 }}>

        {/* ====== OVERVIEW ====== */}
        {activeTab === 'status' && (
          <div className="p-slideup">
            {/* Stat row */}
            <div className="p-fadein" style={{
              display: 'flex', alignItems: 'center',
              background: c.surface, borderRadius: 12, border: `1px solid ${c.surfaceBorder}`,
              padding: '14px 0', marginBottom: 12,
              boxShadow: c.shadow,
            }}>
              {statItems.map((item, i) => (
                <div key={item.label} style={{
                  flex: 1, textAlign: 'center',
                  borderRight: i < statItems.length - 1 ? `1px solid ${c.divider}` : 'none',
                }}>
                  <div className={`p-count p-d${i + 1}`} style={{ fontSize: 22, fontWeight: 700, color: c.text, lineHeight: 1 }}>
                    {item.value}
                  </div>
                  <div style={{ fontSize: 9, color: c.textMuted, marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Active campaign banner */}
            {activeCampaign && (
              <div className="p-slideup p-d2" style={{
                background: c.surface, borderRadius: 12,
                border: `1px solid ${c.surfaceBorder}`,
                borderLeft: `3px solid #25D366`,
                padding: '12px 14px', marginBottom: 12,
                boxShadow: c.shadow,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} className="p-pulse" />
                    <span style={{ fontSize: 10, fontWeight: 700, color: c.campaignText, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active</span>
                  </div>
                  <button className="p-btn" onClick={handlePause} style={{
                    display: 'flex', alignItems: 'center', gap: 4, padding: '3px 10px',
                    background: c.dangerSoft, border: `1px solid ${c.dangerBorder}`, borderRadius: 6,
                    color: c.dangerText, fontSize: 10, fontWeight: 600, cursor: 'pointer', fontFamily: font,
                  }}>
                    <Icon.Pause /> Pause
                  </button>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: c.text, marginBottom: 4 }}>{activeCampaign.name}</div>
                <div style={{ display: 'flex', gap: 12, fontSize: 10, color: c.campaignSubtext, marginBottom: 8 }}>
                  <span>{activeCampaign.sent} sent</span>
                  {activeCampaign.failed > 0 && <span style={{ color: c.dangerText }}>{activeCampaign.failed} failed</span>}
                  <span>{activeCampaign.total} total</span>
                </div>
                <div style={{ width: '100%', height: 4, background: c.progressTrack, borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #22c55e, #4ade80)', borderRadius: 2, transition: 'width 0.5s ease' }} />
                </div>
                <div style={{ fontSize: 9, color: c.campaignText, marginTop: 4, textAlign: 'right', fontWeight: 600 }}>{progress}%</div>
              </div>
            )}

            {!activeCampaign && (
              <div className="p-slideup p-d2" style={{
                background: c.surface, borderRadius: 12, border: `1px dashed ${c.surfaceBorder}`,
                padding: '16px 12px', textAlign: 'center', marginBottom: 12,
              }}>
                <div style={{ color: c.textMuted, fontSize: 12, marginBottom: 10 }}>No active campaign</div>
                <button className="p-btn" onClick={() => openDashboard('/campaigns')} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '7px 18px',
                  background: 'linear-gradient(135deg, #25D366, #128C7E)',
                  border: 'none', borderRadius: 8,
                  color: '#ffffff', fontSize: 11, fontWeight: 700,
                  cursor: 'pointer', fontFamily: font,
                  boxShadow: '0 2px 6px rgba(37,211,102,0.35)',
                }}>
                  <Icon.Play /> Start Campaign
                </button>
              </div>
            )}

            {/* WhatsApp alert */}
            {whatsappReady === false && (
              <div className="p-fadein" style={{
                background: c.dangerSoft, borderRadius: 10, border: `1px solid ${c.dangerBorder}`,
                padding: '8px 12px', marginBottom: 12,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: c.dangerText, fontSize: 11 }}>
                  <Icon.AlertCircle />
                  <span style={{ fontWeight: 500 }}>WhatsApp not connected</span>
                </div>
                <button className="p-btn" onClick={openWhatsApp} style={{
                  padding: '4px 10px', background: c.surface, border: `1px solid ${c.dangerBorder}`,
                  borderRadius: 6, fontSize: 10, fontWeight: 600, color: c.dangerText, cursor: 'pointer', fontFamily: font,
                }}>Open</button>
              </div>
            )}

            {/* Navigation grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {navItems.map((nav, i) => (
                <button key={nav.path} className={`p-nav p-slideup p-d${i + 2}`} onClick={() => openDashboard(nav.path)} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '12px',
                  background: c.surface, border: `1px solid ${c.surfaceBorder}`, borderRadius: 12,
                  cursor: 'pointer', textAlign: 'left', fontFamily: font,
                  boxShadow: c.shadow,
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: c.navIconBg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#25D366', flexShrink: 0,
                  }}>
                    {nav.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: c.text }}>{nav.label}</div>
                    <div style={{ fontSize: 9, color: c.textMuted, marginTop: 1 }}>{nav.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ====== QUICK SEND ====== */}
        {activeTab === 'send' && (
          <div className="p-slideup">
            {/* Alert */}
            {sendStatus && (
              <div className="p-fadein" style={{
                padding: '10px 14px', borderRadius: 10, marginBottom: 12,
                display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 500,
                ...(sendStatus.type === 'success' ? { background: c.accentSoft, border: `1px solid ${c.accentBorder}`, color: c.campaignText } :
                    sendStatus.type === 'error' ? { background: c.dangerSoft, border: `1px solid ${c.dangerBorder}`, color: c.dangerText } :
                    { background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }),
              }}>
                {sendStatus.type === 'sending' && <Spinner />}
                {sendStatus.type === 'success' && <span style={{ fontSize: 13 }}>&#10003;</span>}
                {sendStatus.type === 'error' && <Icon.AlertCircle />}
                {sendStatus.text}
              </div>
            )}

            {/* Phone field */}
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: c.textSecondary, marginBottom: 6 }}>
                <Icon.Phone /> Phone Number
              </label>
              <input
                className="p-input"
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 13, fontFamily: font,
                  border: `1.5px solid ${phoneValidation && !phoneValidation.valid ? c.dangerText : c.inputBorder}`,
                  borderRadius: 10, outline: 'none', background: c.inputBg,
                  color: c.text,
                }}
                type="text"
                placeholder="+923001234567"
                value={quickPhone}
                onChange={(e) => setQuickPhone(e.target.value)}
              />
              {phoneValidation && !phoneValidation.valid && (
                <div className="p-fadein" style={{ fontSize: 10, color: c.dangerText, marginTop: 4, paddingLeft: 2 }}>{phoneValidation.error}</div>
              )}
            </div>

            {/* Message field */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: c.textSecondary }}>
                  <Icon.Message /> Message
                </label>
                <span style={{ fontSize: 9, color: quickMessage.length > 4000 ? c.dangerText : c.textMuted, fontWeight: 500 }}>
                  {quickMessage.length}/4096
                </span>
              </div>
              <textarea
                className="p-input"
                style={{
                  width: '100%', padding: '10px 14px', fontSize: 13, fontFamily: font,
                  border: `1.5px solid ${messageValidation && !messageValidation.valid ? c.dangerText : c.inputBorder}`,
                  borderRadius: 10, outline: 'none', background: c.inputBg, resize: 'none',
                  color: c.text, lineHeight: 1.5,
                }}
                rows={3}
                placeholder="Type your message here..."
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
              />
              {messageValidation && !messageValidation.valid && (
                <div className="p-fadein" style={{ fontSize: 10, color: c.dangerText, marginTop: 4, paddingLeft: 2 }}>{messageValidation.error}</div>
              )}
            </div>

            {/* Media Attachment */}
            <div style={{ marginBottom: 14 }}>
              <input ref={imageInputRef} type="file" accept=".jpg,.jpeg,.png,.gif" style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, 'image')} />
              <input ref={pdfInputRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, 'pdf')} />
              <input ref={videoInputRef} type="file" accept=".mp4,.3gp,.mov" style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, 'video')} />

              {!mediaFile ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 600, color: c.textMuted, marginRight: 2 }}>Attach:</span>
                  {[
                    { label: 'Image', ref: imageInputRef, icon: (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                      </svg>
                    )},
                    { label: 'PDF', ref: pdfInputRef, icon: (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    )},
                    { label: 'Video', ref: videoInputRef, icon: (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" />
                      </svg>
                    )},
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="p-btn"
                      onClick={() => item.ref.current?.click()}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px',
                        background: c.surface, border: `1px solid ${c.inputBorder}`, borderRadius: 8,
                        fontSize: 10, fontWeight: 500, color: c.textSecondary, cursor: 'pointer', fontFamily: font,
                      }}
                    >
                      {item.icon} {item.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-fadein" style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
                  background: c.surface, border: `1px solid ${c.surfaceBorder}`, borderRadius: 10,
                }}>
                  {mediaFile.type === 'image' ? (
                    <img src={mediaFile.dataUrl} alt="" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
                  ) : mediaFile.type === 'pdf' ? (
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: c.dangerSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" />
                      </svg>
                    </div>
                  ) : (
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" />
                      </svg>
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 500, color: c.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{mediaFile.name}</div>
                    <div style={{ fontSize: 9, color: c.textMuted }}>{formatFileSize(mediaFile.size)}</div>
                  </div>
                  {mediaFile.size > 16 * 1024 * 1024 && (
                    <span style={{ fontSize: 9, color: c.warningText, fontWeight: 500, flexShrink: 0 }}>Large</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setMediaFile(null)}
                    style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: c.textMuted, flexShrink: 0 }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Send button */}
            <button
              className="p-primary-btn"
              disabled={!canSend}
              onClick={handleQuickSend}
              style={{
                width: '100%', padding: '12px 16px',
                background: canSend ? 'linear-gradient(135deg, #25D366, #128C7E)' : c.disabledBg,
                color: canSend ? '#fff' : c.disabledText, border: 'none', borderRadius: 10,
                fontSize: 13, fontWeight: 600, cursor: canSend ? 'pointer' : 'not-allowed',
                fontFamily: font, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: canSend ? '0 2px 8px rgba(37,211,102,0.2)' : 'none',
              }}
            >
              {sendStatus?.type === 'sending' ? (
                <><Spinner size={16} /> Sending...</>
              ) : (
                <><Icon.Send /> Send Message</>
              )}
            </button>

            {!whatsappReady && (
              <div className="p-fadein" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                fontSize: 10, color: c.dangerText, marginTop: 8,
              }}>
                <Icon.AlertCircle />
                WhatsApp Web must be open and connected
              </div>
            )}
          </div>
        )}

        {/* ====== CAMPAIGNS ====== */}
        {activeTab === 'campaigns' && (
          <div className="p-slideup">
            {activeCampaign && (
              <div className="p-scalein" style={{
                background: c.surface, borderRadius: 12,
                border: `1px solid ${c.surfaceBorder}`,
                borderLeft: '3px solid #25D366',
                padding: '12px 14px', marginBottom: 10,
                boxShadow: c.shadow,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: c.text }}>{activeCampaign.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
                      <div className="p-pulse" style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e' }} />
                      <span style={{ fontSize: 10, color: c.campaignText, fontWeight: 600 }}>Running</span>
                    </div>
                  </div>
                  <button className="p-btn" onClick={handlePause} style={{
                    display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px',
                    background: c.dangerSoft, border: `1px solid ${c.dangerBorder}`, borderRadius: 6,
                    color: c.dangerText, fontSize: 10, fontWeight: 600, cursor: 'pointer', fontFamily: font,
                  }}><Icon.Pause /> Pause</button>
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 10, color: c.campaignSubtext, margin: '8px 0' }}>
                  <span><strong style={{ color: c.campaignText }}>{activeCampaign.sent}</strong> sent</span>
                  {activeCampaign.failed > 0 && <span><strong style={{ color: c.dangerText }}>{activeCampaign.failed}</strong> failed</span>}
                  <span><strong style={{ color: c.text }}>{activeCampaign.total}</strong> total</span>
                </div>
                <div style={{ width: '100%', height: 4, background: c.progressTrack, borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #22c55e, #4ade80)', borderRadius: 2, transition: 'width 0.5s ease' }} />
                </div>
                <div style={{ fontSize: 9, color: c.campaignText, marginTop: 4, textAlign: 'right', fontWeight: 600 }}>{progress}%</div>
              </div>
            )}

            {recentCampaigns.filter(camp => camp.id !== activeCampaign?.id).map((camp, i) => (
              <div key={camp.id} className={`p-card p-slideup p-d${i + 1}`} style={{
                background: c.surface, borderRadius: 12, border: `1px solid ${c.surfaceBorder}`,
                padding: 12, marginBottom: 8, boxShadow: c.shadow,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: c.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{camp.name}</div>
                    <div style={{ fontSize: 10, color: c.textMuted, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{
                        display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
                        background: camp.status === 'paused' ? '#f59e0b' : camp.status === 'completed' ? '#22c55e' : c.textMuted,
                      }} />
                      {camp.status} &middot; {camp.sent}/{camp.total}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    {camp.status === 'paused' && (
                      <button className="p-btn" onClick={() => handleResume(camp.id)} style={{
                        display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px',
                        background: c.accentSoft, border: `1px solid ${c.accentBorder}`, borderRadius: 6,
                        color: c.campaignText, fontSize: 10, fontWeight: 600, cursor: 'pointer', fontFamily: font,
                      }}><Icon.Play /> Resume</button>
                    )}
                    {camp.status !== 'running' && (
                      <button className="p-btn" onClick={() => handleDelete(camp.id)} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: 28, height: 28, padding: 0,
                        background: c.dangerSoft, border: `1px solid ${c.dangerBorder}`, borderRadius: 6,
                        color: c.dangerText, cursor: 'pointer',
                      }}><Icon.Trash /></button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {!activeCampaign && recentCampaigns.length === 0 && (
              <div className="p-scalein" style={{
                background: c.surface, borderRadius: 12, border: `1px dashed ${c.surfaceBorder}`,
                padding: '28px 16px', textAlign: 'center', marginBottom: 10,
              }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: c.accentSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: c.accentText }}>
                  <Icon.Campaign />
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: c.textSecondary }}>No campaigns yet</div>
                <div style={{ fontSize: 10, color: c.textMuted, marginTop: 3 }}>Create your first campaign to start</div>
              </div>
            )}

            <button
              className="p-primary-btn"
              onClick={() => openDashboard('/campaigns')}
              style={{
                width: '100%', padding: '11px 16px',
                background: 'linear-gradient(135deg, #25D366, #128C7E)', color: '#fff',
                border: 'none', borderRadius: 10, fontSize: 12, fontWeight: 600,
                cursor: 'pointer', fontFamily: font, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                boxShadow: '0 2px 8px rgba(37,211,102,0.2)',
              }}
            >
              Manage Campaigns <Icon.ExternalLink />
            </button>
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="p-fadein p-d5" style={{
        padding: '6px 18px', borderTop: `1px solid ${c.divider}`,
        textAlign: 'center',
      }}>
        <span style={{ fontSize: 9, color: c.textMuted, fontWeight: 500, letterSpacing: '0.3px' }}>WhatsApp CRM v1.0.0</span>
      </div>
    </div>
  );
}
