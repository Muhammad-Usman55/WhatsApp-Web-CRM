import { GoogleGenerativeAI } from '@google/generative-ai';
import type { GeminiModelId } from '../types/settings';

let genAI: GoogleGenerativeAI | null = null;
let cachedApiKey: string | null = null;

function getClient(apiKey: string): GoogleGenerativeAI {
  if (!genAI || cachedApiKey !== apiKey) {
    genAI = new GoogleGenerativeAI(apiKey);
    cachedApiKey = apiKey;
  }
  return genAI;
}

export type MessageType =
  | 'cold_outreach'
  | 'follow_up'
  | 'offer'
  | 'appointment_confirmation'
  | 'event_invitation'
  | 'feedback_request'
  | 'thank_you'
  | 'custom';

const PROMPTS: Record<MessageType, string> = {
  cold_outreach:
    'Write a friendly, professional WhatsApp cold outreach message for a small business. Keep it short (2-3 sentences), personal, and include a clear call to action.',
  follow_up:
    'Write a polite WhatsApp follow-up message. Reference a previous conversation, be brief (2-3 sentences), and gently ask for a response.',
  offer:
    'Write a WhatsApp message presenting a special offer or discount. Make it exciting but not spammy. Keep it to 2-3 sentences with urgency.',
  appointment_confirmation:
    'Write a brief WhatsApp message to confirm an appointment. Include a request to confirm attendance. Keep it professional and concise.',
  event_invitation:
    'Write a WhatsApp invitation message for an event. Make it engaging, include key details placeholder, and a clear RSVP request.',
  feedback_request:
    'Write a short WhatsApp message asking for feedback on a product or service. Be grateful and make it easy to respond.',
  thank_you:
    'Write a brief thank you WhatsApp message to a customer. Be warm and genuine. Mention looking forward to future interactions.',
  custom: '',
};

// Fallback model order when quota is hit
const FALLBACK_MODELS: GeminiModelId[] = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err);
  return msg.includes('429') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('RESOURCE_EXHAUSTED');
}

async function tryGenerate(
  client: GoogleGenerativeAI,
  modelId: string,
  prompt: string
): Promise<string> {
  const model = client.getGenerativeModel({ model: modelId });
  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

export async function generateMessage(
  apiKey: string,
  type: MessageType,
  context: string,
  modelId: GeminiModelId = 'gemini-2.5-flash'
): Promise<string> {
  const client = getClient(apiKey);

  const systemPrompt = PROMPTS[type] || '';
  const prompt = `${systemPrompt}\n\nBusiness context: ${context}\n\nIMPORTANT: Output ONLY the message text, nothing else. Do not include any labels, headers, or explanations. Use personalization tokens like {{name}}, {{company}} where appropriate.`;

  // Try the selected model first
  try {
    return await tryGenerate(client, modelId, prompt);
  } catch (err) {
    if (!isQuotaError(err)) throw err;

    // Quota error - try fallback models
    const fallbacks = FALLBACK_MODELS.filter((m) => m !== modelId);
    for (const fallbackModel of fallbacks) {
      try {
        await sleep(1000); // brief pause before retrying
        const result = await tryGenerate(client, fallbackModel, prompt);
        // Return result with a note about which model was used
        return result;
      } catch (fallbackErr) {
        if (!isQuotaError(fallbackErr)) throw fallbackErr;
        // Continue to the next fallback
      }
    }

    // All models exhausted
    throw new Error(
      'API quota exceeded on all available models. Your free tier daily limit has been reached. ' +
      'Options:\n' +
      '1. Wait until your quota resets (usually within 1 minute or at the start of a new day)\n' +
      '2. Upgrade to a paid plan at https://ai.google.dev/pricing\n' +
      '3. Create a new API key from a different Google Cloud project'
    );
  }
}
