document.addEventListener('DOMContentLoaded', () => {
  const iframe = document.getElementById('app-frame');
  const loading = document.getElementById('loading');

  // Read the requested URL from storage
  chrome.storage.local.get(['activePanelUrl'], (result) => {
    if (result.activePanelUrl) {
      iframe.src = result.activePanelUrl;
    } else {
      loading.innerText = 'No app selected.';
    }
  });

  // Listen for dynamic changes while the panel is already open
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.activePanelUrl) {
      loading.style.display = 'block';
      iframe.src = changes.activePanelUrl.newValue;
    }
  });

  iframe.onload = () => {
    loading.style.display = 'none';
  };
});
