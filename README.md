# Auto Tab Closer (Chrome extension)

Closes **background** tabs that stay inactive longer than the threshold you choose in the extension popup (**15 minutes** to **6 hours**). The active tab and tabs playing audio are not closed. Default idle period if nothing was saved yet: **1 hour** (see `DEFAULT_TIMEOUT_MIN` in `background.js`).

## Load unpacked

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. **Load unpacked** → select this folder (`chrome-tab-closer`).

Requires permissions: **tabs**, **alarms**, **storage** (see `manifest.json`).

## Adjust timeout

Use the **Close after** dropdown in the popup (15 / 30 / 60 / 120 / 180 / 360 minutes). The choice is stored in `chrome.storage.local`. To change defaults or add new presets, edit `popup.html` (`#timeoutSelect`) and optionally `DEFAULT_TIMEOUT_MIN` in `background.js`.
