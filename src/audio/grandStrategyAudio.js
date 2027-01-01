// @ts-check
// PROCEDURAL WEB AUDIO & ANDROID HAPTICS SOUNDBOARD (Daggerfall Ultimate):
// Lightweight zero-asset Web Audio API synthesizer unlocked lazily on first user gesture
// + subtle navigator.vibrate() haptic pulses on Android. Fails gracefully when unsupported.
import { appStorage } from '../systems/appStorage.js';

export const AUDIO_HAPTICS_STORAGE_KEY = 'dff.grandStrategy.audioHaptics';

/** @typedef {'waxSeal'|'warHorn'|'siegeDrum'|'goldCoins'|'dilemmaAlert'} GrandStrategyCue */

export const HAPTIC_PATTERNS = Object.freeze({
  waxSeal: 12,
  warHorn: [28, 36, 55],
  siegeDrum: [24, 34, 24],
  goldCoins: [10, 18, 10],
  dilemmaAlert: [18, 28, 18],
});

let _ctx = /** @type {any} */ (null);
let _unlocked = false;
let _unlockHooked = false;
let _config = { muted: false, haptics: true };

/** Reads persisted Mute / Haptics settings. */
export function getAudioHapticsConfig() {
  try {
    const raw = appStorage()?.getItem(AUDIO_HAPTICS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        _config = { muted: !!parsed.muted, haptics: parsed.haptics !== false };
      }
    }
  } catch { /* ignore */ }
  return { ..._config };
}

/** Updates and persists Mute / Haptics settings. */
export function setAudioHapticsConfig(/** @type {{ muted?: boolean, haptics?: boolean }} */ patch) {
  _config = {
    muted: typeof patch.muted === 'boolean' ? patch.muted : _config.muted,
    haptics: typeof patch.haptics === 'boolean' ? patch.haptics : _config.haptics,
  };
  try {
    appStorage()?.setItem(AUDIO_HAPTICS_STORAGE_KEY, JSON.stringify(_config));
  } catch { /* ignore */ }
  return { ..._config };
}

/** Lazily creates & resumes AudioContext (never throws when unsupported). */
export function unlockGrandStrategyAudio() {
  try {
    const Ctor = globalThis.AudioContext || /** @type {any} */ (globalThis).webkitAudioContext;
    if (typeof Ctor !== 'function') return false;
    if (!_ctx) _ctx = new Ctor();
    if (_ctx.state === 'suspended' && typeof _ctx.resume === 'function') {
      void _ctx.resume().catch(() => {});
    }
    _unlocked = true;
    return true;
  } catch {
    return false;
  }
}

/** Attaches one-shot first-tap unlock listeners on `window` in browser environments. */
export function armFirstTapAudioUnlock() {
  if (_unlockHooked || typeof window === 'undefined') return;
  _unlockHooked = true;
  const onGesture = () => {
    unlockGrandStrategyAudio();
    window.removeEventListener('pointerdown', onGesture);
    window.removeEventListener('keydown', onGesture);
  };
  window.addEventListener('pointerdown', onGesture, { passive: true, once: true });
  window.addEventListener('keydown', onGesture, { passive: true, once: true });
}

/** Fires a subtle Android haptic pulse if enabled and supported (no-op otherwise). */
export function triggerHaptic(/** @type {GrandStrategyCue} */ cue) {
  const cfg = getAudioHapticsConfig();
  if (!cfg.haptics) return false;
  try {
    const nav = globalThis.navigator;
    if (!nav || typeof nav.vibrate !== 'function') return false;
    const pat = HAPTIC_PATTERNS[cue];
    if (!pat) return false;
    return !!nav.vibrate(pat);
  } catch {
    return false;
  }
}

function playTone(/** @type {any} */ ctx, { type = 'sine', freq = 440, endFreq = null, start = 0, dur = 0.15, gain = 0.15 }) {
  const now = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + Math.min(0.02, dur * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

/**
 * Plays a procedural Grand Strategy sound effect + matching haptic pulse.
 * Returns `{ audioPlayed: boolean, hapticFired: boolean }` and never throws.
 */
export function playGrandStrategyCue(/** @type {GrandStrategyCue} */ cue) {
  const cfg = getAudioHapticsConfig();
  const hapticFired = triggerHaptic(cue);
  if (cfg.muted) return { audioPlayed: false, hapticFired };
  if (!_unlocked) unlockGrandStrategyAudio();
  if (!_ctx || typeof _ctx.createOscillator !== 'function') {
    return { audioPlayed: false, hapticFired };
  }
  try {
    if (cue === 'waxSeal') {
      playTone(_ctx, { type: 'triangle', freq: 180, endFreq: 75, start: 0, dur: 0.09, gain: 0.2 });
      playTone(_ctx, { type: 'sine', freq: 520, endFreq: 310, start: 0.02, dur: 0.06, gain: 0.08 });
    } else if (cue === 'warHorn') {
      playTone(_ctx, { type: 'sawtooth', freq: 146.8, endFreq: 144, start: 0, dur: 0.55, gain: 0.12 });
      playTone(_ctx, { type: 'sawtooth', freq: 220, endFreq: 218, start: 0.05, dur: 0.5, gain: 0.08 });
    } else if (cue === 'siegeDrum') {
      playTone(_ctx, { type: 'sine', freq: 110, endFreq: 42, start: 0, dur: 0.18, gain: 0.24 });
      playTone(_ctx, { type: 'sine', freq: 100, endFreq: 38, start: 0.22, dur: 0.22, gain: 0.22 });
    } else if (cue === 'goldCoins') {
      playTone(_ctx, { type: 'sine', freq: 1760, endFreq: 2093, start: 0, dur: 0.09, gain: 0.1 });
      playTone(_ctx, { type: 'sine', freq: 2349, endFreq: 2637, start: 0.06, dur: 0.11, gain: 0.09 });
      playTone(_ctx, { type: 'sine', freq: 3136, endFreq: 2793, start: 0.12, dur: 0.12, gain: 0.07 });
    } else if (cue === 'dilemmaAlert') {
      playTone(_ctx, { type: 'triangle', freq: 587.3, endFreq: 587.3, start: 0, dur: 0.22, gain: 0.14 });
      playTone(_ctx, { type: 'triangle', freq: 440, endFreq: 440, start: 0.16, dur: 0.3, gain: 0.12 });
    } else {
      return { audioPlayed: false, hapticFired };
    }
    return { audioPlayed: true, hapticFired };
  } catch {
    return { audioPlayed: false, hapticFired };
  }
}

/** Resets internal audio state (used by unit tests). */
export function _resetGrandStrategyAudioForTests() {
  _ctx = null;
  _unlocked = false;
  _config = { muted: false, haptics: true };
}
