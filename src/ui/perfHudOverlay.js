// @ts-check
// LIGHTWEIGHT TOGGLEABLE PERF HUD (Daggerfall Ultimate):
// Tracks FPS, frame time (ms), draw calls, and JS heap using a pre-allocated Float32Array
// ring buffer (zero per-frame allocations) and updates the DOM on a 250ms timer (never inside rAF).
// Includes a 1-tap Graphics Quality preset toggle (Low / Medium / High) and mobile DPR cap readout.
import { effectiveDevicePixelRatio, GRAPHICS_QUALITY_PRESETS, setGraphicsQualityPreset, getGraphicsQualityPreset } from '../systems/renderScale.js';
import { getTargetFpsCap, setTargetFpsCap } from '../systems/framePacer.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-perf-hud-style';
const RING_SIZE = 60;

/** Zero-allocation frame timing ring buffer with true P95 frame time. */
export function createPerfSampler() {
  const frameTimes = new Float32Array(RING_SIZE);
  const sortedScratch = new Float32Array(RING_SIZE);
  let cursor = 0;
  let count = 0;
  let lastDraws = 0;
  const out = { fps: 60, frameMs: 16.67, p95Ms: 16.67, draws: 0, heapMb: /** @type {number|null} */ (null) };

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
    for (let i = 0; i < count; i++) {
      const v = frameTimes[i];
      sum += v;
      sortedScratch[i] = v;
    }
    let p95 = 16.67;
    if (count > 0) {
      // Insertion sort on <= 60 samples inside pre-allocated TypedArray (zero allocations)
      for (let i = 1; i < count; i++) {
        const key = sortedScratch[i];
        let j = i - 1;
        while (j >= 0 && sortedScratch[j] > key) {
          sortedScratch[j + 1] = sortedScratch[j];
          j--;
        }
        sortedScratch[j + 1] = key;
      }
      const p95Idx = Math.min(count - 1, Math.floor((count - 1) * 0.95));
      p95 = sortedScratch[p95Idx];
    }
    const avg = count > 0 ? sum / count : 16.67;
    out.frameMs = Math.round(avg * 10) / 10;
    out.fps = avg > 0 ? Math.round(1000 / avg) : 0;
    out.p95Ms = Math.round(p95 * 10) / 10;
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
      z-index: 9700; min-width: 204px; padding: 8px 10px; border-radius: 7px;
      background: rgba(10, 12, 16, 0.86); border: 1px solid rgba(214, 177, 100, 0.45);
      color: #e9dec7; font: 600 12px/1.4 monospace; pointer-events: auto;
      touch-action: manipulation; contain: layout style;
    }
    .dff-perf-hud-row { display: flex; justify-content: space-between; gap: 10px; }
    .dff-perf-hud-btns { display: flex; gap: 4px; margin-top: 6px; }
    .dff-perf-hud-btn {
      flex: 1 1 0; min-height: 32px; border-radius: 4px; cursor: pointer;
      border: 1px solid #6b5630; background: #1e1913; color: #e2d3b5; font: 600 11px/1 sans-serif;
      touch-action: manipulation;
    }
    .dff-perf-hud-btn.active { background: #745520; border-color: #d6b164; color: #fff; }
    @media (pointer: coarse) {
      .dff-perf-hud-btn { min-height: 40px; }
    }
  `;
  document.head.appendChild(style);
}

/** Toggles the lightweight Perf HUD overlay (updates at 4 Hz outside rAF with zero DOM rebuilds). */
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
  el.setAttribute('aria-label', 'Performance Telemetry HUD');
  isolateModalInput(el);

  const makeRow = (/** @type {string} */ label) => {
    const row = document.createElement('div');
    row.className = 'dff-perf-hud-row';
    const l = document.createElement('span');
    l.textContent = label;
    const v = document.createElement('span');
    row.append(l, v);
    return { row, val: v };
  };

  const rFps = makeRow('FPS');
  const rP95 = makeRow('P95');
  const rDraws = makeRow('Draws');
  const rHeap = makeRow('JS Heap');
  const rDpr = makeRow('DPR Cap');
  const statsBox = document.createElement('div');
  statsBox.append(rFps.row, rP95.row, rDraws.row, rHeap.row, rDpr.row);

  const btns = document.createElement('div');
  btns.className = 'dff-perf-hud-btns';

  const renderButtons = () => {
    const cur = getGraphicsQualityPreset();
    const fpsCap = getTargetFpsCap();
    btns.innerHTML = '';
    for (const preset of /** @type {const} */ (['low', 'medium', 'high'])) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `dff-perf-hud-btn${cur === preset ? ' active' : ''}`;
      b.textContent = GRAPHICS_QUALITY_PRESETS[preset].label;
      b.addEventListener('click', () => {
        setGraphicsQualityPreset(preset);
        renderButtons();
        paint();
      });
      btns.appendChild(b);
    }
    const capBtn = document.createElement('button');
    capBtn.type = 'button';
    capBtn.className = `dff-perf-hud-btn${fpsCap === 30 ? ' active' : ''}`;
    capBtn.textContent = `${fpsCap}Hz`;
    capBtn.setAttribute('aria-label', `Toggle FPS cap (currently ${fpsCap})`);
    capBtn.addEventListener('click', () => {
      setTargetFpsCap(fpsCap === 30 ? 60 : 30);
      renderButtons();
      paint();
    });
    btns.appendChild(capBtn);
  };

  const paint = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    const s = _sharedSampler.snapshot();
    const dpr = effectiveDevicePixelRatio();
    rFps.val.textContent = `${s.fps} (${s.frameMs}ms)`;
    rP95.val.textContent = `${s.p95Ms}ms`;
    rDraws.val.textContent = String(s.draws);
    rHeap.val.textContent = s.heapMb != null ? `${s.heapMb} MB` : 'n/a';
    rDpr.val.textContent = `${dpr.toFixed(2)}x`;
  };

  el.append(statsBox, btns);
  renderButtons();
  paint();
  document.body.appendChild(el);
  _hudEl = el;
  _hudTimer = setInterval(paint, 250);
  return true;
}
