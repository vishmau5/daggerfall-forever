// @ts-check
// THE NOISE METER'S WAVE (systems/noiseMeter.js): a little window with a line in it (its rules: ui/enhanced/enhancedStyle.js), flat while the player is still and
// a tall quick wave while they run, swing, cast or land. Cool while quiet, warm while foes roll for the player every
// minute. A canvas of its own, drawn at most twenty times a second and not at all while it is flat.
import { getPref } from '../../systems/uiPrefs.js';
import { t } from '../../systems/textManager.js';
import { NOISE_PREF, noiseFrame } from '../../systems/noiseMeter.js';

export const NOISE_W = 76, NOISE_H = 30;
const DRAW_S = 1 / 20, QUIET = '#8fd6c4', LOUD = '#ffb45c', GLOW = Object.freeze({ [QUIET]: 'rgba(143,214,196,0.28)', [LOUD]: 'rgba(255,180,92,0.3)' });
/** The line's height at `u` (0..1 along it), -1..1: two waves over one another, pinned flat at both ends. */
export const waveAt = (/** @type {number} */ u, /** @type {number} */ phase, /** @type {number} */ level) =>
  level * Math.sin(Math.PI * u) * (0.68 * Math.sin(u * 19 + phase) + 0.32 * Math.sin(u * 41 - phase * 1.7));

/** The widget, for the HUD to append. `draw(dt)` a frame. @param {Document} doc */
export function createNoiseWave(doc) {
  const el = doc.createElement('div'), cv = doc.createElement('canvas');
  el.className = 'hud-noise'; el.setAttribute('role', 'img'); el.style.display = 'none';
  cv.width = NOISE_W * 2; cv.height = NOISE_H * 2;
  el.append(cv);
  const g = cv.getContext?.('2d') ?? null;
  let shown = false, phase = 0, since = DRAW_S, drawn = '', named = '';
  function paint(/** @type {number} */ level, /** @type {string} */ ink) {
    if (!g) return;
    const w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    g.beginPath();
    for (let x = 0; x <= w; x += 3) { const y = h / 2 - waveAt(x / w, phase, level) * h * 0.42; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.lineJoin = 'round';
    g.strokeStyle = GLOW[ink]; g.lineWidth = 9; g.stroke();
    g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
  }
  return {
    el,
    draw(/** @type {number} */ dt) {
      const n = getPref(NOISE_PREF) !== false ? noiseFrame(dt) : null;
      if (shown !== !!n) { shown = !!n; el.style.display = shown ? '' : 'none'; drawn = ''; }
      if (!n) return;
      const name = t('features.dffNoiseMeter.title', 'Noise meter');
      if (named !== name) { named = name; el.setAttribute('aria-label', name); }
      phase += (Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.25)) : 0) * (7 + 16 * n.level);
      since += dt || 0;
      const ink = n.loud ? LOUD : QUIET, key = n.level === 0 ? `flat${ink}` : '';
      if (since < DRAW_S || (key && key === drawn)) return;
      since = 0; drawn = key;
      paint(n.level, ink);
    },
  };
}
