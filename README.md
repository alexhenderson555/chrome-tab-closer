# Auto Tab Closer (Chrome extension)

Closes browser tabs that have been inactive for more than **1 hour**.

## Load unpacked

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. **Load unpacked** → select this folder (`chrome-tab-closer`).

Requires permissions: **tabs**, **alarms**, **storage** (see `manifest.json`).

## Adjust timeout

Edit `background.js` (alarm interval) and the description in `manifest.json` if you want a different idle period than one hour.
