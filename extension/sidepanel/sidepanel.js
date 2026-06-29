// extension/sidepanel/sidepanel.js

// ============================================
// Panel Navigation
// ============================================
const navButtons = document.querySelectorAll('.nav-btn');
const panels = document.querySelectorAll('.panel-content');

navButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetPanel = btn.dataset.panel;

    // Toggle active nav button
    navButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    // Toggle visible panel
    panels.forEach((p) => p.classList.add('hidden'));
    document.getElementById(`panel-${targetPanel}`).classList.remove('hidden');
  });
});

// ============================================
// Tab Manager
// ============================================
async function loadTabs() {
  const tabs = await chrome.tabs.query({});
  const tabList = document.getElementById('tab-list');
  tabList.innerHTML = '';

  tabs.forEach((tab) => {
    const item = document.createElement('div');
    item.className = `tab-item${tab.active ? ' active-tab' : ''}`;

    const favicon = document.createElement('img');
    favicon.src = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
    favicon.onerror = () => { favicon.style.display = 'none'; };

    const title = document.createElement('span');
    title.className = 'tab-title';
    title.textContent = tab.title || 'Untitled';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tab-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      chrome.tabs.remove(tab.id);
      item.remove();
    });

    item.appendChild(favicon);
    item.appendChild(title);
    item.appendChild(closeBtn);

    item.addEventListener('click', () => {
      chrome.tabs.update(tab.id, { active: true });
      chrome.windows.update(tab.windowId, { focused: true });
    });

    tabList.appendChild(item);
  });
}

// Refresh tabs when they change
chrome.tabs.onCreated.addListener(loadTabs);
chrome.tabs.onRemoved.addListener(loadTabs);
chrome.tabs.onUpdated.addListener(loadTabs);
chrome.tabs.onActivated.addListener(loadTabs);

loadTabs();

// ============================================
// Hibernate Inactive Tabs
// ============================================
document.getElementById('hibernate-all').addEventListener('click', async () => {
  const tabs = await chrome.tabs.query({ active: false });
  for (const tab of tabs) {
    try {
      await chrome.tabs.discard(tab.id);
    } catch (e) {
      // Some tabs can't be discarded (e.g. pinned, active)
    }
  }
  loadTabs();
});

// ============================================
// Web Apps Panel
// ============================================
const webappButtons = document.querySelectorAll('.webapp-btn');
const frameContainer = document.getElementById('webapp-frame-container');
const frame = document.getElementById('webapp-frame');
const webappList = document.querySelector('.webapp-list');
const backBtn = document.getElementById('webapp-back');

webappButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const url = btn.dataset.url;
    frame.src = url;
    webappList.classList.add('hidden');
    frameContainer.classList.remove('hidden');
  });
});

backBtn.addEventListener('click', () => {
  frame.src = '';
  frameContainer.classList.add('hidden');
  webappList.classList.remove('hidden');
});

// ============================================
// Settings - Widget Visibility
// ============================================
const widgetToggles = document.querySelectorAll('.widget-toggle');

// Load saved state
chrome.storage.local.get('widgetVisibility', (result) => {
  const vis = result.widgetVisibility || {};
  widgetToggles.forEach((toggle) => {
    const key = toggle.dataset.widget;
    if (vis[key] !== undefined) {
      toggle.checked = vis[key];
    }
  });
});

widgetToggles.forEach((toggle) => {
  toggle.addEventListener('change', async () => {
    const result = await chrome.storage.local.get('widgetVisibility');
    const vis = result.widgetVisibility || {
      'system-monitor': true,
      'shortcuts': true,
      'gx-corner': true,
    };
    vis[toggle.dataset.widget] = toggle.checked;
    await chrome.storage.local.set({ widgetVisibility: vis });
  });
});

// ============================================
// Settings - Accent Color
// ============================================
const colorPicker = document.getElementById('accent-color-picker');
const colorLabel = document.getElementById('accent-color-label');

chrome.storage.local.get('accentColor', (result) => {
  if (result.accentColor) {
    colorPicker.value = result.accentColor;
    colorLabel.textContent = result.accentColor;
    document.documentElement.style.setProperty('--accent-color', result.accentColor);
  }
});

colorPicker.addEventListener('input', (e) => {
  const color = e.target.value;
  colorLabel.textContent = color;
  document.documentElement.style.setProperty('--accent-color', color);
  chrome.storage.local.set({ accentColor: color });
});
