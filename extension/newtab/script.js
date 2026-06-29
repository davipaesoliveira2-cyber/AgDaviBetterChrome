document.addEventListener('DOMContentLoaded', () => {
  // ============================================
  // Time Widget
  // ============================================
  const timeEl = document.getElementById('time-widget');
  function updateTime() {
    const now = new Date();
    timeEl.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  setInterval(updateTime, 1000);
  updateTime();

  // ============================================
  // Weather Widget
  // ============================================
  const weatherIcon = document.getElementById('weather-icon');
  const weatherTemp = document.getElementById('weather-temp');

  async function fetchWeather() {
    try {
      // 1. Get location via IP (using geojs which has no strict rate limits)
      const locRes = await fetch('https://get.geojs.io/v1/ip/geo.json');
      const locData = await locRes.json();
      const lat = locData.latitude;
      const lon = locData.longitude;

      if (!lat || !lon) throw new Error('Location not found');

      // 2. Get weather via Open-Meteo
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
      const weatherData = await weatherRes.json();
      
      const temp = Math.round(weatherData.current_weather.temperature);
      const code = weatherData.current_weather.weathercode;

      // Map WMO Weather codes to simple emoji icons
      let icon = '☀️';
      if (code === 1 || code === 2) icon = '⛅';
      else if (code === 3) icon = '☁️';
      else if (code >= 45 && code <= 48) icon = '🌫️';
      else if (code >= 51 && code <= 67) icon = '🌧️';
      else if (code >= 71 && code <= 77) icon = '❄️';
      else if (code >= 80 && code <= 82) icon = '🌦️';
      else if (code >= 95) icon = '⛈️';

      weatherIcon.innerText = icon;
      weatherTemp.innerText = `${temp}°C`;
    } catch (e) {
      console.error('Failed to fetch weather:', e);
      weatherIcon.innerText = '☁️';
      weatherTemp.innerText = '--°C';
    }
  }
  fetchWeather();

  // ============================================
  // Search
  // ============================================
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');

  searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (!query) return;

    const aiStored = await chrome.storage.local.get('aiSearchEnabled');
    const noAi = aiStored.aiSearchEnabled === false ? '&udm=14' : '';

    // If it looks like a URL, go there. Otherwise, search Google.
    const urlPattern = /^((https?:\/\/)?[\w-]+(\.[\w-]+)+\.?(:\d+)?(\/\S*)?)$/i;
    if (urlPattern.test(query) && !query.includes(' ')) {
      let url = query;
      if (!url.startsWith('http')) url = 'https://' + url;
      window.location.href = url;
    } else {
      window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}${noAi}`;
    }
  });

  const aiBtn = document.getElementById('newtab-ai-btn');
  if (aiBtn) {
    chrome.storage.local.get('aiSearchEnabled', (res) => {
      const enabled = res.aiSearchEnabled !== false;
      aiBtn.style.opacity = enabled ? '1' : '0.4';
      aiBtn.style.textShadow = enabled ? '0 0 10px #ff0055' : 'none';
      aiBtn.title = enabled ? 'IA: Ativada' : 'IA: Desativada';
    });

    aiBtn.addEventListener('click', () => {
      chrome.storage.local.get('aiSearchEnabled', (res) => {
        const enabled = res.aiSearchEnabled !== false;
        chrome.storage.local.set({ aiSearchEnabled: !enabled });
      });
    });
  }

  // ============================================
  // Speed Dial
  // ============================================
  const speedDialContainer = document.getElementById('speed-dial');
  const addModal = document.getElementById('add-modal');
  const nameInput = document.getElementById('shortcut-name');
  const urlInput = document.getElementById('shortcut-url');
  const cancelBtn = document.getElementById('modal-cancel');
  const addBtn = document.getElementById('modal-add');

  let favorites = [];

  const defaultFavorites = [
    { title: 'YouTube', url: 'https://youtube.com', icon: 'youtube.com' },
    { title: 'Twitch', url: 'https://twitch.tv', icon: 'twitch.tv' },
    { title: 'Reddit', url: 'https://reddit.com', icon: 'reddit.com' },
    { title: 'Netflix', url: 'https://netflix.com', icon: 'netflix.com' }
  ];

  async function loadFavorites() {
    const result = await chrome.storage.local.get('newtabFavorites');
    favorites = result.newtabFavorites || defaultFavorites;
    renderSpeedDial();
  }

  function saveFavorites() {
    chrome.storage.local.set({ newtabFavorites: favorites });
    renderSpeedDial();
  }

  function renderSpeedDial() {
    speedDialContainer.innerHTML = '';
    
    favorites.forEach((fav, index) => {
      const a = document.createElement('a');
      a.href = fav.url;
      a.className = 'sd-item';
      
      const iconUrl = `https://www.google.com/s2/favicons?domain=${fav.icon}&sz=64`;
      
      a.innerHTML = `
        <div class="sd-icon">
          <img src="${iconUrl}" alt="${fav.title}" onerror="this.style.display='none'; this.parentElement.innerText='${fav.title[0]}'">
        </div>
        <div class="sd-title">${fav.title}</div>
      `;

      // Delete Button
      const delBtn = document.createElement('div');
      delBtn.className = 'sd-delete';
      delBtn.innerHTML = '×';
      delBtn.title = 'Remover';
      delBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        favorites.splice(index, 1);
        saveFavorites();
      });
      a.appendChild(delBtn);

      speedDialContainer.appendChild(a);
    });

    // Add button
    const addShortcutBtn = document.createElement('div');
    addShortcutBtn.className = 'sd-item';
    addShortcutBtn.innerHTML = `
      <div class="sd-icon">+</div>
      <div class="sd-title">Adicionar</div>
    `;
    addShortcutBtn.addEventListener('click', () => {
      nameInput.value = '';
      urlInput.value = '';
      addModal.classList.remove('hidden');
      nameInput.focus();
    });
    speedDialContainer.appendChild(addShortcutBtn);
  }

  // Modal logic
  cancelBtn.addEventListener('click', () => {
    addModal.classList.add('hidden');
  });

  addBtn.addEventListener('click', () => {
    const title = nameInput.value.trim();
    let url = urlInput.value.trim();
    
    if (!title || !url) {
      alert('Preencha nome e URL!');
      return;
    }

    if (!url.startsWith('http')) {
      url = 'https://' + url;
    }

    // Extract domain for favicon
    let icon = url;
    try {
      icon = new URL(url).hostname;
    } catch(e) {}

    favorites.push({ title, url, icon });
    saveFavorites();
    addModal.classList.add('hidden');
  });

  // Close modal when clicking outside
  addModal.addEventListener('click', (e) => {
    if (e.target === addModal) {
      addModal.classList.add('hidden');
    }
  });

  loadFavorites();
  
  // Load accent color and wallpaper
  async function applyWallpaper(type, wallpaperBase64, youtubeId, fit) {
    // Clean up existing video/iframe
    const existingVideo = document.getElementById('nexus-bg-video');
    if (existingVideo) existingVideo.remove();
    const existingIframe = document.getElementById('nexus-bg-youtube');
    if (existingIframe) existingIframe.remove();
    
    if (type === 'video') {
      document.body.classList.add('has-wallpaper');
      document.body.style.backgroundImage = '';
      
      try {
        const videoBlob = await window.NexusDB.get('bg_video');
        if (videoBlob) {
          const videoUrl = URL.createObjectURL(videoBlob);
          const video = document.createElement('video');
          video.id = 'nexus-bg-video';
          video.src = videoUrl;
          video.autoplay = true;
          video.loop = true;
          video.muted = true;
          video.style.position = 'absolute';
          video.style.top = '0';
          video.style.left = '0';
          video.style.width = '100%';
          video.style.height = '100%';
          video.style.objectFit = fit === 'fill' ? 'fill' : (fit === 'contain' ? 'contain' : 'cover');
          video.style.zIndex = '-2';
          document.body.insertBefore(video, document.body.firstChild);
        }
      } catch (err) {
        console.error("Failed to load video:", err);
      }
    } else if (type === 'youtube' && youtubeId) {
      document.body.classList.add('has-wallpaper');
      document.body.style.backgroundImage = '';
      
      const iframe = document.createElement('iframe');
      iframe.id = 'nexus-bg-youtube';
      // Enable autoplay, loop, mute, and hide controls.
      iframe.src = `https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0&iv_load_policy=3&modestbranding=1`;
      iframe.frameBorder = '0';
      iframe.allow = 'autoplay; encrypted-media';
      iframe.style.position = 'absolute';
      iframe.style.top = '50%';
      iframe.style.left = '50%';
      iframe.style.width = '100vw';
      iframe.style.height = '100vh';
      iframe.style.transform = 'translate(-50%, -50%) scale(1.2)'; // Scale up to hide black bars
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-2';
      
      // If fit is contain, don't scale it up
      if (fit === 'contain') {
        iframe.style.transform = 'translate(-50%, -50%) scale(1)';
      }
      
      document.body.insertBefore(iframe, document.body.firstChild);
      
    } else if (type === 'image' && wallpaperBase64) {
      document.body.classList.add('has-wallpaper');
      document.body.style.backgroundImage = `url(${wallpaperBase64})`;
      document.body.style.backgroundSize = fit === 'fill' ? '100% 100%' : (fit || 'cover');
      if (fit === 'contain' || fit === 'none') {
        document.body.style.backgroundRepeat = 'no-repeat';
        document.body.style.backgroundPosition = 'center';
      } else {
        document.body.style.backgroundPosition = 'center';
      }
    } else {
      document.body.classList.remove('has-wallpaper');
      document.body.style.backgroundImage = '';
    }
  }

  // Load customizations
  chrome.storage.local.get(['accentColor', 'sidebarColor', 'widgetColor', 'logoColor', 'wallpaperType', 'wallpaper', 'youtubeBg', 'wallpaperFit', 'fontMain', 'fontMainUrl', 'fontDisplay', 'fontDisplayUrl', 'layoutSearch'], (res) => {
    if (res.accentColor) {
      document.documentElement.style.setProperty('--accent', res.accentColor);
      document.documentElement.style.setProperty('--accent-color', res.accentColor);
    }
    if (res.sidebarColor) {
      document.documentElement.style.setProperty('--sidebar-bg', res.sidebarColor);
    }
    if (res.widgetColor) {
      document.documentElement.style.setProperty('--widget-bg', res.widgetColor);
    }
    if (res.logoColor) {
      document.documentElement.style.setProperty('--logo-color', res.logoColor);
    }
    
    if (res.fontMainUrl) {
      let link = document.createElement('link'); link.rel = 'stylesheet'; link.href = res.fontMainUrl; document.head.appendChild(link);
    }
    if (res.fontDisplayUrl) {
      let link = document.createElement('link'); link.rel = 'stylesheet'; link.href = res.fontDisplayUrl; document.head.appendChild(link);
    }
    if (res.fontMain) document.documentElement.style.setProperty('--font-main', res.fontMain);
    if (res.fontDisplay) document.documentElement.style.setProperty('--font-display', res.fontDisplay);

    const mainContent = document.querySelector('.main-content');
    if (mainContent && res.layoutSearch) {
      mainContent.classList.add(`search-pos-${res.layoutSearch}`);
    }

    applyWallpaper(res.wallpaperType || (res.wallpaper ? 'image' : null), res.wallpaper, res.youtubeBg, res.wallpaperFit);
  });

  // Listen for changes
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      if (changes.accentColor) {
        document.documentElement.style.setProperty('--accent', changes.accentColor.newValue);
        document.documentElement.style.setProperty('--accent-color', changes.accentColor.newValue);
      }
      if (changes.sidebarColor) {
        document.documentElement.style.setProperty('--sidebar-bg', changes.sidebarColor.newValue);
      }
      if (changes.widgetColor) {
        document.documentElement.style.setProperty('--widget-bg', changes.widgetColor.newValue);
      }
      if (changes.logoColor) {
        document.documentElement.style.setProperty('--logo-color', changes.logoColor.newValue);
      }
      
      if (changes.fontMainUrl && changes.fontMainUrl.newValue) {
        let link = document.getElementById('dyn-font-main');
        if (!link) { link = document.createElement('link'); link.id = 'dyn-font-main'; link.rel = 'stylesheet'; document.head.appendChild(link); }
        link.href = changes.fontMainUrl.newValue;
      }
      if (changes.fontDisplayUrl && changes.fontDisplayUrl.newValue) {
        let link = document.getElementById('dyn-font-display');
        if (!link) { link = document.createElement('link'); link.id = 'dyn-font-display'; link.rel = 'stylesheet'; document.head.appendChild(link); }
        link.href = changes.fontDisplayUrl.newValue;
      }
      if (changes.fontMain) document.documentElement.style.setProperty('--font-main', changes.fontMain.newValue);
      if (changes.fontDisplay) document.documentElement.style.setProperty('--font-display', changes.fontDisplay.newValue);

      if (changes.layoutSearch) {
        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
          mainContent.classList.remove('search-pos-top', 'search-pos-center', 'search-pos-bottom');
          if (changes.layoutSearch.newValue) mainContent.classList.add(`search-pos-${changes.layoutSearch.newValue}`);
        }
      }

      if (changes.aiSearchEnabled) {
        const aiBtn = document.getElementById('newtab-ai-btn');
        if (aiBtn) {
          const enabled = changes.aiSearchEnabled.newValue !== false;
          aiBtn.style.opacity = enabled ? '1' : '0.4';
          aiBtn.style.textShadow = enabled ? '0 0 10px #ff0055' : 'none';
          aiBtn.title = enabled ? 'IA: Ativada' : 'IA: Desativada';
        }
      }

      if (changes.wallpaper || changes.wallpaperType || changes.youtubeBg || changes.wallpaperFit) {
        chrome.storage.local.get(['wallpaperType', 'wallpaper', 'youtubeBg', 'wallpaperFit'], (res) => {
          applyWallpaper(res.wallpaperType || (res.wallpaper ? 'image' : null), res.wallpaper, res.youtubeBg, res.wallpaperFit);
        });
      }
    }
  });
});
