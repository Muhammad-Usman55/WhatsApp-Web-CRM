export interface MediaPayload {
  dataUrl: string;
  fileName: string;
  mimeType: string;
}

export type ChromeMessage =
  | { type: 'SEND_MESSAGE'; payload: { phone: string; message: string; media?: MediaPayload } }
  | { type: 'SEND_MESSAGE_RESULT'; payload: { success: boolean; error?: string } }
  | { type: 'START_CAMPAIGN'; payload: { campaignId: number } }
  | { type: 'PAUSE_CAMPAIGN'; payload: { campaignId: number } }
  | { type: 'RESUME_CAMPAIGN'; payload: { campaignId: number } }
  | { type: 'CHECK_WHATSAPP_READY' }
  | { type: 'WHATSAPP_STATUS'; payload: { ready: boolean } }
  | { type: 'DELETE_CAMPAIGN'; payload: { campaignId: number } }
  | { type: 'GET_CAMPAIGN_STATUS' }
  | { type: 'CAMPAIGN_STATUS_RESPONSE'; payload: { activeCampaign: { id: number; name: string; sent: number; total: number } | null } };
