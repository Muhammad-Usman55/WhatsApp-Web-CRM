const CAMPAIGN_ALARM = 'campaign-process';

export function startCampaignAlarm(): void {
  chrome.alarms.create(CAMPAIGN_ALARM, {
    delayInMinutes: 0.1, // ~6 seconds first trigger
    periodInMinutes: 0.5, // every 30 seconds check
  });
}

export function stopCampaignAlarm(): void {
  chrome.alarms.clear(CAMPAIGN_ALARM);
}

export function isCampaignAlarm(name: string): boolean {
  return name === CAMPAIGN_ALARM;
}
