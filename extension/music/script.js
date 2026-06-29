// Apply dynamic accent color if available
chrome.storage.local.get('accentColor', (res) => {
  if (res.accentColor) {
    document.documentElement.style.setProperty('--accent', res.accentColor);
  }
});
