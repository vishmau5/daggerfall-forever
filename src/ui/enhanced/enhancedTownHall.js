// @ts-check
// TOWN POLITICS, THE WINDOW (Daggerfall Ultimate): the town hall. Tabs over the settlement the player stands in, its vote, the
// neighbours, the player's own soldiers and the news. systems/politics/townPolitics.js says WHAT there is (`ctrl.view`: a list of
// blocks) and does what is pressed; this only draws it, so no rule of the game lives here. A question an answer leads to (whom to
// send, how many) stands in the same window as a sheet, with Back.
import { t } from '../../systems/textManager.js';
import { injectEnhancedStyle } from './enhancedStyle.js';
import { PIXEL_STACK } from '../pixelifyFive.js';
import { createRealmMap } from '../realmMap.js';

export const TOWN_INK = Object.freeze({ mine: '#e0b03a', ally: '#46b85c', neutral: '#93a3b3', hostile: '#f0862a', enemy: '#e24040', wild: '#8a5a34' });
const STYLE_ID = 'enhanced-townhall-style';
const CSS = `
#enhanced-townhall { position: fixed; inset: 0; z-index: 38; font-family: ${PIXEL_STACK}; color: #d8cfae; -webkit-font-smoothing: none; }
#enhanced-townhall .px-over { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(5,6,8,0.55);
  padding: 8px max(12px, env(safe-area-inset-right, 0px)) 8px max(12px, env(safe-area-inset-left, 0px)); box-sizing: border-box; }
#enhanced-townhall .th-win.px-win { width: min(940px, 100%); height: min(600px, 100%); max-width: none; max-height: none; min-width: 0; margin: 0; padding: 0;
  display: flex; flex-direction: column; box-sizing: border-box; overflow: hidden; }
.th-head { display: flex; align-items: center; gap: 12px; padding: 8px 8px 6px 18px; border-bottom: 2px solid rgba(125,116,96,.55); flex: none; }
.th-title { margin: 0; font-size: 21px; font-weight: 600; color: rgb(243,239,44); text-shadow: 2px 2px 0 rgb(93,77,12); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th-sub { flex: 1; min-width: 0; font-size: 14px; opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th-main { flex: 1; min-height: 0; display: flex; }
.th-tabs { flex: none; width: 132px; display: flex; flex-direction: column; gap: 4px; padding: 8px; overflow-y: auto; border-right: 2px solid rgba(125,116,96,.55); background: rgba(8,9,11,.35); }
#enhanced-townhall button { font: inherit; color: #d8cfae; cursor: pointer; border: 2px solid rgba(125,116,96,.55); background: rgba(38,42,48,.85); min-height: 44px; padding: 4px 12px;
  font-size: 15px; line-height: 1.2; text-shadow: 2px 2px 0 rgba(0,0,0,.85); box-sizing: border-box; touch-action: manipulation; border-radius: 0; }
#enhanced-townhall button:focus-visible, #enhanced-townhall button:hover { border-color: #e0b03a; outline: none; }
#enhanced-townhall button:active { background: rgba(80,70,40,.9); }
#enhanced-townhall button:disabled { opacity: .45; cursor: default; }
#enhanced-townhall .th-tabs button { text-align: left; position: relative; flex: none; }
#enhanced-townhall .th-tabs button[aria-selected=true] { color: rgb(243,239,44); border-color: #e0b03a; background: rgba(70,58,26,.8); }
.th-dot { position: absolute; right: 8px; top: 50%; margin-top: -4px; width: 8px; height: 8px; background: #e24040; }
#enhanced-townhall .th-x { width: 48px; min-width: 48px; padding: 0; flex: none; text-align: center; justify-content: center; }
.th-body { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 16px 16px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; align-content: start; }
.th-b { min-width: 0; } .th-b > .th-b + .th-b { margin-top: 8px; } .th-stick { position: sticky; top: 0; align-self: start; max-height: calc(100dvh - 104px); overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; } .th-wide { grid-column: 1 / -1; }
.th-h { margin: 0 0 6px; font-size: 14px; letter-spacing: .04em; color: rgb(219,130,40); text-shadow: 2px 2px 0 rgba(0,0,0,.85); }
.th-p { margin: 0 0 4px; font-size: 15px; line-height: 1.4; overflow-wrap: anywhere; text-shadow: 1px 1px 0 rgba(0,0,0,.85); }
.th-stat { margin: 0 0 8px; } .th-stat > div { display: flex; justify-content: space-between; gap: 8px; font-size: 15px; margin-bottom: 3px; }
.th-bar { height: 10px; background: rgba(0,0,0,.55); border: 1px solid rgba(125,116,96,.7); position: relative; overflow: hidden; }
.th-bar > i { position: absolute; top: 0; bottom: 0; left: 0; background: #8c9a5c; } .th-bar > b { position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: rgba(216,207,174,.7); }
.th-acts { display: flex; flex-wrap: wrap; gap: 8px; } #enhanced-townhall .th-acts button { flex: 1 1 auto; max-width: 100%; }
#enhanced-townhall button.th-danger { border-color: rgba(200,70,60,.8); color: #f0a79a; } #enhanced-townhall button.th-main-act { border-color: #e0b03a; color: rgb(243,239,44); }
.th-list { display: flex; flex-direction: column; gap: 5px; }
#enhanced-townhall .th-row { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; }
#enhanced-townhall .th-row[aria-pressed=true] { border-color: #e0b03a; background: rgba(70,58,26,.8); }
#enhanced-townhall .th-long .th-n { white-space: normal; font-size: 13.5px; line-height: 1.25; } #enhanced-townhall .th-long .th-m { flex: 0 1 26%; }
div.th-row { min-height: 34px; padding: 4px 10px; box-sizing: border-box; background: rgba(8,9,11,.35); border: 1px solid rgba(125,116,96,.35); font-size: 15px; }
.th-pip { flex: none; width: 12px; height: 12px; border-radius: 50%; } .th-n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.th-n { flex: 1 0 45%; } .th-m { flex: 0 1 auto; min-width: 0; font-size: 13px; line-height: 1.15; text-align: right; opacity: .85; }
.th-laws { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; } #enhanced-townhall .th-law { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; text-align: left; } .th-law > span:last-child { color: rgb(243,239,44); }
.th-say { flex: none; padding: 8px 18px; font-size: 15px; line-height: 1.35; border-top: 2px solid rgba(224,176,58,.6); background: rgba(52,43,18,.92); color: rgb(243,239,44); max-height: 25%; overflow-y: auto; }
.th-body:has(> .th-map) { overflow: hidden; grid-template-rows: minmax(0, 1fr); padding: 8px 10px; }
.th-map { grid-column: 1 / -1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(170px, 32%); gap: 10px; }
.th-mapl { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 6px; } .th-canvas { flex: 1; min-height: 0; border: 2px solid rgba(125,116,96,.7); overflow: hidden; }
.th-mapbar { display: flex; gap: 5px; flex: none; } #enhanced-townhall .th-mapbar button { min-height: 40px; padding: 2px 9px; font-size: 13.5px; } #enhanced-townhall .th-mapbar button[aria-pressed=true] { border-color: #e0b03a; color: rgb(243,239,44); }
.th-mapbar > i { flex: 1; } .th-side { min-width: 0; min-height: 0; overflow-y: auto; } .th-side > .th-b + .th-b { margin-top: 8px; }
.th-slide { margin-bottom: 8px; } .th-slide > div:first-child { display: flex; justify-content: space-between; gap: 8px; font-size: 14.5px; margin-bottom: 3px; } .th-slide > div:first-child > span:last-child { color: rgb(243,239,44); }
.th-pull { display: flex; align-items: center; gap: 8px; } #enhanced-townhall .th-pull button { flex: none; width: 48px; padding: 0; text-align: center; font-size: 19px; } .th-pull input { flex: 1; min-width: 0; height: 44px; margin: 0; accent-color: #e0b03a; touch-action: pan-y; }
.th-laws.th-one { grid-template-columns: minmax(0, 1fr); } .th-field { display: block; margin-bottom: 8px; font-size: 14.5px; } .th-field > span { display: block; margin-bottom: 3px; } .th-field input { width: 100%; height: 44px; box-sizing: border-box; padding: 4px 10px; font: inherit; font-size: 16px; color: #f1ead0; background: rgba(0,0,0,.5); border: 2px solid rgba(125,116,96,.55); border-radius: 0; user-select: text; -webkit-user-select: text; } .th-field input:focus { outline: none; border-color: #e0b03a; }
.th-tree { position: relative; min-width: 0; } .th-tree svg { position: absolute; inset: 0; width: 100%; height: 100%; } .th-tree line { stroke: rgba(125,116,96,.55); stroke-width: 2; } .th-tree line.way { stroke: #a98f4a; } .th-tree line.on { stroke: #e0b03a; stroke-width: 3; }
.th-body:has(> .th-tree) { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
#enhanced-townhall .th-perk { position: absolute; transform: translateX(-50%); width: 32%; min-height: 66px; padding: 0 1px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; background: none; border: 0; font-size: 12.5px; line-height: 1.1; text-align: center; }
.th-star { width: 34px; height: 34px; line-height: 31px; font-size: 21px; border-radius: 50%; border: 2px solid rgba(125,116,96,.7); background: #1b1f25; box-sizing: border-box; color: #8d8672; } .th-pr:empty { display: none; } .th-pn { margin-top: 2px; background: rgba(27,31,37,.85); }
.th-pr { position: absolute; left: calc(50% + 14px); top: -3px; min-width: 14px; padding: 0 3px; font-size: 11.5px; background: #1b1f25; border: 1px solid rgba(125,116,96,.7); }
.th-pk-open .th-star { color: #fff3c0; border-color: #fff3c0; } .th-pk-on .th-star { color: #ffd23a; border-color: #e0b03a; background: #46391a; } .th-pk-skill, .th-pk-path { opacity: .72; }
#enhanced-townhall .th-perk[aria-pressed=true] .th-star { box-shadow: 0 0 0 3px rgba(243,239,44,.85); } #enhanced-townhall .th-perk[aria-pressed=true] .th-pn { color: rgb(243,239,44); } #enhanced-townhall .th-perk:focus-visible .th-star { outline: 2px solid #fff; }
.th-legend { display: flex; flex-wrap: wrap; gap: 2px 10px; flex: none; font-size: 12.5px; } .th-legend span::before { content: ''; display: inline-block; width: 10px; height: 10px; margin-right: 4px; background: var(--ink); border: 1px solid rgba(0,0,0,.6); }
@media (orientation: landscape) and (max-height: 560px) { #enhanced-townhall .th-tabs { gap: 3px; padding: 5px 7px; } #enhanced-townhall .th-tabs button { min-height: 38px; padding: 2px 10px; font-size: 14px; } }
@media (orientation: portrait) { .th-map { grid-template-columns: minmax(0, 1fr); grid-template-rows: 3fr 2fr; } }
@media (max-width: 640px) { .th-laws { grid-template-columns: minmax(0, 1fr); } .th-body { grid-template-columns: minmax(0, 1fr); } .th-stick { order: -1; position: static; max-height: none; overflow: visible; } .th-body:has(> .th-tree) { grid-template-columns: minmax(0, 1fr); } .th-tabs { width: 104px; } #enhanced-townhall .th-tabs button { padding: 4px 8px; font-size: 14px; } }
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
 * @param {{ doc?: Document, onClosed?: () => void }} [opts]
 */
export function createTownHallWindow(ctrl, { doc = globalThis.document, onClosed } = {}) {
  let root = /** @type {HTMLElement|null} */ (null), body = /** @type {any} */ (null), done = false, tab = ctrl.tab ?? ctrl.tabs()[0]?.id ?? '';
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
  /** A tree of perks, its root at the foot: a star for each, the ways between them. */
  function treeBlock(/** @type {any} */ b) {
    const rows = Math.max(...b.items.map((/** @type {any} */ x) => x.row)) + 1, box = el(doc, 'section', 'th-b th-tree'), NS = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(NS, 'svg');
    const x = (/** @type {any} */ p) => (p.col + 0.5) / 3 * 100, y = (/** @type {any} */ p) => (rows - 1 - p.row) * 74 + 22;
    box.style.height = `${rows * 74 + 6}px`; svg.setAttribute('aria-hidden', 'true');
    for (const p of b.items) for (const k of p.needs) {
      const q = b.items.find((/** @type {any} */ z) => z.key === k), l = doc.createElementNS(NS, 'line');
      for (const [n, v] of /** @type {[string, string][]} */ ([['x1', `${x(q)}%`], ['y1', `${y(q)}`], ['x2', `${x(p)}%`], ['y2', `${y(p)}`]])) l.setAttribute(n, v);
      if (q.have) l.setAttribute('class', p.have ? 'on' : 'way');
      svg.append(l);
    }
    box.append(svg);
    for (const p of b.items) {
      const n = button(`th-perk th-pk-${p.have ? 'on' : p.state}`, '', () => { picked = p.key; said = ''; paint(false); });
      n.style.left = `${x(p)}%`; n.style.top = `${y(p) - 20}px`; n.setAttribute('aria-pressed', String(!!p.on));
      n.setAttribute('aria-label', `${p.name}, ${p.have}/${p.ranks}`);
      n.append(el(doc, 'span', 'th-star', p.have ? '\u2605' : '\u2606'), el(doc, 'span', 'th-pn', p.name), el(doc, 'span', 'th-pr', p.state === 'skill' ? String(p.asks) : p.ranks > 1 ? `${p.have}/${p.ranks}` : ''));
      box.append(n);
    }
    return box;
  }
  function block(/** @type {any} */ b) {
    if (b.type === 'map') return mapBlock(b);
    if (b.type === 'tree') return treeBlock(b);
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
    const view = ctrl.view(tab, picked), keep = top ? 0 : body?.scrollTop ?? 0, stick = top || stuck !== `${tab} ${view.picked}` ? 0 : body?.querySelector?.('.th-stick')?.scrollTop ?? 0;
    stuck = `${tab} ${view.picked}`;
    picked = view.picked ?? picked;
    const head = el(doc, 'header', 'th-head'), main = el(doc, 'div', 'th-main'), tabs = el(doc, 'nav', 'th-tabs');
    head.append(el(doc, 'h2', 'th-title', view.title), el(doc, 'span', 'th-sub', view.sub ?? ''));
    const x = button('th-x', '\u2715', close);
    x.setAttribute('aria-label', t('dff.town.close', 'Close'));
    head.append(x);
    tabs.setAttribute('role', 'tablist');
    for (const it of ctrl.tabs()) {
      const b = button('', it.label, () => { tab = it.id; sheet = null; said = ''; paint(); });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(it.id === tab)); b.dataset.tab = it.id;
      if (it.dot) b.append(el(doc, 'span', 'th-dot'));
      tabs.append(b);
    }
    body = el(doc, 'div', 'th-body');
    if (sheet) {
      const mine = sheet;
      body.append(block({ type: 'text', wide: true, lines: mine.lines }));
      body.append(block({ type: 'acts', wide: true, items: [...mine.rows.map((/** @type {any} */ [label, act]) => ({ label, act })), { label: t('dff.town.backTo', 'Back'), act: () => {} }] }));
    } else for (const b of view.blocks) body.append(block(b));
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
    go(/** @type {string} */ id, /** @type {string|null} */ k = null) { tab = id; picked = k; sheet = null; if (root && !busy) paint(); },
    ask(/** @type {string[]} */ lines, /** @type {[string, () => void][]} */ rows) { sheet = { lines, rows }; if (!busy) paint(); },
    close, dispose: close, destroy: close,
  };
}
