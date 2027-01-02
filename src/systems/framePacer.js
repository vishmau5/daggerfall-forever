// @ts-check
// BALANCED 30/60 FPS FRAME PACER & THERMAL CONTROL (Daggerfall Ultimate):
// Fixed-timestep accumulator defaulting to Balanced 30 FPS on mobile (60 FPS on desktop)
// with a 30/60 toggle persisted in appStorage(), plus automatic pause on document.visibilitychange.
import { appStorage } from './appStorage.js';
import { isMobileViewport } from './renderScale.js';

export const FPS_CAP_STORAGE_KEY = 'dff.perf.targetFps';

let _targetFps = /** @type {30|60|null} */ (null);
let _pausedByVisibility = false;

/** Reads the active target FPS cap (default: Balanced 30 FPS on mobile, 60 FPS on desktop). */
export function getTargetFpsCap() {
  if (_targetFps !== null) return _targetFps;
  try {
    const raw = Number(appStorage()?.getItem(FPS_CAP_STORAGE_KEY));
    if (raw === 30 || raw === 60) { _targetFps = raw; return _targetFps; }
  } catch { /* ignore */ }
  _targetFps = isMobileViewport() ? 30 : 60;
  return _targetFps;
}

/** Switches between Balanced 30 FPS and 60 FPS and persists the choice. */
export function setTargetFpsCap(/** @type {30|60} */ fps) {
  const clean = fps === 30 ? 30 : 60;
  _targetFps = clean;
  try {
    appStorage()?.setItem(FPS_CAP_STORAGE_KEY, String(clean));
  } catch { /* ignore */ }
  return clean;
}

/** Whether rendering and simulation should pause due to backgrounding / screen lock. */
export function isFramePacerPaused() {
  if (typeof document !== 'undefined' && document.hidden) return true;
  return _pausedByVisibility;
}

/**
 * Creates a zero-allocation fixed-timestep frame pacer that sleeps between frames
 * to prevent 100% GPU/CPU thermal saturation on Android.
 */
export function createFixedFramePacer({ targetFps = getTargetFpsCap(), maxSubSteps = 2 } = {}) {
  let cap = targetFps === 30 ? 30 : 60;
  let stepMs = 1000 / cap;
  let lastNow = 0;
  let accumMs = 0;
  const result = { shouldRender: false, steps: 0, dtMs: 0, alpha: 0 };

  function setCap(/** @type {30|60} */ nextCap) {
    cap = nextCap === 30 ? 30 : 60;
    stepMs = 1000 / cap;
  }

  function advance(/** @type {number} */ nowMs) {
    if (isFramePacerPaused()) {
      lastNow = 0;
      accumMs = 0;
      result.shouldRender = false;
      result.steps = 0;
      result.dtMs = 0;
      result.alpha = 0;
      return result;
    }
    if (!lastNow) {
      lastNow = nowMs;
      result.shouldRender = true;
      result.steps = 1;
      result.dtMs = stepMs;
      result.alpha = 0;
      return result;
    }
    const rawDt = Math.max(0, Math.min(100, nowMs - lastNow));
    // 2ms tolerance so 30 FPS lands cleanly on every 2nd 60Hz VSync without jitter
    if (rawDt < stepMs - 2) {
      result.shouldRender = false;
      result.steps = 0;
      result.dtMs = 0;
      result.alpha = accumMs / stepMs;
      return result;
    }
    lastNow = nowMs;
    accumMs = Math.min(stepMs * maxSubSteps, accumMs + rawDt);
    let steps = 0;
    while (accumMs >= stepMs && steps < maxSubSteps) {
      accumMs -= stepMs;
      steps++;
    }
    if (steps === 0) {
      steps = 1;
      accumMs = Math.max(0, accumMs - stepMs);
    }
    result.shouldRender = true;
    result.steps = steps;
    result.dtMs = steps * stepMs;
    result.alpha = accumMs / stepMs;
    return result;
  }

  function reset() { lastNow = 0; accumMs = 0; }
  return { advance, setCap, reset, get cap() { return cap; }, get stepMs() { return stepMs; } };
}

/** Hooks document.visibilitychange once to pause/resume cleanly on backgrounding/screen lock. */
let _visHooked = false;
export function armVisibilityPause(onChange = null) {
  if (_visHooked || typeof document === 'undefined') return;
  _visHooked = true;
  document.addEventListener('visibilitychange', () => {
    _pausedByVisibility = !!document.hidden;
    onChange?.(_pausedByVisibility);
  });
}

/** Tests only: reset module state. */
export function _resetFramePacerForTests() {
  _targetFps = null;
  _pausedByVisibility = false;
}
