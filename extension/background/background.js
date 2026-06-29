// extension/background/background.js

// ============================================
// Extension Install / Startup
// ============================================
chrome.runtime.onInstalled.addListener(() => {
  console.log("CZM Chrome Extension Installed!");
});

// Action Icon (N) click behavior
chrome.action.onClicked.addListener((tab) => {
  const dashboardUrl = chrome.runtime.getURL('dashboard/index.html');
  chrome.tabs.query({ url: dashboardUrl }, (tabs) => {
    if (tabs.length > 0) {
      chrome.tabs.update(tabs[0].id, { active: true, pinned: true });
      chrome.windows.update(tabs[0].windowId, { focused: true });
    } else {
      chrome.tabs.create({ url: dashboardUrl, pinned: true });
    }
  });
});

// Inicialização junto com o Chrome
chrome.runtime.onStartup.addListener(() => {
  const dashboardUrl = chrome.runtime.getURL('dashboard/index.html');
  const newtabUrl = chrome.runtime.getURL('newtab/index.html');

  chrome.storage.local.get(['startupUrls'], (res) => {
    const customUrls = res.startupUrls || [];
    
    // Pequeno atraso para garantir que o Chrome já abriu a aba inicial padrão
    setTimeout(() => {
      chrome.tabs.query({}, (tabs) => {
        let dashboardTab = tabs.find(t => t.url === dashboardUrl);
        
        // 1. Garante que o dashboard está aberto e fixado
        if (!dashboardTab) {
          chrome.tabs.create({ url: dashboardUrl, pinned: true, active: true });
        }

        // 2. Abre as URLs customizadas do usuário
        customUrls.forEach(url => {
          if (url && url.trim() !== '') {
            chrome.tabs.create({ url: url, active: false });
          }
        });

        // 3. Tenta fechar a aba "Nova Guia" inútil que o Chrome cria nativamente ao iniciar
        // Pegamos a lista atualizada de abas novamente para ter certeza dos IDs
        chrome.tabs.query({}, (currentTabs) => {
          currentTabs.forEach(t => {
            // Se for uma nova guia, e nós já abrimos nosso dashboard ou custom urls, podemos fechá-la
            if (t.url === newtabUrl || t.url === 'chrome://newtab/') {
              // Só fecha se houver mais de uma aba (pra não fechar o navegador inteiro sem querer, embora o dashboard já deva estar lá)
              if (currentTabs.length > 1) {
                chrome.tabs.remove(t.id).catch(() => {});
              }
            }
          });
        });
      });
    }, 300); // 300ms delay costuma ser suficiente para o Chrome registrar a aba nativa
  });
});

// ============================================
// Listen for messages from other parts of the extension
// ============================================
let lastCpuInfo = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === 'get-system-stats') {
    chrome.system.memory.getInfo((memInfo) => {
      chrome.system.cpu.getInfo((cpuInfo) => {
        const ram = ((memInfo.capacity - memInfo.availableCapacity) / memInfo.capacity) * 100;
        
        let cpu = 0;
        if (lastCpuInfo) {
          let totalDelta = 0;
          let activeDelta = 0;
          for (let i = 0; i < cpuInfo.processors.length; i++) {
            let current = cpuInfo.processors[i].usage;
            let previous = lastCpuInfo.processors[i].usage;
            let currentTotal = current.kernel + current.user + current.idle;
            let previousTotal = previous.kernel + previous.user + previous.idle;
            let currentActive = current.kernel + current.user;
            let previousActive = previous.kernel + previous.user;
            totalDelta += currentTotal - previousTotal;
            activeDelta += currentActive - previousActive;
          }
          if (totalDelta > 0) {
            cpu = (activeDelta / totalDelta) * 100;
          }
        }
        lastCpuInfo = cpuInfo;
        sendResponse({ cpu: cpu, ram: ram });
      });
    });
    return true; // Async response
  }

  // Open the side panel (from sidebar Settings button)
  if (message.type === 'open-sidepanel') {
    chrome.storage.local.set({ activePanelUrl: chrome.runtime.getURL('settings/index.html') }, () => {
      openNativeSidePanel(sender);
    });
    sendResponse({ status: 'opening' });
    return false;
  }

  // Open a specific webapp in the native side panel
  if (message.type === 'open-webapp-panel') {
    chrome.storage.local.set({ activePanelUrl: message.url }, () => {
      openNativeSidePanel(sender);
    });
    sendResponse({ status: 'opening' });
    return false;
  }

  // Open WhatsApp in a custom popup window
  if (message.type === 'open-whatsapp-popup') {
    chrome.windows.getCurrent((currentWindow) => {
      if (chrome.runtime.lastError || !currentWindow) {
        chrome.windows.create({
          url: message.url,
          type: 'popup',
          width: 420,
          height: 600
        }, (win) => {
          if (win) sendResponse({ status: 'opened', windowId: win.id });
        });
        return;
      }
      chrome.windows.create({
        url: message.url,
        type: 'popup',
        width: 420,
        height: currentWindow.height - 80,
        left: currentWindow.left + 60,
        top: currentWindow.top + 80
      }, (win) => {
        if (win) sendResponse({ status: 'opened', windowId: win.id });
      });
    });
    return true; // Keep channel open for async response
  }

  // Close a specific window
  if (message.type === 'close-window') {
    chrome.windows.remove(message.windowId).catch(() => {});
    sendResponse({ status: 'closed' });
    return false;
  }

  // Check if a window is still open
  if (message.type === 'check-window') {
    chrome.windows.get(message.windowId, (win) => {
      if (chrome.runtime.lastError || !win) {
        sendResponse({ closed: true });
      } else {
        sendResponse({ closed: false });
      }
    });
    return true; // async response
  }

  // Open Dashboard
  if (message.type === 'open-dashboard') {
    const dashboardUrl = chrome.runtime.getURL('dashboard/index.html');
    chrome.tabs.query({ url: dashboardUrl }, (tabs) => {
      if (tabs.length > 0) {
        // Focus existing
        chrome.tabs.update(tabs[0].id, { active: true, pinned: true });
        chrome.windows.update(tabs[0].windowId, { focused: true });
      } else {
        // Create new pinned
        chrome.tabs.create({ url: dashboardUrl, pinned: true });
      }
    });
    sendResponse({ status: 'opened' });
    return false;
  }

  // Open Settings
  if (message.type === 'open-settings') {
    chrome.tabs.create({ url: chrome.runtime.getURL('settings/index.html') });
    sendResponse({ status: 'opened' });
    return false;
  }

  // Open Performance Side Panel
  if (message.type === 'open-performance') {
    chrome.storage.local.set({ activePanelUrl: chrome.runtime.getURL('performance/index.html') }, () => {
      openNativeSidePanel(sender);
    });
    sendResponse({ status: 'opening' });
    return false;
  }

  // Toggle Ad Blocker
  if (message.type === 'toggle-adblocker') {
    chrome.declarativeNetRequest.updateEnabledRulesets(
      message.enabled
        ? { enableRulesetIds: ['ruleset_adblock'] }
        : { disableRulesetIds: ['ruleset_adblock'] }
    ).catch(console.error);
    sendResponse({ status: 'toggled' });
    return false;
  }

  // Update Tab Suspender config
  if (message.type === 'update-suspender') {
    // Just store, the alarm loop reads from storage
    sendResponse({ status: 'ok' });
    return false;
  }

  if (message.type === 'update-suspender-timeout') {
    sendResponse({ status: 'ok' });
    return false;
  }

  // For all other messages, don't hold the channel open
  return false;
});

function openNativeSidePanel(sender) {
  // We must set the side panel options to point to our sidepanel.html
  chrome.sidePanel.setOptions({
    path: 'sidepanel.html',
    enabled: true
  }).catch(console.error);

  if (sender && sender.tab && sender.tab.windowId) {
    chrome.sidePanel.open({ windowId: sender.tab.windowId }).catch(console.error);
  } else {
    // From newtab page (no sender.tab), get the last focused window
    chrome.windows.getLastFocused({ populate: false }, (win) => {
      if (win && win.id) {
        chrome.sidePanel.open({ windowId: win.id }).catch(console.error);
      }
    });
  }
}



// ============================================
// Tab Suspender Logic
// ============================================
const TAB_CHECK_ALARM = 'tab-suspender-check';
const tabLastActive = {}; // { tabId: timestamp }

// Track when a tab becomes active
chrome.tabs.onActivated.addListener(({ tabId }) => {
  tabLastActive[tabId] = Date.now();
});

// Track when a tab is updated (e.g. navigation)
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete') {
    tabLastActive[tabId] = Date.now();
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabLastActive[tabId];
});

// Set up periodic alarm to check for inactive tabs (every 1 minute)
chrome.alarms.create(TAB_CHECK_ALARM, { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== TAB_CHECK_ALARM) return;

  const config = await chrome.storage.local.get(['tabSuspenderEnabled', 'tabSuspenderTimeout']);
  const enabled = config.tabSuspenderEnabled !== false;
  const timeoutMinutes = config.tabSuspenderTimeout || 30;

  if (!enabled || timeoutMinutes === 0) return;

  const timeoutMs = timeoutMinutes * 60 * 1000;
  const now = Date.now();
  let suspendedCount = 0;

  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    // Skip: pinned tabs, audible tabs, active tab, extension pages, already discarded
    if (tab.pinned) continue;
    if (tab.audible) continue;
    if (tab.active) continue;
    if (tab.discarded) { suspendedCount++; continue; }
    if (tab.url && tab.url.startsWith('chrome')) continue;

    const lastActive = tabLastActive[tab.id] || tab.lastAccessed || 0;
    if (now - lastActive > timeoutMs) {
      try {
        await chrome.tabs.discard(tab.id);
        suspendedCount++;
      } catch (e) {
        // Tab might not be discardable
      }
    }
  }

  chrome.storage.local.set({ tabsSuspendedCount: suspendedCount });
});

// ============================================
// Ad Blocker Badge Counter
// ============================================
// Count blocked requests using webRequest (for badge display)
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (details.error === 'net::ERR_BLOCKED_BY_CLIENT') {
      chrome.storage.local.get('adsBlockedCount', (result) => {
        const count = (result.adsBlockedCount || 0) + 1;
        chrome.storage.local.set({ adsBlockedCount: count });
        // Update badge
        chrome.action.setBadgeText({ text: count > 999 ? '999+' : String(count) });
        chrome.action.setBadgeBackgroundColor({ color: '#ff0055' });
      });
    }
  },
  { urls: ['<all_urls>'] }
);

