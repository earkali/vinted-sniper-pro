# Vinted Sniper Pro — Open-Source Client & Chrome Extension

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-0a84ff.svg)](chrome-extension/)
[![Architecture](https://img.shields.io/badge/Model-Open%20Core%20SaaS-30d158.svg)](#plans)

**Vinted Sniper Pro** is a resale intelligence and ERP platform for European Vinted resellers.

This public repository contains the **open-source Chrome Extension** and the **free offline profit calculator / CLI client**, so anyone can audit the browser integration line-by-line. Visual AI appraisals, Custom Hunter scans, live carrier tracking, and resale accounting run on **Vinted Sniper Pro Cloud**.

---

## Plans

| Feature | Free | Starter (€19/mo) | Pro (€49/mo) | Business (€119/mo) |
| :--- | :---: | :---: | :---: | :---: |
| Open-Source Chrome MV3 Extension | Yes | Yes | Yes | Yes |
| Offline Profit & ROI Calculator CLI | Yes | Yes | Yes | Yes |
| Bring Your Own Gemini API Key (BYOK) | Yes | Yes | Yes | Yes |
| AI Visual Item Appraisals | 10 / day | 80 / day | 300 / day | 1,500 / day |
| Custom Product Hunter | 2 / day | 10 / day | 35 / day | 150 / day |
| Fast Checkout Assist | — | Yes | Yes | Yes |
| Instant Telegram Deal Alerts | — | Yes | Yes | Yes |
| Sales ERP, Live Carrier Tracking & Accounting | — | — | Yes | Yes |
| Multilingual AI Buyer Assistant | — | — | 100 / day | 500 / day |

---

## Quick Start

### 1. Create a Free Cloud Account
1. Register on your Vinted Sniper Pro Cloud instance (`/register`).
2. Open **Billing (`/billing`)** to copy your **Server URL** and personal **`vsp_live_...` API Key**.

### 2. Install the Chrome Extension
```bash
git clone https://github.com/earkali/vinted-sniper-pro.git
```
1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `chrome-extension/` folder.
4. Click the extension icon → open **Cloud Server & API Key** → paste your Server URL and API Key → click **Save Connection**.

### 3. Use the Free Offline Profit Calculator CLI
No external packages required (pure Python 3):
```bash
python3 lite-cli/sniper_lite.py calc --buy 35 --sell 85
```
Check your Cloud plan & daily usage from the terminal:
```bash
python3 lite-cli/sniper_lite.py status --server https://your-app.onrender.com --token vsp_live_XXXX
```

---

## Security & Architecture
* **Transparent Client:** The entire Chrome extension source code is public and auditable.
* **Server-Side AI Keys:** Provider credentials never leave the cloud backend.
* **Revocable User Tokens:** Rotate your personal `vsp_live_...` API key anytime from `/billing`.

See [docs/INSTALLATION.md](docs/INSTALLATION.md) and [docs/SECURITY.md](docs/SECURITY.md) for details.
