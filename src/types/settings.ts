export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite (fastest)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (best quality)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
] as const;

export type GeminiModelId = (typeof GEMINI_MODELS)[number]['id'];

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: GeminiModelId;
  defaultMinDelay: number;
  defaultMaxDelay: number;
  defaultMaxPerDay: number;
  defaultWarmUpMode: boolean;
  defaultWarmUpDays: number;
  theme: ThemeMode;
}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  defaultMinDelay: 30,
  defaultMaxDelay: 90,
  defaultMaxPerDay: 100,
  defaultWarmUpMode: true,
  defaultWarmUpDays: 5,
  theme: 'system',
};
