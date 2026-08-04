import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Save, Shield, Key, AlertCircle } from 'lucide-react';
import type { AppSettings } from '../../types/settings';
import { DEFAULT_SETTINGS, GEMINI_MODELS } from '../../types/settings';
import type { GeminiModelId } from '../../types/settings';
import { validateApiKey, validateCampaignSettings } from '../../utils/validation';

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    chrome.storage.local.get('app_settings', (result) => {
      if (result.app_settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...result.app_settings });
      }
    });
  }, []);

  const handleSave = () => {
    const newErrors: string[] = [];

    // Validate delays and limits
    const settingsCheck = validateCampaignSettings({
      minDelay: settings.defaultMinDelay,
      maxDelay: settings.defaultMaxDelay,
      maxPerDay: settings.defaultMaxPerDay,
    });
    if (!settingsCheck.valid) newErrors.push(...settingsCheck.errors);

    if (settings.defaultWarmUpMode && (settings.defaultWarmUpDays < 1 || settings.defaultWarmUpDays > 14)) {
      newErrors.push('Warm-up days must be between 1 and 14.');
    }

    if (newErrors.length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors([]);
    chrome.storage.local.set({ app_settings: settings }, () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  // Show a warning if API key looks invalid (but don't block saving)
  const apiKeyHint = settings.geminiApiKey.trim()
    ? validateApiKey(settings.geminiApiKey).valid
      ? ''
      : validateApiKey(settings.geminiApiKey).error || ''
    : '';

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">AI Configuration</h3>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Input
              label="Google Gemini API Key"
              type="password"
              placeholder="Enter your Gemini API key..."
              value={settings.geminiApiKey}
              onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
            />
            {apiKeyHint && (
              <p className="text-xs text-amber-600 mt-1">{apiKeyHint}</p>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Get your API key from{' '}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-whatsapp-green hover:underline"
            >
              Google AI Studio
            </a>
          </p>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              AI Model
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none"
              value={settings.geminiModel}
              onChange={(e) => setSettings({ ...settings, geminiModel: e.target.value as GeminiModelId })}
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Flash Lite has the most generous free tier quota. Switch models if you hit rate limits.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Account Protection Defaults</h3>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input
                label="Min Delay (seconds)"
                type="number"
                min={10}
                max={300}
                value={settings.defaultMinDelay}
                onChange={(e) => setSettings({ ...settings, defaultMinDelay: Number(e.target.value) })}
              />
              {settings.defaultMinDelay < 10 && (
                <p className="text-xs text-red-500 mt-1">Minimum 10 seconds to protect your account.</p>
              )}
            </div>
            <div>
              <Input
                label="Max Delay (seconds)"
                type="number"
                min={10}
                max={600}
                value={settings.defaultMaxDelay}
                onChange={(e) => setSettings({ ...settings, defaultMaxDelay: Number(e.target.value) })}
              />
              {settings.defaultMaxDelay < settings.defaultMinDelay && (
                <p className="text-xs text-red-500 mt-1">Must be &gt;= min delay.</p>
              )}
            </div>
          </div>
          <div>
            <Input
              label="Max Messages Per Day"
              type="number"
              min={1}
              max={500}
              value={settings.defaultMaxPerDay}
              onChange={(e) => setSettings({ ...settings, defaultMaxPerDay: Number(e.target.value) })}
            />
            {settings.defaultMaxPerDay > 500 && (
              <p className="text-xs text-red-500 mt-1">Exceeding 500/day risks account suspension.</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="warmup"
              checked={settings.defaultWarmUpMode}
              onChange={(e) => setSettings({ ...settings, defaultWarmUpMode: e.target.checked })}
              className="w-4 h-4 text-whatsapp-green rounded border-gray-300"
            />
            <label htmlFor="warmup" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Enable Warm-up Mode
            </label>
          </div>
          {settings.defaultWarmUpMode && (
            <Input
              label="Warm-up Days"
              type="number"
              min={1}
              max={14}
              value={settings.defaultWarmUpDays}
              onChange={(e) => setSettings({ ...settings, defaultWarmUpDays: Number(e.target.value) })}
            />
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Warm-up mode gradually increases daily limits: Day 1 = 20 messages, Day 2 = 40, etc.
            This helps protect your WhatsApp account from being flagged.
          </p>
        </CardContent>
      </Card>



      {errors.length > 0 && (
        <div className="space-y-1">
          {errors.map((err, i) => (
            <div key={i} className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {err}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button onClick={handleSave}>
          <Save className="w-4 h-4" />
          Save Settings
        </Button>
        {saved && <span className="text-sm text-green-600 dark:text-green-400 font-medium">Settings saved!</span>}
      </div>
    </div>
  );
}
