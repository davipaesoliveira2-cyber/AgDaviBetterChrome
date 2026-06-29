// extension/newtab/script.js

// ============================================
// Clock Widget
// ============================================
function updateClock() {
  const clockEl = document.getElementById('clock');
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  clockEl.textContent = `${hours}:${minutes}:${seconds}`;
}

setInterval(updateClock, 1000);
updateClock();

// ============================================
// Weather Widget
// ============================================
async function updateWeather() {
  const weatherEl = document.getElementById('weather');
  if (!weatherEl) return;

  try {
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
      const data = await res.json();
      if (data && data.current_weather) {
        const temp = Math.round(data.current_weather.temperature);
        
        // Pick an icon based on weathercode
        const code = data.current_weather.weathercode;
        let icon = '☁️';
        if (code === 0) icon = '☀️'; // Clear sky
        else if (code === 1 || code === 2 || code === 3) icon = '⛅'; // Mainly clear, partly cloudy, and overcast
        else if (code >= 51 && code <= 67) icon = '🌧️'; // Rain / Drizzle
        else if (code >= 71 && code <= 82) icon = '❄️'; // Snow
        else if (code >= 95) icon = '⛈️'; // Thunderstorm
        
        weatherEl.textContent = `${temp}°C ${icon}`;
      }
    }, (err) => {
      // Permission denied or error
      weatherEl.style.display = 'none';
    });
  } catch (e) {
    console.error("Weather error:", e);
  }
}
updateWeather();
setInterval(updateWeather, 30 * 60 * 1000); // 30 mins

// ============================================
// System Monitor Widget (receives from background.js)
// ============================================
function updateSystemStats(data) {
  if (data.cpu !== undefined) {
    const cpuVal = document.getElementById('cpu-val');
    const cpuBar = document.getElementById('cpu-bar');
    cpuVal.textContent = `${data.cpu.toFixed(1)}%`;
    cpuBar.style.width = `${data.cpu}%`;

    // Color shift based on load
    if (data.cpu > 80) {
      cpuBar.style.background = 'linear-gradient(90deg, #ff0055, #ff0000)';
    } else if (data.cpu > 50) {
      cpuBar.style.background = 'linear-gradient(90deg, #ff0055, #ff9900)';
    } else {
      cpuBar.style.background = 'linear-gradient(90deg, var(--accent-color), #ff5588)';
    }
  }

  if (data.ram !== undefined) {
    const ramVal = document.getElementById('ram-val');
    const ramBar = document.getElementById('ram-bar');
    ramVal.textContent = `${data.ram.toFixed(1)}%`;
    ramBar.style.width = `${data.ram}%`;

    if (data.ram > 85) {
      ramBar.style.background = 'linear-gradient(90deg, #ff0055, #ff0000)';
    } else {
      ramBar.style.background = 'linear-gradient(90deg, var(--accent-color), #ff5588)';
    }
  }
}

// Fetch system stats from background script periodically
setInterval(() => {
  chrome.runtime.sendMessage({ type: 'get-system-stats' }, (response) => {
    if (response && response.cpu !== undefined) {
      updateSystemStats(response);
    }
  });
}, 1500);

// Old Shortcuts Widget logic removed, now using Quick Links (Speed Dial) logic at the bottom of the script

// ============================================
// Widget Visibility (Customization)
// ============================================
async function loadWidgetVisibility() {
  const result = await chrome.storage.local.get('widgetVisibility');
  const visibility = result.widgetVisibility || {
    'system-monitor': true,
    'shortcuts': true,
    'gx-corner': true,
  };

  document.querySelectorAll('.widget').forEach((widget) => {
    const key = widget.classList[1]; // second class is the widget identifier
    if (visibility[key] === false) {
      widget.style.display = 'none';
    }
  });
}

loadWidgetVisibility();

// ============================================
// GX Corner Real API
// ============================================
const gxContainer = document.querySelector('.game-cards');

async function loadGXCorner() {
  if (!gxContainer) return;
  gxContainer.innerHTML = '<div style="color:var(--text-muted)">Carregando jogos...</div>';

  try {
    // We use GamerPower API for giveaways
    // We use a CORS proxy or fetch directly since it's an extension.
    // Chrome extensions can bypass CORS if we add host permissions (we have <all_urls>)
    const res = await fetch('https://www.gamerpower.com/api/giveaways?platform=pc&sort-by=date');
    const data = await res.json();

    gxContainer.innerHTML = '';

    // Take top 6 giveaways
    const games = data.slice(0, 6);

    games.forEach(game => {
      const card = document.createElement('a');
      card.href = game.open_giveaway_url;
      card.target = '_blank';
      card.className = 'game-card-real';
      
      card.innerHTML = `
        <img src="${game.thumbnail}" alt="${game.title}" class="game-img">
        <div class="game-info">
          <div class="game-title">${game.title}</div>
          <div class="game-badge">${game.type}</div>
        </div>
      `;
      
      gxContainer.appendChild(card);
    });
  } catch (error) {
    console.error("Erro ao carregar GX Corner:", error);
    gxContainer.innerHTML = '<div style="color:var(--accent)">Erro ao carregar ofertas.</div>';
  }
}

loadGXCorner();

// ============================================
// Quick Links (Speed Dial)
// ============================================
const sdGrid = document.getElementById('sd-grid');
const editLinksBtn = document.getElementById('edit-links-btn');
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
  if (!sdGrid) return;
  sdGrid.innerHTML = '';
  
  favorites.forEach((fav, index) => {
    const a = document.createElement('a');
    a.href = fav.url;
    a.target = '_blank';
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

    sdGrid.appendChild(a);
  });

  // Add "+" button to add more shortcuts
  const addShortcutBtn = document.createElement('div');
  addShortcutBtn.className = 'sd-item add-btn-item';
  addShortcutBtn.style.cursor = 'pointer';
  addShortcutBtn.innerHTML = `
    <div class="sd-icon">+</div>
    <div class="sd-title">Adicionar</div>
  `;
  addShortcutBtn.addEventListener('click', () => {
    const title = prompt('Nome do Atalho:');
    if (!title) return;
    let url = prompt('URL do Atalho (ex: youtube.com):');
    if (!url) return;
    
    if (!url.startsWith('http')) {
      url = 'https://' + url;
    }
    
    let icon = url;
    try {
      icon = new URL(url).hostname;
    } catch(e) {}
    
    favorites.push({ title, url, icon });
    saveFavorites();
  });
  sdGrid.appendChild(addShortcutBtn);
}

if (editLinksBtn && sdGrid) {
  editLinksBtn.addEventListener('click', () => {
    sdGrid.classList.toggle('edit-mode');
  });
}

loadFavorites();

// Listener para quando o newtab salvar novos links
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local') {
    if (changes.newtabFavorites) {
      favorites = changes.newtabFavorites.newValue;
      renderSpeedDial();
    }
    if (changes.aiSearchEnabled) {
      const aiBtn = document.getElementById('dash-ai-btn');
      if (aiBtn) {
        const enabled = changes.aiSearchEnabled.newValue !== false;
        aiBtn.style.opacity = enabled ? '1' : '0.4';
        aiBtn.style.textShadow = enabled ? '0 0 10px #ff0055' : 'none';
        aiBtn.title = enabled ? 'IA: Ativada' : 'IA: Desativada';
      }
    }
  }
});

const searchForm = document.querySelector('.search-form');
if (searchForm) {
  searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const searchInput = searchForm.querySelector('.search-input');
    if (!searchInput) return;
    const query = searchInput.value.trim();
    if (!query) return;
    
    const aiStored = await chrome.storage.local.get('aiSearchEnabled');
    const noAi = aiStored.aiSearchEnabled === false ? '&udm=14' : '';

    const urlPattern = /^((https?:\/\/)?[\w-]+(\.[\w-]+)+\.?(:\d+)?(\/\S*)?)$/i;
    if (urlPattern.test(query) && !query.includes(' ')) {
      let url = query;
      if (!url.startsWith('http')) url = 'https://' + url;
      window.open(url, '_blank');
    } else {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}${noAi}`, '_blank');
    }
    searchInput.value = '';
  });

  const aiBtn = document.getElementById('dash-ai-btn');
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
}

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

chrome.storage.local.get(['accentColor', 'sidebarColor', 'widgetColor', 'logoColor', 'wallpaperType', 'wallpaper', 'youtubeBg', 'wallpaperFit', 'fontMain', 'fontMainUrl', 'fontDisplay', 'fontDisplayUrl', 'layoutSidebar', 'layoutSearch'], (res) => {
  if (res.accentColor) {
    document.documentElement.style.setProperty('--accent-color', res.accentColor);
    document.documentElement.style.setProperty('--accent', res.accentColor);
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

  const dashLayout = document.querySelector('.dashboard-layout');
  const mainContent = document.querySelector('.main-content');
  if (dashLayout && res.layoutSidebar === 'left') {
    dashLayout.classList.add('sidebar-pos-left');
  }
  if (mainContent && res.layoutSearch) {
    mainContent.classList.add(`search-pos-${res.layoutSearch}`);
  }

  applyWallpaper(res.wallpaperType || (res.wallpaper ? 'image' : null), res.wallpaper, res.youtubeBg, res.wallpaperFit);
});

// Listen for color and wallpaper changes in real time
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    if (changes.accentColor) {
      document.documentElement.style.setProperty('--accent-color', changes.accentColor.newValue);
      document.documentElement.style.setProperty('--accent', changes.accentColor.newValue);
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

    if (changes.layoutSidebar) {
      const dashLayout = document.querySelector('.dashboard-layout');
      if (dashLayout) {
        if (changes.layoutSidebar.newValue === 'left') dashLayout.classList.add('sidebar-pos-left');
        else dashLayout.classList.remove('sidebar-pos-left');
      }
    }
    
    if (changes.layoutSearch) {
      const mainContent = document.querySelector('.main-content');
      if (mainContent) {
        mainContent.classList.remove('search-pos-top', 'search-pos-center', 'search-pos-bottom');
        if (changes.layoutSearch.newValue) mainContent.classList.add(`search-pos-${changes.layoutSearch.newValue}`);
      }
    }

    if (changes.wallpaper || changes.wallpaperType || changes.youtubeBg || changes.wallpaperFit) {
      chrome.storage.local.get(['wallpaperType', 'wallpaper', 'youtubeBg', 'wallpaperFit'], (res) => {
        applyWallpaper(res.wallpaperType || (res.wallpaper ? 'image' : null), res.wallpaper, res.youtubeBg, res.wallpaperFit);
      });
    }
  }
});
