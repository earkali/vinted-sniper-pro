# Vinted Sniper Pro (Client)

Chrome extension (Manifest V3) and small Python CLI for [Vinted Sniper Pro](https://vinted-sniper-pro.onrender.com).

The extension runs in your browser to read active Vinted listings, sync orders, and forward items to your cloud instance for AI appraisal and tracking. Keeping the client open-source lets you audit what runs on your Vinted tabs; the server-side AI models, user accounts, and ERP live in the private cloud backend.

## Structure

- `chrome-extension/` — Chrome MV3 extension (`background.js`, `content.js`, `popup.html`, `popup.js`)
- `lite-cli/sniper_lite.py` — zero-dependency CLI for offline landed-cost / ROI math and API checks

## Extension setup

1. Clone this repository:
   ```bash
   git clone https://github.com/earkali/vinted-sniper-pro.git
   ```
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `chrome-extension/`.
3. Open the extension popup, expand **Cloud Server & API Key**, paste your server URL and personal `vsp_live_...` key from `/billing`, and click **Save & Test Connection**.

## CLI usage

Requires Python 3 (stdlib only):

```bash
# Offline fee + shipping + margin calculation
python3 lite-cli/sniper_lite.py calc --buy 35 --sell 85

# Check account plan and daily quota
python3 lite-cli/sniper_lite.py status --server https://vinted-sniper-pro.onrender.com --token vsp_live_...

# Appraise a single listing URL
python3 lite-cli/sniper_lite.py analyze --url "https://www.vinted.it/items/123456" --server https://vinted-sniper-pro.onrender.com --token vsp_live_...
```

## Security notes

- No third-party AI or payment keys exist in this repository.
- Extension authentication uses per-user `vsp_live_...` tokens that can be rotated anytime from `/billing`.

## License

MIT
