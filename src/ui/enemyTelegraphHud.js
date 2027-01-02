// @ts-check
// #9 CLEAR ENEMY TELEGRAPHING & POSTURE/STAGGER HUD (Daggerfall Ultimate):
// Compact mobile-readable HP + Posture/Stagger bar for the targeted enemy plus a glowing
// RED (Unblockable / Spell) or GOLD (Parryable Wind-Up) telegraph badge.
// Safe-area-inset padded, zero per-frame DOM thrash (dirty-checked state updates).
import { combatHaptic } from '../combat/touchCombat.js';

const STYLE_ID = 'dff-enemy-telegraph-style';

/** @typedef {'none'|'parryable'|'unblockable'|'spell'} TelegraphKind */

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-foe-hud {
      position: fixed; top: max(10px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%);
      z-index: 9400; width: min(300px, 76vw); padding: 7px 11px; border-radius: 8px;
      background: rgba(12, 10, 9, 0.84); border: 1px solid rgba(196, 158, 82, 0.55);
      color: #f4e6ca; font-family: Georgia, 'Times New Roman', serif;
      pointer-events: none; display: none; flex-direction: column; gap: 4px;
    }
    .dff-foe-hud.show { display: flex; }
    .dff-foe-hud-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: clamp(12px, 3vw, 14px); font-weight: 700; }
    .dff-foe-badge {
      padding: 2px 7px; border-radius: 99px; font: 700 10.5px/1.2 sans-serif; text-transform: uppercase; letter-spacing: 0.06em;
    }
    .dff-foe-badge.parryable { background: #b8861e; color: #fff8dc; box-shadow: 0 0 10px rgba(235, 190, 74, 0.8); }
    .dff-foe-badge.unblockable, .dff-foe-badge.spell { background: #b52b2b; color: #ffecec; box-shadow: 0 0 12px rgba(235, 74, 74, 0.85); }
    .dff-foe-bar { height: 7px; border-radius: 4px; background: rgba(255,255,255,0.12); overflow: hidden; }
    .dff-foe-hp { height: 100%; background: linear-gradient(90deg, #9f2525, #d94646); transition: width 80ms linear; }
    .dff-foe-posture { height: 100%; background: linear-gradient(90deg, #b58428, #f0c965); transition: width 80ms linear; }
  `;
  document.head.appendChild(style);
}

/** Formats enemy HUD view model cleanly (headless-testable). */
export function formatEnemyTelegraphModel(/** @type {{ name?: string, hp?: number, maxHp?: number, posture?: number, maxPosture?: number, telegraph?: TelegraphKind }} */ data) {
  if (!data || !(Number(data.maxHp) > 0) || Number(data.hp) <= 0) return null;
  const hpPct = Math.max(0, Math.min(100, Math.round((Number(data.hp) / Number(data.maxHp)) * 100)));
  const maxP = Number(data.maxPosture) > 0 ? Number(data.maxPosture) : 100;
  const posturePct = Math.max(0, Math.min(100, Math.round((Math.max(0, Number(data.posture ?? 0)) / maxP) * 100)));
  const tg = data.telegraph ?? 'none';
  const badgeText = tg === 'parryable' ? 'PARRY!' : tg === 'unblockable' ? 'DODGE!' : tg === 'spell' ? 'SPELL!' : '';
  return { name: String(data.name || 'Enemy'), hpPct, posturePct, telegraph: tg, badgeText };
}

let _root = /** @type {HTMLElement|null} */ (null);
let _lastSig = '';

/** Updates the floating Enemy HP + Posture + Telegraph HUD (dirty-checked; zero DOM work when unchanged). */
export function updateEnemyTelegraphHud(/** @type {{ name?: string, hp?: number, maxHp?: number, posture?: number, maxPosture?: number, telegraph?: TelegraphKind }|null} */ data) {
  const m = data ? formatEnemyTelegraphModel(data) : null;
  if (typeof document === 'undefined') return m;
  if (!_root) {
    ensureStyles();
    _root = document.createElement('div');
    _root.className = 'dff-foe-hud';
    _root.setAttribute('aria-live', 'polite');
    document.body.appendChild(_root);
  }
  const sig = m ? `${m.name}|${m.hpPct}|${m.posturePct}|${m.telegraph}` : '';
  if (sig === _lastSig) return m;
  const prevTg = _lastSig.split('|')[3] || 'none';
  _lastSig = sig;
  if (!m) {
    _root.classList.remove('show');
    return null;
  }
  if (m.telegraph !== 'none' && m.telegraph !== prevTg) {
    combatHaptic(m.telegraph === 'parryable' ? 14 : [22, 18, 22]);
  }
  const safeName = m.name
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  _root.innerHTML =
    `<div class="dff-foe-hud-top"><span>${safeName}</span>${m.badgeText ? `<span class="dff-foe-badge ${m.telegraph}">${m.badgeText}</span>` : ''}</div>` +
    `<div class="dff-foe-bar"><div class="dff-foe-hp" style="width:${m.hpPct}%"></div></div>` +
    `<div class="dff-foe-bar" style="height:5px"><div class="dff-foe-posture" style="width:${m.posturePct}%"></div></div>`;
  _root.classList.add('show');
  return m;
}
