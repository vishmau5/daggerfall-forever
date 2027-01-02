// @ts-check
// #5 HIT-STOP, FLOATING DAMAGE NUMBERS & CROSSHAIR HITMARKERS (Daggerfall Ultimate):
// Short 35-50ms impact freeze, directional red/gold/grey/blue crosshair hitmarkers
// (normal / crit / blocked / immune), and pooled floating damage popups for small screens.
import { triggerHitstop } from '../combat/combatFeel.js';
import { combatHaptic } from '../combat/touchCombat.js';

const STYLE_ID = 'dff-touch-hit-feedback-style';

/** @typedef {'normal'|'crit'|'blocked'|'immune'} HitMarkerKind */

export const HITSTOP_SECONDS = Object.freeze({
  normal: 0.035,
  crit: 0.05,
  blocked: 0.03,
  immune: 0.02,
});

const MARKER_COLORS = Object.freeze({
  normal: '#e85d52',
  crit: '#f2c44e',
  blocked: '#b8c0cc',
  immune: '#62a4e8',
});

let _floatingNumbersEnabled = true;
export const setFloatingDamageEnabled = (/** @type {boolean} */ on) => { _floatingNumbersEnabled = !!on; };
export const isFloatingDamageEnabled = () => _floatingNumbersEnabled;

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-hitmarker {
      position: fixed; left: 50%; top: 50%; width: 28px; height: 28px;
      margin: -14px 0 0 -14px; z-index: 9420; pointer-events: none;
      opacity: 0; transform: scale(0.75); transition: opacity 90ms ease-out, transform 90ms ease-out;
    }
    .dff-hitmarker.show { opacity: 0.95; transform: scale(1.08); }
    .dff-dmg-float {
      position: fixed; left: 50%; top: 44%; transform: translate(-50%, 0);
      z-index: 9425; pointer-events: none; font: 800 clamp(14px, 4vw, 20px)/1 Georgia, serif;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.92); opacity: 0;
      transition: transform 420ms ease-out, opacity 420ms ease-out;
    }
    .dff-dmg-float.show { opacity: 1; transform: translate(-50%, -32px); }
  `;
  document.head.appendChild(style);
}

let _markerEl = /** @type {HTMLElement|null} */ (null);
let _markerPath = /** @type {Element|null} */ (null);
let _markerTimer = /** @type {any} */ (null);
let _dmgEl = /** @type {HTMLElement|null} */ (null);
let _dmgTimer = /** @type {any} */ (null);

/**
 * Triggers impact hit-stop (30-50ms), crosshair hitmarker flash, haptic pulse, and optional floating damage popup.
 * Returns `{ hitstopS, kind, label }` (pure & safe in headless Node).
 */
export function triggerTouchHitFeedback(/** @type {{ damage?: number, kind?: HitMarkerKind, hitstop?: boolean }} */ opts = {}) {
  const kind = /** @type {HitMarkerKind} */ (opts.kind && opts.kind in HITSTOP_SECONDS ? opts.kind : 'normal');
  const dmg = Math.max(0, Math.round(Number(opts.damage ?? 0)));
  const hitstopS = opts.hitstop === false ? 0 : HITSTOP_SECONDS[kind];
  if (hitstopS > 0) {
    try { triggerHitstop(hitstopS); } catch { /* headless */ }
  }
  combatHaptic(kind === 'crit' ? [16, 22, 28] : kind === 'blocked' ? 12 : 10);

  const label =
    kind === 'blocked' ? 'BLOCKED'
      : kind === 'immune' ? 'IMMUNE'
        : kind === 'crit' ? `${dmg} CRIT!`
          : String(dmg);

  if (typeof document !== 'undefined') {
    ensureStyles();
    const color = MARKER_COLORS[kind];
    if (!_markerEl) {
      _markerEl = document.createElement('div');
      _markerEl.className = 'dff-hitmarker';
      _markerEl.innerHTML = '<svg viewBox="0 0 28 28" width="28" height="28"><path d="M4 4 L10 10 M24 4 L18 10 M4 24 L10 18 M24 24 L18 18" stroke="#e85d52" stroke-width="2.5" stroke-linecap="round"/></svg>';
      _markerPath = _markerEl.querySelector('path');
      document.body.appendChild(_markerEl);
    }
    if (_markerPath) _markerPath.setAttribute('stroke', color);
    _markerEl.classList.add('show');
    if (_markerTimer) clearTimeout(_markerTimer);
    _markerTimer = setTimeout(() => _markerEl?.classList.remove('show'), 140);

    if (_floatingNumbersEnabled && (dmg > 0 || kind === 'blocked' || kind === 'immune')) {
      if (!_dmgEl) {
        _dmgEl = document.createElement('div');
        _dmgEl.className = 'dff-dmg-float';
        document.body.appendChild(_dmgEl);
      }
      _dmgEl.style.color = color;
      _dmgEl.textContent = label;
      _dmgEl.classList.remove('show');
      void _dmgEl.offsetWidth;
      _dmgEl.classList.add('show');
      if (_dmgTimer) clearTimeout(_dmgTimer);
      _dmgTimer = setTimeout(() => _dmgEl?.classList.remove('show'), 440);
    }
  }

  return { hitstopS, kind, label };
}
