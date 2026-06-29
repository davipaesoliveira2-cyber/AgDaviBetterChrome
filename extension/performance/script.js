document.addEventListener('DOMContentLoaded', () => {
  const cpuVal = document.getElementById('cpu-val');
  const cpuFill = document.getElementById('cpu-fill');
  const ramVal = document.getElementById('ram-val');
  const ramFill = document.getElementById('ram-fill');
  const cleanBtn = document.getElementById('clean-ram-btn');
  const statusMsg = document.getElementById('clean-status');

  // Request native status to ensure host is connected
  chrome.runtime.sendMessage({ type: 'get-native-status' });

  // Load custom styling if any
  chrome.storage.local.get(['accentColor', 'fontMain', 'fontDisplay'], (res) => {
    if (res.accentColor) {
      document.documentElement.style.setProperty('--accent-color', res.accentColor);
    }
    if (res.fontMain) {
      document.documentElement.style.setProperty('--font-main', res.fontMain);
    }
    if (res.fontDisplay) {
      document.documentElement.style.setProperty('--font-display', res.fontDisplay);
    }
  });

  // Fetch system stats from background script periodically
  function updateStats() {
    chrome.runtime.sendMessage({ type: 'get-system-stats' }, (response) => {
      if (response && response.cpu !== undefined) {
        const cpu = parseFloat(response.cpu.toFixed(1));
        const ram = parseFloat(response.ram.toFixed(1));

        cpuVal.textContent = cpu + '%';
        cpuFill.style.width = cpu + '%';
        
        // Color logic for CPU
        if (cpu > 80) cpuFill.style.backgroundColor = '#ff0055';
        else if (cpu > 50) cpuFill.style.backgroundColor = '#ffaa00';
        else cpuFill.style.backgroundColor = 'var(--accent-color)';

        ramVal.textContent = ram + '%';
        ramFill.style.width = ram + '%';
        
        // Color logic for RAM
        if (ram > 85) ramFill.style.backgroundColor = '#ff0055';
        else if (ram > 60) ramFill.style.backgroundColor = '#ffaa00';
        else ramFill.style.backgroundColor = 'var(--accent-color)';
      }
    });
  }
  setInterval(updateStats, 1500);
  updateStats();

  // Clean RAM by discarding inactive tabs
  cleanBtn.addEventListener('click', () => {
    cleanBtn.disabled = true;
    cleanBtn.style.opacity = '0.5';
    statusMsg.textContent = 'Procurando guias inativas...';
    statusMsg.style.color = '#a0a5b5';

    chrome.tabs.query({ active: false, discarded: false }, (tabs) => {
      let discardedCount = 0;
      
      // Ignore tabs that are playing audio or are pinned
      const tabsToDiscard = tabs.filter(t => !t.audible && !t.pinned);

      if (tabsToDiscard.length === 0) {
        statusMsg.textContent = 'Nenhuma guia inativa encontrada.';
        statusMsg.style.color = '#ffaa00';
        resetBtn();
        return;
      }

      tabsToDiscard.forEach((tab) => {
        chrome.tabs.discard(tab.id, () => {
          discardedCount++;
          if (discardedCount === tabsToDiscard.length) {
            statusMsg.textContent = `🧹 ${discardedCount} guia(s) congelada(s)! Memória liberada.`;
            statusMsg.style.color = '#00ffaa';
            resetBtn();
          }
        });
      });
    });
  });

  function resetBtn() {
    setTimeout(() => {
      cleanBtn.disabled = false;
      cleanBtn.style.opacity = '1';
      setTimeout(() => {
        statusMsg.textContent = '';
      }, 4000);
    }, 500);
  }
});
