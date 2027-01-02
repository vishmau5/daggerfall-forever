// @ts-check
// TOWN POLITICS, THE WINDOW (Daggerfall Ultimate): the town hall. Tabs over the settlement the player stands in, its vote, the
// neighbours, the player's own soldiers and the news. systems/politics/townPolitics.js says WHAT there is (`ctrl.view`: a list of
// blocks) and does what is pressed; this only draws it, so no rule of the game lives here. A question an answer leads to (whom to
// send, how many) stands in the same window as a sheet, with Back.
import { capturePointer } from '../pointerCapture.js';
import { t } from '../../systems/textManager.js';
import { injectEnhancedStyle } from './enhancedStyle.js';
import { PIXEL_STACK } from '../pixelifyFive.js';
import { createRealmMap } from '../realmMap.js';

export const TOWN_INK = Object.freeze({ mine: '#e0b03a', ally: '#46b85c', neutral: '#93a3b3', hostile: '#f0862a', enemy: '#e24040', wild: '#8a5a34' });
const STYLE_ID = 'enhanced-townhall-style';
let _townPanelProvider = /** @type {(() => any)|null} */ (null);
export const setTownPanelProvider = (/** @type {(() => any)|null} */ fn) => { _townPanelProvider = fn; };
export const townPanelProvider = () => _townPanelProvider;
const CSS = `
#enhanced-townhall { position: fixed; inset: 0; z-index: 38; font-family: ${PIXEL_STACK}; color: #d8cfae; -webkit-font-smoothing: none; }
.th-inline { width: 100%; height: 100%; min-height: 0; display: flex; flex-direction: column; font-family: ${PIXEL_STACK}; color: #d8cfae; -webkit-font-smoothing: none; }
.th-inline .th-win { width: 100%; height: 100%; min-height: 0; display: flex; flex-direction: column; box-sizing: border-box; overflow: hidden; }
#enhanced-townhall .px-over { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(5,6,8,0.55);
  padding: 8px max(12px, env(safe-area-inset-right, 0px)) 8px max(12px, env(safe-area-inset-left, 0px)); box-sizing: border-box; }
#enhanced-townhall .th-win.px-win { width: min(940px, 100%); height: min(600px, 100%); max-width: none; max-height: none; min-width: 0; margin: 0; padding: 0;
  display: flex; flex-direction: column; box-sizing: border-box; overflow: hidden; }
.th-head { display: flex; align-items: center; gap: 12px; padding: 8px 8px 6px 18px; border-bottom: 2px solid rgba(125,116,96,.55); flex: none; }
.th-title { margin: 0; font-size: 21px; font-weight: 600; color: rgb(243,239,44); text-shadow: 2px 2px 0 rgb(93,77,12); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th-sub { flex: 1; min-width: 0; font-size: 14px; opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th-main { flex: 1; min-height: 0; display: flex; }
.th-tabs { flex: none; width: 132px; display: flex; flex-direction: column; gap: 4px; padding: 8px; overflow-y: auto; border-right: 2px solid rgba(125,116,96,.55); background: rgba(8,9,11,.35); }
:is(#enhanced-townhall, .th-inline) button:not(.px-setwrap *, .cm-inline *) { font: inherit; color: #d8cfae; cursor: pointer; border: 2px solid rgba(125,116,96,.55); background: rgba(38,42,48,.85); min-height: 44px; padding: 4px 12px;
  font-size: 15px; line-height: 1.2; text-shadow: 2px 2px 0 rgba(0,0,0,.85); box-sizing: border-box; touch-action: manipulation; border-radius: 0; }
:is(#enhanced-townhall, .th-inline) button:not(.px-setwrap *, .cm-inline *):focus-visible, :is(#enhanced-townhall, .th-inline) button:not(.px-setwrap *, .cm-inline *):hover { border-color: #e0b03a; outline: none; }
:is(#enhanced-townhall, .th-inline) button:not(.px-setwrap *, .cm-inline *):active { background: rgba(80,70,40,.9); }
:is(#enhanced-townhall, .th-inline) button:not(.px-setwrap *, .cm-inline *):disabled { opacity: .45; cursor: default; }
:is(#enhanced-townhall, .th-inline) .th-tabs button { text-align: left; position: relative; flex: none; }
:is(#enhanced-townhall, .th-inline) .th-tabs button[aria-selected=true] { color: rgb(243,239,44); border-color: #e0b03a; background: rgba(70,58,26,.8); }
.th-dot { position: absolute; right: 8px; top: 50%; margin-top: -4px; width: 8px; height: 8px; background: #e24040; }
:is(#enhanced-townhall, .th-inline) .th-x { width: 48px; min-width: 48px; padding: 0; flex: none; text-align: center; justify-content: center; }
.th-body { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 16px 16px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; align-content: start; }
.th-b { min-width: 0; } .th-b > .th-b + .th-b { margin-top: 8px; } .th-stick { position: sticky; top: 0; align-self: start; max-height: calc(100dvh - 104px); overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; } .th-wide { grid-column: 1 / -1; }
.th-h { margin: 0 0 6px; font-size: 14px; letter-spacing: .04em; color: rgb(219,130,40); text-shadow: 2px 2px 0 rgba(0,0,0,.85); }
.th-p { margin: 0 0 4px; font-size: 15px; line-height: 1.4; overflow-wrap: anywhere; text-shadow: 1px 1px 0 rgba(0,0,0,.85); }
.th-stat { margin: 0 0 8px; } .th-stat > div { display: flex; justify-content: space-between; gap: 8px; font-size: 15px; margin-bottom: 3px; }
.th-bar { height: 10px; background: rgba(0,0,0,.55); border: 1px solid rgba(125,116,96,.7); position: relative; overflow: hidden; }
.th-bar > i { position: absolute; top: 0; bottom: 0; left: 0; background: #8c9a5c; } .th-bar > b { position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: rgba(216,207,174,.7); }
.th-acts { display: flex; flex-wrap: wrap; gap: 8px; } :is(#enhanced-townhall, .th-inline) .th-acts button { flex: 1 1 auto; max-width: 100%; }
:is(#enhanced-townhall, .th-inline) button.th-danger { border-color: rgba(200,70,60,.8); color: #f0a79a; } :is(#enhanced-townhall, .th-inline) button.th-main-act { border-color: #e0b03a; color: rgb(243,239,44); }
.th-list { display: flex; flex-direction: column; gap: 5px; }
:is(#enhanced-townhall, .th-inline) .th-row { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; }
:is(#enhanced-townhall, .th-inline) .th-row[aria-pressed=true] { border-color: #e0b03a; background: rgba(70,58,26,.8); }
:is(#enhanced-townhall, .th-inline) .th-long .th-n { white-space: normal; font-size: 13.5px; line-height: 1.25; } :is(#enhanced-townhall, .th-inline) .th-long .th-m { flex: 0 1 26%; }
div.th-row { min-height: 34px; padding: 4px 10px; box-sizing: border-box; background: rgba(8,9,11,.35); border: 1px solid rgba(125,116,96,.35); font-size: 15px; }
.th-pip { flex: none; width: 12px; height: 12px; border-radius: 50%; } .th-n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.th-n { flex: 1 0 45%; } .th-m { flex: 0 1 auto; min-width: 0; font-size: 13px; line-height: 1.15; text-align: right; opacity: .85; }
.th-laws { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; } :is(#enhanced-townhall, .th-inline) .th-law { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; text-align: left; } .th-law > span:last-child { color: rgb(243,239,44); }
.th-say { flex: none; padding: 8px 18px; font-size: 15px; line-height: 1.35; border-top: 2px solid rgba(224,176,58,.6); background: rgba(52,43,18,.92); color: rgb(243,239,44); max-height: 25%; overflow-y: auto; }
.th-body:has(> .th-map) { overflow: hidden; grid-template-rows: minmax(0, 1fr); padding: 8px 10px; }
.th-body:has(> .px-setwrap), .th-body:has(> .cm-inline) { display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.th-body > .px-setwrap, .th-body > .cm-inline { flex: 1; min-height: 0; width: 100%; }
.th-map { grid-column: 1 / -1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(170px, 32%); gap: 10px; }
.th-mapl { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 6px; } .th-canvas { flex: 1; min-height: 0; border: 2px solid rgba(125,116,96,.7); overflow: hidden; }
.th-mapbar { display: flex; gap: 5px; flex: none; } :is(#enhanced-townhall, .th-inline) .th-mapbar button { min-height: 40px; padding: 2px 9px; font-size: 13.5px; } :is(#enhanced-townhall, .th-inline) .th-mapbar button[aria-pressed=true] { border-color: #e0b03a; color: rgb(243,239,44); }
.th-mapbar > i { flex: 1; } .th-side { min-width: 0; min-height: 0; overflow-y: auto; } .th-side > .th-b + .th-b { margin-top: 8px; }
.th-slide { margin-bottom: 8px; } .th-slide > div:first-child { display: flex; justify-content: space-between; gap: 8px; font-size: 14.5px; margin-bottom: 3px; } .th-slide > div:first-child > span:last-child { color: rgb(243,239,44); }
.th-pull { display: flex; align-items: center; gap: 8px; } :is(#enhanced-townhall, .th-inline) .th-pull button { flex: none; width: 48px; padding: 0; text-align: center; font-size: 19px; } .th-pull input { flex: 1; min-width: 0; height: 44px; margin: 0; accent-color: #e0b03a; touch-action: pan-y; }
.th-laws.th-one { grid-template-columns: minmax(0, 1fr); } .th-field { display: block; margin-bottom: 8px; font-size: 14.5px; } .th-field > span { display: block; margin-bottom: 3px; } .th-field input { width: 100%; height: 44px; box-sizing: border-box; padding: 4px 10px; font: inherit; font-size: 16px; color: #f1ead0; background: rgba(0,0,0,.5); border: 2px solid rgba(125,116,96,.55); border-radius: 0; user-select: text; -webkit-user-select: text; } .th-field input:focus { outline: none; border-color: #e0b03a; }
.th-tree { position: relative; min-width: 0; overflow: hidden; background: radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--ink, #35507a) 34%, transparent), transparent 70%), #0a0d16; } .th-tree svg, .th-fig svg { display: block; width: 100%; } .th-tree svg { position: absolute; inset: 0; height: 100%; } .th-tree line { stroke: rgba(170,180,205,.34); stroke-width: 1.5; } .th-tree line.way { stroke: #b9a261; } .th-tree line.on { stroke: #ffd96a; stroke-width: 3; } circle.far { fill: rgba(220,228,255,.5); }
.th-sky { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 8px; } #enhanced-townhall .th-fig { display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 4px 4px 6px; font-size: 14px; line-height: 1.15; text-align: center; border: 1px solid rgba(125,116,96,.55); background: radial-gradient(ellipse at 50% 35%, color-mix(in srgb, var(--ink, #35507a) 42%, transparent), transparent 72%), #0a0d16; } .th-fig b { font-weight: 400; color: #f1ead0; } .th-fig > span { font-size: 12px; color: #c9bf9f; } .th-fig line { stroke: rgba(170,180,205,.4); stroke-width: .7; } .th-fig line.on { stroke: #ffd96a; stroke-width: 1.4; } #enhanced-townhall circle.dim { fill: #aeb7cf; } #enhanced-townhall circle.lit { fill: #ffd96a; }
.th-body:has(> .th-tree) { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); } .th-body:has(> .th-field-map) { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
.th-atlasw { position: relative; } .th-atlas canvas { display: block; width: 100%; image-rendering: pixelated; background: #1c2c42; } .th-here { position: absolute; width: 9px; height: 9px; transform: translate(-50%, -50%); border: 2px solid #fff; border-radius: 50%; background: #d63c2e; } .th-atlas .th-legend { margin-top: 5px; }
.th-strata { border: 1px solid rgba(125,116,96,.7); padding: 0 !important; } .th-bed { position: relative; display: flex; align-items: center; padding: 0 8px; overflow: hidden; font-size: 13px; } .th-bed span { position: relative; color: #fff; text-shadow: 0 0 3px #000, 0 1px 2px #000; } .th-water { position: absolute; left: 0; right: 0; bottom: 0; border-top: 2px dashed #9fd8ff; background: rgba(60,140,220,.38); }
.th-field-map { min-width: 0; padding: 0; position: sticky; top: 0; align-self: start; } .th-board { position: relative; width: 100%; aspect-ratio: 42 / 30; max-height: calc(100vh - 120px); overflow: hidden; background: #3f5a2c; touch-action: none; user-select: none; -webkit-user-select: none; } .th-foeland { position: absolute; top: 0; bottom: 0; right: 0; background: rgba(12,18,10,.62); border-left: 2px solid rgba(255,255,255,.35); } .th-range { position: absolute; top: 0; bottom: 0; width: 1px; background: rgba(240,255,220,.13); }
.th-side-own, .th-side-foe { position: absolute; top: 3px; font-size: 12px; color: #e8f0d6; text-shadow: 0 1px 2px #000; pointer-events: none; } .th-side-own { left: 6px; } .th-side-foe { right: 6px; }
#enhanced-townhall .th-tok { position: absolute; transform: translate(-50%, -50%); width: 38px; height: 38px; min-height: 0; padding: 0; text-align: center; font-size: 14px; line-height: 1; color: #fff; background: #2f5f9e; border: 2px solid #cfe0f5; border-radius: 50%; touch-action: none; cursor: grab; z-index: 2; overflow: visible; } #enhanced-townhall .th-tok.th-rear { background: #6b4a93; } #enhanced-townhall .th-tok.th-men { border-radius: 4px; background: rgba(150,100,30,.82); } #enhanced-townhall .th-tok.th-unset { border-style: dashed; opacity: .72; } #enhanced-townhall .th-tok[aria-pressed=true] { box-shadow: 0 0 0 3px rgb(243,239,44); z-index: 4; opacity: 1; }
#enhanced-townhall .th-tok::after { content: ''; position: absolute; inset: -5px; } .th-man { position: absolute; z-index: -1; width: 3px; height: 3px; margin: -1px; background: #ffe6a8; pointer-events: none; } .th-tokname { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); margin-top: 4px; padding: 0 4px; white-space: nowrap; font-size: 12px; background: rgba(10,13,22,.8); pointer-events: none; }
.th-tok-me { position: absolute; transform: translate(-50%, -50%); padding: 3px 6px; font-size: 12px; background: #e0b03a; color: #1b1500; z-index: 1; pointer-events: none; } .th-foe { position: absolute; transform: translate(-50%, -50%); width: 11px; height: 11px; background: #d63c2e; border: 1px solid #ffd2c8; } .th-foe-archer { border-radius: 50%; } .th-foe-caster { transform: translate(-50%, -50%) rotate(45deg); }
#enhanced-townhall .th-perk { position: absolute; transform: translateX(-50%); width: 19.5%; min-height: 66px; padding: 0 1px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; background: none; border: 0; font-size: 12px; line-height: 1.08; text-align: center; }
.th-star { width: 34px; height: 34px; line-height: 31px; font-size: 21px; border-radius: 50%; border: 2px solid rgba(150,160,190,.6); background: #131826; box-sizing: border-box; color: #aeb7cf; } .th-pr:empty { display: none; } .th-pn { margin-top: 2px; text-shadow: 0 0 3px #0a0d16, 0 0 3px #0a0d16, 0 1px 2px #000; }
.th-pr { position: absolute; left: calc(50% + 14px); top: -3px; min-width: 14px; padding: 0 3px; font-size: 11.5px; background: #1b1f25; border: 1px solid rgba(125,116,96,.7); }
.th-pk-open .th-star { color: #fff3c0; border-color: #fff3c0; } .th-pk-on .th-star { color: #ffd23a; border-color: #e0b03a; background: #46391a; box-shadow: 0 0 10px 2px rgba(255,210,58,.45); } .th-pk-skill, .th-pk-path { opacity: .72; }
#enhanced-townhall .th-perk[aria-pressed=true] .th-star { box-shadow: 0 0 0 3px rgba(243,239,44,.85); } #enhanced-townhall .th-perk[aria-pressed=true] .th-pn { color: rgb(243,239,44); } #enhanced-townhall .th-perk:focus-visible .th-star { outline: 2px solid #fff; }
.th-legend { display: flex; flex-wrap: wrap; gap: 2px 10px; flex: none; font-size: 12.5px; } .th-legend span::before { content: ''; display: inline-block; width: 10px; height: 10px; margin-right: 4px; background: var(--ink); border: 1px solid rgba(0,0,0,.6); }
@media (orientation: landscape) and (max-height: 560px) { #enhanced-townhall .th-tabs { gap: 3px; padding: 5px 7px; } #enhanced-townhall .th-tabs button { min-height: 38px; padding: 2px 10px; font-size: 14px; } }
@media (orientation: portrait) { .th-map { grid-template-columns: minmax(0, 1fr); grid-template-rows: 3fr 2fr; } }
@media (max-width: 640px) { .th-laws { grid-template-columns: minmax(0, 1fr); } .th-body { grid-template-columns: minmax(0, 1fr); } .th-stick { order: -1; position: static; max-height: none; overflow: visible; } .th-body:has(> .th-tree), .th-body:has(> .th-field-map) { grid-template-columns: minmax(0, 1fr); } .th-tabs { width: 104px; } #enhanced-townhall .th-tabs button { padding: 4px 8px; font-size: 14px; } }
@media (orientation: portrait) { .th-main { flex-direction: column; } .th-tabs { width: auto; flex-direction: row; overflow-x: auto; border-right: 0; border-bottom: 2px solid rgba(125,116,96,.55); } }
`;

const el = (/** @type {Document} */ d, /** @type {string} */ tag, /** @type {string} */ cls = '', /** @type {string} */ text = '') => { const e = d.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; return e; };

/**
 * The window, as the hosts' overlay slot takes one. `ctrl`: `tabs()` [{ id, label, dot }], `view(tab, picked)` { title, sub, picked, blocks },
 * `closed()`. Blocks (every one may be `wide`, with a heading `h`):
 *   text { lines }   stats { items: [{ label, value, max, text }] }   gauge { label, n, word }   polls { items: [{ name, votes, note, you }] }
 *   sliders { items: [{ label, value, min, max, step, by, text, set(n) }] }
 *   map { data, modes, legend, side: blocks } (ui/realmMap.js)
 *   group { items: blocks }, stick the same, and in sight while the other column scrolls
 *   rows { items: [{ name, meta, stance, key|act, on }] }   laws { items: [{ label, value, act }] }   acts { items: [{ label, act, kind }] }
 * @param {any} ctrl
 * @param {{ doc?: Document, onClosed?: () => void, inline?: HTMLElement|null, prependTab?: ((tabId: string) => HTMLElement|null)|null, extraTabs?: Array<{ id: string, label: string, title?: string, sub?: string, draw: (body: HTMLElement) => void }>, initialTab?: string|null, onTab?: ((tabId: string) => void)|null }} [opts]
 */
export function createTownHallWindow(ctrl, { doc = globalThis.document, onClosed, inline = null, prependTab = null, extraTabs = [], initialTab = null, onTab = null } = {}) {
  const allTabs = () => [...ctrl.tabs(), ...extraTabs.map((/** @type {any} */ x) => ({ id: x.id, label: x.label, dot: false }))];
  const validInitial = initialTab && allTabs().some((/** @type {any} */ x) => x.id === initialTab) ? initialTab : null;
  let root = /** @type {HTMLElement|null} */ (null), body = /** @type {any} */ (null), done = false, tab = validInitial ?? ctrl.tab ?? allTabs()[0]?.id ?? '';
  let picked = /** @type {string|null} */ (ctrl.picked ?? null), sheet = /** @type {any} */ (null), said = '', saidAt = 0, busy = false, stuck = '';
  const button = (/** @type {string} */ cls, /** @type {string} */ text, /** @type {() => void} */ act) => {
    const b = /** @type {HTMLButtonElement} */ (el(doc, 'button', cls, text));
    b.type = 'button';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (!done) act(); });
    return b;
  };
  /** What a press does: the answer's own word is shown here, and the question it leads to, if any. */
  function press(/** @type {() => void} */ act) {
    if (busy) return;
    busy = true; said = ''; sheet = null;
    try { act(); } finally { busy = false; }
    if (!done) paint(sheet != null);
  }
  const eye = /** @type {any} */ ({});   // where the map looks, kept while the window stands
  let mapDispose = /** @type {(() => void)|null} */ (null);
  function mapBlock(/** @type {any} */ b) {
    const box = el(doc, 'div', 'th-map'), left = el(doc, 'div', 'th-mapl'), side = el(doc, 'div', 'th-side'), bar = el(doc, 'div', 'th-mapbar'), legend = el(doc, 'div', 'th-legend');
    const map = createRealmMap(b.data, eye, picked, (k) => { picked = k; said = ''; paint(false); }, doc);
    mapDispose = map.dispose ?? null;
    for (const m of b.modes) { const x = button('', m.label, () => press(m.act)); x.setAttribute('aria-pressed', String(!!m.on)); bar.append(x); }
    bar.append(el(doc, 'i'));
    for (const [label, name, act] of /** @type {[string, string, () => void][]} */ ([['+', t('dff.town.mapIn', 'Closer'), () => map.zoomBy(1.4)], ['\u2212', t('dff.town.mapOut', 'Farther'), () => map.zoomBy(1 / 1.4)], [t('dff.town.mapMe', 'Me'), t('dff.town.mapMeLong', 'Go to where I am'), map.home]])) { const x = button('', label, act); x.setAttribute('aria-label', name); bar.append(x); }
    for (const l of b.legend) { const s = el(doc, 'span', '', l.label); s.style.setProperty('--ink', `rgb(${l.ink.join()})`); legend.append(s); }
    left.append(bar, map.box, legend);
    side.append(...b.side.map(block));
    box.append(left, side);
    return box;
  }
  /** A tree of perks as a figure of stars, its root at the foot: the ways between them, the sky behind. Columns -1 to 3. */
  const spin = (/** @type {string} */ k, n = 0) => { let h = 2166136261 ^ n; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const treeOf = (/** @type {string} */ k) => k.slice(0, k.lastIndexOf('.'));
  /** Each figure leans its own way, and some are turned about: no two skies alike. */
  const lean = (/** @type {any} */ p) => { const k = treeOf(p.key), way = spin(k, 5) < 0.5 ? -1 : 1, x = (p.col - 1) * 20 * way * (0.96 + 0.04 * Math.sin(p.row * 1.3 + spin(k, 6) * 6)); return 50 + x + Math.sin(p.row * (0.5 + spin(k, 7) * 0.5) + spin(k, 8) * 6.3) * 3; };
  const starX = (/** @type {any} */ p) => lean(p) + (spin(p.key, 1) - 0.5) * 2, starY = (/** @type {any} */ p) => (p.col & 1 ? 13 : -13) + (spin(p.key, 2) - 0.5) * 8;   // side by side, one stands higher: their names lie clear
  const NS = 'http://www.w3.org/2000/svg', shape = (/** @type {string} */ kind, /** @type {Record<string, any>} */ at) => { const x = doc.createElementNS(NS, kind); for (const [k, v] of Object.entries(at)) x.setAttribute(k, String(v)); return x; };
  /** Far stars, the same each time for one tree. */
  const farStars = (/** @type {any} */ svg, /** @type {string} */ seed, /** @type {number} */ n) => { for (let i = 0; i < n; i++) svg.append(shape('circle', { cx: `${(spin(seed, i * 3 + 10) * 100).toFixed(1)}%`, cy: `${(spin(seed, i * 3 + 11) * 100).toFixed(1)}%`, r: (0.5 + spin(seed, i * 3 + 12)).toFixed(2), class: 'far' })); };
  function treeBlock(/** @type {any} */ b) {
    const rows = Math.max(...b.items.map((/** @type {any} */ x) => x.row)) + 1, box = el(doc, 'section', 'th-b th-tree'), STEP = 80, svg = shape('svg', { 'aria-hidden': 'true' });
    const y = (/** @type {any} */ p) => (rows - 1 - p.row) * STEP + 38 + starY(p);
    box.style.height = `${rows * STEP + 28}px`; if (b.ink) box.style.setProperty('--ink', b.ink);
    farStars(svg, String(b.items[0]?.key), 70);
    for (const p of b.items) for (const k of p.needs) {
      const q = b.items.find((/** @type {any} */ z) => z.key === k);
      svg.append(shape('line', { x1: `${starX(q)}%`, y1: y(q), x2: `${starX(p)}%`, y2: y(p), ...(q.have ? { class: p.have ? 'on' : 'way' } : {}) }));
    }
    box.append(svg);
    for (const p of b.items) {
      const n = button(`th-perk th-pk-${p.have ? 'on' : p.state}`, '', () => { picked = p.key; said = ''; paint(false); });
      n.style.left = `${Math.max(10, Math.min(90, starX(p)))}%`; n.style.top = `${y(p) - 20}px`; n.setAttribute('aria-pressed', String(!!p.on));
      n.setAttribute('aria-label', `${p.name}, ${p.have}/${p.ranks}`);
      n.append(el(doc, 'span', 'th-star', p.have ? '\u2605' : '\u2606'), el(doc, 'span', 'th-pn', p.name), el(doc, 'span', 'th-pr', p.state === 'skill' ? String(p.asks) : p.ranks > 1 ? `${p.have}/${p.ranks}` : ''));
      box.append(n);
    }
    return box;
  }
  /** THE LAND from above, a cell of the maps a dot: whose it was, how high, how wet, how worn. */
  function atlasBlock(/** @type {any} */ b) {
    const box = el(doc, 'section', 'th-b th-atlas'), { W, H, sea, high, rain, worn, region } = b.land, cv = /** @type {HTMLCanvasElement} */ (el(doc, 'canvas'));
    cv.width = W; cv.height = H;
    const g = /** @type {any} */ (cv.getContext?.('2d'));
    const rgb = (/** @type {string} */ h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), inks = Object.fromEntries(Object.entries(b.ink).map(([k, v]) => [k, rgb(/** @type {string} */ (v))])), blend = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number} */ u) => p.map((v, i) => v + (q[i] - v) * Math.max(0, Math.min(1, u)));
    if (g?.createImageData) {
      const im = g.createImageData(W, H);
      for (let i = 0; i < W * H; i++) {
        const lit = 0.72 + Math.min(0.5, Math.max(-0.3, (high[i] - high[Math.max(0, i - 1)]) / 30)) + Math.min(0.2, high[i] / 600); let c = [28, 44, 66];
        if (!sea[i]) c = b.mode === 'peoples' ? inks[b.own[region[i]]] ?? [92, 88, 78] : b.mode === 'rain' ? blend([196, 168, 104], [40, 96, 150], rain[i] / 1500) : b.mode === 'worn' ? blend([74, 72, 66], [110, 190, 230], worn[i] / 90) : blend([84, 116, 62], [226, 220, 208], high[i] / 160);
        im.data[i * 4] = c[0] * (sea[i] ? 1 : lit); im.data[i * 4 + 1] = c[1] * (sea[i] ? 1 : lit); im.data[i * 4 + 2] = c[2] * (sea[i] ? 1 : lit); im.data[i * 4 + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }
    const wrap = el(doc, 'div', 'th-atlasw'); wrap.append(cv); if (b.me) { const m = el(doc, 'i', 'th-here'); m.style.left = `${b.me.px / (W * b.land.cell) * 100}%`; m.style.top = `${b.me.py / (H * b.land.cell) * 100}%`; wrap.append(m); } box.append(wrap);
    if (b.legend.length) { const l = el(doc, 'div', 'th-legend'); for (const x of b.legend) { const s = el(doc, 'span', '', x.name); s.style.setProperty('--ink', x.ink); l.append(s); } box.append(l); }
    return box;
  }
  /** The beds of rock under one's feet, each as thick as its root, and where the water stands. */
  function strataBlock(/** @type {any} */ b) {
    const box = el(doc, 'section', 'th-b th-strata'), size = (/** @type {number} */ m) => Math.sqrt(Math.max(0, m)) * 13; let deep = 0;
    for (const x of b.beds) { const h = Math.max(20, size(x.to) - size(x.from)), r = el(doc, 'div', 'th-bed'); r.style.height = `${h}px`; r.style.background = x.ink; r.append(el(doc, 'span', '', `${x.name}, ${x.from}\u2013${x.to} m`)); if (b.water != null && b.water >= x.from && b.water < x.to) { const w = el(doc, 'i', 'th-water'); w.style.top = `${(size(b.water) - size(x.from)) / Math.max(1, size(x.to) - size(x.from)) * 100}%`; w.title = b.word; r.append(w); } box.append(r); deep += h; }
    return box;
  }
  /** THE BATTLE PLAN: the field from above, the enemy to the right. A token is dragged to its place, or tapped and the ground after it. */
  function fieldBlock(/** @type {any} */ b) {
    const { x: wide, back, front, foes: beyond } = b.size, long = back + front + beyond, box = el(doc, 'section', 'th-b th-field-map'), board = el(doc, 'div', 'th-board'), pc = (/** @type {any} */ p) => [Math.max(0, Math.min(100, (p.z + back) / long * 100)), Math.max(0, Math.min(100, (p.x + wide) / (wide * 2) * 100))];
    const put = (/** @type {any} */ n, /** @type {any} */ p) => { const [l, y] = pc(p); n.style.left = `${l}%`; n.style.top = `${y}%`; return n; }, on = b.items.find((/** @type {any} */ x) => x.on);
    const enemy = el(doc, 'div', 'th-foeland'); enemy.style.left = `${(back + front) / long * 100}%`; board.append(enemy);
    for (let z = -back + 4; z < front + beyond; z += 5) { const l = el(doc, 'i', 'th-range'); l.style.left = `${(z + back) / long * 100}%`; board.append(l); }
    board.append(el(doc, 'span', 'th-side-own', b.words.own), el(doc, 'span', 'th-side-foe', b.words.foe));
    for (const f of b.foes) { const n = put(el(doc, 'span', `th-foe th-foe-${f.type}`), f); n.title = f.name; board.append(n); }
    board.append(put(el(doc, 'span', 'th-tok-me', b.words.me), b.me));
    const metres = (/** @type {any} */ e) => { const r = board.getBoundingClientRect(); return { z: Math.max(-back, Math.min(front, (e.clientX - r.left) / r.width * long - back)), x: Math.max(-wide, Math.min(wide, (e.clientY - r.top) / r.height * wide * 2 - wide)) }; };
    for (const it of b.items) {
      const n = put(button(`th-tok${it.set ? '' : ' th-unset'}${it.men ? ' th-men' : ''}${it.row === 2 ? ' th-rear' : ''}`, it.short, () => {}), it); let held = /** @type {any} */ (null);
      n.setAttribute('aria-pressed', String(!!it.on)); n.setAttribute('aria-label', it.name); n.title = it.name;
      for (const [a, z] of it.dots) { const d = el(doc, 'i', 'th-man'); d.style.left = `calc(50% + ${z * 3}px)`; d.style.top = `calc(50% + ${a * 3}px)`; n.append(d); }
      if (it.on) n.append(el(doc, 'span', 'th-tokname', it.name));
      n.addEventListener('pointerdown', (/** @type {any} */ e) => { held = { x: e.clientX, y: e.clientY, moved: false }; capturePointer(n, e.pointerId); });
      n.addEventListener('pointermove', (/** @type {any} */ e) => { if (!held || (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 7)) return; held.moved = true; put(n, metres(e)); });
      n.addEventListener('pointercancel', () => { held = null; put(n, it); });
      n.addEventListener('pointerup', (/** @type {any} */ e) => { const h = held; held = null; if (!h?.moved || done) return; const p = metres(e); n._dragged = true; press(() => { picked = it.key; b.move(it.key, p.x, p.z); }); });
      n.addEventListener('click', (/** @type {any} */ e) => { e.stopPropagation(); if (n._dragged || done) return; picked = it.on ? '' : it.key; said = ''; paint(false); });
      board.append(n);
    }
    board.addEventListener('click', (/** @type {any} */ e) => { if (!on || done || e.target?.closest?.('.th-tok')) return; const p = metres(e); press(() => b.move(on.key, p.x, p.z)); });
    box.append(board);
    return box;
  }
  /** Every tree at once, each a small figure in the sky. */
  function skyBlock(/** @type {any} */ b) {
    const box = el(doc, 'section', 'th-b th-wide th-sky');
    for (const x of b.items) {
      const n = button('th-fig', '', () => press(x.act)), svg = shape('svg', { viewBox: '0 0 100 76', 'aria-hidden': 'true' }), rows = Math.max(...x.stars.map((/** @type {any} */ s) => s.row));
      const at = (/** @type {any} */ s) => [starX(s), 70 - s.row / Math.max(1, rows) * 62 + starY(s) / 4];
      farStars(svg, x.key, 14);
      for (const s of x.stars) for (const k of s.needs) { const q = x.stars.find((/** @type {any} */ z) => z.key === k), [x1, y1] = at(q), [x2, y2] = at(s); svg.append(shape('line', { x1, y1, x2, y2, ...(s.have && q.have ? { class: 'on' } : {}) })); }
      for (const s of x.stars) { const [cx, cy] = at(s); svg.append(shape('circle', { cx, cy, r: s.have ? 2.6 : 1.5, class: s.have ? 'lit' : 'dim' })); }
      n.style.setProperty('--ink', x.ink); n.append(svg, el(doc, 'b', '', x.name), el(doc, 'span', '', x.meta)); n.setAttribute('aria-label', `${x.name}, ${x.meta}`);
      box.append(n);
    }
    return box;
  }
  function block(/** @type {any} */ b) {
    if (b.type === 'map') return mapBlock(b);
    if (b.type === 'tree') return treeBlock(b);
    if (b.type === 'sky') return skyBlock(b);
    if (b.type === 'field') return fieldBlock(b);
    if (b.type === 'atlas') return atlasBlock(b);
    if (b.type === 'strata') return strataBlock(b);
    const box = el(doc, 'section', `th-b${b.wide ? ' th-wide' : ''}${b.type === 'stick' ? ' th-stick' : ''}`);
    if (b.type === 'group' || b.type === 'stick') { box.append(...b.items.map(block)); return box; }
    if (b.h) box.append(el(doc, 'h3', 'th-h', b.h));
    if (b.type === 'text') for (const l of b.lines) box.append(el(doc, 'p', 'th-p', l));
    else if (b.type === 'stats') for (const s of b.items) {
      const row = el(doc, 'div', 'th-stat'), line = el(doc, 'div');
      line.append(el(doc, 'span', '', s.label), el(doc, 'span', '', s.text ?? `${s.value} / ${s.max}`));
      row.append(line);
      if (s.max > 0) { const bar = el(doc, 'div', 'th-bar'), i = el(doc, 'i'); i.style.width = `${Math.max(0, Math.min(100, (s.value / s.max) * 100))}%`; if (s.ink) i.style.background = s.ink; bar.append(i); row.append(bar); }
      box.append(row);
    } else if (b.type === 'gauge') {
      const row = el(doc, 'div', 'th-stat'), line = el(doc, 'div'), bar = el(doc, 'div', 'th-bar'), i = el(doc, 'i'), n = Math.max(-100, Math.min(100, b.n));
      line.append(el(doc, 'span', '', b.label), el(doc, 'span', '', `${Math.round(n)}, ${b.word}`));
      i.style.left = `${n < 0 ? 50 + n / 2 : 50}%`; i.style.width = `${Math.abs(n) / 2}%`; i.style.background = n < 0 ? TOWN_INK.enemy : TOWN_INK.ally;
      bar.append(i, el(doc, 'b')); row.append(line, bar); box.append(row);
    } else if (b.type === 'polls') for (const c of b.items) {
      const row = el(doc, 'div', 'th-stat'), line = el(doc, 'div'), bar = el(doc, 'div', 'th-bar'), i = el(doc, 'i');
      line.append(el(doc, 'span', '', c.note ? `${c.name} ${c.note}` : c.name), el(doc, 'span', '', `${c.votes}%`));
      i.style.width = `${c.votes}%`; if (c.you) i.style.background = TOWN_INK.mine;
      bar.append(i); row.append(line, bar); box.append(row);
    } else if (b.type === 'rows') {
      const list = el(doc, 'div', 'th-list');
      for (const r of b.items) {
        const live = r.key || r.act, row = live ? button(`th-row${r.long ? ' th-long' : ''}`, '', () => { if (r.key) { picked = r.key; said = ''; paint(false); } else press(r.act); }) : el(doc, 'div', 'th-row');
        if (r.stance) { const p = el(doc, 'span', 'th-pip'); p.style.background = /** @type {any} */ (TOWN_INK)[r.stance]; row.append(p); }
        row.append(el(doc, 'span', 'th-n', r.name), el(doc, 'span', 'th-m', r.meta ?? ''));
        if (r.key) row.setAttribute('aria-pressed', String(!!r.on));
        list.append(row);
      }
      box.append(list);
    } else if (b.type === 'laws') {
      const grid = el(doc, 'div', `th-laws${b.one ? ' th-one' : ''}`);
      for (const l of b.items) {
        const row = button('th-law', '', () => press(l.act));
        row.append(el(doc, 'span', '', l.label), el(doc, 'span', '', l.value));
        grid.append(row);
      }
      box.append(grid);
    } else if (b.type === 'sliders') for (const s of b.items) {
      const box_ = el(doc, 'div', 'th-slide'), line = el(doc, 'div'), out = el(doc, 'span', '', s.text), pull = /** @type {HTMLInputElement} */ (el(doc, 'input'));
      line.append(el(doc, 'span', '', s.label), out);
      pull.type = 'range'; pull.min = String(s.min); pull.max = String(s.max); pull.step = String(s.step); pull.value = String(s.value); pull.disabled = s.max <= s.min;
      pull.setAttribute('aria-label', s.label);
      pull.addEventListener('input', () => { out.textContent = s.text.endsWith('%') ? `${pull.value}%` : pull.value; });
      pull.addEventListener('change', () => { if (!done) press(() => s.set(Number(pull.value))); });
      const by = (/** @type {string} */ text, /** @type {number} */ n) => { const x = button('', text, () => press(() => s.set(Math.max(s.min, Math.min(s.max, s.value + n))))); x.setAttribute('aria-label', `${s.label} ${text}`); return x; };
      const row = el(doc, 'div', 'th-pull');
      row.append(by('\u2212', -(s.by ?? s.step)), pull, by('+', s.by ?? s.step));
      box_.append(line, row); box.append(box_);
    } else if (b.type === 'fields') for (const f of b.items) {   // the Creator's: words of the player's own, kept as they are typed
      const lab = el(doc, 'label', 'th-field'), box_ = /** @type {HTMLInputElement} */ (el(doc, 'input'));
      box_.type = 'text'; box_.maxLength = f.max; box_.value = f.value; box_.autocomplete = 'off'; box_.setAttribute('aria-label', f.label);
      box_.addEventListener('input', () => f.set(box_.value));
      for (const n of ['keydown', 'keyup']) box_.addEventListener(n, (e) => { if (/** @type {any} */ (e).key === 'Enter') box_.blur(); e.stopPropagation(); });
      lab.append(el(doc, 'span', '', f.label), box_); box.append(lab);
    } else if (b.type === 'acts') {
      const acts = el(doc, 'div', 'th-acts');
      for (const a of b.items) acts.append(button(a.kind === 'danger' ? 'th-danger' : a.kind === 'main' ? 'th-main-act' : '', a.label, () => press(a.act)));
      box.append(acts);
    }
    return box;
  }
  function paint(top = true) {
    if (!root || done) return;
    mapDispose?.(); mapDispose = null;
    const extra = extraTabs.find((/** @type {any} */ x) => x.id === tab);
    const view = extra ? { title: extra.title ?? extra.label, sub: extra.sub ?? '', picked: null, blocks: [] } : ctrl.view(tab, picked);
    const keep = top ? 0 : body?.scrollTop ?? 0, stick = top || stuck !== `${tab} ${view.picked}` ? 0 : body?.querySelector?.('.th-stick')?.scrollTop ?? 0;
    stuck = `${tab} ${view.picked}`;
    picked = view.picked ?? picked;
    const head = el(doc, 'header', 'th-head'), main = el(doc, 'div', 'th-main'), tabs = el(doc, 'nav', 'th-tabs');
    head.append(el(doc, 'h2', 'th-title', view.title), el(doc, 'span', 'th-sub', view.sub ?? ''));
    if (!inline) {
      const x = button('th-x', '\u2715', close);
      x.setAttribute('aria-label', t('dff.town.close', 'Close'));
      head.append(x);
    }
    tabs.setAttribute('role', 'tablist');
    for (const it of allTabs()) {
      const b = button('', it.label, () => { tab = it.id; onTab?.(tab); sheet = null; said = ''; paint(); });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(it.id === tab)); b.dataset.tab = it.id;
      if (it.dot) b.append(el(doc, 'span', 'th-dot'));
      tabs.append(b);
    }
    body = el(doc, 'div', 'th-body');
    if (sheet) {
      const mine = sheet;
      body.append(block({ type: 'text', wide: true, lines: mine.lines }));
      body.append(block({ type: 'acts', wide: true, items: [...mine.rows.map((/** @type {any} */ [label, act]) => ({ label, act })), { label: t('dff.town.backTo', 'Back'), act: () => {} }] }));
    } else if (extra) {
      extra.draw(body);
    } else {
      const lead = prependTab?.(tab);
      if (lead) { lead.classList?.add('th-wide'); body.append(lead); }
      for (const b of view.blocks) body.append(block(b));
    }
    main.append(tabs, body);
    const win = /** @type {HTMLElement} */ (root.querySelector('.th-win'));
    win.replaceChildren(head, main, ...(said ? [Object.assign(el(doc, 'div', 'th-say', said), { role: 'status' })] : []));
    body.scrollTop = keep;
    if (top && !sheet) /** @type {any} */ (body.querySelector?.('.th-perk[aria-pressed=true]'))?.scrollIntoView?.({ block: 'nearest' });   // a tree opens at the perk looked at, by its root
    if (stick) { const s = body.querySelector?.('.th-stick'); if (s) s.scrollTop = stick; }   // a long page on somebody stays where it was read
  }
  function mount() {
    injectEnhancedStyle(doc);
    if (!doc.getElementById(STYLE_ID)) { const s = el(doc, 'style'); s.id = STYLE_ID; s.textContent = CSS; doc.head.append(s); }
    if (inline) {
      root = el(doc, 'div', 'th-inline');
      const win = el(doc, 'section', 'th-win');
      root.append(win);
      inline.append(root);
      paint();
      return;
    }
    doc.getElementById('enhanced-townhall')?.remove();
    root = el(doc, 'div');
    root.id = 'enhanced-townhall';
    const over = el(doc, 'div', 'px-over'), win = el(doc, 'section', 'th-win px-win');
    win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); win.setAttribute('aria-label', ctrl.name ?? t('dff.town.hall', 'Town hall'));
    for (const e of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'touchstart', 'touchmove']) root.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
    over.append(win); root.append(over); doc.body.append(root);
    paint();
  }
  function close() {
    if (done) return;
    done = true;
    mapDispose?.(); mapDispose = null;
    root?.remove(); root = null;
    ctrl.closed?.();
    onClosed?.();
  }
  /** The keys and the pad: arrows walk the buttons, Enter presses. */
  function walk(/** @type {number} */ step) {
    const all = /** @type {HTMLButtonElement[]} */ ([...(root?.querySelectorAll('button:not(:disabled)') ?? [])]);
    if (!all.length) return;
    const i = all.indexOf(/** @type {any} */ (doc.activeElement));
    const n = all[i < 0 ? 0 : (i + step + all.length) % all.length];
    n.focus(); n.scrollIntoView?.({ block: 'nearest' });
  }
  return {
    isChoiceWindow: true,
    get done() { return done; },
    get open() { return root != null; },
    input(/** @type {string} */ code) {
      if (done) return;
      if (ctrl.key?.(code)) return;   // the page's own key puts it away
      if (/** @type {any} */ (doc.activeElement)?.tagName === 'INPUT' && /** @type {any} */ (doc.activeElement).type === 'text' && root?.contains(doc.activeElement) && code !== 'Escape' && code !== 'back') return;   // typing
      if (code === 'Escape' || code === 'back' || code === 'TownHall' || code === 'Creator' || code === 'Perks') { if (sheet && code !== 'TownHall' && code !== 'Creator' && code !== 'Perks') { sheet = null; paint(); } else close(); }
      else if (code === 'ArrowDown' || code === 'ArrowRight') walk(1);
      else if (code === 'ArrowUp' || code === 'ArrowLeft') walk(-1);
      else if ((code === 'Enter' || code === 'confirm') && root?.contains(doc.activeElement)) /** @type {any} */ (doc.activeElement).click?.();
    },
    click: () => true, wheel() {}, hover() {}, tick() {},
    draw() { if (!root && !done) mount(); },
    /** The politics' own voice while the window stands: a word, a question. */
    say(/** @type {string} */ text) { const now = Date.now(); said = said && now - saidAt < 300 ? `${said} ${text}` : text; saidAt = now; if (!busy) paint(false); },
    unask() { sheet = null; },
    /** The page as it is now; another row of it; another tab. */
    refresh() { if (!busy && !sheet) paint(false); },
    pick(/** @type {string|null} */ k) { picked = k; },
    go(/** @type {string} */ id, /** @type {string|null} */ k = null) { tab = id; onTab?.(tab); picked = k; sheet = null; if (root && !busy) paint(); },
    ask(/** @type {string[]} */ lines, /** @type {[string, () => void][]} */ rows) { sheet = { lines, rows }; if (!busy) paint(); },
    close, dispose: close, destroy: close,
  };
}
