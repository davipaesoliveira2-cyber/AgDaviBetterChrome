document.addEventListener('DOMContentLoaded', () => {
  const historyList = document.getElementById('history-list');
  const searchInput = document.getElementById('history-search');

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

  function renderHistory(query = '') {
    historyList.innerHTML = '<div class="loading">Buscando...</div>';
    
    // Search history over the last 30 days
    const microsecondsPerWeek = 1000 * 60 * 60 * 24 * 30;
    const startTime = (new Date).getTime() - microsecondsPerWeek;

    if (!chrome.history) {
      historyList.innerHTML = '<div class="loading" style="color:#ff0055;">Erro: Permissão de Histórico não carregada.<br>Acesse <b>chrome://extensions/</b> e recarregue (🔄) a extensão!</div>';
      return;
    }

    chrome.history.search({
      text: query,
      startTime: startTime,
      maxResults: 50
    }, (results) => {
      historyList.innerHTML = '';
      
      if (results.length === 0) {
        historyList.innerHTML = '<div class="loading">Nenhum resultado encontrado.</div>';
        return;
      }

      results.forEach((item) => {
        const a = document.createElement('a');
        a.href = item.url;
        a.target = '_blank';
        a.className = 'history-item';

        const title = document.createElement('div');
        title.className = 'history-title';
        title.textContent = item.title || item.url;

        const url = document.createElement('div');
        url.className = 'history-url';
        url.textContent = item.url;

        a.appendChild(title);
        a.appendChild(url);
        historyList.appendChild(a);
      });
    });
  }

  // Initial render
  renderHistory();

  // Search input event
  let timeout = null;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      renderHistory(e.target.value);
    }, 300);
  });
});
