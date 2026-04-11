# Auto Tab Closer (Chrome extension)

Closes **background** tabs that stay inactive longer than the threshold you set in the popup (**15 minutes** to **6 hours**). The active tab and tabs playing audio are not closed.

## Load unpacked

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. **Load unpacked** → select this folder (`chrome-tab-closer`).

Requires permissions: **tabs**, **alarms**, **storage** (see `manifest.json`).

## Adjust timeout

Edit `background.js` (alarm interval) and the description in `manifest.json` if you want a different idle period than one hour.
