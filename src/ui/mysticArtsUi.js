// @ts-check
// MYSTIC-ARTS UI: 3-part Mystic Arts interface (Foe · Self · World & Traversal) tailored to
// Daggerfall Forever's dark-iron, burnished-brass, and bone-parchment visual language.
// Components:
//   1. Bottom-right 3-part HUD medallion cluster: Foe, Self, World & Traversal (dirty-checked)
//   2. Centered 3-part Art Selector Panel divided into Foe, Self, and World & Traversal
//   3. Zero-DOM-churn 3D-projected 2D canvas overlay for aiming reticles, acupoints, tethers & VFX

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

const STYLE_ID = 'dff-mystic-arts-style';
const HUD_ID = 'dff-mystic-hud';
const WHEEL_ID = 'dff-mystic-wheel';
const OVERLAY_ID = 'dff-mystic-overlay';
const NEAR_W = 0.05;
const STALE_MS = 180;

/** The menu's two parts: Foe (11) and Self (4). The four of World & Traversal are on the tool row (TOOL_ARTS). */
export const MYSTIC_CATEGORIES = Object.freeze([
  Object.freeze({
    id: /** @type {'foe'} */ ('foe'),
    get name() { return t('mystic.cat.foe', 'Foe'); },
    get shortName() { return t('mystic.cat.foe', 'Foe'); },
    defaultId: 'immobilize',
    items: Object.freeze([
      Object.freeze({ id: 'immobilize', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'immobilize', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'vital-break', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'vital-break', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'calm-seal', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'calm-seal', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'tai-chi', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'tai-chi', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'blinding-mist', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'blinding-mist', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'blinding-flash', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'blinding-flash', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'force-palm', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'force-palm', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'axiom-force', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'axiom-force', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'ambush', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'ambush', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'natures-grasp', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'natures-grasp', cat: /** @type {'foe'} */ ('foe') }),
      Object.freeze({ id: 'stab', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'stab', cat: /** @type {'foe'} */ ('foe') }),
    ]),
  }),
  Object.freeze({
    id: /** @type {'self'} */ ('self'),
    get name() { return t('mystic.cat.self', 'Self'); },
    get shortName() { return t('mystic.cat.self', 'Self'); },
    defaultId: 'serene-breeze',
    items: Object.freeze([
      Object.freeze({ id: 'serene-breeze', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'serene-breeze', cat: /** @type {'self'} */ ('self') }),
      Object.freeze({ id: 'healing-palm', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'healing-palm', cat: /** @type {'self'} */ ('self') }),
      Object.freeze({ id: 'natures-snare', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'natures-snare', cat: /** @type {'self'} */ ('self') }),
      Object.freeze({ id: 'focus', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'focus', cat: /** @type {'self'} */ ('self') }),
    ]),
  }),
]);

/** THE TOOL ROW'S ARTS (systems/tools/toolBelt.js): what moves the player or fetches from the world, off the held arrows and not in this menu. */
export const TOOL_ARTS = Object.freeze([
  Object.freeze({ id: 'grapple', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'grapple', cat: /** @type {'world'} */ ('world') }),
  Object.freeze({ id: 'explosive-leap', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'explosive-leap', cat: /** @type {'world'} */ ('world') }),
  Object.freeze({ id: 'crow-wings', artId: /** @type {'meridian-touch'} */ ('meridian-touch'), acuId: 'crow-wings', cat: /** @type {'world'} */ ('world') }),
  Object.freeze({ id: 'celestial-seize', artId: /** @type {'celestial-seize'} */ ('celestial-seize'), acuId: null, cat: /** @type {'world'} */ ('world') }),
]);

const ALL_ENTRIES = Object.freeze(MYSTIC_CATEGORIES.flatMap((c) => c.items));
const ENTRY_BY_ID = Object.freeze(Object.fromEntries([...ALL_ENTRIES, ...TOOL_ARTS].map((x) => [x.id, x])));

export const mysticItemId = (artId, acupointId = 'immobilize') => (
  artId === 'celestial-seize' ? 'celestial-seize' : (acupointId || 'immobilize')
);
export const mysticEntryById = (id) => ENTRY_BY_ID[id] ?? ALL_ENTRIES[0];
export const categoryOfItem = (id) => mysticEntryById(id).cat;
export const categoryById = (catId) => MYSTIC_CATEGORIES.find((c) => c.id === catId) ?? MYSTIC_CATEGORIES[0];

const FOE_SVG = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="18" cy="18" r="12.5" stroke-dasharray="3 2.5" opacity="0.6"/>
  <path d="M11 25L25 11M20 11h5v5"/>
  <path d="M11 11l14 14" opacity="0.8"/>
  <circle cx="18" cy="18" r="2.3" fill="currentColor"/>
</svg>`;

const SELF_SVG = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M18 6.5c5 3 9 7.5 9 13.5 0 4.5-3.8 8.5-9 9.5-5.2-1-9-5-9-9.5 0-6 4-10.5 9-13.5z"/>
  <path d="M18 12v12M13 18h10"/>
  <circle cx="18" cy="18" r="2.2" fill="currentColor"/>
</svg>`;

const WORLD_SVG = `<svg viewBox="0 0 36 36" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="18" cy="18" r="12.5" opacity="0.7"/>
  <path d="M18 7.5l3.2 7.3L28.5 18l-7.3 3.2L18 28.5l-3.2-7.3L7.5 18l7.3-3.2z"/>
  <circle cx="18" cy="18" r="2" fill="currentColor"/>
</svg>`;

const CAT_SVGS = Object.freeze({ foe: FOE_SVG, self: SELF_SVG, world: WORLD_SVG });

const MYSTIC_CSS = `
#${HUD_ID} {
  position: fixed;
  right: 22px;
  bottom: 26px;
  z-index: 22;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  pointer-events: none;
  user-select: none;
  font-family: var(--data, 'Barlow Semi Condensed', system-ui, sans-serif);
  transform-origin: bottom right;
}
#${HUD_ID}.hidden { display: none !important; }
#${HUD_ID} .ma-cluster {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px;
  background: linear-gradient(180deg, rgba(16, 20, 26, 0.9), rgba(10, 12, 16, 0.95));
  border: 1px solid rgba(192, 138, 62, 0.55);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(233, 228, 217, 0.08);
  pointer-events: auto;
  touch-action: none;
}
#${HUD_ID} .ma-slot {
  position: relative;
  width: 46px;
  height: 46px;
  padding: 0;
  border-radius: 50%;
  border: 2px solid rgba(122, 114, 98, 0.72);
  background: radial-gradient(circle at 35% 30%, #242b34 0%, #11151b 75%);
  color: #b7ae9c;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: none;
  transition: border-color 120ms ease, color 120ms ease, transform 120ms ease, box-shadow 120ms ease;
}
#${HUD_ID} .ma-slot .ma-cat {
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1;
  margin-top: -1px;
  opacity: 0.85;
  pointer-events: none;
}
#${HUD_ID} .ma-slot:hover { color: #f3ecdc; }
#${HUD_ID} .ma-slot.foe:hover, #${HUD_ID} .ma-slot.foe.active {
  border-color: #e47a66;
  color: #ffe9e2;
  box-shadow: 0 0 12px rgba(228, 122, 102, 0.45), inset 0 0 8px rgba(176, 62, 48, 0.35);
}
#${HUD_ID} .ma-slot.self:hover, #${HUD_ID} .ma-slot.self.active {
  border-color: #69d8a8;
  color: #e5fff3;
  box-shadow: 0 0 12px rgba(105, 216, 168, 0.45), inset 0 0 8px rgba(52, 134, 98, 0.35);
}
#${HUD_ID} .ma-slot.world:hover, #${HUD_ID} .ma-slot.world.active {
  border-color: #82cef4;
  color: #e8f7ff;
  box-shadow: 0 0 12px rgba(130, 206, 244, 0.45), inset 0 0 8px rgba(62, 126, 168, 0.35);
}
#${HUD_ID} .ma-slot.aiming {
  transform: scale(1.08);
  border-color: #f3d27a !important;
  box-shadow: 0 0 16px rgba(243, 210, 122, 0.65) !important;
}
#${HUD_ID} .ma-sweep {
  position: absolute;
  inset: -3px;
  border-radius: 50%;
  pointer-events: none;
  background: conic-gradient(#8fd8ff var(--fill, 0deg), rgba(24, 34, 48, 0.85) 0deg);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
  display: none;
}
#${HUD_ID} .ma-slot.cooling { border-color: transparent; box-shadow: none; }
#${HUD_ID} .ma-slot.cooling > svg, #${HUD_ID} .ma-slot.cooling > .ma-cat { opacity: 0.42; }
#${HUD_ID} .ma-slot.cooling .ma-sweep { display: block; }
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
  min-width: 17px;
  padding: 1px 4px;
  font-size: 9px;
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
  width: 32px;
  height: 44px;
  padding: 2px;
  background: rgba(20, 24, 31, 0.9);
  border: 1px solid rgba(192, 138, 62, 0.45);
  color: #cfc6b2;
  cursor: pointer;
  touch-action: none;
  font-size: 9px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
#${HUD_ID} .ma-wheel-btn:hover {
  border-color: #e6b865;
  color: #fff6e0;
}
#${HUD_ID} .ma-sub {
  font-size: 11px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: #d9cfba;
  background: rgba(12, 15, 20, 0.86);
  border: 1px solid rgba(192, 138, 62, 0.42);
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
  background: rgba(6, 8, 12, 0.42);
  pointer-events: auto;
  user-select: none;
  font-family: var(--data, 'Barlow Semi Condensed', system-ui, sans-serif);
}
#${WHEEL_ID}.open { display: flex; }
#${WHEEL_ID} .mw-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(860px, calc(100vw - 20px));
  max-height: calc(100dvh - 16px);
  overflow: auto;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 2px solid rgba(192, 138, 62, 0.78);
  background: rgba(12, 15, 20, 0.96);
  box-shadow: 0 8px 42px rgba(0, 0, 0, 0.82);
}
#${WHEEL_ID} .mw-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(192, 138, 62, 0.35);
}
#${WHEEL_ID} .mw-core {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
}
#${WHEEL_ID} .mw-core-badge {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 2px 7px;
  border: 1px solid currentColor;
}
#${WHEEL_ID} .mw-core-badge.foe { color: #e98a77; }
#${WHEEL_ID} .mw-core-badge.self { color: #6fdcb0; }
#${WHEEL_ID} .mw-core-badge.world { color: #88d2f6; }
#${WHEEL_ID} .mw-core-name {
  font-family: var(--display, 'Cormorant', Georgia, serif);
  font-size: 18px;
  font-weight: 700;
  color: #f4ead4;
}
#${WHEEL_ID} .mw-core-desc {
  font-size: 12.5px;
  line-height: 1.25;
  color: #c7bea9;
}
#${WHEEL_ID} .mw-close {
  flex: none;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(138, 126, 102, 0.6);
  background: rgba(24, 28, 36, 0.94);
  color: #dcd3bf;
  font-size: 15px;
  cursor: pointer;
  touch-action: manipulation;
}
#${WHEEL_ID} .mw-close:hover { border-color: #e9bc68; color: #fff6e2; }
#${WHEEL_ID} .mw-sections {
  display: grid;
  grid-template-columns: minmax(0, 2.6fr) minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
@media (max-width: 640px) {
  #${WHEEL_ID} .mw-sections { grid-template-columns: 1fr; gap: 8px; }
}
#${WHEEL_ID} .mw-sec {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 7px 8px;
  background: rgba(18, 22, 29, 0.88);
  border: 1px solid rgba(128, 118, 98, 0.42);
}
#${WHEEL_ID} .mw-sec.foe { border-top: 2px solid #df7561; }
#${WHEEL_ID} .mw-sec.self { border-top: 2px solid #5fd2a2; }
#${WHEEL_ID} .mw-sec.world { border-top: 2px solid #78c8f0; }
#${WHEEL_ID} .mw-sec-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
#${WHEEL_ID} .mw-sec.foe .mw-sec-hd { color: #f09582; }
#${WHEEL_ID} .mw-sec.self .mw-sec-hd { color: #7be2b7; }
#${WHEEL_ID} .mw-sec.world .mw-sec-hd { color: #92d8fa; }
#${WHEEL_ID} .mw-sec-hd .mw-cnt { opacity: 0.72; font-weight: 600; }
#${WHEEL_ID} .mw-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 5px;
}
#${WHEEL_ID} .mw-sec.foe .mw-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
@media (max-width: 640px) { #${WHEEL_ID} .mw-sec.foe .mw-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
#${WHEEL_ID} .mw-node {
  position: relative;
  min-width: 0;
  min-height: 44px;
  padding: 5px 7px;
  background: rgba(24, 29, 37, 0.94);
  border: 1px solid rgba(138, 126, 102, 0.52);
  color: #dcd3bf;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
  cursor: pointer;
  touch-action: manipulation;
  text-align: left;
}
#${WHEEL_ID} .mw-node:hover,
#${WHEEL_ID} .mw-node.sel {
  border-color: #e9bc68;
  background: linear-gradient(180deg, rgba(48, 40, 26, 0.98), rgba(22, 27, 34, 0.98));
  color: #fff6e2;
}
#${WHEEL_ID} .mw-node .mw-title {
  font-family: var(--display, 'Cormorant', Georgia, serif);
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.05;
}
#${WHEEL_ID} .mw-node .mw-tag {
  font-size: 10px;
  line-height: 1.05;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
#${WHEEL_ID} .mw-node.foe .mw-tag { color: #e89684; }
#${WHEEL_ID} .mw-node.self .mw-tag { color: #7ae0b6; }
#${WHEEL_ID} .mw-node.world .mw-tag { color: #8fd4f5; }
#${WHEEL_ID} .mw-node .mw-cd {
  position: absolute;
  right: 6px;
  top: 5px;
  font-size: 10px;
  font-weight: 700;
  color: #8fd8ff;
}
#${WHEEL_ID} .mw-hint {
  font-size: 11px;
  text-align: center;
  color: #a9a18e;
  padding-top: 2px;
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
let _wheelSel = 'immobilize'; // 'immobilize' | 'vital-break' | 'calm-seal' | 'celestial-seize'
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
  ? t('mystic.wheel.hintTouch', 'Tap an art to take it in hand')
  : t('mystic.wheel.hint', 'Arrows / Mouse: Select · Release or Click: Confirm · Esc: Cancel'));

// ── 1. Bottom-Right 3-Part Mystic Skill Cluster (Foe · Self · World) ─
function ensureHud(doc = globalThis.document, hooks = {}) {
  _hudHooks = hooks;
  if (!doc?.body) return null;
  if (_hudRoot?.isConnected) return _hudRoot;
  ensureStyle(doc);

  const root = doc.createElement('div');
  root.id = HUD_ID;

  const cluster = doc.createElement('div');
  cluster.className = 'ma-cluster';

  /** @type {Record<string, any>} */
  const slots = {};
  for (const cat of MYSTIC_CATEGORIES) {
    const btn = neverTheFocus(doc.createElement('button'));
    btn.type = 'button';
    btn.className = `ma-slot ${cat.id}`;
    btn.innerHTML = CAT_SVGS[cat.id];
    const lbl = doc.createElement('span');
    lbl.className = 'ma-cat';
    lbl.textContent = cat.shortName;
    const sweep = doc.createElement('span');
    sweep.className = 'ma-sweep';
    const key = doc.createElement('span');
    key.className = 'ma-key';
    btn.append(lbl, sweep, key);
    bindInstantTap(btn, () => _hudHooks.onCatClick?.(cat.id));
    cluster.append(btn);
    slots[cat.id] = { btn, lbl, sweep, key };
  }

  const wheelBtn = neverTheFocus(doc.createElement('button'));
  wheelBtn.type = 'button';
  wheelBtn.className = 'ma-wheel-btn';
  const wheelGlyph = doc.createElement('span');
  wheelGlyph.textContent = '◈';
  wheelGlyph.style.fontSize = '15px';
  const wheelKey = doc.createElement('span');
  wheelBtn.append(wheelGlyph, wheelKey);
  bindInstantTap(wheelBtn, () => _hudHooks.onWheelClick?.());
  cluster.append(wheelBtn);

  const sub = doc.createElement('div');
  sub.className = 'ma-sub';

  const shout = doc.createElement('div');
  shout.className = 'ma-shout';
  shout.append(doc.createElement('i'));

  root.append(cluster, shout, sub);
  doc.body.append(root);

  _hudRoot = root;
  _hudNodes = { shout, slots, wheelBtn, wheelKey, sub };
  _lastHudSig = '';
  return root;
}

/** Update the bottom-right 3-part Mystic Skill HUD cluster (dirty-checked; zero DOM work when unchanged). */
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

  const activeArt = state.activeArt ?? 'meridian-touch';
  const curId = mysticItemId(activeArt, state.acupointId);
  const activeCat = state.activeCat ?? categoryOfItem(curId);
  const slotData = state.slots ?? {
    foe: { itemId: 'immobilize', cd: 0, total: 14, waitKey: 'meridian-touch' },
    self: { itemId: 'serene-breeze', cd: 0, total: 25, waitKey: 'meridian-touch' },
    world: { itemId: 'grapple', cd: 0, total: 6, waitKey: 'grapple' },
  };
  const castKey = keyLabelFor(MYSTIC_ART_ACTION, 'F8');
  const wheelKeyText = keyLabelFor(MYSTIC_WHEEL_ACTION, 'RCTRL');
  const aiming = !!state.aiming;

  const sigParts = [activeCat, curId, castKey, wheelKeyText, aiming ? 1 : 0, scale.toFixed(2), rightPx];
  for (const cat of MYSTIC_CATEGORIES) {
    const sd = slotData[cat.id] ?? { itemId: cat.defaultId, cd: 0 };
    sigParts.push(sd.itemId, Math.ceil(Math.max(0, Number(sd.cd) || 0) * 10));
  }
  const sig = sigParts.join('|');
  if (sig === _lastHudSig) return;
  _lastHudSig = sig;

  _hudRoot.classList.remove('hidden');
  _hudRoot.style.right = `${rightPx}px`;
  _hudRoot.style.transform = scale === 1 ? '' : `scale(${scale})`;

  const fullOf = (cd, total) => 1 - Math.min(1, cd / Math.max(0.1, Number(total) || cd || 1));
  const flash = (el) => { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); };

  let readyPlayed = false;
  for (const cat of MYSTIC_CATEGORIES) {
    const slot = _hudNodes.slots[cat.id];
    const sd = slotData[cat.id] ?? { itemId: cat.defaultId, cd: 0, total: 1, waitKey: cat.id };
    const isAct = activeCat === cat.id;
    const cd = Math.max(0, Number(sd.cd) || 0);
    const maxCd = Math.max(0.1, Number(sd.total) || cd || 1);
    const same = slot.for === undefined || slot.for === sd.waitKey;
    slot.for = sd.waitKey;
    if (slot.btn.classList.contains('cooling') && !(cd > 0.05) && same) {
      flash(slot.btn);
      if (isAct) flash(_hudNodes.shout);
      if (!readyPlayed) {
        readyPlayed = true;
        _hudHooks.onReady?.();
      }
    }
    slot.lbl.textContent = cat.shortName;
    slot.btn.classList.toggle('active', isAct);
    slot.btn.classList.toggle('aiming', isAct && aiming);
    slot.btn.classList.toggle('cooling', cd > 0.05);
    if (cd > 0.05) {
      slot.sweep.style.setProperty('--fill', `${Math.round(fullOf(cd, maxCd) * 360)}deg`);
    }
    slot.key.textContent = isAct ? castKey : '';
    slot.key.style.display = isAct && castKey ? '' : 'none';
    const copy = entryCopy(mysticEntryById(sd.itemId));
    slot.btn.title = `${cat.name}: ${copy.title} — ${copy.desc}`;
  }

  const actSd = slotData[activeCat] ?? { cd: 0, total: 1 };
  const cdA = Math.max(0, Number(actSd.cd) || 0);
  _hudNodes.shout.classList.toggle('on', cdA > 0.05);
  _hudNodes.shout.firstChild.style.setProperty('--k', fullOf(cdA, actSd.total).toFixed(3));
  _hudRoot.classList.toggle('recharging', cdA > 0.05);
  _hudNodes.wheelKey.textContent = wheelKeyText || '•••';
  _hudNodes.wheelBtn.title = t('mystic.hud.wheelTip', 'Mystic Arts Wheel');

  const actCatObj = categoryById(activeCat);
  const actCopy = entryCopy(mysticEntryById(curId));
  _hudNodes.sub.textContent = `${actCatObj.shortName} · ${actCopy.title}`;
}

export function hideMysticHud() {
  if (_hudRoot) _hudRoot.classList.add('hidden');
  _lastHudSig = 'hidden';
}

// ── 2. Centered 3-Part Mystic Arts Panel (Foe · Self · World & Traversal) ──
function entryCopy(item) {
  if (item.artId === 'celestial-seize') {
    const art = mysticArtById('celestial-seize');
    return { title: art.name, tag: t('mystic.wheel.seizeTag', 'PULL · DISARM · SEIZE'), desc: art.summary };
  }
  const acu = acupointById(item.acuId);
  return { title: acu.name, tag: acu.tag, desc: acu.desc };
}

function renderWheelSelection() {
  if (!_wheelNodes) return;
  const active = mysticEntryById(_wheelSel);
  for (const item of ALL_ENTRIES) {
    _wheelNodes.byId[item.id]?.classList.toggle('sel', item.id === active.id);
  }
  const cat = categoryById(active.cat);
  const copy = entryCopy(active);
  _wheelNodes.coreBadge.className = `mw-core-badge ${cat.id}`;
  _wheelNodes.coreBadge.textContent = cat.name;
  _wheelNodes.coreName.textContent = copy.title;
  _wheelNodes.coreDesc.textContent = copy.desc;
}

function ensureWheel(doc = globalThis.document) {
  if (!doc?.body) return null;
  if (_wheelRoot?.isConnected) return _wheelRoot;
  ensureStyle(doc);

  const root = doc.createElement('div');
  root.id = WHEEL_ID;

  const panel = doc.createElement('div');
  panel.className = 'mw-panel';

  const head = doc.createElement('div');
  head.className = 'mw-head';

  const core = doc.createElement('div');
  core.className = 'mw-core';
  const coreBadge = doc.createElement('span');
  coreBadge.className = 'mw-core-badge foe';
  const coreName = doc.createElement('span');
  coreName.className = 'mw-core-name';
  const coreDesc = doc.createElement('span');
  coreDesc.className = 'mw-core-desc';
  core.append(coreBadge, coreName, coreDesc);

  const closeBtn = neverTheFocus(doc.createElement('button'));
  closeBtn.type = 'button';
  closeBtn.className = 'mw-close';
  closeBtn.textContent = '✕';
  closeBtn.setAttribute('aria-label', 'Close');
  bindInstantTap(closeBtn, () => closeMysticWheel(false));

  head.append(core, closeBtn);

  const sections = doc.createElement('div');
  sections.className = 'mw-sections';

  /** @type {Record<string, HTMLButtonElement>} */
  const byId = {};
  /** @type {Record<string, HTMLElement>} */
  const secHeads = {};

  for (const cat of MYSTIC_CATEGORIES) {
    const sec = doc.createElement('section');
    sec.className = `mw-sec ${cat.id}`;

    const hd = doc.createElement('div');
    hd.className = 'mw-sec-hd';
    const hdTitle = doc.createElement('span');
    hdTitle.textContent = cat.name;
    const hdCnt = doc.createElement('span');
    hdCnt.className = 'mw-cnt';
    hdCnt.textContent = String(cat.items.length);
    hd.append(hdTitle, hdCnt);
    secHeads[cat.id] = hdTitle;

    const grid = doc.createElement('div');
    grid.className = 'mw-grid';

    for (const item of cat.items) {
      const copy = entryCopy(item);
      const btn = neverTheFocus(doc.createElement('button'));
      btn.type = 'button';
      btn.className = `mw-node ${cat.id}`;
      const title = doc.createElement('span');
      title.className = 'mw-title';
      title.textContent = copy.title;
      const tag = doc.createElement('span');
      tag.className = 'mw-tag';
      tag.textContent = copy.tag;
      const cdEl = doc.createElement('span');
      cdEl.className = 'mw-cd';
      btn.append(title, tag, cdEl);
      btn.onmouseenter = () => {
        _wheelSel = item.id;
        renderWheelSelection();
      };
      bindInstantTap(btn, () => {
        _wheelSel = item.id;
        commitMysticWheel();
      });
      grid.append(btn);
      byId[item.id] = btn;
    }

    sec.append(hd, grid);
    sections.append(sec);
  }

  const hint = doc.createElement('div');
  hint.className = 'mw-hint';
  hint.textContent = wheelHint();

  panel.append(head, sections, hint);
  root.append(panel);
  root.onclick = (e) => {
    if (e.target === root) closeMysticWheel(false);
  };
  doc.body.append(root);

  _wheelRoot = root;
  _wheelNodes = { byId, secHeads, coreBadge, coreName, coreDesc, hint };
  return root;
}

export const isMysticWheelOpen = () => _wheelOpen;

export function openMysticWheel({ activeArt = 'meridian-touch', acupointId = 'immobilize', cooldownOf = null, onSelect = null, onClose = null } = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return;
  ensureWheel(doc);
  if (!_wheelRoot) return;
  _wheelActions = { onSelect, onClose };
  _wheelSel = mysticItemId(activeArt, acupointId);
  for (const cat of MYSTIC_CATEGORIES) {
    if (_wheelNodes?.secHeads?.[cat.id]) _wheelNodes.secHeads[cat.id].textContent = cat.name;
    for (const item of cat.items) {
      const node = _wheelNodes?.byId?.[item.id];
      if (!node) continue;
      const copy = entryCopy(item);
      const tEl = node.querySelector('.mw-title');
      const gEl = node.querySelector('.mw-tag');
      const cEl = node.querySelector('.mw-cd');
      if (tEl) tEl.textContent = copy.title;
      if (gEl) gEl.textContent = copy.tag;
      if (cEl) {
        const cd = typeof cooldownOf === 'function' ? Number(cooldownOf(item.id)) || 0 : 0;
        cEl.textContent = cd > 0.05 ? `${Math.ceil(cd)}s` : '';
      }
    }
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
      } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        e.preventDefault();
        e.stopPropagation();
        const cat = MYSTIC_CATEGORIES[Number(e.code.slice(-1)) - 1];
        if (cat?.items[0]) {
          _wheelSel = cat.items[0].id;
          renderWheelSelection();
        }
      } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        const cur = mysticEntryById(_wheelSel);
        const cat = categoryById(cur.cat);
        const idx = Math.max(0, cat.items.findIndex((x) => x.id === cur.id));
        const by = e.code === 'ArrowDown' ? 1 : -1;
        _wheelSel = cat.items[(idx + by + cat.items.length) % cat.items.length].id;
        renderWheelSelection();
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        const cur = mysticEntryById(_wheelSel);
        const ci = MYSTIC_CATEGORIES.findIndex((c) => c.id === cur.cat);
        const curCat = MYSTIC_CATEGORIES[Math.max(0, ci)];
        const row = Math.max(0, curCat.items.findIndex((x) => x.id === cur.id));
        const by = e.code === 'ArrowRight' ? 1 : -1;
        const nextCat = MYSTIC_CATEGORIES[(Math.max(0, ci) + by + MYSTIC_CATEGORIES.length) % MYSTIC_CATEGORIES.length];
        _wheelSel = nextCat.items[Math.min(row, nextCat.items.length - 1)].id;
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
  const picked = mysticEntryById(_wheelSel);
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
export function drawMysticOverlay({ canvas, renderer, aiming, artId, acupointId, target, profile }) {
  const now = performance.now();
  const fxActive = !!(_castFx && now - _castFx.startedMs < _castFx.durationMs);
  if (!fxActive) _castFx = null;

  if (_mist && now - _mist.startedMs >= _mist.durationMs) _mist = null;
  const lasting = powersShown();
  if (!canvas || (!aiming && !fxActive && !_mist && !lasting)) {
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
  const activeCat = categoryOfItem(mysticItemId(artId, acupointId));
  const accent = activeCat === 'self' ? '#69d8a8' : activeCat === 'world' ? (isSeize ? '#e5b963' : '#8fd4f5') : '#e48572';
  const accentSoft = activeCat === 'self'
    ? 'rgba(105, 216, 168, 0.34)'
    : activeCat === 'world'
      ? (isSeize ? 'rgba(229, 185, 99, 0.34)' : 'rgba(143, 212, 245, 0.34)')
      : 'rgba(228, 133, 114, 0.34)';
  const cx = W * 0.5;
  const cy = H * 0.5;

  // 2. Subtle focused-vision border vignette & center aiming ring
  g.save();
  const vig = g.createRadialGradient(cx, cy, Math.min(W, H) * 0.28, cx, cy, Math.max(W, H) * 0.65);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, activeCat === 'self' ? 'rgba(8, 22, 16, 0.32)' : activeCat === 'world' ? 'rgba(10, 18, 26, 0.34)' : 'rgba(24, 12, 10, 0.34)');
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
    ? t('mystic.aim.touchHint', '{art} · Let go to use', { art: isSeize ? art.name : `${art.name} (${acu.name})` })
    : !isSeize
    ? t('mystic.aim.meridianHint', '{art} ({acu}) · Release: Strike · Wheel / Left / Right: Acupoint · Tab: Switch · RMB: Cancel', {
      art: art.name,
      acu: acu.name,
    })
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
  _mist = null;
  closeMysticWheel(false);
  unbindMysticAimListeners();
  hideMysticOverlay();
  hideMysticHud();
  _castFx = null;
}
