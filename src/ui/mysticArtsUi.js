// @ts-check
// MYSTIC-ARTS UI: Where Winds Meet–inspired Mystic Skills interface tailored to
// Daggerfall Forever's dark-iron, burnished-brass, bone-parchment, and verdigris visual language.
// Components:
//   1. Bottom-right medallion of the art in hand, with the menu's button (dirty-checked, zero per-frame DOM churn)
//   2. Centered round wheel of every art in the menu (click / ArrowLeft-Right-Up-Down selection)
//   3. Zero-DOM-churn 3D-projected 2D canvas overlay for Akaviri Art acupoints & Celestial Seize tethers

import { powersShown } from '../combat/mysticPowers.js';
import { MERIDIAN_ACUPOINTS, MYSTIC_ART_ACTION, MYSTIC_WHEEL_ACTION, mysticArtById, acupointById } from '../combat/mysticArts.js';
import { injectEnhancedStyle, injectEnhancedFonts } from './enhanced/enhancedStyle.js';
import { overlayOpen } from './enhanced/enhancedOverlays.js';
import { enhancedHudScale } from './enhanced/enhancedHud.js';
import { retroScreenRect } from '../systems/retroMode.js';
import { prefersReducedMotion } from '../systems/hitFlash.js';
import { bindings, neverTheFocus } from './input.js';
import { codeForAction } from '../systems/inputActions.js';
import { buttonText } from '../systems/controlsConfig.js';
import { t } from '../systems/textManager.js';
import { closeMeridian, drawMeridian, isMeridianOpen } from './meridianView.js';

const STYLE_ID = 'dff-mystic-arts-style';
const HUD_ID = 'dff-mystic-hud';
const WHEEL_ID = 'dff-mystic-wheel';
const OVERLAY_ID = 'dff-mystic-overlay';
const NEAR_W = 0.05;
const STALE_MS = 180;

const art = (/** @type {string} */ id, /** @type {string} */ cls) => Object.freeze({ id, artId: id === 'celestial-seize' ? 'celestial-seize' : 'meridian-touch', acuId: id === 'celestial-seize' ? null : id, cls });
/** THE MENU: three arts - Tai Chi, Meridian Touch (its three points are chosen in its own view, meridianView.js) and Celestial Seize. The rest were taken out. */
export const MENU_ARTS = Object.freeze([art('tai-chi', 'grapple'), art('immobilize', 'meridian'), art('celestial-seize', 'seize')]);
/** THE TOOL ROW'S ARTS (systems/tools/toolBelt.js): what moves the player or fetches from the world, off the held arrows and not in the menu. */
export const TOOL_ARTS = Object.freeze([art('grapple', 'seize'), art('explosive-leap', 'power'), art('crow-wings', 'power'), art('celestial-seize', 'seize')]);
export const mysticItemId = (/** @type {string} */ artId, /** @type {string | null | undefined} */ acupointId = 'immobilize') => (artId === 'celestial-seize' ? 'celestial-seize' : (acupointId || 'immobilize'));
/** An art of the menu or the tool row; any other is the menu's first. */
export const mysticEntryById = (/** @type {string} */ id) => MENU_ARTS.find((x) => x.id === id) ?? TOOL_ARTS.find((x) => x.id === id) ?? MENU_ARTS[0];

const MERIDIAN_SVG = `<svg viewBox="0 0 36 36" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="18" cy="18" r="13.5" stroke-dasharray="3 2.5" opacity="0.65"/>
  <path d="M18 5.5v25M12 11.5c3.5 2 8.5 2 12 0M11 23.5c4-2 10-2 14 0"/>
  <circle cx="18" cy="11" r="2.2" fill="currentColor"/>
  <circle cx="18" cy="18" r="2.6" fill="currentColor"/>
  <circle cx="18" cy="25" r="2.2" fill="currentColor"/>
</svg>`;

const MYSTIC_CSS = `
#${HUD_ID} {
  position: fixed;
  right: 22px;
  bottom: 26px;
  z-index: 22;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  pointer-events: none;
  user-select: none;
  font-family: var(--data, 'Barlow Semi Condensed', system-ui, sans-serif);
  transform-origin: bottom right;
}
#${HUD_ID}.hidden { display: none !important; }
#${HUD_ID} .ma-cluster {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  background: linear-gradient(180deg, rgba(16, 20, 26, 0.88), rgba(10, 12, 16, 0.94));
  border: 1px solid rgba(192, 138, 62, 0.55);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(233, 228, 217, 0.08);
  pointer-events: auto;
  touch-action: none;
}
#${HUD_ID} .ma-slot {
  position: relative;
  width: 52px;
  height: 52px;
  padding: 0;
  border-radius: 50%;
  border: 2px solid rgba(122, 114, 98, 0.72);
  background: radial-gradient(circle at 35% 30%, #242b34 0%, #11151b 75%);
  color: #b7ae9c;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: none;
  transition: border-color 120ms ease, color 120ms ease, transform 120ms ease, box-shadow 120ms ease;
}
#${HUD_ID} .ma-slot:hover {
  border-color: #d7a554;
  color: #f3ecdc;
}
#${HUD_ID} .ma-slot.active {
  border-color: #e6b865;
  color: #f6eedc;
  box-shadow: 0 0 12px rgba(192, 138, 62, 0.45), inset 0 0 8px rgba(78, 127, 114, 0.35);
}
#${HUD_ID} .ma-slot.aiming {
  transform: scale(1.08);
  border-color: #7ee3c7;
  box-shadow: 0 0 16px rgba(110, 216, 184, 0.6);
}
#${HUD_ID} .ma-slot.cooling {
  opacity: 0.72;
}
#${HUD_ID} .ma-sweep {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  pointer-events: none;
  background: conic-gradient(rgba(10, 12, 16, 0.78) var(--cd-deg, 0deg), transparent 0deg);
  display: none;
}
#${HUD_ID} .ma-slot.cooling .ma-sweep { display: block; }
#${HUD_ID} .ma-cd {
  position: absolute;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: #f3e8ce;
  text-shadow: 0 1px 3px #000;
  pointer-events: none;
}
#${HUD_ID} .ma-slot.cooling .ma-cd { display: flex; }
/* SHOUT-RECHARGE: an art used empties its ring and the bar under the arts; both fill again, and flash when it is ready */
#${HUD_ID} .ma-slot.cooling { opacity: 1; border-color: transparent; box-shadow: none; }
#${HUD_ID} .ma-slot.cooling > svg { opacity: 0.4; }
#${HUD_ID} .ma-slot.cooling .ma-cd { display: none; }
#${HUD_ID} .ma-sweep {
  inset: -3px;
  background: conic-gradient(#8fd8ff var(--fill, 0deg), rgba(24, 34, 48, 0.85) 0deg);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
}
#${HUD_ID} .ma-shout {
  position: relative;
  align-self: stretch;
  height: 6px;
  margin: 1px 9px;
  background: rgba(10, 14, 20, 0.82);
  border: 1px solid rgba(190, 206, 220, 0.6);
  opacity: 0;
  transition: opacity 500ms ease;
}
#${HUD_ID} .ma-shout.on { opacity: 1; transition-duration: 80ms; }
#${HUD_ID} .ma-shout > i {
  position: absolute;
  inset: 0 auto 0 50%;
  width: 100%;
  transform: translateX(-50%) scaleX(var(--k, 1));
  transition: transform 110ms linear;
  background: linear-gradient(180deg, #d9f3ff, #63b8ec 55%, #3a86bd);
  box-shadow: 0 0 7px rgba(110, 200, 255, 0.55);
}
#${HUD_ID} .ma-shout::before, #${HUD_ID} .ma-shout::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 7px;
  height: 7px;
  background: #cfd9e2;
  border: 1px solid #10151c;
}
#${HUD_ID} .ma-shout::before { left: -5px; transform: translateY(-50%) rotate(45deg); }
#${HUD_ID} .ma-shout::after { right: -5px; transform: translateY(-50%) rotate(45deg); }
@keyframes ma-ready { 0% { filter: brightness(1); } 25% { filter: brightness(2.2) drop-shadow(0 0 9px #9adcff); } 100% { filter: brightness(1); } }
#${HUD_ID} .ma-slot.ready, #${HUD_ID} .ma-shout.ready > i { animation: ma-ready 700ms ease-out; }
@media (prefers-reduced-motion: reduce) { #${HUD_ID} .ma-slot.ready, #${HUD_ID} .ma-shout.ready > i { animation: none; } }
#${HUD_ID}.recharging { opacity: max(var(--dff-op, 1), 0.85) !important; }
#${HUD_ID} .ma-key {
  position: absolute;
  right: -5px;
  bottom: -4px;
  min-width: 18px;
  padding: 1px 4px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-align: center;
  color: #efe7d6;
  background: #14181f;
  border: 1px solid rgba(192, 138, 62, 0.75);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
  pointer-events: none;
}
#${HUD_ID} .ma-wheel-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 34px;
  height: 46px;
  padding: 2px;
  background: rgba(20, 24, 31, 0.9);
  border: 1px solid rgba(192, 138, 62, 0.45);
  color: #cfc6b2;
  cursor: pointer;
  touch-action: none;
  font-size: 9px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
#${HUD_ID} .ma-wheel-btn:hover {
  border-color: #e6b865;
  color: #fff6e0;
}
#${HUD_ID} .ma-sub {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #d9cfba;
  background: rgba(12, 15, 20, 0.84);
  border: 1px solid rgba(192, 138, 62, 0.4);
  padding: 2px 8px;
  text-shadow: 0 1px 2px #000;
}

#${WHEEL_ID} {
  position: fixed;
  inset: 0;
  z-index: 35;
  display: none;
  align-items: center;
  justify-content: center;
  background: transparent;
  pointer-events: none;
  user-select: none;
  font-family: var(--data, 'Barlow Semi Condensed', system-ui, sans-serif);
}
#${WHEEL_ID}.open { display: flex; }
#${WHEEL_ID} .mw-ring {
  --rx: min(238px, 50vw - 60px);
  --ry: min(158px, 50vh - 28px);
  --nw: 112px;
  --d: calc(var(--ry) * 2);
  position: relative;
  width: var(--d);
  height: var(--d);
  border-radius: 50%;
  border: 2px solid rgba(192, 138, 62, 0.72);
  background: radial-gradient(circle at center, rgba(17, 21, 27, 0.97) 0%, rgba(12, 15, 20, 0.95) 68%, rgba(25, 31, 39, 0.95) 100%);
  box-shadow: 0 0 42px rgba(0, 0, 0, 0.78), inset 0 0 24px rgba(192, 138, 62, 0.16);
  pointer-events: auto;
  touch-action: none;
  box-sizing: border-box;
}
#${WHEEL_ID} .mw-ring::before {
  content: '';
  position: absolute;
  inset: 10px;
  border-radius: 50%;
  border: 1px dashed rgba(192, 138, 62, 0.32);
  pointer-events: none;
}
/* upright: narrower words, and the wheel stands taller than it is wide so that none touch */
@media (max-width: 560px) {
  #${WHEEL_ID} .mw-ring { --nw: min(20.3vw, 100px); --rx: calc(50vw - var(--nw) / 2 - 4px); --ry: min(222px, 50vh - 34px); width: calc(var(--rx) * 2); }
  #${WHEEL_ID} .mw-node .mw-title { font-size: 13px !important; }
}
#${WHEEL_ID} .mw-node {
  position: absolute;
  width: var(--nw);
  min-height: 44px;
  padding: 4px 1px;
  box-sizing: border-box;
  background: rgba(20, 24, 31, 0.96);
  border: 1px solid rgba(138, 126, 102, 0.65);
  color: #dcd3bf;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  cursor: pointer;
  touch-action: none;
  transform: translate(-50%, -50%);
  transition: border-color 110ms ease, background 110ms ease;
}
#${WHEEL_ID} .mw-node:hover,
#${WHEEL_ID} .mw-node.sel {
  border-color: #e9bc68;
  background: linear-gradient(180deg, rgba(44, 38, 25, 0.98), rgba(20, 25, 31, 0.98));
  color: #fff6e2;
  box-shadow: 0 0 14px rgba(192, 138, 62, 0.45);
}
#${WHEEL_ID} .mw-node .mw-title {
  font-family: var(--display, 'Cormorant', Georgia, serif);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.05;
  text-align: center;
}
#${WHEEL_ID} .mw-node .mw-tag {
  font-size: 11px;
  line-height: 1.05;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  text-align: center;
  color: #84cbb6;
}
#${WHEEL_ID} .mw-node.grapple .mw-tag { color: #9ad8f5; }
#${WHEEL_ID} .mw-node.seize .mw-tag { color: #e8c071; }
#${WHEEL_ID} .mw-node.power .mw-tag { color: #e79a86; }
#${WHEEL_ID} .mw-cd { position: absolute; right: 0; top: -8px; padding: 1px 4px; font-size: 11px; font-weight: 700; line-height: 1.1; color: #8fd8ff; background: #0e1116; }
#${WHEEL_ID} .mw-cd:empty { display: none; }
#${WHEEL_ID} .mw-core {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 186px;
  height: 186px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 1.5px solid rgba(192, 138, 62, 0.72);
  background: radial-gradient(circle at center, #1b212a 0%, #0e1116 88%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 14px 16px;
  text-align: center;
  box-sizing: border-box;
  cursor: pointer;
  touch-action: none;
}
#${WHEEL_ID} .mw-core-name {
  font-family: var(--display, 'Cormorant', Georgia, serif);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.1;
  color: #f2e8d2;
}
#${WHEEL_ID} .mw-core-desc { font-size: 11px; line-height: 1.2; color: #c4bba6; }
#${WHEEL_ID} .mw-hint { font-size: 11px; line-height: 1.1; color: #e6b865; }
/* seen through, so that the fight behind it is never hidden; the words keep a dark edge instead of a box */
#${WHEEL_ID} .mw-ring { background: radial-gradient(circle at center, rgba(12, 15, 20, 0.3) 0%, rgba(12, 15, 20, 0.2) 100%); border: 1px solid rgba(233, 188, 104, 0.45); box-shadow: none; }
#${WHEEL_ID} .mw-ring::before { inset: 6px; border-color: rgba(233, 188, 104, 0.16); }
#${WHEEL_ID} .mw-core { background: rgba(12, 15, 20, 0.28); border: 1px solid rgba(233, 188, 104, 0.4); }
#${WHEEL_ID} .mw-node { background: rgba(14, 17, 23, 0.36); border-color: rgba(233, 188, 104, 0.28); border-radius: 8px; }
#${WHEEL_ID} .mw-node:hover, #${WHEEL_ID} .mw-node.sel { background: rgba(64, 50, 22, 0.5); border-color: rgba(233, 188, 104, 0.85); box-shadow: none; }
#${WHEEL_ID} .mw-node, #${WHEEL_ID} .mw-core { text-shadow: 0 0 3px #000, 0 1px 2px #000, 0 0 6px rgba(0, 0, 0, 0.8); }
#${WHEEL_ID} .mw-core-desc { color: #e4dcc8; }
/* on a phone: about half as wide, and the middle says only which one and how to close it */
@media (max-height: 560px), (max-width: 560px) {
  #${WHEEL_ID} .mw-ring { --nw: 106px; --rx: min(136px, 50vw - 57px); --ry: min(88px, 50vh - 30px); width: calc(var(--ry) * 2); }
  #${WHEEL_ID} .mw-core { width: 96px; height: 96px; padding: 6px; }
  #${WHEEL_ID} .mw-core-name { font-size: 13px; }
  #${WHEEL_ID} .mw-core-desc { display: none; }
  #${WHEEL_ID} .mw-node { min-height: 42px; }
  #${WHEEL_ID} .mw-node .mw-title { font-size: 13px !important; }
}
`;

// ── Module UI State ────────────────────────────────────────────────
let _hudRoot = null;
let _hudNodes = null;
let _hudHooks = {};
let _lastHudSig = '';

/** Multi-touch-safe tap handler: responds immediately on pointerdown (works while a second finger holds the movement stick) without double-firing on click. */
function bindInstantTap(el, fn) {
  let lastDownMs = 0;
  el.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    lastDownMs = performance.now();
    fn(e);
  });
  el.onclick = (e) => {
    e.stopPropagation();
    if (performance.now() - lastDownMs < 400) return;
    fn(e);
  };
}

let _wheelRoot = null;
let _wheelOpen = false;
let _wheelSel = 'immobilize'; // an id of MENU_ARTS
let _wheelNodes = null;
let _wheelKeyListener = null;
let _wheelActions = { onSelect: null, onClose: null };

let _canvas = null;
let _ctx = null;
let _canvasShown = false;
let _lastAsked = 0;
let _watchRaf = 0;

let _aimKeyListener = null;
let _aimWheelListener = null;
let _aimMouseListener = null;
let _aimHandlers = { onCycle: null, onSwitchArt: null, onCancel: null };

/** Ephemeral cast release burst (fades in 0.38s). */
let _castFx = null; // { artId, at3d, startedMs, durationMs, color }

function ensureStyle(doc = globalThis.document) {
  if (!doc || doc.getElementById(STYLE_ID)) return;
  injectEnhancedStyle();
  injectEnhancedFonts();
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = MYSTIC_CSS;
  (doc.head ?? doc.body)?.append(st);
}

/** PHONE-HINTS: the Android app's buttons are the keys - a keyboard's or a mouse's name there says nothing. */
const onPhone = () => !!(/** @type {any} */ (globalThis).DffAndroid);

function keyLabelFor(action, fallback = '') {
  if (onPhone()) return '';
  try {
    const code = codeForAction(bindings(), action);
    if (!code) return fallback;
    return buttonText(code, false);
  } catch {
    return fallback;
  }
}

const wheelHint = () => (onPhone()
  ? t('mystic.wheel.closeTouch', 'Tap here to close')
  : t('mystic.wheel.keys', 'Arrows: Select · Esc: Cancel'));

// ── 1. Bottom-Right WWM Mystic Skill Cluster ──────────────────────
function ensureHud(doc = globalThis.document, hooks = {}) {
  _hudHooks = hooks;
  if (!doc?.body) return null;
  if (_hudRoot?.isConnected) return _hudRoot;
  ensureStyle(doc);

  const root = doc.createElement('div');
  root.id = HUD_ID;

  const cluster = doc.createElement('div');
  cluster.className = 'ma-cluster';

  const makeSlot = (svg, cls) => {
    const btn = neverTheFocus(doc.createElement('button'));
    btn.type = 'button';
    btn.className = `ma-slot ${cls}`;
    btn.innerHTML = svg;
    const sweep = doc.createElement('span');
    sweep.className = 'ma-sweep';
    const cd = doc.createElement('span');
    cd.className = 'ma-cd';
    const key = doc.createElement('span');
    key.className = 'ma-key';
    btn.append(sweep, cd, key);
    bindInstantTap(btn, () => _hudHooks.onSlotClick?.());
    return { btn, sweep, cd, key };
  };

  const meridian = makeSlot(MERIDIAN_SVG, 'meridian');

  const wheelBtn = neverTheFocus(doc.createElement('button'));
  wheelBtn.type = 'button';
  wheelBtn.className = 'ma-wheel-btn';
  const wheelGlyph = doc.createElement('span');
  wheelGlyph.textContent = '◈';
  wheelGlyph.style.fontSize = '15px';
  const wheelKey = doc.createElement('span');
  wheelBtn.append(wheelGlyph, wheelKey);
  bindInstantTap(wheelBtn, () => _hudHooks.onWheelClick?.());

  cluster.append(meridian.btn, wheelBtn);

  const sub = doc.createElement('div');
  sub.className = 'ma-sub';

  const shout = doc.createElement('div');
  shout.className = 'ma-shout';
  shout.append(doc.createElement('i'));

  root.append(cluster, shout, sub);
  doc.body.append(root);

  _hudRoot = root;
  _hudNodes = { shout, meridian, wheelBtn, wheelKey, sub };
  _lastHudSig = '';
  return root;
}

/** Update the bottom-right WWM Mystic Skill HUD cluster (dirty-checked; zero DOM work when unchanged). */
export function updateMysticHud(state, hooks = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return;
  if (!state?.enabled || state?.hidden || overlayOpen()) {
    if (_hudRoot && !_hudRoot.classList.contains('hidden')) {
      _hudRoot.classList.add('hidden');
      _lastHudSig = 'hidden';
    }
    return;
  }

  ensureHud(doc, hooks);
  if (!_hudRoot || !_hudNodes) return;

  const scale = enhancedHudScale();
  const W = globalThis.innerWidth || 1024;
  const H = globalThis.innerHeight || 768;
  const retro = retroScreenRect(W, H);
  const rightPx = (retro ? retro.x : 0) + 22;

  const acu = state.entryId ? { id: state.entryId, ...(({ title, desc }) => ({ name: title, desc }))(wheelItemCopy(mysticEntryById(state.entryId))) } : acupointById(state.acupointId);
  const cd = Math.max(0, Number(state.cd) || 0);
  const castKey = keyLabelFor(MYSTIC_ART_ACTION, 'F8');
  const wheelKeyText = keyLabelFor(MYSTIC_WHEEL_ACTION, 'RCTRL');
  const aiming = !!state.aiming;

  const sig = `${acu.id}|${Math.ceil(cd * 10)}|${castKey}|${wheelKeyText}|${aiming ? 1 : 0}|${scale.toFixed(2)}|${rightPx}`;
  if (sig === _lastHudSig) return;
  _lastHudSig = sig;

  _hudRoot.classList.remove('hidden');
  _hudRoot.style.right = `${rightPx}px`;
  _hudRoot.style.transform = scale === 1 ? '' : `scale(${scale})`;

  /** SHOUT-RECHARGE: how full a wait is, 0 just used .. 1 ready. */
  const fullOf = (cd, total) => 1 - Math.min(1, cd / Math.max(0.1, Number(total) || cd || 1));
  const flash = (el) => { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); };
  const slot = _hudNodes.meridian, same = slot.for === undefined || slot.for === state.waitKey;   // each power's wait is its own: turning to another is no wait ended
  slot.for = state.waitKey;
  if (slot.btn.classList.contains('cooling') && !(cd > 0.05) && same) {
    flash(slot.btn);
    flash(_hudNodes.shout);
    _hudHooks.onReady?.();
  }
  slot.btn.classList.add('active');
  slot.btn.classList.toggle('aiming', aiming);
  slot.btn.classList.toggle('cooling', cd > 0.05);
  if (cd > 0.05) slot.sweep.style.setProperty('--fill', `${Math.round(fullOf(cd, state.total) * 360)}deg`);
  slot.key.textContent = castKey;
  slot.key.style.display = castKey ? '' : 'none';
  slot.btn.title = `${acu.name} — ${acu.desc}`;
  _hudNodes.shout.classList.toggle('on', cd > 0.05);
  _hudNodes.shout.firstChild.style.setProperty('--k', fullOf(cd, state.total).toFixed(3));
  _hudRoot.classList.toggle('recharging', cd > 0.05);
  _hudNodes.wheelKey.textContent = wheelKeyText || '•••';
  _hudNodes.wheelBtn.title = t('mystic.hud.wheelTip', 'Mystic Arts Wheel');

  _hudNodes.sub.textContent = acu.name;
}

export function hideMysticHud() {
  if (_hudRoot) _hudRoot.classList.add('hidden');
  _lastHudSig = 'hidden';
}

// ── 2. WWM Radial Mystic Skill Wheel ──────────────────────────────
/** A menu row's words: Meridian Touch and Celestial Seize go by the art's own name, not a point's. */
export function wheelItemCopy(item) {
  if (item.id === 'immobilize' || item.id === 'celestial-seize') {
    const a = mysticArtById(item.artId);
    return { title: a.name, tag: item.id === 'immobilize' ? t('mystic.menu.touchTag', '3 POINTS') : t('mystic.menu.seizeTag', 'PULL \u00b7 DISARM'), desc: a.summary };
  }
  const acu = acupointById(item.acuId);
  return { title: acu.name, tag: acu.tag, desc: acu.desc };
}

function renderWheelSelection() {
  if (!_wheelNodes) return;
  const active = MENU_ARTS.find((x) => x.id === _wheelSel) ?? MENU_ARTS[0];
  for (const item of MENU_ARTS) {
    _wheelNodes.byId[item.id]?.classList.toggle('sel', item.id === active.id);
  }
  const copy = wheelItemCopy(active);
  _wheelNodes.coreName.textContent = copy.title;
  _wheelNodes.coreDesc.textContent = copy.desc;
}

function ensureWheel(doc = globalThis.document) {
  if (!doc?.body) return null;
  if (_wheelRoot?.isConnected) return _wheelRoot;
  ensureStyle(doc);

  const root = doc.createElement('div');
  root.id = WHEEL_ID;

  const ring = doc.createElement('div');
  ring.className = 'mw-ring';

  const byId = {};
  for (const [i, item] of MENU_ARTS.entries()) {
    const copy = wheelItemCopy(item);
    const btn = neverTheFocus(doc.createElement('button'));
    btn.type = 'button';
    btn.className = `mw-node ${item.cls}`;
    const turn = i / MENU_ARTS.length * Math.PI * 2;   // round the wheel from the top, clockwise
    btn.style.left = `calc(50% + var(--rx) * ${Math.sin(turn).toFixed(4)})`;
    btn.style.top = `calc(50% - var(--ry) * ${Math.cos(turn).toFixed(4)})`;
    const title = doc.createElement('span');
    title.className = 'mw-title';
    title.textContent = copy.title;
    const tag = doc.createElement('span');
    tag.className = 'mw-tag';
    tag.textContent = copy.tag;
    const wait = doc.createElement('span');
    wait.className = 'mw-cd';
    btn.append(title, tag, wait);
    btn.onmouseenter = () => {
      _wheelSel = item.id;
      renderWheelSelection();
    };
    bindInstantTap(btn, () => {
      _wheelSel = item.id;
      commitMysticWheel();
    });
    ring.append(btn);
    byId[item.id] = btn;
  }

  const core = doc.createElement('div');
  core.className = 'mw-core';
  const coreName = doc.createElement('div');
  coreName.className = 'mw-core-name';
  const coreDesc = doc.createElement('div');
  coreDesc.className = 'mw-core-desc';
  bindInstantTap(core, () => closeMysticWheel(false));

  const hint = doc.createElement('div');
  hint.className = 'mw-hint';
  hint.textContent = wheelHint();

  core.append(coreName, coreDesc, hint);
  ring.append(core);
  root.append(ring);
  root.onclick = (e) => {
    if (e.target === root) closeMysticWheel(false);
  };
  doc.body.append(root);

  _wheelRoot = root;
  _wheelNodes = { byId, coreName, coreDesc, hint };
  return root;
}

export const isMysticWheelOpen = () => _wheelOpen;

export function openMysticWheel({ activeArt = 'meridian-touch', acupointId = 'immobilize', cooldownOf = null, onSelect = null, onClose = null } = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return;
  ensureWheel(doc);
  if (!_wheelRoot) return;
  _wheelActions = { onSelect, onClose };
  _wheelSel = mysticEntryById(mysticItemId(activeArt, acupointId)).id;
  // Refresh localized labels on open
  for (const item of MENU_ARTS) {
    const node = _wheelNodes?.byId?.[item.id];
    if (!node) continue;
    const copy = wheelItemCopy(item);
    const tEl = node.querySelector('.mw-title');
    const gEl = node.querySelector('.mw-tag');
    if (tEl) tEl.textContent = copy.title;
    if (gEl) gEl.textContent = copy.tag;
    const cEl = node.querySelector('.mw-cd'), cd = Number(cooldownOf?.(item.id)) || 0;
    if (cEl) cEl.textContent = cd > 0.05 ? `${Math.ceil(cd)}s` : '';
  }
  if (_wheelNodes?.hint) {
    _wheelNodes.hint.textContent = wheelHint();
  }
  renderWheelSelection();
  _wheelOpen = true;
  _wheelRoot.classList.add('open');

  if (!_wheelKeyListener && typeof window !== 'undefined' && window.addEventListener) {
    _wheelKeyListener = (e) => {
      if (!_wheelOpen) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMysticWheel(false);
      } else if (/^Arrow(Left|Right|Up|Down)$/.test(e.code)) {   // the arrows step through the arts
        e.preventDefault();
        e.stopPropagation();
        const by = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : -1;
        const i = MENU_ARTS.findIndex((x) => x.id === _wheelSel);
        _wheelSel = MENU_ARTS[(Math.max(0, i) + by + MENU_ARTS.length) % MENU_ARTS.length].id;
        renderWheelSelection();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        commitMysticWheel();
      }
    };
    window.addEventListener('keydown', _wheelKeyListener, true);
  }
}

export function commitMysticWheel() {
  if (!_wheelOpen) return;
  const picked = MENU_ARTS.find((x) => x.id === _wheelSel) ?? MENU_ARTS[0];
  const cb = _wheelActions.onSelect;
  closeMysticWheel(true);
  cb?.({ artId: picked.artId, acupointId: picked.acuId });
}

export function closeMysticWheel(committed = false) {
  if (!_wheelOpen) return;
  _wheelOpen = false;
  if (_wheelRoot) _wheelRoot.classList.remove('open');
  if (_wheelKeyListener && typeof window !== 'undefined' && window.removeEventListener) {
    window.removeEventListener('keydown', _wheelKeyListener, true);
    _wheelKeyListener = null;
  }
  const onClose = _wheelActions.onClose;
  _wheelActions = { onSelect: null, onClose: null };
  onClose?.(committed);
}

// ── Aim-Mode UI Listeners (owned by UI module for KB1 Law 5 parity) ─
export function bindMysticAimListeners({ onCycle = null, onSwitchArt = null, onCancel = null } = {}) {
  _aimHandlers = { onCycle, onSwitchArt, onCancel };
  if (typeof window === 'undefined' || !window.addEventListener) return;
  if (!_aimWheelListener) {
    _aimWheelListener = (e) => {
      if (Math.abs(e.deltaY) < 0.01) return;
      e.preventDefault?.();
      e.stopImmediatePropagation?.();
      _aimHandlers.onCycle?.(e.deltaY > 0 ? 1 : -1);
    };
    window.addEventListener('wheel', _aimWheelListener, { capture: true, passive: false });
  }
  if (!_aimKeyListener) {
    _aimKeyListener = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault?.();
        e.stopImmediatePropagation?.();
        _aimHandlers.onCancel?.();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyQ' || e.code === 'BracketLeft') {
        e.preventDefault?.();
        e.stopImmediatePropagation?.();
        _aimHandlers.onCycle?.(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyE' || e.code === 'BracketRight') {
        e.preventDefault?.();
        e.stopImmediatePropagation?.();
        _aimHandlers.onCycle?.(1);
      } else if (e.code === 'Tab') {
        e.preventDefault?.();
        e.stopImmediatePropagation?.();
        _aimHandlers.onSwitchArt?.();
      }
    };
    window.addEventListener('keydown', _aimKeyListener, true);
  }
  if (!_aimMouseListener) {
    _aimMouseListener = (e) => {
      if (e.button === 2) {
        e.preventDefault?.();
        e.stopImmediatePropagation?.();
        _aimHandlers.onCancel?.();
      }
    };
    window.addEventListener('mousedown', _aimMouseListener, true);
  }
}

export function unbindMysticAimListeners() {
  if (typeof window !== 'undefined' && window.removeEventListener) {
    if (_aimWheelListener) { window.removeEventListener('wheel', _aimWheelListener, true); _aimWheelListener = null; }
    if (_aimKeyListener) { window.removeEventListener('keydown', _aimKeyListener, true); _aimKeyListener = null; }
    if (_aimMouseListener) { window.removeEventListener('mousedown', _aimMouseListener, true); _aimMouseListener = null; }
  }
  _aimHandlers = { onCycle: null, onSwitchArt: null, onCancel: null };
}

// ── 3. 3D-Projected WWM Acupoint & Celestial Seize Canvas Overlay ──
function ensureCanvas(game) {
  if (_canvas?.isConnected) return _canvas;
  const doc = game?.ownerDocument ?? globalThis.document;
  if (!doc?.createElement || !game?.parentNode) return null;
  _canvas = /** @type {HTMLCanvasElement | null} */ (doc.getElementById(OVERLAY_ID)) ?? doc.createElement('canvas');
  _canvas.id = OVERLAY_ID;
  Object.assign(_canvas.style, {
    position: 'fixed',
    pointerEvents: 'none',
    left: '0px',
    top: '0px',
    display: 'none',
    zIndex: '26',
  });
  game.insertAdjacentElement('afterend', _canvas);
  _ctx = _canvas.getContext('2d');
  return _canvas;
}

export function hideMysticOverlay() {
  if (_canvas && _canvasShown) {
    _canvas.style.display = 'none';
    _canvasShown = false;
  }
}

function watchStale() {
  if (_watchRaf) return;
  const tick = () => {
    _watchRaf = 0;
    if (!_canvasShown) return;
    if (performance.now() - _lastAsked > STALE_MS) {
      hideMysticOverlay();
      return;
    }
    _watchRaf = requestAnimationFrame(tick);
  };
  _watchRaf = requestAnimationFrame(tick);
}

function projectPoint(renderer, w, h, p) {
  const P = renderer?._proj;
  const V = renderer?._view;
  if (!P || !V || P.length < 16 || V.length < 16 || !p) return null;
  const vx = V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12];
  const vy = V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13];
  const vz = V[2] * p[0] + V[6] * p[1] + V[10] * p[2] + V[14];
  const vw = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15];
  const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw;
  const cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw;
  const cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw;
  if (!(cw > NEAR_W)) return null;
  const vp = renderer.worldViewportRect ?? { x: 0, y: 0, w: 1, h: 1 };
  return [
    (vp.x + ((cx / cw) * 0.5 + 0.5) * vp.w) * w,
    (1 - (vp.y + ((cy / cw) * 0.5 + 0.5) * vp.h)) * h,
    cw,
  ];
}

function roundBox(g, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.lineTo(x + w - rad, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rad);
  g.lineTo(x + w, y + h - rad);
  g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  g.lineTo(x + rad, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rad);
  g.lineTo(x, y + rad);
  g.quadraticCurveTo(x, y, x + rad, y);
  g.closePath();
}

/** Trigger a short cast-release Qi shockwave/tether flash at 3D target position. */
export function triggerMysticCastFx(artId, at3d) {
  if (!at3d || !Number.isFinite(at3d[0]) || !Number.isFinite(at3d[1]) || !Number.isFinite(at3d[2])) return;
  _castFx = {
    artId,
    at3d: [at3d[0], at3d[1], at3d[2]],
    startedMs: performance.now(),
    durationMs: 380,
  };
}

// MYSTIC-FORMS: Blinding Mist's cloud - soft puffs drifting where it was thrown, one small picture drawn a dozen times
let _mist = null; // { startedMs, durationMs, puffs: [x, y, z, r, drift][] }
let _puff = null;
export function triggerMysticMist(at3d, radius, seconds) {
  if (!at3d || !Number.isFinite(at3d[0]) || !(seconds > 0)) return;
  const puffs = [];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.399, r = radius * 0.85 * Math.sqrt((i + 0.5) / 14);   // evenly over the disc
    puffs.push([at3d[0] + Math.cos(a) * r, at3d[1] + 0.5 + (i % 4) * 0.42, at3d[2] + Math.sin(a) * r, 1.3 + (i % 3) * 0.35, i * 1.7]);
  }
  _mist = { startedMs: performance.now(), durationMs: seconds * 1000, puffs };
}
function puffPicture() {
  if (_puff) return _puff;
  const c = globalThis.document?.createElement('canvas');
  const g = c?.getContext?.('2d');
  if (!g) return null;
  c.width = c.height = 64;
  const s = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  s.addColorStop(0, 'rgba(196, 214, 196, 0.85)');
  s.addColorStop(0.55, 'rgba(160, 186, 164, 0.4)');
  s.addColorStop(1, 'rgba(140, 170, 150, 0)');
  g.fillStyle = s;
  g.fillRect(0, 0, 64, 64);
  return (_puff = c);
}
function drawMist(g, renderer, W, H, now) {
  const age = now - _mist.startedMs, pic = puffPicture();
  if (!pic) return;
  const k = Math.min(1, age / 350) * Math.min(1, (_mist.durationMs - age) / 1200);
  const far = renderer?._proj?.[5] ?? 1.5;
  g.save();
  for (const [x, y, z, r, d] of _mist.puffs) {
    const sway = age * 0.0006 + d;
    const p = projectPoint(renderer, W, H, [x + Math.sin(sway) * 0.35, y, z + Math.cos(sway * 0.8) * 0.35]);
    if (!p) continue;
    const px = Math.min(H * 1.2, (r * (0.75 + 0.25 * Math.min(1, age / 900)) * far * H * 0.5) / p[2]);
    g.globalAlpha = 0.42 * k * Math.min(1, p[2] / 1.5);   // thinner on the eye: the player sees out of it
    g.drawImage(pic, p[0] - px, p[1] - px, px * 2, px * 2);
  }
  g.restore();
}

/** TAI CHI's turning of the air: the two halves wind in to the middle of the view, then burst outward. */
let _wave = null; // { startedMs, durationMs }
export function triggerTaiChiWave(pullS) { _wave = { startedMs: performance.now(), durationMs: (pullS + 0.55) * 1000, pull: pullS / (pullS + 0.55) }; }
function drawWave(g, W, H, dpr, u, reduced) {
  const p = _wave.pull, inward = u < p, k = inward ? u / p : (u - p) / (1 - p), R = Math.min(W, H);
  g.save(); g.translate(W / 2, H * 0.56); g.lineCap = 'round';
  if (inward) {
    const turn = reduced ? 0 : k * 5.5, r = R * (0.52 - 0.34 * k);
    for (const s of [0, 1]) {
      g.strokeStyle = s ? `rgba(24, 40, 44, ${0.75 * Math.min(1, k * 4)})` : `rgba(214, 246, 236, ${0.75 * Math.min(1, k * 4)})`; g.lineWidth = (7 + 6 * k) * dpr;
      for (let i = 0; i < 3; i++) { const a = turn + s * Math.PI + i * 0.5; g.beginPath(); g.ellipse(0, 0, r * (1 + i * 0.28), r * (0.62 + i * 0.17), 0, a, a + 1.7 - i * 0.3); g.stroke(); }
    }
  } else {
    for (let i = 0; i < 4; i++) { const q = Math.min(1, k * 1.25 + i * 0.09), r = R * (0.14 + q * 0.95); g.strokeStyle = `rgba(${i % 2 ? '120, 214, 188' : '232, 252, 244'}, ${(1 - q) * 0.8})`; g.lineWidth = (10 - i * 2) * (1 - q * 0.6) * dpr; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2); g.stroke(); }
  }
  g.restore();
}
/** CELESTIAL SEIZE: a foe's own weapon on the wing, turning end over end. */
function drawFlight(g, renderer, W, H, dpr, tSec, f) {
  const at = projectPoint(renderer, W, H, f.at); if (!at) return;
  const far = renderer?._proj?.[5] ?? 1.5, L = Math.max(16 * dpr, Math.min(H * 0.5, (f.length * far * H * 0.25) / Math.max(0.7, at[2])));
  g.save(); g.translate(at[0], at[1]); g.rotate(tSec * 17); g.shadowColor = '#e9c26c'; g.shadowBlur = 12 * dpr;
  g.fillStyle = '#d6dbe0'; g.beginPath(); g.moveTo(L, 0); g.lineTo(L * 0.8, -L * 0.075); g.lineTo(-L * 0.35, -L * 0.06); g.lineTo(-L * 0.35, L * 0.06); g.lineTo(L * 0.8, L * 0.075); g.closePath(); g.fill();
  g.fillStyle = '#b98b3c'; g.fillRect(-L * 0.42, -L * 0.2, L * 0.08, L * 0.4); g.fillStyle = '#5b3a20'; g.fillRect(-L * 0.78, -L * 0.045, L * 0.36, L * 0.09);
  g.restore();
}

/** MYSTIC-POWERS: a boulder in the air, the ward's turning energy at the screen's edge, the wings' dark feathers above. */
function drawPowers(g, renderer, W, H, tSec, dpr, p, reduced) {
  g.save();
  if (p.stone) {
    const at = projectPoint(renderer, W, H, p.stone.at);
    if (at) {
      const r = Math.min(H * 0.4, (p.stone.r * (renderer?._proj?.[5] ?? 1.5) * H * 0.5) / at[2]), turn = tSec * 5;
      g.beginPath();
      for (let i = 0; i < 9; i++) { const a = turn + (i * Math.PI * 2) / 9, k = r * (0.82 + 0.2 * Math.sin(i * 2.7)); g[i ? 'lineTo' : 'moveTo'](at[0] + Math.cos(a) * k, at[1] + Math.sin(a) * k); }
      g.closePath();
      const c = g.createRadialGradient(at[0] - r * 0.35, at[1] - r * 0.4, r * 0.1, at[0], at[1], r);
      c.addColorStop(0, '#a39a88'); c.addColorStop(0.6, '#6b6457'); c.addColorStop(1, '#38342d');
      g.fillStyle = c; g.fill();
    }
  }
  if (p.ward > 0) {
    const a = Math.min(1, p.ward / 0.8) * 0.75, turn = reduced ? 0 : tSec * 1.8;
    g.strokeStyle = `rgba(140, 226, 150, ${a})`; g.lineWidth = 3 * dpr; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.4, H * 0.42, 0, turn + i * (Math.PI / 3), turn + i * (Math.PI / 3) + 0.55); g.stroke(); }
  }
  if (p.glider) {   // the canopy over the head, its struts to the hands
    const sway = reduced ? 0 : Math.sin(tSec * 1.6) * W * 0.006, cx = W / 2 + sway;
    g.fillStyle = 'rgba(122, 82, 38, 0.94)'; g.beginPath(); g.moveTo(cx - W * 0.34, 0); g.quadraticCurveTo(cx, H * 0.17, cx + W * 0.34, 0); g.fill();
    g.strokeStyle = 'rgba(232, 190, 112, 0.95)'; g.lineWidth = 3 * dpr; g.beginPath(); g.moveTo(cx - W * 0.34, 0); g.quadraticCurveTo(cx, H * 0.17, cx + W * 0.34, 0);
    for (const x of [-0.17, 0, 0.17]) { g.moveTo(cx + W * x, 0); g.lineTo(cx + W * x * 0.9, H * (0.085 - Math.abs(x) * 0.12)); }
    g.stroke();
    g.strokeStyle = 'rgba(70, 46, 22, 0.95)'; g.lineWidth = 5 * dpr; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * W * 0.25, H * 0.035); g.lineTo(cx + s * W * 0.17, H * 0.3); } g.stroke();
  }
  if (p.wings) {
    const beat = reduced ? 0 : Math.sin(tSec * 3) * 0.05;
    g.fillStyle = 'rgba(12, 12, 18, 0.72)';
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x0 = W / 2 + side * W * 0.5, tip = W / 2 + side * W * (0.18 + i * 0.045), y = H * (0.02 + i * 0.05 + beat);
      g.beginPath(); g.moveTo(x0, y - H * 0.04); g.quadraticCurveTo((x0 + tip) / 2, y - H * 0.03, tip, y + H * 0.05); g.quadraticCurveTo((x0 + tip) / 2, y + H * 0.05, x0, y + H * 0.05); g.fill();
    }
  }
  g.restore();
}

/**
 * Draw the WWM-style 3D-projected Acupoint / Celestial Seize targeting reticle & callout card.
 */
export function drawMysticOverlay({ canvas, renderer, aiming, artId, acupointId, target, profile, flight = null }) {
  const now = performance.now();
  const fxActive = !!(_castFx && now - _castFx.startedMs < _castFx.durationMs);
  if (!fxActive) _castFx = null;

  if (_mist && now - _mist.startedMs >= _mist.durationMs) _mist = null;
  const lasting = powersShown();
  const touching = isMeridianOpen() && target;
  if (_wave && now - _wave.startedMs >= _wave.durationMs) _wave = null;
  if (!canvas || (!aiming && !fxActive && !_mist && !lasting && !touching && !_wave && !flight)) {
    hideMysticOverlay();
    return;
  }
  const el = ensureCanvas(canvas);
  if (!el || !_ctx) return;
  const rect = canvas.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) {
    hideMysticOverlay();
    return;
  }
  const dpr = globalThis.devicePixelRatio || 1;
  const W = Math.round(rect.width * dpr);
  const H = Math.round(rect.height * dpr);
  if (el.width !== W || el.height !== H) {
    el.width = W;
    el.height = H;
  }
  Object.assign(el.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  if (!_canvasShown) {
    el.style.display = 'block';
    _canvasShown = true;
  }
  _lastAsked = now;
  watchStale();

  const g = _ctx;
  g.clearRect(0, 0, W, H);
  const reduced = prefersReducedMotion();
  const tSec = now * 0.001;

  if (_mist) drawMist(g, renderer, W, H, now);
  if (lasting) drawPowers(g, renderer, W, H, tSec, dpr, lasting, reduced);

  if (_wave) drawWave(g, W, H, dpr, (now - _wave.startedMs) / _wave.durationMs, reduced);
  if (flight) drawFlight(g, renderer, W, H, dpr, tSec, flight);
  if (touching) { drawMeridian(g, W, H, dpr, (p) => projectPoint(renderer, W, H, p), target, acupointById); return; }

  // 1. Cast-release Qi burst / tether flash
  if (fxActive && _castFx) {
    const u = Math.min(1, (now - _castFx.startedMs) / _castFx.durationMs);
    const sp = projectPoint(renderer, W, H, _castFx.at3d);
    if (sp) {
      const alpha = (1 - u) * 0.9;
      const isSeize = _castFx.artId === 'celestial-seize';
      g.save();
      if (isSeize) {
        const hx = W * 0.72, hy = H * 0.86;
        g.strokeStyle = `rgba(235, 192, 102, ${alpha})`;
        g.lineWidth = (3.5 - u * 2.5) * dpr;
        g.beginPath();
        g.moveTo(hx, hy);
        g.quadraticCurveTo((hx + sp[0]) * 0.5, (hy + sp[1]) * 0.5 - 40 * dpr, sp[0], sp[1]);
        g.stroke();
      }
      g.strokeStyle = isSeize ? `rgba(235, 192, 102, ${alpha})` : `rgba(122, 224, 192, ${alpha})`;
      g.lineWidth = 2.4 * dpr;
      g.beginPath();
      g.arc(sp[0], sp[1], (14 + u * 54) * dpr, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  if (!aiming) return;

  const isSeize = artId === 'celestial-seize';
  const isGrapple = !isSeize && acupointId === 'grapple';
  const accent = isSeize ? '#e5b963' : isGrapple ? '#8fd4f5' : '#7ae0c2';
  const accentSoft = isSeize ? 'rgba(229, 185, 99, 0.34)' : isGrapple ? 'rgba(143, 212, 245, 0.34)' : 'rgba(122, 224, 192, 0.32)';
  const cx = W * 0.5;
  const cy = H * 0.5;

  // 2. Subtle focused-vision border vignette & center WWM aiming ring
  g.save();
  const vig = g.createRadialGradient(cx, cy, Math.min(W, H) * 0.28, cx, cy, Math.max(W, H) * 0.65);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, isSeize ? 'rgba(22, 16, 8, 0.34)' : 'rgba(8, 22, 20, 0.34)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);

  const ringR = (target ? 24 : 30) * dpr;
  g.strokeStyle = target ? accent : 'rgba(216, 207, 186, 0.55)';
  g.lineWidth = 1.6 * dpr;
  g.save();
  g.translate(cx, cy);
  if (!reduced) g.rotate(tSec * (isSeize ? -0.55 : 0.45));
  g.setLineDash([8 * dpr, 6 * dpr]);
  g.beginPath();
  g.arc(0, 0, ringR, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.restore();

  // Four Daggerfall brass corner ticks on the aiming reticle
  const tk = (ringR + 6 * dpr);
  const tLen = 7 * dpr;
  g.strokeStyle = accent;
  g.lineWidth = 1.8 * dpr;
  for (let i = 0; i < 4; i++) {
    const ang = i * (Math.PI * 0.5) + Math.PI * 0.25;
    const x1 = cx + Math.cos(ang) * (tk - tLen);
    const y1 = cy + Math.sin(ang) * (tk - tLen);
    const x2 = cx + Math.cos(ang) * tk;
    const y2 = cy + Math.sin(ang) * tk;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }

  // 3. Target-Projected WWM Overlay
  if (target) {
    const center2d = projectPoint(renderer, W, H, target.pos);

    if (isGrapple && center2d) {
      // GRAPPLING HOOK: 3D tether preview & anchor ring on wall/ledge/ground
      const tx = center2d[0], ty = center2d[1];
      const hx = W * 0.74, hy = H * 0.90;
      const gColor = target.canCatch ? '#8fd4f5' : '#e06458';
      g.strokeStyle = target.canCatch ? 'rgba(143, 212, 245, 0.55)' : 'rgba(224, 100, 88, 0.45)';
      g.lineWidth = 2.2 * dpr;
      g.setLineDash([7 * dpr, 6 * dpr]);
      g.beginPath();
      g.moveTo(hx, hy);
      g.lineTo(tx, ty);
      g.stroke();
      g.setLineDash([]);

      g.strokeStyle = gColor;
      g.lineWidth = 2.2 * dpr;
      g.beginPath();
      g.arc(tx, ty, 15 * dpr, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(tx, ty, 3.5 * dpr, 0, Math.PI * 2);
      g.fillStyle = gColor;
      g.fill();
    } else if (!isSeize && !isGrapple && target.feet && !profile?.acupoint?.form) {
      // MERIDIAN TOUCH: Project 3 anatomical acupoint nodes & connecting meridian lines onto the foe!
      const h = target.height || 1.75;
      const pts = [];
      for (let i = 0; i < MERIDIAN_ACUPOINTS.length; i++) {
        const acu = MERIDIAN_ACUPOINTS[i];
        if (!MENU_ARTS.some((x) => x.id === acu.id)) continue;
        if (acu.id === 'grapple' || acu.form) continue;
        const worldPt = [
          target.feet[0],
          target.feet[1] + h * acu.bodyY,
          target.feet[2],
        ];
        const p2 = projectPoint(renderer, W, H, worldPt);
        if (p2) {
          // Subtle anatomical lateral offset in screen space so the 3 nodes read clearly like WWM's body map
          const scalePx = clampScreenScale(p2[2], dpr);
          pts.push({
            acu,
            x: p2[0] + acu.offsetX * 56 * scalePx,
            y: p2[1],
            selected: acu.id === acupointId,
          });
        }
      }

      if (pts.length >= 2) {
        g.strokeStyle = 'rgba(122, 224, 192, 0.55)';
        g.lineWidth = 1.6 * dpr;
        g.setLineDash([4 * dpr, 3 * dpr]);
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke();
        g.setLineDash([]);
      }

      for (const n of pts) {
        const pulse = reduced ? 1 : (1 + Math.sin(tSec * 6) * 0.14);
        const r = (n.selected ? 11 : 6) * dpr * pulse;
        g.beginPath();
        g.arc(n.x, n.y, r, 0, Math.PI * 2);
        g.fillStyle = n.selected ? 'rgba(122, 224, 192, 0.25)' : 'rgba(14, 18, 24, 0.72)';
        g.fill();
        g.lineWidth = (n.selected ? 2.2 : 1.4) * dpr;
        g.strokeStyle = n.selected ? '#e8be6c' : 'rgba(122, 224, 192, 0.8)';
        g.stroke();

        // Inner acupoint dot
        g.beginPath();
        g.arc(n.x, n.y, (n.selected ? 3.2 : 2.2) * dpr, 0, Math.PI * 2);
        g.fillStyle = n.selected ? '#fff4d6' : '#7ae0c2';
        g.fill();

        if (n.selected) {
          // Outer diamond seal around selected acupoint
          const dr = 16 * dpr;
          g.beginPath();
          g.moveTo(n.x, n.y - dr);
          g.lineTo(n.x + dr, n.y);
          g.lineTo(n.x, n.y + dr);
          g.lineTo(n.x - dr, n.y);
          g.closePath();
          g.strokeStyle = 'rgba(232, 190, 108, 0.85)';
          g.lineWidth = 1.3 * dpr;
          g.stroke();
        }
      }
    } else if (isSeize && center2d) {
      // CELESTIAL SEIZE: Telekinetic lock-on bracket + flowing Qi tether strands from casting hand
      const tx = center2d[0], ty = center2d[1];
      const hx = W * 0.74, hy = H * 0.90;
      const mx = (hx + tx) * 0.5 + 24 * dpr;
      const my = (hy + ty) * 0.5 - 38 * dpr;

      g.strokeStyle = 'rgba(229, 185, 99, 0.45)';
      g.lineWidth = 3 * dpr;
      g.beginPath();
      g.moveTo(hx, hy);
      g.quadraticCurveTo(mx, my, tx, ty);
      g.stroke();

      g.strokeStyle = '#f2d085';
      g.lineWidth = 1.4 * dpr;
      g.setLineDash([8 * dpr, 8 * dpr]);
      g.lineDashOffset = reduced ? 0 : tSec * 65 * dpr;
      g.beginPath();
      g.moveTo(hx, hy);
      g.quadraticCurveTo(mx, my, tx, ty);
      g.stroke();
      g.setLineDash([]);

      // Rotating lock-on bracket around target
      const br = 22 * dpr;
      g.save();
      g.translate(tx, ty);
      if (!reduced) g.rotate(tSec * 0.8);
      g.strokeStyle = '#e5b963';
      g.lineWidth = 2 * dpr;
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI * 0.5);
        g.beginPath();
        g.arc(0, 0, br, -0.35, 0.35);
        g.stroke();
      }
      g.restore();
    }

    // 4. Daggerfall-styled WWM Target Info Card beside locked target
    if (center2d && profile) {
      const cardW = 216 * dpr;
      const cardH = 74 * dpr;
      let bx = center2d[0] + 36 * dpr;
      let by = center2d[1] - cardH * 0.5;
      if (bx + cardW > W - 16 * dpr) bx = center2d[0] - cardW - 36 * dpr;
      if (onPhone()) { bx = center2d[0] - cardW * 0.5; by = center2d[1] + 34 * dpr; }   // under the target: the Mystic button stands beside it
      if (onPhone()) by = center2d[1] - cardH - 38 * dpr;   // over it, clear of the hint
      by = Math.max(20 * dpr, Math.min(H - cardH - 80 * dpr, by));

      roundBox(g, bx, by, cardW, cardH, 4 * dpr);
      g.fillStyle = 'rgba(13, 16, 22, 0.90)';
      g.fill();
      g.lineWidth = 1.4 * dpr;
      g.strokeStyle = accent;
      g.stroke();

      const pad = 10 * dpr;
      g.textBaseline = 'top';
      g.textAlign = 'left';

      // Top badge line
      const modeTag = isGrapple
        ? (target.canCatch ? t('mystic.tag.grappleOk', 'GRAPPLE · READY') : t('mystic.tag.grappleNo', 'GRAPPLE · NO FOOTING'))
        : !isSeize
          ? profile.acupoint.tag
          : profile.mode === 'loot'
            ? t('mystic.tag.pullLoot', 'PULL LOOT')
            : profile.mode === 'disarm'
              ? (profile.weaponName ? t('mystic.tag.disarm', 'DISARM') : t('mystic.tag.yank', 'QI YANK'))
              : profile.witnessed
                ? t('mystic.tag.watched', 'COVERT · WATCHED')
                : t('mystic.tag.hidden', 'COVERT · HIDDEN');

      g.font = `600 ${10 * dpr}px 'Barlow Semi Condensed', sans-serif`;
      g.fillStyle = (profile.witnessed || (isGrapple && !target.canCatch)) ? '#e06458' : accent;
      g.fillText(modeTag, bx + pad, by + 8 * dpr);

      g.textAlign = 'right';
      g.fillStyle = '#bfb7a4';
      if (target.kind !== 'self') g.fillText(`${target.distance.toFixed(1)}m`, bx + cardW - pad, by + 8 * dpr);

      // Target Name
      g.textAlign = 'left';
      g.font = `600 ${14 * dpr}px 'Cormorant', Georgia, serif`;
      g.fillStyle = '#f2ead9';
      const title = String(target.name || '').slice(0, 26);
      g.fillText(title, bx + pad, by + 23 * dpr);

      // Stats line
      g.font = `500 ${11 * dpr}px 'Barlow Semi Condensed', sans-serif`;
      g.fillStyle = '#d5ccb8';
      const statParts = [];
      if (isGrapple) {
        statParts.push(target.canCatch ? t('mystic.grapple.release', 'Release to launch') : t('mystic.grapple.aimLedge', 'Aim at ledge / wall / floor'));
      } else {
        if (Number.isFinite(profile.successChance) && !profile.acupoint?.form) statParts.push(`${profile.successChance}%`);
        if (profile.damage > 0) statParts.push(`${profile.damage} DMG`);
        if (profile.blindS > 0 && !profile.boss) statParts.push(t('mystic.card.blind', 'BLIND {s}s', { s: Math.round(profile.blindS) }));
        if (profile.weaponName) statParts.push(profile.weaponName.slice(0, 14));
        statParts.push(`MP ${profile.magickaCost}`);
      }
      g.fillText(statParts.join(' · '), bx + pad, by + 46 * dpr);
    }
  }

  // 5. Compact bottom-center aiming prompt ribbon
  const art = mysticArtById(artId);
  const acu = acupointById(acupointId);
  const hintText = onPhone()
    ? t('mystic.aim.touchHint', '{art} · Let go to use', { art: acu.id === 'immobilize' || isSeize ? art.name : acu.name })
    : !isSeize
    ? t('mystic.aim.releaseHint', '{art} \u00b7 Release: use \u00b7 Wheel / Left / Right: next art \u00b7 RMB: Cancel', { art: acu.id === 'immobilize' ? art.name : acu.name })
    : t('mystic.aim.seizeHint', '{art} · Release: Seize · Tab: Switch Art · RMB / Esc: Cancel', {
      art: art.name,
    });

  g.font = `500 ${12 * dpr}px 'Barlow Semi Condensed', sans-serif`;
  const tw = g.measureText(hintText).width + 24 * dpr;
  const th = 26 * dpr;
  const rx = (W - tw) * 0.5;
  const ry = H - 108 * dpr;
  roundBox(g, rx, ry, tw, th, 3 * dpr);
  g.fillStyle = 'rgba(12, 15, 20, 0.88)';
  g.fill();
  g.lineWidth = 1.2 * dpr;
  g.strokeStyle = accentSoft;
  g.stroke();
  g.fillStyle = '#e9e2d2';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(hintText, W * 0.5, ry + th * 0.5 + 0.5 * dpr);

  g.restore();
}

function clampScreenScale(depthW, dpr) {
  const s = 4 / Math.max(1.5, depthW || 4);
  return Math.max(0.45, Math.min(1.4, s)) * dpr;
}

/** Tear down all Mystic Arts UI surfaces cleanly (scene unload / dispose). */
export function resetMysticArtsUi() {
  _mist = null; _wave = null; closeMeridian();
  closeMysticWheel(false);
  unbindMysticAimListeners();
  hideMysticOverlay();
  hideMysticHud();
  _castFx = null;
}
