const tabList = document.getElementById("tabList");
const enableToggle = document.getElementById("enableToggle");
const timeoutSelect = document.getElementById("timeoutSelect");
const content = document.getElementById("content");

function render(data) {
  enableToggle.checked = data.enabled;
  timeoutSelect.value = data.timeoutMin;
  content.classList.toggle("disabled-overlay", !data.enabled);

  if (!data.stats.length) {
    tabList.innerHTML = '<div class="empty">No tracked tabs</div>';
    return;
  }

  const closeAllBtn = `
    <div class="close-all-row">
      <button class="btn-close-all" id="closeAllBtn">Close all (${data.stats.length})</button>
    </div>`;

  const items = data.stats
    .map((t) => {
      let cls = "time-safe";
      if (t.remainingMin <= 15) cls = "time-danger";
      else if (t.remainingMin <= 30) cls = "time-warn";

      const idleText =
        t.idleMin < 1
          ? "just now"
          : t.idleMin < 60
            ? `${t.idleMin}m idle`
            : `${Math.floor(t.idleMin / 60)}h ${t.idleMin % 60}m idle`;

      return `
        <div class="tab-item" data-tab-id="${t.id}">
          <span class="tab-title" data-action="switch" title="${t.title}">${t.title}</span>
          <span class="tab-time ${cls}">${idleText} · ${t.remainingMin}m left</span>
          <button class="btn-close" data-action="close" title="Close tab">&times;</button>
        </div>`;
    })
    .join("");

  tabList.innerHTML = closeAllBtn + items;

  document.getElementById("closeAllBtn").addEventListener("click", () => {
    const ids = data.stats.map((t) => t.id);
    chrome.runtime.sendMessage({ type: "closeTabs", tabIds: ids }, refresh);
  });

  tabList.querySelectorAll("[data-action='close']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const tabId = parseInt(e.target.closest(".tab-item").dataset.tabId);
      chrome.runtime.sendMessage({ type: "closeTabs", tabIds: [tabId] }, refresh);
    });
  });

  tabList.querySelectorAll("[data-action='switch']").forEach((el) => {
    el.addEventListener("click", (e) => {
      const tabId = parseInt(e.target.closest(".tab-item").dataset.tabId);
      chrome.runtime.sendMessage({ type: "switchTab", tabId });
    });
  });
}

function refresh() {
  chrome.runtime.sendMessage({ type: "getStats" }, (res) => {
    if (res) render(res);
  });
}

enableToggle.addEventListener("change", () => {
  chrome.runtime.sendMessage({ type: "setEnabled", value: enableToggle.checked }, refresh);
});

timeoutSelect.addEventListener("change", () => {
  chrome.runtime.sendMessage(
    { type: "setTimeout", value: parseInt(timeoutSelect.value) },
    refresh,
  );
});

refresh();
setInterval(refresh, 5000);
