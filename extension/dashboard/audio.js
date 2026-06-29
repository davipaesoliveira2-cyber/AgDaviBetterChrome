// Sistema de Música Ambiente (Suporta arquivos customizados e Temas Sintetizados)
// Fica rodando silenciosamente no fundo apenas na guia do Dashboard

let customAudioPlayer = null;
let isPlaying = false;
let globalVolume = 0.5;
let currentTheme = 'none';

async function initBgAudio() {
  if (customAudioPlayer) {
    customAudioPlayer.pause();
    customAudioPlayer = null;
  }

  const result = await chrome.storage.local.get(['bgMusicTheme']);
  currentTheme = result.bgMusicTheme || 'none';

  if (currentTheme === 'none') {
    return;
  }
  
  if (currentTheme === 'custom' && window.NexusDB) {
    const audioBlob = await window.NexusDB.get('audio_bgMusic');
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      customAudioPlayer = new Audio(url);
      customAudioPlayer.loop = true;
      customAudioPlayer.volume = globalVolume;
      return;
    }
  }
}

async function startAmbientMusic() {
  if (isPlaying) return;
  await initBgAudio();

  if (currentTheme === 'none') return;

  if (customAudioPlayer) {
    customAudioPlayer.volume = globalVolume;
    customAudioPlayer.play().catch(console.error);
  }
  isPlaying = true;
}

function stopAmbientMusic() {
  if (!isPlaying) return;
  
  if (customAudioPlayer) {
    customAudioPlayer.pause();
  }
  
  isPlaying = false;
}

// Inicia com a interação do usuário na página
function startOnInteraction() {
  chrome.storage.local.get(['bgMusicEnabled', 'bgMusicVolume'], (res) => {
    if (res.bgMusicVolume !== undefined) globalVolume = res.bgMusicVolume;
    if (res.bgMusicEnabled !== false) {
      startAmbientMusic();
    }
  });
  
  document.removeEventListener('click', startOnInteraction);
  document.removeEventListener('keydown', startOnInteraction);
}

document.addEventListener('click', startOnInteraction);
document.addEventListener('keydown', startOnInteraction);

// Escuta mudanças em tempo real
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    if (changes.bgMusicVolume) {
      globalVolume = changes.bgMusicVolume.newValue;
      if (isPlaying) {
        if (customAudioPlayer) {
          customAudioPlayer.volume = globalVolume;
        }
      }
    }
    
    if (changes.bgMusicTheme || changes.audio_bgMusicCustom) {
      stopAmbientMusic();
      setTimeout(() => {
        chrome.storage.local.get(['bgMusicEnabled'], (res) => {
          if (res.bgMusicEnabled !== false) startAmbientMusic();
        });
      }, 500); // Give it time to fade out before switching themes
    }

    if (changes.bgMusicEnabled) {
      if (changes.bgMusicEnabled.newValue) {
        startAmbientMusic();
      } else {
        stopAmbientMusic();
      }
    }
  }
});
