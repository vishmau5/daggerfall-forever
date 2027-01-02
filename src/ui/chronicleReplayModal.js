// @ts-check
// CHRONICLE REPLAY & MAP TIMELAPSE MODAL (Daggerfall Ultimate):
// Plays back yearly political map snapshots (realm borders, ruler changes, active wars,
// Numidium Crisis phase, and headlines) on the Victory or Pause screen. Mobile-safe.
import { playGrandStrategyCue } from '../audio/grandStrategyAudio.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-chronicle-replay-style';

const BAY_MAP_NODES = Object.freeze([
  { region: 9, label: 'Balfiera', x: 96, y: 74 },
  { region: 17, label: 'Daggerfall', x: 34, y: 52 },
  { region: 19, label: 'Betony', x: 56, y: 80 },
  { region: 20, label: 'Sentinel', x: 112, y: 120 },
  { region: 21, label: 'Anticlere', x: 108, y: 36 },
  { region: 22, label: 'Lainlyn', x: 164, y: 112 },
  { region: 23, label: 'Wayrest', x: 152, y: 64 },
  { region: 26, label: 'Orsinium', x: 192, y: 34 },
]);

function colorForSeed(/** @type {number} */ seed) {
  const hue = Math.abs(Math.imul(seed || 1, 2654435761)) % 360;
  return `hsl(${hue}, 52%, 44%)`;
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-replay-backdrop {
      position: fixed; inset: 0; z-index: 9650;
      display: flex; align-items: center; justify-content: center;
      padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
      background: rgba(6, 7, 11, 0.88); backdrop-filter: blur(5px);
      touch-action: manipulation;
    }
    .dff-replay-card {
      width: min(680px, 100%); max-height: min(90dvh, 720px);
      overflow-y: auto; -webkit-overflow-scrolling: touch;
      background: #17130f; border: 2px solid #b8934b; border-radius: 10px;
      padding: 16px; color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      display: flex; flex-direction: column; gap: 10px; box-sizing: border-box;
    }
    .dff-replay-svg {
      width: 100%; height: 220px; background: #10161e; border-radius: 8px;
      border: 1px solid rgba(184, 147, 75, 0.35);
    }
    .dff-replay-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .dff-replay-btn {
      min-height: 48px; min-width: 72px; padding: 8px 12px; border-radius: 6px; cursor: pointer;
      border: 1px solid #b8934b; background: #2a2218; color: #f6ead2; font: 600 clamp(12.5px, 3.2vw, 14px)/1.2 Georgia, serif;
      touch-action: manipulation;
    }
    .dff-replay-btn.primary { background: #7b5a21; color: #fff; }
    .dff-replay-slider { flex: 1 1 140px; min-height: 36px; accent-color: #d6b164; }
    .dff-replay-headline { font-size: 14px; color: #e8cf97; padding: 8px 10px; background: rgba(255,240,200,0.05); border-radius: 6px; }
  `;
  document.head.appendChild(style);
}

/** Opens the interactive Chronicle Replay timelapse viewer (clicking any region node deep-links to Domain & Tech). */
export function openChronicleReplay(/** @type {import('../systems/realmSim/types.d.ts').ChronicleFrame[]} */ frames, { onClose = null, onInspectRegion = null } = {}) {
  if (typeof document === 'undefined') return { close: () => {} };
  ensureStyles();
  const list = Array.isArray(frames) && frames.length ? frames : [{ year: 1, day: 1, rulers: {}, wars: [], numidiumPhase: 'dormant', headline: 'No yearly snapshots recorded yet.' }];

  let idx = 0;
  let timer = /** @type {any} */ (null);

  const backdrop = document.createElement('div');
  backdrop.className = 'dff-replay-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  isolateModalInput(backdrop);

  const card = document.createElement('div');
  card.className = 'dff-replay-card';
  backdrop.appendChild(card);

  const stopPlay = () => { if (timer) { clearInterval(timer); timer = null; } };
  const close = () => { stopPlay(); backdrop.remove(); onClose?.(); };

  const nodeByRegion = new Map(BAY_MAP_NODES.map((n) => [n.region, n]));

  function render() {
    const f = list[idx] ?? list[0];
    const warLines = (f.wars ?? []).map(([a, b]) => {
      const na = nodeByRegion.get(a), nb = nodeByRegion.get(b);
      if (!na || !nb) return '';
      return `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="#e05246" stroke-width="2.5" stroke-dasharray="4 3"/>`;
    }).join('');
    const nodesSvg = BAY_MAP_NODES.map((n) => {
      const r = f.rulers?.[n.region];
      const fill = r ? colorForSeed(r.seed) : '#555';
      const sub = r ? String(r.holder).slice(0, 14) : '';
      return `<g data-region="${n.region}" style="cursor:pointer">
        <circle cx="${n.x}" cy="${n.y}" r="10" fill="${fill}" stroke="#f4e6c9" stroke-width="1.5"/>
        <text x="${n.x}" y="${n.y - 13}" text-anchor="middle" font-size="8.5" fill="#fff4db">${n.label}</text>
        ${sub ? `<text x="${n.x}" y="${n.y + 19}" text-anchor="middle" font-size="7" fill="#cbb997">${sub}</text>` : ''}
      </g>`;
    }).join('');

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h2 style="margin:0;font-size:18px;color:#fff4db">Chronicle Replay — Year ${f.year}</h2>
        <span style="font-size:12px;color:#d6b164">Numidium: ${f.numidiumPhase}</span>
      </div>
      <svg class="dff-replay-svg" viewBox="0 0 226 146" aria-label="Iliac Bay Timelapse">${warLines}${nodesSvg}</svg>
      <div class="dff-replay-headline">${f.headline}</div>
    `;
    if (typeof onInspectRegion === 'function') {
      card.querySelectorAll('g[data-region]').forEach((g) => {
        g.addEventListener('click', () => {
          const r = Number(g.getAttribute('data-region'));
          if (Number.isInteger(r)) { playGrandStrategyCue('waxSeal'); stopPlay(); onInspectRegion(r); }
        });
      });
    }

    const ctrls = document.createElement('div');
    ctrls.className = 'dff-replay-controls';

    const btnPlay = document.createElement('button');
    btnPlay.className = 'dff-replay-btn primary';
    btnPlay.textContent = timer ? 'Pause' : 'Play';
    btnPlay.addEventListener('click', () => {
      playGrandStrategyCue('waxSeal');
      if (timer) { stopPlay(); render(); return; }
      if (idx >= list.length - 1) idx = 0;
      timer = setInterval(() => {
        if (idx < list.length - 1) { idx++; render(); }
        else { stopPlay(); render(); }
      }, 900);
      render();
    });

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'dff-replay-slider';
    slider.min = '0';
    slider.max = String(Math.max(0, list.length - 1));
    slider.value = String(idx);
    slider.addEventListener('input', () => { stopPlay(); idx = Number(slider.value); render(); });

    const btnClose = document.createElement('button');
    btnClose.className = 'dff-replay-btn';
    btnClose.textContent = 'Close';
    btnClose.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); close(); });

    ctrls.append(btnPlay, slider, btnClose);
    card.appendChild(ctrls);
  }

  render();
  document.body.appendChild(backdrop);
  return { close, element: backdrop };
}
