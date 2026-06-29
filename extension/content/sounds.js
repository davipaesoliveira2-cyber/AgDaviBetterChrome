// Efeitos Sonoros UI (Web Audio API Synth ou Custom Audio)
// Injetado em todas as páginas para sons de digitação e cliques

let audioCtx = null;
let customTypeAudio = null;
let customClickAudio = null;

let settings = {
  typingSoundEnabled: true,
  clickSoundEnabled: true,
  uiSoundVolume: 0.6,
  typingSoundTheme: 'gx_classic',
  clickSoundTheme: 'gx_heavy',
  audio_typingCustom: false,
  audio_clickCustom: false
};

async function loadCustomSounds() {
  if (!window.NexusDB) return; // Se por acaso não carregou o script do DB
  
  if (settings.typingSoundTheme === 'custom' && settings.audio_typingCustom) {
    const typeBlob = await window.NexusDB.get('audio_typing');
    if (typeBlob) {
      customTypeAudio = new Audio(URL.createObjectURL(typeBlob));
    }
  } else {
    customTypeAudio = null;
  }

  if (settings.clickSoundTheme === 'custom' && settings.audio_clickCustom) {
    const clickBlob = await window.NexusDB.get('audio_click');
    if (clickBlob) {
      customClickAudio = new Audio(URL.createObjectURL(clickBlob));
    }
  } else {
    customClickAudio = null;
  }
}

// Carrega as configurações logo ao iniciar
chrome.storage.local.get([
  'typingSoundEnabled', 'clickSoundEnabled', 'uiSoundVolume', 
  'typingSoundTheme', 'clickSoundTheme',
  'audio_typingCustom', 'audio_clickCustom'
], (res) => {
  if (res.typingSoundEnabled !== undefined) settings.typingSoundEnabled = res.typingSoundEnabled;
  if (res.clickSoundEnabled !== undefined) settings.clickSoundEnabled = res.clickSoundEnabled;
  if (res.uiSoundVolume !== undefined) settings.uiSoundVolume = res.uiSoundVolume;
  if (res.typingSoundTheme !== undefined) settings.typingSoundTheme = res.typingSoundTheme;
  if (res.clickSoundTheme !== undefined) settings.clickSoundTheme = res.clickSoundTheme;
  if (res.audio_typingCustom !== undefined) settings.audio_typingCustom = res.audio_typingCustom;
  if (res.audio_clickCustom !== undefined) settings.audio_clickCustom = res.audio_clickCustom;
  
  loadCustomSounds();
});

// Ouve mudanças nas configs
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    let reloadAudio = false;
    if (changes.typingSoundEnabled) settings.typingSoundEnabled = changes.typingSoundEnabled.newValue;
    if (changes.clickSoundEnabled) settings.clickSoundEnabled = changes.clickSoundEnabled.newValue;
    if (changes.uiSoundVolume) settings.uiSoundVolume = changes.uiSoundVolume.newValue;
    
    if (changes.typingSoundTheme) {
      settings.typingSoundTheme = changes.typingSoundTheme.newValue;
      reloadAudio = true;
    }
    if (changes.clickSoundTheme) {
      settings.clickSoundTheme = changes.clickSoundTheme.newValue;
      reloadAudio = true;
    }
    if (changes.audio_typingCustom) {
      settings.audio_typingCustom = changes.audio_typingCustom.newValue;
      reloadAudio = true;
    }
    if (changes.audio_clickCustom) {
      settings.audio_clickCustom = changes.audio_clickCustom.newValue;
      reloadAudio = true;
    }

    if (reloadAudio) loadCustomSounds();
  }
});

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// Toca o som de digitação
function playTypeSound() {
  if (!settings.typingSoundEnabled || settings.uiSoundVolume <= 0) return;

  if (settings.typingSoundTheme === 'custom' && customTypeAudio) {
    const clone = customTypeAudio.cloneNode();
    clone.volume = settings.uiSoundVolume;
    clone.play().catch(e => console.error(e));
    return;
  }

  // Fallback para Synth Temas
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  
  const now = audioCtx.currentTime;

  if (settings.typingSoundTheme === 'soft') {
    // Red/Brown switch (thock)
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + Math.random() * 50, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.04);
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.5, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  } else if (settings.typingSoundTheme === 'gx_classic') {
    // Subtle Pop - muito rápido e oco
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600 + Math.random() * 100, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.015);
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.4, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

  } else if (settings.typingSoundTheme === 'gx_clicky') {
    // Sharp click - agudo e rápido
    osc.type = 'square';
    osc.frequency.setValueAtTime(1000 + Math.random() * 200, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.02);
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.3, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  } else {
    return;
  }

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.05);
}

// Toca som de clique
function playClickSound() {
  if (!settings.clickSoundEnabled || settings.uiSoundVolume <= 0) return;

  if (settings.clickSoundTheme === 'custom' && customClickAudio) {
    const clone = customClickAudio.cloneNode();
    clone.volume = settings.uiSoundVolume;
    clone.play().catch(e => console.error(e));
    return;
  }

  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  const now = audioCtx.currentTime;

  if (settings.clickSoundTheme === 'wood') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.03);
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.7, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  } else if (settings.clickSoundTheme === 'gx_modern') {
    // Bloop digital e redondo
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(800, now + 0.05);
    filter.type = 'lowpass';
    filter.frequency.value = 1500;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.6, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  } else if (settings.clickSoundTheme === 'gx_heavy') {
    // Thud grave para botões
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.05);
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.uiSoundVolume * 0.8, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  } else {
    return;
  }

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.1);
}

// Listeners globais com capture phase (true) para evitar que sites bloqueiem (e.stopPropagation)
window.addEventListener('keydown', (e) => {
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
  
  const path = e.composedPath ? e.composedPath() : [e.target];
  let isInput = false;
  
  for (let i = 0; i < path.length; i++) {
    const el = path[i];
    if (!el || !el.tagName) continue;
    const tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || el.isContentEditable || tag === 'iron-input') {
      isInput = true;
      break;
    }
  }
  
  if (isInput) playTypeSound();
}, true);

document.addEventListener('mousedown', (e) => {
  let target = (e.composedPath && e.composedPath()[0]) || e.target;
  let isClickable = false;
  while (target && target !== document.body) {
    const tag = target.tagName?.toLowerCase();
    if (!tag) break;
    if (tag === 'a' || tag === 'button' || target.getAttribute('role') === 'button' || target.onclick != null || window.getComputedStyle(target).cursor === 'pointer') {
      isClickable = true;
      break;
    }
    target = target.parentElement || target.getRootNode()?.host;
  }
  if (isClickable) playClickSound();
}, true);
