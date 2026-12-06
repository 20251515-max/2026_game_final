import { state } from './state.js';

const sdk = window.oneStoreSDK ?? null;
let game = null;
let initInfo = null;

function setSafeArea(safeArea = {}) {
  const root = document.documentElement.style;
  root.setProperty('--safe-area-top', `${safeArea.top ?? 0}px`);
  root.setProperty('--safe-area-right', `${safeArea.right ?? 0}px`);
  root.setProperty('--safe-area-bottom', `${safeArea.bottom ?? 0}px`);
  root.setProperty('--safe-area-left', `${safeArea.left ?? 0}px`);
}

function setGamePaused(paused) {
  if (!game) return;
  if (paused) game.sound?.pauseAll();
  else game.sound?.resumeAll();
  game.scene.getScenes(true).forEach((scene) => {
    if (paused) scene.scene.pause();
    else scene.scene.resume();
  });
}

if (sdk) {
  // Listeners must be registered before initializeAsync(): the app can emit events immediately.
  sdk.on('pause', () => setGamePaused(true));
  sdk.on('resume', ({ ringerSilent } = {}) => {
    setGamePaused(false);
    if (typeof ringerSilent === 'boolean' && game?.sound) game.sound.mute = ringerSilent;
  });
  sdk.on('exit', () => {
    // ONE store gives this path only a short synchronous save window.
    state.saveNow();
  });

  // This handler is deliberately synchronous. Returning false lets ONE store show its exit prompt.
  sdk.onBackPressed(() => false);
}

export async function initializeONEstore() {
  if (!sdk) return { supported: false, unavailable: true };

  try {
    initInfo = await sdk.initializeAsync();
  } catch (error) {
    console.error('ONE store SDK initialization failed', error?.reason, error?.message);
    return { supported: false, error };
  }

  if (initInfo.err) return { supported: false, info: initInfo };

  setSafeArea(initInfo.safeArea);
  sdk.setLoadingProgress(0);
  return { supported: true, info: initInfo };
}

export function reportLoadingProgress(value) {
  if (initInfo?.err || !initInfo) return;
  sdk.setLoadingProgress(Math.max(0, Math.min(100, Math.round(value * 100))));
}

export async function startONEstoreGame() {
  if (!initInfo || initInfo.err) return { shouldStart: true, supported: false, info: initInfo };

  sdk.setLoadingProgress(100);
  try {
    const result = await sdk.startGameAsync();
    return { shouldStart: true, supported: true, info: result };
  } catch (error) {
    console.error('ONE store SDK game start failed', error?.reason, error?.message);
    return { shouldStart: false, supported: true, error };
  }
}

export function bindONEstoreGame(phaserGame) {
  game = phaserGame;
  if (typeof initInfo?.ringerSilent === 'boolean' && game.sound) game.sound.mute = initInfo.ringerSilent;
}

export function getONEstoreContext() {
  return initInfo && !initInfo.err ? initInfo : null;
}
