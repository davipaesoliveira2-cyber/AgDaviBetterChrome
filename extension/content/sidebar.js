// ============================================
// Nexus Browser - Global Sidebar (Content Script)
// Injected into every page to create the Opera-style sidebar
// ============================================

(function () {
  // Prevent double-injection or injecting into our own narrow popups
  if (document.getElementById('nexus-sidebar')) return;
  if (window.name && window.name.startsWith('nexus-')) return;
  if (window.innerWidth < 600) return; // Our popups are 420px wide

  // ============================================
  // Sidebar Icon Definitions
  // ============================================
  const SIDEBAR_ICONS = {
    top: [
      {
        id: 'youtube',
        tooltip: 'YouTube',
        url: 'https://www.youtube.com',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
      },
      {
        id: 'whatsapp',
        tooltip: 'WhatsApp',
        url: 'https://web.whatsapp.com',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>',
      },
      {
        id: 'discord',
        tooltip: 'Discord',
        url: 'https://discord.com/app',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1569 2.4189z"/></svg>',
      },
      {
        id: 'twitch',
        tooltip: 'Twitch',
        url: 'https://www.twitch.tv',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/></svg>',
      },
      {
        id: 'performance',
        tooltip: 'Performance',
        url: 'open-performance',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>',
      },
      {
        id: 'history',
        tooltip: 'Histórico',
        url: 'open-history',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
      },
      {
        id: 'music',
        tooltip: 'Reprodução',
        url: 'open-music-hub',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
      },
    ],
    bottom: [
      {
        id: 'settings',
        tooltip: 'Settings',
        action: 'open-sidepanel',
        svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      },
    ],
  };

  // ============================================
  // Build the Sidebar DOM
  // ============================================
  const sidebar = document.createElement('div');
  sidebar.id = 'nexus-sidebar';

  // Logo (Acts as Dashboard Button)
  const logo = document.createElement('div');
  logo.className = 'nexus-sb-logo nexus-sb-btn'; // added btn class so click listener picks it up
  logo.textContent = 'N';
  logo.dataset.id = 'dashboard';
  logo.dataset.action = 'open-dashboard';
  logo.dataset.tooltip = 'Dashboard';
  sidebar.appendChild(logo);

  // Divider
  const div1 = document.createElement('div');
  div1.className = 'nexus-sb-divider';
  sidebar.appendChild(div1);

  // Top icons (Web Apps)
  SIDEBAR_ICONS.top.forEach((icon) => {
    const btn = document.createElement('button');
    btn.className = 'nexus-sb-btn';
    btn.dataset.tooltip = icon.tooltip;
    btn.dataset.id = icon.id;
    btn.dataset.url = icon.url;
    btn.innerHTML = icon.svg;
    sidebar.appendChild(btn);
  });

  // Spacer
  const spacer = document.createElement('div');
  spacer.className = 'nexus-sb-spacer';
  sidebar.appendChild(spacer);

  // Bottom divider
  const div2 = document.createElement('div');
  div2.className = 'nexus-sb-divider';
  sidebar.appendChild(div2);

  // Bottom icons
  SIDEBAR_ICONS.bottom.forEach((icon) => {
    const btn = document.createElement('button');
    btn.className = 'nexus-sb-btn';
    btn.dataset.tooltip = icon.tooltip;
    btn.dataset.id = icon.id;
    if (icon.action) btn.dataset.action = icon.action;
    if (icon.url) btn.dataset.url = icon.url;
    btn.innerHTML = icon.svg;
    sidebar.appendChild(btn);
  });

  // ============================================
  // Build the Slide-Out Panel (for non-WhatsApp apps)
  // ============================================
  const panel = document.createElement('div');
  panel.id = 'nexus-sidebar-panel';

  const iframe = document.createElement('iframe');
  iframe.id = 'nexus-panel-iframe';
  iframe.name = 'nexus-iframe';
  iframe.src = '';
  iframe.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media');
  panel.appendChild(iframe);

  // ============================================
  // Inject into page
  // ============================================
  document.documentElement.appendChild(sidebar);
  document.documentElement.appendChild(panel);

  // Push the page content to the right
  document.documentElement.classList.add('nexus-sidebar-active');

  // Load custom colors
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['accentColor', 'sidebarColor'], (res) => {
      if (res.accentColor) document.documentElement.style.setProperty('--nexus-accent', res.accentColor);
      if (res.sidebarColor) document.documentElement.style.setProperty('--nexus-sidebar-bg', res.sidebarColor);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes.accentColor) document.documentElement.style.setProperty('--nexus-accent', changes.accentColor.newValue);
        if (changes.sidebarColor) document.documentElement.style.setProperty('--nexus-sidebar-bg', changes.sidebarColor.newValue);
      }
    });
  }

  // ============================================
  // Event Handlers
  // ============================================
  let activeId = null;
  let activePopup = null; // Store reference to the opened window for WhatsApp

  sidebar.addEventListener('auxclick', (e) => {
    if (e.button === 1) {
      const btn = e.target.closest('.nexus-sb-btn');
      if (!btn) return;
      
      e.preventDefault();
      e.stopPropagation();
      
      let url = btn.dataset.url;
      const action = btn.dataset.action;
      
      if (url === 'open-performance') {
        url = chrome.runtime.getURL('performance/index.html');
      } else if (url === 'open-history') {
        url = chrome.runtime.getURL('history/index.html');
      } else if (url === 'open-music-hub') {
        url = chrome.runtime.getURL('music/index.html');
      } else if (action === 'open-settings' || action === 'open-sidepanel') {
        url = chrome.runtime.getURL('settings/index.html');
      } else if (action === 'open-dashboard') {
        url = chrome.runtime.getURL('dashboard/index.html');
      }

      if (url) {
        window.open(url, '_blank');
      }
    }
  });

  sidebar.addEventListener('click', (e) => {
    const btn = e.target.closest('.nexus-sb-btn');
    if (!btn) return;

    const id = btn.dataset.id;
    let url = btn.dataset.url;
    const action = btn.dataset.action;

    // Handle special actions
    if (action === 'open-sidepanel') {
      // Open Settings page in a new tab
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: 'open-settings' });
      }
      return;
    }

    if (url === 'open-performance') {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        url = chrome.runtime.getURL('performance/index.html');
      }
    }

    if (url === 'open-history') {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        url = chrome.runtime.getURL('history/index.html');
      }
    }

    if (url === 'open-music-hub') {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        url = chrome.runtime.getURL('music/index.html');
      }
    }

    if (action === 'open-dashboard') {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        // Send message to background script to open dashboard
        chrome.runtime.sendMessage({ type: 'open-dashboard' });
      }
      return;
    }

    // Toggle highlight and close panels if clicking the active one
    if (activeId === id) {
      if (activePopup) {
        if (typeof activePopup === 'number') {
          // It's a Chrome Window ID, tell background to close it
          chrome.runtime.sendMessage({ type: 'close-window', windowId: activePopup });
        } else if (!activePopup.closed) {
          activePopup.close();
        }
      }
      closePanel();
      sidebar.querySelectorAll('.nexus-sb-btn').forEach((b) => b.classList.remove('active'));
      activeId = null;
      activePopup = null;
      return;
    }

    // Close any existing popup or panel before opening a new one
    if (activePopup) {
      if (typeof activePopup === 'number') {
        chrome.runtime.sendMessage({ type: 'close-window', windowId: activePopup });
      } else if (!activePopup.closed) {
        activePopup.close();
      }
    }
    closePanel();

    // Set active icon
    sidebar.querySelectorAll('.nexus-sb-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeId = id;

    // WHATSAPP: Use Chrome Windows API Popup
    if (id === 'whatsapp') {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: 'open-whatsapp-popup', url: url }, (response) => {
          if (response && response.windowId) {
            activePopup = response.windowId;
            
            // Poll to check if the user closed the popup manually
            const checkClosed = setInterval(() => {
              chrome.runtime.sendMessage({ type: 'check-window', windowId: activePopup }, (res) => {
                if (res && res.closed) {
                  // Window was closed
                  sidebar.querySelectorAll('.nexus-sb-btn').forEach((b) => b.classList.remove('active'));
                  activeId = null;
                  activePopup = null;
                  clearInterval(checkClosed);
                }
              });
            }, 500);
          }
        });
      }
    } 
    // OTHERS: Use sliding Iframe Panel
    else {
      iframe.src = url;
      panel.classList.add('open');
      document.documentElement.classList.add('nexus-panel-open');
    }
  });

  function closePanel() {
    panel.classList.remove('open');
    document.documentElement.classList.remove('nexus-panel-open');
    iframe.src = '';
  }

  // Close panel when pressing Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeId) {
      if (activePopup) {
        if (typeof activePopup === 'number') {
          chrome.runtime.sendMessage({ type: 'close-window', windowId: activePopup });
        } else if (!activePopup.closed) {
          activePopup.close();
        }
      }
      closePanel();
      sidebar.querySelectorAll('.nexus-sb-btn').forEach((b) => b.classList.remove('active'));
      activeId = null;
    }
  });
})();

