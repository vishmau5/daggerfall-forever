// @ts-check
// OFFLINE PWA & ANDROID FULLSCREEN / LANDSCAPE CONTROLS (Daggerfall Ultimate):
// Registers the Service Worker, captures beforeinstallprompt, and provides safe
// Fullscreen + Landscape orientation lock controls (graceful no-ops when unsupported).

let _deferredInstall = /** @type {any} */ (null);
let _swRegistered = false;

/** Captures Android/Chromium PWA install prompt when available. */
export function initPwaInstallListener() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstall = e;
  });
}

/** Registers `./sw.js` for offline caching (never throws when unsupported). */
export async function registerGrandStrategySW(swUrl = './sw.js') {
  if (_swRegistered) return { ok: true, already: true };
  try {
    const sw = globalThis.navigator?.serviceWorker;
    if (!sw || typeof sw.register !== 'function') return { ok: false, reason: 'unsupported' };
    await sw.register(swUrl);
    _swRegistered = true;
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: String(err?.message ?? err) };
  }
}

/** Requests or exits browser Fullscreen cleanly (hides Android address bar). */
export async function toggleFullscreen() {
  try {
    if (typeof document === 'undefined') return false;
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
        return true;
      }
      return false;
    }
    if (typeof document.exitFullscreen === 'function') {
      await document.exitFullscreen();
    }
    return false;
  } catch {
    return false;
  }
}

/** Attempts to lock mobile screen orientation to landscape (graceful no-op if unsupported). */
export async function lockLandscape() {
  try {
    const orient = /** @type {any} */ (globalThis.screen)?.orientation;
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Unlocks screen orientation if locked. */
export function unlockOrientation() {
  try {
    const orient = /** @type {any} */ (globalThis.screen)?.orientation;
    if (orient && typeof orient.unlock === 'function') orient.unlock();
    return true;
  } catch {
    return false;
  }
}

/** Prompts Android PWA home-screen installation if available. */
export async function triggerPwaInstall() {
  if (!_deferredInstall) return false;
  try {
    await _deferredInstall.prompt();
    _deferredInstall = null;
    return true;
  } catch {
    return false;
  }
}
