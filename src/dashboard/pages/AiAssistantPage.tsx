import { useState, useEffect } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Bot, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { generateMessage, type MessageType } from '../../services/gemini';
import type { GeminiModelId } from '../../types/settings';

const MESSAGE_TYPES: { value: MessageType; label: string; description: string }[] = [
  { value: 'cold_outreach', label: 'Cold Outreach', description: 'First contact with a new lead' },
  { value: 'follow_up', label: 'Follow Up', description: 'Follow up on a previous conversation' },
  { value: 'offer', label: 'Special Offer', description: 'Present a deal or discount' },
  { value: 'appointment_confirmation', label: 'Appointment', description: 'Confirm an appointment' },
  { value: 'event_invitation', label: 'Event Invite', description: 'Invite to an event' },
  { value: 'feedback_request', label: 'Feedback', description: 'Ask for feedback' },
  { value: 'thank_you', label: 'Thank You', description: 'Thank a customer' },
  { value: 'custom', label: 'Custom', description: 'Write your own prompt' },
];

export function AiAssistantPage() {
  const [selectedType, setSelectedType] = useState<MessageType>('cold_outreach');
  const [context, setContext] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [modelId, setModelId] = useState<GeminiModelId>('gemini-2.5-flash');

  useEffect(() => {
    chrome.storage.local.get('app_settings', (r) => {
      const stored = r.app_settings as Record<string, unknown> | undefined;
      if (stored?.geminiApiKey) {
        setApiKey(stored.geminiApiKey as string);
      }
      if (stored?.geminiModel) {
        setModelId(stored.geminiModel as GeminiModelId);
      }
    });
  }, []);

  const handleGenerate = async () => {
    if (!apiKey) {
      setError('Please add your Gemini API key in Settings first.');
      return;
    }
    if (!context.trim()) {
      setError('Please provide some business context.');
      return;
    }

    setLoading(true);
    setError('');
    setResult('');

    try {
      const msg = await generateMessage(apiKey, selectedType, context, modelId);
      setResult(msg);
    } catch (err) {
      const errMsg = String(err);
      if (errMsg.includes('quota') || errMsg.includes('429')) {
        setError(
          'API quota exceeded. The system tried all fallback models but all are rate-limited. ' +
          'Please wait a minute and try again, or upgrade your Gemini plan.'
        );
      } else {
        setError(errMsg.replace('Error: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Message Type</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {MESSAGE_TYPES.map((type) => (
                <button
                  key={type.value}
                  onClick={() => setSelectedType(type.value)}
                  className={`p-2 rounded-lg border text-left text-xs transition-colors ${
                    selectedType === type.value
                      ? 'border-whatsapp-green bg-whatsapp-green/5 text-whatsapp-dark dark:text-whatsapp-green'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <p className="font-medium text-gray-900 dark:text-gray-100">{type.label}</p>
                  <p className="text-gray-500 dark:text-gray-400 mt-0.5">{type.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Business Context
            </label>
            <textarea
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-whatsapp-green/20 focus:border-whatsapp-green outline-none resize-none"
              placeholder="Describe your business, product/service, target audience, and any specific details to include..."
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <Button onClick={handleGenerate} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generating...
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" /> Generate Message
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">Generated Message</h3>
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
            <div className="bg-whatsapp-light/50 dark:bg-whatsapp-green/5 rounded-lg p-4 text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
              {result}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
