# AI WhatsApp Sales & CRM

A Chrome extension for WhatsApp Web that adds CRM capabilities, bulk messaging campaigns, contact management, and AI-powered message generation.

## Features

- **Quick Send** -- Send individual messages with media attachments (images, PDFs, videos) directly from the extension popup
- **Contact Management** -- Import contacts from CSV, organize with tags, search/filter, edit details, and deduplicate by phone number
- **Campaign Automation** -- Create bulk messaging campaigns with message variations (A/B testing), personalization tokens (`{{name}}`, `{{city}}`, `{{company}}`, etc.), rate limiting, warm-up mode, and pause/resume controls
- **AI Message Generation** -- Generate message templates using Google Gemini (cold outreach, follow-up, offers, appointment confirmations, and more)
- **Dashboard** -- Full-featured web UI with campaign progress, contact management, AI assistant, and settings
- **Dark Mode** -- System, light, and dark theme options

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19, Tailwind CSS, Lucide icons |
| Language | TypeScript 5.9 |
| Build | Vite 7 + CRXJS (Manifest V3) |
| Database | Dexie (IndexedDB) |
| Routing | React Router DOM 7 |
| CSV Import | PapaParse |
| AI | Google Generative AI (Gemini) |

## Project Structure

```
src/
  background/       Service worker, campaign processor, rate limiter, alarms
  content/          Content script injected into WhatsApp Web (DOM automation)
  dashboard/        Dashboard UI (pages, components, context, hooks)
  popup/            Extension popup UI (quick send, campaign status)
  db/               Dexie database schema
  services/         Gemini AI, CSV parsing, personalization, message variation
  types/            TypeScript interfaces
  utils/            Validation, dedup, delay, constants
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- Google Chrome

### Install & Build

```bash
npm install
npm run build
```

### Load in Chrome

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder

### Development

```bash
npm run dev
```

Launches Vite dev server with hot reload. The extension will auto-reload on code changes.

## Usage

1. Open [WhatsApp Web](https://web.whatsapp.com) and log in
2. Click the extension icon to open the popup
3. **Quick Send** -- Enter a phone number (with country code), type a message, and send
4. **Dashboard** -- Click "Open Dashboard" for full contact/campaign management
5. **Campaigns** -- Import contacts via CSV, create a campaign with message variations, set delays, and start sending
6. **AI Assistant** -- Configure a Gemini API key in Settings, then generate messages from templates

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Persist settings in Chrome storage |
| `alarms` | Schedule campaign message sends |
| `activeTab` | Access the active WhatsApp Web tab |
| `tabs` | Navigate the WhatsApp tab for chat automation |
| `host_permissions: web.whatsapp.com` | Inject content script into WhatsApp Web |

## Campaign Settings

| Setting | Default | Description |
|---|---|---|
| Min delay | 10s | Minimum wait between messages |
| Max delay | 90s | Maximum wait between messages |
| Max per day | 100 | Daily send limit |
| Warm-up | Off | Gradually increase daily limit over several days |

## Personalization Tokens

Use these in campaign messages to auto-replace per contact:

`{{name}}` `{{firstname}}` `{{phone}}` `{{city}}` `{{email}}` `{{company}}`

Custom fields from CSV imports are also supported.

## License

Private -- All rights reserved.
