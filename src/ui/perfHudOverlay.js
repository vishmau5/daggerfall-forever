// @ts-check
// LIGHTWEIGHT TOGGLEABLE PERF HUD (Daggerfall Ultimate):
// Tracks FPS, frame time (ms), draw calls, and JS heap using a pre-allocated Float32Array
// ring buffer (zero per-frame allocations) and updates the DOM on a 250ms timer (never inside rAF).
// Includes a 1-tap Graphics Quality preset toggle (Low / Medium / High) and mobile DPR cap readout.
import { effectiveDevicePixelRatio, GRAPHICS_QUALITY_PRESETS, setGraphicsQualityPreset, getGraphicsQualityPreset } from '../systems/renderScale.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-perf-hud-style';
const RING_SIZE = 60;

/** Zero-allocation frame timing ring buffer. */
export function createPerfSampler() {
  const frameTimes = new Float32Array(RING_SIZE);
  let cursor = 0;
  let count = 0;
  let lastDraws = 0;
  const out = { fps: 60, frameMs: 16.67, p95Ms: 16.67, draws: 0, heapMb: null };

  function recordFrame(/** @type {number} */ dtMs, draws = 0) {
    if (Number.isFinite(dtMs) && dtMs > 0 && dtMs < 1000) {
      frameTimes[cursor] = dtMs;
      cursor = (cursor + 1) % RING_SIZE;
      if (count < RING_SIZE) count++;
    }
    lastDraws = Number.isFinite(draws) ? Math.max(0, Math.trunc(draws)) : 0;
  }

  function snapshot() {
    let sum = 0;
    let max = 0;
    for (let i = 0; i < count; i++) {
      const v = frameTimes[i];
      sum += v;
      if (v > max) max = v;
    }
    const avg = count > 0 ? sum / count : 16.67;
    out.frameMs = Math.round(avg * 10) / 10;
    out.fps = avg > 0 ? Math.round(1000 / avg) : 0;
    out.p95Ms = Math.round(max * 10) / 10;
    out.draws = lastDraws;
    const mem = /** @type {any} */ (globalThis.performance)?.memory;
    out.heapMb = mem && Number.isFinite(mem.usedJSHeapSize) ? Math.round((mem.usedJSHeapSize / (1024 * 1024)) * 10) / 10 : null;
    return out;
  }

  return { recordFrame, snapshot };
}

const _sharedSampler = createPerfSampler();
export const recordPerfHudFrame = (/** @type {number} */ dtMs, draws = 0) => _sharedSampler.recordFrame(dtMs, draws);
export const getPerfHudSnapshot = () => _sharedSampler.snapshot();

let _hudEl = /** @type {HTMLElement|null} */ (null);
let _hudTimer = /** @type {any} */ (null);

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-perf-hud {
      position: fixed; top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right));
      z-index: 9700; min-width: 196px; padding: 8px 10px; border-radius: 7px;
      background: rgba(10, 12, 16, 0.84); border: 1px solid rgba(214, 177, 100, 0.45);
      color: #e9dec7; font: 600 12px/1.4 monospace; pointer-events: auto;
      touch-action: manipulation;
    }
    .dff-perf-hud-row { display: flex; justify-content: space-between; gap: 10px; }
    .dff-perf-hud-btns { display: flex; gap: 4px; margin-top: 6px; }
    .dff-perf-hud-btn {
      flex: 1 1 0; min-height: 30px; border-radius: 4px; cursor: pointer;
      border: 1px solid #6b5630; background: #1e1913; color: #e2d3b5; font: 600 11px/1 sans-serif;
    }
    .dff-perf-hud-btn.active { background: #745520; border-color: #d6b164; color: #fff; }
  `;
  document.head.appendChild(style);
}

/** Toggles the lightweight Perf HUD overlay (updates at 4 Hz outside rAF). */
export function togglePerfHud(forceState = null) {
  if (typeof document === 'undefined') return false;
  const wantOpen = forceState === null ? !_hudEl : !!forceState;
  if (!wantOpen) {
    if (_hudTimer) { clearInterval(_hudTimer); _hudTimer = null; }
    if (_hudEl) { _hudEl.remove(); _hudEl = null; }
    return false;
  }
  if (_hudEl) return true;
  ensureStyles();

  const el = document.createElement('div');
  el.className = 'dff-perf-hud';
  isolateModalInput(el);

  const statsBox = document.createElement('div');
  const btns = document.createElement('div');
  btns.className = 'dff-perf-hud-btns';

  const renderButtons = () => {
    const cur = getGraphicsQualityPreset();
    btns.innerHTML = '';
    for (const preset of /** @type {const} */ (['low', 'medium', 'high'])) {
      const b = document.createElement('button');
      b.className = `dff-perf-hud-btn${cur === preset ? ' active' : ''}`;
      b.textContent = GRAPHICS_QUALITY_PRESETS[preset].label;
      b.addEventListener('click', () => { setGraphicsQualityPreset(preset); renderButtons(); paint(); });
      btns.appendChild(b);
    }
  };

  const paint = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    const s = _sharedSampler.snapshot();
    const dpr = effectiveDevicePixelRatio();
    const heap = s.heapMb != null ? `${s.heapMb} MB` : 'n/a';
    statsBox.innerHTML =
      `<div class="dff-perf-hud-row"><span>FPS</span><span>${s.fps} (${s.frameMs}ms)</span></div>` +
      `<div class="dff-perf-hud-row"><span>Draws</span><span>${s.draws}</span></div>` +
      `<div class="dff-perf-hud-row"><span>JS Heap</span><span>${heap}</span></div>` +
      `<div class="dff-perf-hud-row"><span>DPR Cap</span><span>${dpr.toFixed(2)}x</span></div>`;
  };

  el.append(statsBox, btns);
  renderButtons();
  paint();
  document.body.appendChild(el);
  _hudEl = el;
  _hudTimer = setInterval(paint, 250);
  return true;
}
