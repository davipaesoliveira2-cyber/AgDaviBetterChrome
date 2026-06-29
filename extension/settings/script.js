// ============================================
// Nexus Settings Page Logic
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  const toast = document.getElementById('toast');

  function showToast(msg) {
    toast.textContent = msg || 'Configuração salva!';
    toast.classList.remove('hidden');
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.classList.add('hidden'), 400);
    }, 2000);
  }

  // ============================================
  // 1. Custom Colors (Accent, Sidebar, Widget, Logo)
  // ============================================
  const accentPicker = document.getElementById('accent-color-picker');
  const sidebarPicker = document.getElementById('sidebar-color-picker');
  const widgetPicker = document.getElementById('widget-color-picker');
  const logoPicker = document.getElementById('logo-color-picker');

  const btnResetAccent = document.getElementById('reset-accent-color');
  const btnResetSidebar = document.getElementById('reset-sidebar-color');
  const btnResetWidget = document.getElementById('reset-widget-color');
  const btnResetLogo = document.getElementById('reset-logo-color');

  const defaultColors = {
    accentColor: '#ff0055',
    sidebarColor: '#1a1d24',
    widgetColor: '#1a1d24',
    logoColor: '#ff0055'
  };

  const storedColors = await chrome.storage.local.get(['accentColor', 'sidebarColor', 'widgetColor', 'logoColor']);
  
  if (storedColors.accentColor) accentPicker.value = storedColors.accentColor;
  if (storedColors.sidebarColor) sidebarPicker.value = storedColors.sidebarColor;
  if (storedColors.widgetColor) widgetPicker.value = storedColors.widgetColor;
  if (storedColors.logoColor) logoPicker.value = storedColors.logoColor;

  document.documentElement.style.setProperty('--accent-color', accentPicker.value);
  document.documentElement.style.setProperty('--sidebar-bg', sidebarPicker.value);
  document.documentElement.style.setProperty('--widget-bg', widgetPicker.value);
  document.documentElement.style.setProperty('--logo-color', logoPicker.value);

  function setupColorPicker(picker, resetBtn, storageKey, cssVar, defaultVal) {
    picker.addEventListener('input', (e) => {
      const val = e.target.value;
      document.documentElement.style.setProperty(cssVar, val);
      chrome.storage.local.set({ [storageKey]: val });
    });
    
    picker.addEventListener('change', () => {
      showToast('Cor alterada!');
    });

    resetBtn.addEventListener('click', () => {
      picker.value = defaultVal;
      document.documentElement.style.setProperty(cssVar, defaultVal);
      chrome.storage.local.set({ [storageKey]: defaultVal });
      showToast('Cor resetada!');
    });
  }

  setupColorPicker(accentPicker, btnResetAccent, 'accentColor', '--accent-color', defaultColors.accentColor);
  setupColorPicker(sidebarPicker, btnResetSidebar, 'sidebarColor', '--sidebar-bg', defaultColors.sidebarColor);
  setupColorPicker(widgetPicker, btnResetWidget, 'widgetColor', '--widget-bg', defaultColors.widgetColor);
  setupColorPicker(logoPicker, btnResetLogo, 'logoColor', '--logo-color', defaultColors.logoColor);

  // ============================================
  // 2. Wallpaper
  // ============================================
  const wallpaperUpload = document.getElementById('wallpaper-upload');
  const clearWallpaperBtn = document.getElementById('clear-wallpaper');
  const wallpaperFitSelect = document.getElementById('wallpaper-fit');

  // Load wallpaper fit
  const fitStored = await chrome.storage.local.get('wallpaperFit');
  if (fitStored.wallpaperFit && wallpaperFitSelect) {
    wallpaperFitSelect.value = fitStored.wallpaperFit;
  }

  if (wallpaperFitSelect) {
    wallpaperFitSelect.addEventListener('change', () => {
      chrome.storage.local.set({ wallpaperFit: wallpaperFitSelect.value });
      showToast('Ajuste de imagem salvo!');
    });
  }

  if (wallpaperUpload) {
    wallpaperUpload.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (file.type.startsWith('video/')) {
        if (file.size > 250 * 1024 * 1024) {
          alert('O vídeo é muito grande! Tamanho máximo: 250MB.');
          wallpaperUpload.value = '';
          return;
        }
        try {
          showToast('Salvando vídeo...');
          await window.NexusDB.set('bg_video', file);
          chrome.storage.local.set({ wallpaperType: 'video', wallpaper: null, youtubeBg: null }, () => {
            showToast('Vídeo salvo com sucesso!');
          });
        } catch(err) {
          console.error(err);
          alert('Erro ao salvar o vídeo.');
        }
      } else {
        const reader = new FileReader();
        reader.onload = function(event) {
          const base64 = event.target.result;
          try {
            chrome.storage.local.set({ wallpaperType: 'image', wallpaper: base64, youtubeBg: null }, () => {
              if (chrome.runtime.lastError) {
                alert('A imagem é muito grande! Escolha uma menor.');
              } else {
                showToast('Wallpaper atualizado!');
              }
            });
          } catch (err) {
            alert('Erro ao salvar imagem.');
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  const youtubeUrlInput = document.getElementById('youtube-url');
  const saveYoutubeBtn = document.getElementById('save-youtube');

  if (saveYoutubeBtn && youtubeUrlInput) {
    saveYoutubeBtn.addEventListener('click', () => {
      let url = youtubeUrlInput.value.trim();
      if (!url) return;
      
      let videoId = '';
      try {
        if (url.includes('v=')) {
          videoId = new URL(url).searchParams.get('v');
        } else if (url.includes('youtu.be/')) {
          videoId = url.split('youtu.be/')[1].split('?')[0];
        }
      } catch(e) {}
      
      if (videoId) {
        chrome.storage.local.set({ wallpaperType: 'youtube', youtubeBg: videoId, wallpaper: null }, () => {
          showToast('YouTube salvo!');
          youtubeUrlInput.value = '';
        });
      } else {
        alert('URL do YouTube inválida!');
      }
    });
  }

  if (clearWallpaperBtn) {
    clearWallpaperBtn.addEventListener('click', async () => {
      await window.NexusDB.remove('bg_video');
      chrome.storage.local.remove(['wallpaper', 'wallpaperType', 'youtubeBg'], () => {
        if (wallpaperUpload) wallpaperUpload.value = '';
        showToast('Wallpaper removido!');
      });
    });
  }

  // ============================================
  // Typography
  // ============================================
  const fontMainSelect = document.getElementById('font-main-select');
  const fontMainGroup = document.getElementById('font-main-custom-group');
  const fontMainUrl = document.getElementById('font-main-url');
  const fontMainName = document.getElementById('font-main-name');

  const fontDisplaySelect = document.getElementById('font-display-select');
  const fontDisplayGroup = document.getElementById('font-display-custom-group');
  const fontDisplayUrl = document.getElementById('font-display-url');
  const fontDisplayName = document.getElementById('font-display-name');

  const saveFontsBtn = document.getElementById('save-fonts');

  if (fontMainSelect) {
    const fontStored = await chrome.storage.local.get(['fontMain', 'fontMainUrl', 'fontDisplay', 'fontDisplayUrl']);

    // Load initial states
    if (fontStored.fontMainUrl) {
      fontMainSelect.value = 'custom';
      fontMainGroup.style.display = 'flex';
      fontMainUrl.value = fontStored.fontMainUrl;
      fontMainName.value = fontStored.fontMain ? fontStored.fontMain.split(',')[0].replace(/['"]/g, '') : '';
    } else if (fontStored.fontMain) {
      fontMainSelect.value = fontStored.fontMain;
    }

    if (fontStored.fontDisplayUrl) {
      fontDisplaySelect.value = 'custom';
      fontDisplayGroup.style.display = 'flex';
      fontDisplayUrl.value = fontStored.fontDisplayUrl;
      fontDisplayName.value = fontStored.fontDisplay ? fontStored.fontDisplay.split(',')[0].replace(/['"]/g, '') : '';
    } else if (fontStored.fontDisplay) {
      fontDisplaySelect.value = fontStored.fontDisplay;
    }

    // Event Listeners
    fontMainSelect.addEventListener('change', () => {
      fontMainGroup.style.display = fontMainSelect.value === 'custom' ? 'flex' : 'none';
    });

    fontDisplaySelect.addEventListener('change', () => {
      fontDisplayGroup.style.display = fontDisplaySelect.value === 'custom' ? 'flex' : 'none';
    });

    saveFontsBtn.addEventListener('click', () => {
      const toSave = {};
      if (fontMainSelect.value === 'custom') {
        toSave.fontMainUrl = fontMainUrl.value;
        toSave.fontMain = `'${fontMainName.value}', sans-serif`;
      } else {
        toSave.fontMainUrl = null;
        toSave.fontMain = fontMainSelect.value;
      }

      if (fontDisplaySelect.value === 'custom') {
        toSave.fontDisplayUrl = fontDisplayUrl.value;
        toSave.fontDisplay = `'${fontDisplayName.value}', sans-serif`;
      } else {
        toSave.fontDisplayUrl = null;
        toSave.fontDisplay = fontDisplaySelect.value;
      }

      chrome.storage.local.set(toSave, () => {
        showToast('Fontes aplicadas!');
        
        // Apply instantly to current Settings page
        if (toSave.fontMainUrl) {
          let link = document.getElementById('custom-font-main');
          if (!link) { link = document.createElement('link'); link.id = 'custom-font-main'; link.rel = 'stylesheet'; document.head.appendChild(link); }
          link.href = toSave.fontMainUrl;
        }
        if (toSave.fontDisplayUrl) {
          let link = document.getElementById('custom-font-display');
          if (!link) { link = document.createElement('link'); link.id = 'custom-font-display'; link.rel = 'stylesheet'; document.head.appendChild(link); }
          link.href = toSave.fontDisplayUrl;
        }
        
        if (toSave.fontMain) document.documentElement.style.setProperty('--font-main', toSave.fontMain);
        if (toSave.fontDisplay) document.documentElement.style.setProperty('--font-display', toSave.fontDisplay);
      });
    });
  }

  // ============================================
  // Layout Options
  // ============================================
  const layoutSidebarSelect = document.getElementById('layout-sidebar-select');
  const layoutSearchSelect = document.getElementById('layout-search-select');

  if (layoutSidebarSelect && layoutSearchSelect) {
    const layoutStored = await chrome.storage.local.get(['layoutSidebar', 'layoutSearch']);
    
    if (layoutStored.layoutSidebar) layoutSidebarSelect.value = layoutStored.layoutSidebar;
    if (layoutStored.layoutSearch) layoutSearchSelect.value = layoutStored.layoutSearch;

    layoutSidebarSelect.addEventListener('change', () => {
      chrome.storage.local.set({ layoutSidebar: layoutSidebarSelect.value });
      showToast('Posição do painel atualizada!');
    });

    layoutSearchSelect.addEventListener('change', () => {
      chrome.storage.local.set({ layoutSearch: layoutSearchSelect.value });
      showToast('Posição da pesquisa atualizada!');
    });
  }

  const aiSearchToggle = document.getElementById('ai-search-toggle');
  if (aiSearchToggle) {
    const aiStored = await chrome.storage.local.get('aiSearchEnabled');
    // Default to true if not set
    aiSearchToggle.checked = aiStored.aiSearchEnabled !== false;

    aiSearchToggle.addEventListener('change', () => {
      chrome.storage.local.set({ aiSearchEnabled: aiSearchToggle.checked });
      showToast('Configuração de IA atualizada!');
    });
  }

  // ============================================
  // Audio Options
  // ============================================
  const bgMusicToggle = document.getElementById('bg-music-toggle');
  const bgMusicVolume = document.getElementById('bg-music-volume');
  const bgMusicTheme = document.getElementById('bg-music-theme');
  const typingSoundToggle = document.getElementById('typing-sound-toggle');
  const typingSoundTheme = document.getElementById('typing-sound-theme');
  const clickSoundToggle = document.getElementById('click-sound-toggle');
  const clickSoundTheme = document.getElementById('click-sound-theme');
  const uiSoundVolume = document.getElementById('ui-sound-volume');

  if (bgMusicToggle) {
    const audioStored = await chrome.storage.local.get([
      'bgMusicEnabled', 'bgMusicVolume', 'typingSoundEnabled', 'clickSoundEnabled', 'uiSoundVolume',
      'bgMusicTheme', 'typingSoundTheme', 'clickSoundTheme'
    ]);

    bgMusicToggle.checked = audioStored.bgMusicEnabled !== false;
    bgMusicVolume.value = audioStored.bgMusicVolume !== undefined ? audioStored.bgMusicVolume : 0.5;
    bgMusicTheme.value = audioStored.bgMusicTheme || 'none';
    
    typingSoundToggle.checked = audioStored.typingSoundEnabled !== false;
    typingSoundTheme.value = audioStored.typingSoundTheme || 'gx_classic';
    
    clickSoundToggle.checked = audioStored.clickSoundEnabled !== false;
    clickSoundTheme.value = audioStored.clickSoundTheme || 'gx_heavy';
    
    uiSoundVolume.value = audioStored.uiSoundVolume !== undefined ? audioStored.uiSoundVolume : 0.6;

    bgMusicToggle.addEventListener('change', () => {
      chrome.storage.local.set({ bgMusicEnabled: bgMusicToggle.checked });
      showToast('Música de Fundo atualizada!');
    });

    bgMusicVolume.addEventListener('change', () => {
      chrome.storage.local.set({ bgMusicVolume: parseFloat(bgMusicVolume.value) });
    });

    bgMusicTheme.addEventListener('change', () => {
      chrome.storage.local.set({ bgMusicTheme: bgMusicTheme.value });
      showToast('Tema de Fundo atualizado!');
    });

    typingSoundToggle.addEventListener('change', () => {
      chrome.storage.local.set({ typingSoundEnabled: typingSoundToggle.checked });
      showToast('Som de Digitação atualizado!');
    });

    typingSoundTheme.addEventListener('change', () => {
      chrome.storage.local.set({ typingSoundTheme: typingSoundTheme.value });
      showToast('Tema de Digitação atualizado!');
    });

    clickSoundToggle.addEventListener('change', () => {
      chrome.storage.local.set({ clickSoundEnabled: clickSoundToggle.checked });
      showToast('Som de Clique atualizado!');
    });

    clickSoundTheme.addEventListener('change', () => {
      chrome.storage.local.set({ clickSoundTheme: clickSoundTheme.value });
      showToast('Tema de Clique atualizado!');
    });

    uiSoundVolume.addEventListener('change', () => {
      chrome.storage.local.set({ uiSoundVolume: parseFloat(uiSoundVolume.value) });
    });

    const bgMusicUpload = document.getElementById('bg-music-upload');
    const typingSoundUpload = document.getElementById('typing-sound-upload');
    const clickSoundUpload = document.getElementById('click-sound-upload');

    async function handleAudioUpload(inputEl, dbKey, successMsg, themeSelectEl) {
      if (!inputEl) return;
      inputEl.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 50 * 1024 * 1024) {
          alert('Áudio muito grande! Máximo de 50MB.');
          inputEl.value = '';
          return;
        }
        try {
          showToast('Salvando áudio...');
          await window.NexusDB.set(dbKey, file);
          chrome.storage.local.set({ [dbKey + 'Custom']: true }, () => {
            showToast(successMsg);
            inputEl.value = '';
            if (themeSelectEl) {
              themeSelectEl.value = 'custom';
              chrome.storage.local.set({ [themeSelectEl.id.replace(/-/g, '').replace('theme', 'Theme')]: 'custom' });
              // Wait, the id is bg-music-theme -> bgMusicTheme
              const camelId = themeSelectEl.id.split('-').map((s,i) => i===0?s:s[0].toUpperCase()+s.slice(1)).join('');
              chrome.storage.local.set({ [camelId]: 'custom' });
            }
          });
        } catch (err) {
          console.error(err);
          alert('Erro ao salvar áudio.');
        }
      });
    }

    handleAudioUpload(bgMusicUpload, 'audio_bgMusic', 'Música salva!', bgMusicTheme);
    handleAudioUpload(typingSoundUpload, 'audio_typing', 'Som de digitação salvo!', typingSoundTheme);
    handleAudioUpload(clickSoundUpload, 'audio_click', 'Som de clique salvo!', clickSoundTheme);
  }

  // ============================================
  // 3. Sidebar Icon Toggles
  // ============================================
  const sidebarToggles = document.querySelectorAll('.toggle-row input[data-sidebar]');
  const sidebarResult = await chrome.storage.local.get('sidebarIcons');
  const sidebarState = sidebarResult.sidebarIcons || {
    youtube: true,
    whatsapp: true,
    discord: true,
    twitch: true,
    music: true
  };

  sidebarToggles.forEach(toggle => {
    const key = toggle.dataset.sidebar;
    toggle.checked = sidebarState[key] !== false;

    toggle.addEventListener('change', () => {
      sidebarState[key] = toggle.checked;
      chrome.storage.local.set({ sidebarIcons: sidebarState });
      showToast(`${key.charAt(0).toUpperCase() + key.slice(1)} ${toggle.checked ? 'ativado' : 'desativado'}!`);
    });
  });

  // ============================================
  // 4. Ad Blocker Toggle
  // ============================================
  const adblockToggle = document.getElementById('adblocker-toggle');
  const adsBlockedEl = document.getElementById('ads-blocked-count');

  const adResult = await chrome.storage.local.get(['adBlockerEnabled', 'adsBlockedCount']);
  const adEnabled = adResult.adBlockerEnabled !== false; // default true
  adblockToggle.checked = adEnabled;

  // Display count
  adsBlockedEl.textContent = (adResult.adsBlockedCount || 0).toLocaleString();

  adblockToggle.addEventListener('change', () => {
    const enabled = adblockToggle.checked;
    chrome.storage.local.set({ adBlockerEnabled: enabled });

    // Tell background to enable/disable ruleset
    chrome.runtime.sendMessage({ type: 'toggle-adblocker', enabled });
    showToast(enabled ? 'Bloqueador ativado!' : 'Bloqueador desativado!');
  });

  // ============================================
  // 5. Tab Suspender
  // ============================================
  const suspenderToggle = document.getElementById('suspender-toggle');
  const suspenderTimeout = document.getElementById('suspender-timeout');
  const tabsSuspendedEl = document.getElementById('tabs-suspended-count');

  const suspResult = await chrome.storage.local.get(['tabSuspenderEnabled', 'tabSuspenderTimeout', 'tabsSuspendedCount']);
  suspenderToggle.checked = suspResult.tabSuspenderEnabled !== false; // default true
  suspenderTimeout.value = suspResult.tabSuspenderTimeout || '30';
  tabsSuspendedEl.textContent = suspResult.tabsSuspendedCount || '0';

  suspenderToggle.addEventListener('change', () => {
    chrome.storage.local.set({ tabSuspenderEnabled: suspenderToggle.checked });
    chrome.runtime.sendMessage({ type: 'update-suspender', enabled: suspenderToggle.checked });
    showToast(suspenderToggle.checked ? 'Suspensor ativado!' : 'Suspensor desativado!');
  });

  suspenderTimeout.addEventListener('change', () => {
    const val = parseInt(suspenderTimeout.value);
    chrome.storage.local.set({ tabSuspenderTimeout: val });
    chrome.runtime.sendMessage({ type: 'update-suspender-timeout', timeout: val });
    showToast('Tempo atualizado!');
  });

  // Refresh suspended count every 5 seconds
  setInterval(async () => {
    const r = await chrome.storage.local.get('tabsSuspendedCount');
    tabsSuspendedEl.textContent = r.tabsSuspendedCount || '0';
  }, 5000);

  // ============================================
  // 6. Startup Manager
  // ============================================
  const startupUrlInput = document.getElementById('startup-url-input');
  const addStartupUrlBtn = document.getElementById('add-startup-url');
  const startupUrlList = document.getElementById('startup-url-list');

  let startupUrls = [];

  const renderStartupUrls = () => {
    if (!startupUrlList) return;
    startupUrlList.innerHTML = '';
    
    if (startupUrls.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Nenhuma URL adicionada.';
      li.style.color = 'var(--text-secondary)';
      li.style.fontSize = '0.9rem';
      startupUrlList.appendChild(li);
      return;
    }

    startupUrls.forEach((url, index) => {
      const li = document.createElement('li');
      li.style.display = 'flex';
      li.style.justifyContent = 'space-between';
      li.style.alignItems = 'center';
      li.style.background = 'rgba(255, 255, 255, 0.05)';
      li.style.padding = '8px 12px';
      li.style.borderRadius = '4px';
      li.style.border = '1px solid rgba(255, 255, 255, 0.1)';

      const link = document.createElement('span');
      link.textContent = url;
      link.style.overflow = 'hidden';
      link.style.textOverflow = 'ellipsis';
      link.style.whiteSpace = 'nowrap';
      link.style.flex = '1';
      link.style.marginRight = '10px';

      const removeBtn = document.createElement('button');
      removeBtn.innerHTML = '🗑️';
      removeBtn.style.background = 'transparent';
      removeBtn.style.border = 'none';
      removeBtn.style.cursor = 'pointer';
      removeBtn.style.filter = 'grayscale(1)';
      removeBtn.style.transition = 'filter 0.2s';
      removeBtn.onmouseenter = () => removeBtn.style.filter = 'grayscale(0)';
      removeBtn.onmouseleave = () => removeBtn.style.filter = 'grayscale(1)';
      
      removeBtn.addEventListener('click', () => {
        startupUrls.splice(index, 1);
        chrome.storage.local.set({ startupUrls }, () => {
          renderStartupUrls();
          showToast('URL removida!');
        });
      });

      li.appendChild(link);
      li.appendChild(removeBtn);
      startupUrlList.appendChild(li);
    });
  };

  if (startupUrlList) {
    const storedUrls = await chrome.storage.local.get('startupUrls');
    startupUrls = storedUrls.startupUrls || [];
    renderStartupUrls();

    addStartupUrlBtn.addEventListener('click', () => {
      let newUrl = startupUrlInput.value.trim();
      if (!newUrl) return;
      
      if (!newUrl.startsWith('http://') && !newUrl.startsWith('https://')) {
        newUrl = 'https://' + newUrl;
      }

      startupUrls.push(newUrl);
      chrome.storage.local.set({ startupUrls }, () => {
        startupUrlInput.value = '';
        renderStartupUrls();
        showToast('URL adicionada!');
      });
    });

    startupUrlInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addStartupUrlBtn.click();
      }
    });
  }

});
