// @ts-check
// CHRONICLE EPILOGUE MODAL (Daggerfall Ultimate):
// Displays the Campaign Victory & Warp in the West chronicle epilogue screen.
// Mobile-safe (360x800 & landscape), 44px+ tap targets, strict touch/pointer isolation
// so gestures never bleed through to the WebGL2 canvas.

import { playGrandStrategyCue } from '../audio/grandStrategyAudio.js';

const STYLE_ID = 'dff-chronicle-epilogue-style';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-epilogue-backdrop {
      position: fixed; inset: 0; z-index: 9600;
      display: flex; align-items: center; justify-content: center;
      padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
      background: rgba(6, 7, 11, 0.84);
      backdrop-filter: blur(4px);
      touch-action: manipulation;
    }
    .dff-epilogue-card {
      width: min(640px, 100%); max-height: min(88vh, 720px);
      overflow-y: auto; -webkit-overflow-scrolling: touch;
      background: linear-gradient(180deg, #1b1713 0%, #100e0c 100%);
      border: 2px solid #b8934b; border-radius: 10px;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.78);
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      padding: 20px 22px; box-sizing: border-box;
    }
    .dff-epilogue-kicker {
      font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
      color: #d6b164; margin-bottom: 6px;
    }
    .dff-epilogue-title {
      font-size: clamp(20px, 4.5vw, 28px); margin: 0 0 14px; color: #fff4db;
    }
    .dff-epilogue-chapter {
      margin: 0 0 14px; padding: 10px 12px;
      background: rgba(255, 240, 200, 0.04); border-left: 3px solid #9e7b39; border-radius: 4px;
    }
    .dff-epilogue-chapter h3 { margin: 0 0 6px; font-size: 15px; color: #e2c27f; }
    .dff-epilogue-chapter p { margin: 0; font-size: 14px; line-height: 1.5; color: #e5dac5; }
    .dff-epilogue-actions {
      display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; margin-top: 16px;
    }
    .dff-epilogue-btn {
      min-height: 48px; min-width: 120px; padding: 10px 16px;
      border: 1px solid #c39e54; border-radius: 6px; cursor: pointer;
      background: #2b2319; color: #f7ead0; font: 600 clamp(13px, 3.4vw, 15px)/1.2 Georgia, serif;
      touch-action: manipulation;
    }
    .dff-epilogue-btn.primary { background: #7f5d22; color: #fff8e8; }
    @media (max-width: 480px) {
      .dff-epilogue-card { padding: 14px 16px; }
      .dff-epilogue-actions { flex-direction: column; }
      .dff-epilogue-btn { width: 100%; }
    }
  `;
  document.head.appendChild(style);
}

/** Isolates pointer, touch, and wheel events so nothing bleeds through to the WebGL2 3D canvas. */
export function isolateModalInput(/** @type {HTMLElement} */ el) {
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'wheel']) {
    el.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev === 'wheel' || ev.startsWith('touch') });
  }
}

/** Opens the Chronicle Epilogue overlay for a `CampaignVictory` record. Returns a close handle. */
export function openChronicleEpilogue(/** @type {import('../systems/realmSim/types.d.ts').CampaignVictory} */ victory, { onContinue = null, onNewScenario = null, onReplay = null } = {}) {
  if (typeof document === 'undefined' || !victory) return { close: () => {} };
  ensureStyles();
  const backdrop = document.createElement('div');
  backdrop.className = 'dff-epilogue-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  isolateModalInput(backdrop);

  const card = document.createElement('div');
  card.className = 'dff-epilogue-card';

  const kicker = document.createElement('div');
  kicker.className = 'dff-epilogue-kicker';
  kicker.textContent = `Campaign Victory — ${victory.kind.toUpperCase()} (Year ${victory.yearsElapsed})`;

  const title = document.createElement('h2');
  title.className = 'dff-epilogue-title';
  title.textContent = victory.title;

  card.append(kicker, title);
  for (const ch of victory.chronicle ?? []) {
    const sec = document.createElement('section');
    sec.className = 'dff-epilogue-chapter';
    const h = document.createElement('h3');
    h.textContent = ch.heading;
    const p = document.createElement('p');
    p.textContent = ch.body;
    sec.append(h, p);
    card.appendChild(sec);
  }

  const actions = document.createElement('div');
  actions.className = 'dff-epilogue-actions';

  const close = () => { backdrop.remove(); };

  const btnContinue = document.createElement('button');
  btnContinue.className = 'dff-epilogue-btn primary';
  btnContinue.textContent = 'Continue in Tamriel';
  btnContinue.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); close(); onContinue?.(); });
  actions.appendChild(btnContinue);

  if (typeof onReplay === 'function') {
    const btnReplay = document.createElement('button');
    btnReplay.className = 'dff-epilogue-btn';
    btnReplay.textContent = 'Chronicle Replay';
    btnReplay.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); onReplay(); });
    actions.appendChild(btnReplay);
  }

  if (typeof onNewScenario === 'function') {
    const btnNew = document.createElement('button');
    btnNew.className = 'dff-epilogue-btn';
    btnNew.textContent = 'New Scenario';
    btnNew.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); close(); onNewScenario(); });
    actions.appendChild(btnNew);
  }

  card.appendChild(actions);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  return { close, element: backdrop };
}
