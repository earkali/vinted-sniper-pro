# Installation Guide

## Chrome Extension Setup
1. Visit `chrome://extensions`.
2. Toggle **Developer mode** ON.
3. Click **Load unpacked** and select `chrome-extension/`.
4. Pin **Vinted Sniper Pro** to your Chrome toolbar.
5. Open the popup → expand **Cloud Server & API Key** → enter your Cloud URL and personal `vsp_live_...` key from `/billing`, then click **Save Connection**.

## Lite CLI Examples
```bash
# 1. Offline Vinted landed cost & ROI calculator
python3 lite-cli/sniper_lite.py calc --buy 42 --sell 95 --ship 4.29

# 2. Check your plan and remaining daily AI quota
python3 lite-cli/sniper_lite.py status --server https://your-app.onrender.com --token vsp_live_XXX

# 3. Appraise a listing URL from the command line
python3 lite-cli/sniper_lite.py analyze --url "https://www.vinted.it/items/123456" --server https://your-app.onrender.com --token vsp_live_XXX
```
