const DEFAULT_TIMEOUT_MIN = 60;
const CHECK_INTERVAL_MIN = 1;
const STORAGE_KEY = "tabTimes";

async function getTabTimes() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] ?? {};
}

async function setTabTimes(times) {
  await chrome.storage.local.set({ [STORAGE_KEY]: times });
}

async function markActive(tabId) {
  const times = await getTabTimes();
  times[tabId] = Date.now();
  await setTabTimes(times);
}

async function removeTabs(...tabIds) {
  const times = await getTabTimes();
  for (const id of tabIds) delete times[id];
  await setTabTimes(times);
}

async function getTimeout() {
  const result = await chrome.storage.local.get("timeoutMin");
  return (result.timeoutMin ?? DEFAULT_TIMEOUT_MIN) * 60 * 1000;
}

async function isEnabled() {
  const result = await chrome.storage.local.get("enabled");
  return result.enabled !== false;
}

async function initTabs() {
  const allTabs = await chrome.tabs.query({});
  const times = await getTabTimes();
  const now = Date.now();
  const liveTabIds = new Set(allTabs.map((t) => String(t.id)));

  for (const tab of allTabs) {
    if (!(tab.id in times)) {
      times[tab.id] = now;
    }
  }

  for (const id of Object.keys(times)) {
    if (!liveTabIds.has(id)) delete times[id];
  }

  await setTabTimes(times);
  chrome.alarms.create("checkTabs", { periodInMinutes: CHECK_INTERVAL_MIN });
}

chrome.tabs.onActivated.addListener(({ tabId }) => markActive(tabId));

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete" || changeInfo.audible !== undefined) {
    markActive(tabId);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => removeTabs(tabId));

chrome.runtime.onInstalled.addListener(() => initTabs());
chrome.runtime.onStartup.addListener(() => initTabs());

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "checkTabs") return;
  if (!(await isEnabled())) return;

  const timeout = await getTimeout();
  const now = Date.now();
  const times = await getTabTimes();
  const allWindows = await chrome.windows.getAll({ populate: true });

  for (const win of allWindows) {
    const tabs = win.tabs;
    if (!tabs || tabs.length <= 1) continue;

    const activeTabId = tabs.find((t) => t.active)?.id;

    for (const tab of tabs) {
      if (tab.id === activeTabId) continue;
      if (tab.pinned) continue;
      if (tab.audible) continue;
      if (tab.url?.startsWith("chrome://") || tab.url?.startsWith("chrome-extension://")) continue;

      const lastActive = times[tab.id];
      if (!lastActive) {
        times[tab.id] = now;
        continue;
      }

      if (now - lastActive >= timeout) {
        try { await chrome.tabs.remove(tab.id); } catch {}
        delete times[tab.id];
      }
    }
  }

  await setTabTimes(times);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "getStats") {
    (async () => {
      const timeout = await getTimeout();
      const enabled = await isEnabled();
      const now = Date.now();
      const times = await getTabTimes();
      const tabs = await chrome.tabs.query({});
      const activeTab = await chrome.tabs.query({ active: true, currentWindow: true });
      const activeId = activeTab[0]?.id;

      const stats = tabs
        .filter((t) => !t.pinned && t.id !== activeId && !t.url?.startsWith("chrome://"))
        .map((t) => {
          const last = times[t.id] ?? now;
          const idle = now - last;
          const remaining = Math.max(0, timeout - idle);
          return {
            id: t.id,
            title: t.title?.substring(0, 50) || "Untitled",
            idleMin: Math.floor(idle / 60000),
            remainingMin: Math.ceil(remaining / 60000),
          };
        })
        .sort((a, b) => b.idleMin - a.idleMin);

      sendResponse({ stats, enabled, timeoutMin: timeout / 60000 });
    })();
    return true;
  }

  if (msg.type === "setEnabled") {
    chrome.storage.local.set({ enabled: msg.value });
    sendResponse({ ok: true });
  }

  if (msg.type === "setTimeout") {
    chrome.storage.local.set({ timeoutMin: msg.value });
    sendResponse({ ok: true });
  }

  if (msg.type === "closeTabs") {
    (async () => {
      const times = await getTabTimes();
      for (const id of msg.tabIds) {
        try { await chrome.tabs.remove(id); } catch {}
        delete times[id];
      }
      await setTabTimes(times);
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === "switchTab") {
    (async () => {
      try {
        const tab = await chrome.tabs.update(msg.tabId, { active: true });
        if (tab.windowId) await chrome.windows.update(tab.windowId, { focused: true });
      } catch {}
      sendResponse({ ok: true });
    })();
    return true;
  }
});
