// ============================================
// Nexus Browser - Web App Tweaks (Content Script)
// Fixes layouts for sites like WhatsApp when opened in the narrow sidebar popup
// ============================================

(function () {
  // Only apply tweaks if this window was opened by our sidebar popup
  if (!window.name.startsWith('nexus-')) return;

  const appName = window.name.split('-')[1]; // e.g., 'whatsapp', 'discord'

  document.documentElement.classList.add('nexus-popup-mode');
  if (appName) {
    document.documentElement.classList.add(`nexus-${appName}`);
  }

  // Specific logic for WhatsApp to handle the "mobile-like" back button experience
  if (appName === 'whatsapp') {
    // Inject floating back button
    const backBtn = document.createElement('div');
    backBtn.id = 'nexus-wa-floating-back';
    // SVG icon for back arrow
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"></path></svg>';
    document.body.appendChild(backBtn);

    backBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      document.body.classList.remove('nexus-chat-open');
      // Wait for slide-out animation to finish before sending Escape to close the chat
      setTimeout(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }, 300);
    });

    const observer = new MutationObserver(() => {
      // Find left pane using #side
      const sideEl = document.getElementById('side');
      if (sideEl) {
        // Tag the top-level container of the left side
        const leftPane = sideEl.parentElement;
        if (leftPane && !leftPane.classList.contains('nexus-left-pane')) {
          leftPane.classList.add('nexus-left-pane');
        }
      }

      // Check if a chat is active by looking for #main
      const mainEl = document.getElementById('main');
      if (mainEl && !document.body.classList.contains('nexus-chat-open')) {
        // Chat opened! Wait a tiny bit for DOM to settle, then animate
        setTimeout(() => {
          document.body.classList.add('nexus-chat-open');
        }, 50);
      } else if (!mainEl && document.body.classList.contains('nexus-chat-open')) {
        // Chat was closed externally
        document.body.classList.remove('nexus-chat-open');
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Specific logic for Music players to go back to the hub
  if (appName === 'music') {
    const backBtn = document.createElement('div');
    backBtn.id = 'nexus-music-back';
    backBtn.title = 'Voltar para o Hub de Música';
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"></path></svg>';
    document.body.appendChild(backBtn);

    backBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      // Use window.location.href instead of history.back() to ensure we return to the hub properly
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        window.location.href = chrome.runtime.getURL('music/index.html');
      } else {
        history.back();
      }
    });
  }
})();
