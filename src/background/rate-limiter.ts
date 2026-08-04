import { WARM_UP_SCHEDULE } from '../utils/constants';

const STORAGE_KEY = 'wa_crm_rate_limit';

interface RateLimitState {
  date: string; // YYYY-MM-DD
  messagesSent: number;
  warmUpDay: number; // how many days since warm-up started
}

function todayKey(): string {
  return new Date().toISOString().split('T')[0];
}

async function getState(): Promise<RateLimitState> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const state = result[STORAGE_KEY] as RateLimitState | undefined;
  const today = todayKey();

  if (!state || state.date !== today) {
    const prevDay = state?.warmUpDay ?? 0;
    const newState: RateLimitState = {
      date: today,
      messagesSent: 0,
      warmUpDay: state ? prevDay + 1 : 0,
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: newState });
    return newState;
  }

  return state;
}

async function saveState(state: RateLimitState): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

export async function canSendMessage(
  maxPerDay: number,
  warmUpMode: boolean,
  warmUpDays: number
): Promise<boolean> {
  const state = await getState();

  let effectiveMax = maxPerDay;
  if (warmUpMode && state.warmUpDay < warmUpDays) {
    const scheduleIndex = Math.min(state.warmUpDay, WARM_UP_SCHEDULE.length - 1);
    const warmUpLimit = WARM_UP_SCHEDULE[scheduleIndex];
    effectiveMax = Math.min(warmUpLimit, maxPerDay);
  }

  return state.messagesSent < effectiveMax;
}

export async function recordMessageSent(): Promise<void> {
  const state = await getState();
  state.messagesSent++;
  await saveState(state);
}
