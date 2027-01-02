// @ts-check
// CREATION KIT PRO — VISUAL NODE GRAPH, DIALOGUE SIMULATOR & USE INFO (Daggerfall Ultimate):
// 1. Pan/Zoom SVG Flow Canvas for `talks` and `quests`
// 2. Interactive Dialogue Simulator ("Dry Run") with mock vars/quests/gold/level
// 3. Cross-Reference Inspector ("Use Info") with 1-click jump

import { el, btn } from './kitForms.js';
import { usersOf } from '../../systems/kit/kitLaw.js';
import { KIND_WORD, GOAL_WORD } from '../../systems/kit/kitWords.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const svgEl = (/** @type {string} */ tag, /** @type {Record<string, any>} */ attrs = {}) => {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
  return n;
};

/** Format a compact badge label for an `if` or `do` clause. */
function chipText(/** @type {any} */ w) {
  if (!w?.k) return '';
  const not = w.no ? '!' : '';
  if (w.k === 'gold') return `${not}gold:${w.n ?? 0}`;
  if (w.k === 'level') return `${not}lvl:${w.n ?? 1}`;
  if (w.k === 'var' || w.k === 'set' || w.k === 'add') return `${not}${w.k}(${w.n ?? 0})`;
  if (w.k === 'say' || w.k === 'box') return `${w.k}:"${String(w.text ?? '').slice(0, 14)}"`;
  return `${not}${w.k}`;
}

/**
 * Build an interactive pan/zoom SVG node graph for a dialogue (`talks`) or quest (`quests`).
 * @param {{ kind: 'talks'|'quests', record: any, onSelectNode?: (id: string) => void }} opts
 */
export function createNodeGraph({ kind, record, onSelectNode }) {
  const wrap = el('div', { style: 'position:relative;border:1px solid rgba(206,166,86,.45);border-radius:6px;background:#111419;height:360px;overflow:hidden;margin:8px 0 12px;user-select:none;touch-action:none;' });
  const bar = el('div', { style: 'position:absolute;top:6px;right:6px;z-index:2;display:flex;gap:4px;' });
  const svg = svgEl('svg', { width: '100%', height: '100%', style: 'display:block;cursor:grab;' });
  const g = svgEl('g');
  svg.appendChild(g);

  let panX = 24, panY = 24, scale = 1, drag = null;
  const applyTransform = () => g.setAttribute('transform', `translate(${panX.toFixed(1)},${panY.toFixed(1)}) scale(${scale.toFixed(3)})`);

  bar.append(
    btn('+', () => { scale = Math.min(2, scale * 1.2); applyTransform(); }),
    btn('\u2212', () => { scale = Math.max(0.4, scale / 1.2); applyTransform(); }),
    btn('Reset', () => { panX = 24; panY = 24; scale = 1; applyTransform(); }),
  );

  // Build nodes + edges layout
  const nodes = /** @type {Array<{ id: string, title: string, body: string, ifs: string[], dos: string[], x: number, y: number, color: string }>} */ ([]);
  const edges = /** @type {Array<{ from: string, to: string, label: string }>} */ ([]);

  if (kind === 'talks') {
    const list = record.nodes ?? [];
    list.forEach((/** @type {any} */ n, /** @type {number} */ i) => {
      const col = i % 3, row = Math.floor(i / 3);
      nodes.push({
        id: n.id,
        title: `Line ${i + 1}`,
        body: String(n.say || '(empty)').slice(0, 56),
        ifs: (n.if ?? []).map(chipText).filter(Boolean),
        dos: (n.do ?? []).map(chipText).filter(Boolean),
        x: col * 245,
        y: row * 145,
        color: i === 0 ? '#e0b03a' : '#5c86b0',
      });
      for (const opt of n.opts ?? []) {
        if (opt.to) edges.push({ from: n.id, to: opt.to, label: String(opt.say || '->').slice(0, 22) });
      }
    });
  } else {
    const list = record.stages ?? [];
    list.forEach((/** @type {any} */ s, /** @type {number} */ i) => {
      const col = i % 3, row = Math.floor(i / 3);
      nodes.push({
        id: s.id,
        title: `Stage ${i + 1}: ${GOAL_WORD[s.goal?.k]?.() ?? s.goal?.k ?? ''}`,
        body: String(s.log || '(no journal line)').slice(0, 56),
        ifs: [],
        dos: (s.do ?? []).map(chipText).filter(Boolean),
        x: col * 245,
        y: row * 145,
        color: '#6bb86e',
      });
      const nextId = s.to || list[i + 1]?.id || '';
      if (nextId) edges.push({ from: s.id, to: nextId, label: s.to ? 'jump' : 'next' });
    });
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const defs = svgEl('defs');
  const marker = svgEl('marker', { id: 'k-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
  marker.appendChild(svgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: '#e0b03a' }));
  defs.appendChild(marker);
  g.appendChild(defs);

  // Draw edges
  for (const e of edges) {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    const x1 = a.x + 210, y1 = a.y + 44, x2 = b.x, y2 = b.y + 44;
    const cx = (x1 + x2) / 2;
    g.appendChild(svgEl('path', {
      d: `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`,
      fill: 'none', stroke: '#e0b03a', 'stroke-width': 2, 'marker-end': 'url(#k-arrow)', opacity: 0.8,
    }));
    if (e.label) {
      const txt = svgEl('text', { x: cx, y: (y1 + y2) / 2 - 5, fill: '#f3dfad', 'font-size': 10, 'text-anchor': 'middle', 'font-family': 'sans-serif' });
      txt.textContent = e.label;
      g.appendChild(txt);
    }
  }

  // Draw nodes
  for (const n of nodes) {
    const ng = svgEl('g', { transform: `translate(${n.x},${n.y})`, style: 'cursor:pointer;' });
    ng.appendChild(svgEl('rect', { width: 210, height: 102, rx: 6, fill: '#1d2229', stroke: n.color, 'stroke-width': 2 }));
    ng.appendChild(svgEl('rect', { width: 210, height: 22, rx: 5, fill: n.color, opacity: 0.22 }));
    const title = svgEl('text', { x: 8, y: 15, fill: '#fff1cf', 'font-size': 11, 'font-weight': 700, 'font-family': 'sans-serif' });
    title.textContent = n.title.slice(0, 28);
    const body = svgEl('text', { x: 8, y: 40, fill: '#d8cfae', 'font-size': 10.5, 'font-family': 'sans-serif' });
    body.textContent = n.body.slice(0, 31);
    const body2 = svgEl('text', { x: 8, y: 54, fill: '#b8ae92', 'font-size': 10, 'font-family': 'sans-serif' });
    body2.textContent = n.body.slice(31, 62);
    ng.append(title, body, body2);

    const chips = [...n.ifs.map((c) => `if:${c}`), ...n.dos.map((c) => `do:${c}`)].slice(0, 2);
    chips.forEach((c, ci) => {
      const chip = svgEl('text', { x: 8 + ci * 100, y: 88, fill: c.startsWith('if:') ? '#8ecae6' : '#a8e6a3', 'font-size': 9.5, 'font-family': 'monospace' });
      chip.textContent = c.slice(0, 15);
      ng.appendChild(chip);
    });
    if (onSelectNode) ng.addEventListener('click', () => onSelectNode(n.id));
    g.appendChild(ng);
  }

  svg.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, px: panX, py: panY };
    svg.style.cursor = 'grabbing';
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    panX = drag.px + (e.clientX - drag.x);
    panY = drag.py + (e.clientY - drag.y);
    applyTransform();
  });
  const endDrag = () => { drag = null; svg.style.cursor = 'grab'; };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointerleave', endDrag);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    scale = Math.max(0.4, Math.min(2, scale * (e.deltaY < 0 ? 1.1 : 0.9)));
    applyTransform();
  }, { passive: false });

  applyTransform();
  wrap.append(bar, svg);
  return wrap;
}

/**
 * Evaluate a single Creation Kit `if` condition against mock simulator state.
 * @param {any} c
 * @param {{ level: number, gold: number, night: boolean, vars: Record<string, number>, quests: Record<string, string> }} st
 */
export function evalSimAsk(c, st) {
  let ok = true;
  if (c.k === 'level') ok = st.level >= (c.n ?? 1);
  else if (c.k === 'gold') ok = st.gold >= (c.n ?? 0);
  else if (c.k === 'night') ok = !!st.night;
  else if (c.k === 'on') ok = st.quests[c.quest] === 'on';
  else if (c.k === 'done') ok = st.quests[c.quest] === 'done';
  else if (c.k === 'fresh') ok = !st.quests[c.quest] || st.quests[c.quest] === 'fresh';
  else if (c.k === 'var') {
    const v = st.vars[c.v] ?? 0, n = c.n ?? 0;
    ok = c.op === 'least' ? v >= n : c.op === 'most' ? v <= n : c.op === 'not' ? v !== n : v === n;
  }
  return c.no ? !ok : ok;
}

/**
 * Open an interactive Dialogue Simulator ("Dry Run") inside the Creation Kit sheet.
 * @param {{ mod: any, talk: any, sheet: (title: string, body: any[], acts: any[]) => void, close: () => void }} o
 */
export function openDialogueSimulator({ mod, talk, sheet, close }) {
  const st = {
    level: 5,
    gold: 250,
    night: false,
    vars: Object.fromEntries((mod.vars ?? []).map((/** @type {any} */ v) => [v.id, v.n ?? 0])),
    quests: Object.fromEntries((mod.quests ?? []).map((/** @type {any} */ q) => [q.id, 'fresh'])),
  };
  const log = /** @type {string[]} */ ([]);
  let cur = /** @type {any} */ (null);

  const pickOpening = () => {
    const led = new Set((talk.nodes ?? []).flatMap((/** @type {any} */ n) => (n.opts ?? []).map((/** @type {any} */ a) => a.to)));
    const roots = (talk.nodes ?? []).filter((/** @type {any} */ n, /** @type {number} */ i) => !i || !led.has(n.id));
    return roots.find((/** @type {any} */ n) => (n.if ?? []).every((/** @type {any} */ c) => evalSimAsk(c, st))) ?? talk.nodes?.[0] ?? null;
  };

  const applyDos = (/** @type {any[]} */ list) => {
    for (const d of list ?? []) {
      log.push(`DO ${chipText(d)}`);
      if (d.k === 'gold') st.gold = Math.max(0, st.gold + (d.n ?? 0));
      else if (d.k === 'start' && d.quest) st.quests[d.quest] = 'on';
      else if (d.k === 'finish' && d.quest) st.quests[d.quest] = 'done';
      else if (d.k === 'set' && d.v) st.vars[d.v] = d.n ?? 0;
      else if (d.k === 'add' && d.v) st.vars[d.v] = (st.vars[d.v] ?? 0) + (d.n ?? 0);
    }
  };

  cur = pickOpening();
  if (cur) applyDos(cur.do);

  function render() {
    const controls = el('div', { class: 'k-two', style: 'margin-bottom:8px;font-size:12px;' },
      btn(`Lvl ${st.level} (+5)`, () => { st.level += 5; render(); }),
      btn(`Gold ${st.gold} (+100)`, () => { st.gold += 100; render(); }),
      btn(st.night ? 'Night: ON' : 'Night: OFF', () => { st.night = !st.night; render(); }),
      btn('Restart', () => { log.length = 0; cur = pickOpening(); if (cur) applyDos(cur.do); render(); }, 'main'),
    );
    const questToggles = (mod.quests ?? []).length
      ? el('div', { class: 'k-two', style: 'margin-bottom:8px;' }, ...(mod.quests ?? []).slice(0, 4).map((/** @type {any} */ q) => {
        const s = st.quests[q.id] ?? 'fresh';
        const next = s === 'fresh' ? 'on' : s === 'on' ? 'done' : 'fresh';
        return btn(`${q.name}: ${s}`, () => { st.quests[q.id] = next; cur = pickOpening(); render(); });
      }))
      : null;

    const npcBox = el('div', { class: 'k-card' },
      el('b', { textContent: cur ? (cur.say || '(empty line)') : '(Dialogue ended)' }),
      ...(cur ? (cur.opts ?? []).filter((/** @type {any} */ a) => (a.if ?? []).every((/** @type {any} */ c) => evalSimAsk(c, st))).map((/** @type {any} */ a) => btn(`> ${a.say || '(continue)'}`, () => {
        applyDos(a.do);
        cur = a.to ? (talk.nodes ?? []).find((/** @type {any} */ n) => n.id === a.to) ?? null : null;
        if (cur) applyDos(cur.do);
        render();
      })) : []),
    );
    const trace = log.length ? el('p', { class: 'k-body', style: 'font-family:monospace;font-size:11.5px;opacity:.85;', textContent: log.slice(-6).join(' | ') }) : null;
    sheet(`Preview Talk: ${talk.name}`, [controls, questToggles, npcBox, trace].filter(Boolean), [btn('Close', close)]);
  }
  render();
}

/**
 * Open the Cross-Reference Inspector ("Use Info") for any Creation Kit record.
 * @param {{ mod: any, record: any, open: (kind: string, id: string) => void, sheet: (title: string, body: any[], acts: any[]) => void, close: () => void }} o
 */
export function openUseInfo({ mod, record, open, sheet, close }) {
  const refs = usersOf(mod, record.id);
  const body = refs.length
    ? refs.map((r) => el('div', { class: 'k-two', style: 'margin:4px 0;' },
      el('span', { textContent: `${KIND_WORD[r.kind]?.() ?? r.kind}: ${r.name || r.id}` }),
      btn('Jump', () => { close(); open(r.kind, r.id); }, 'main'),
    ))
    : [el('p', { class: 'k-body', textContent: 'Nothing in this mod references this record yet.' })];
  sheet(`Use Info: ${record.name || record.id}`, body, [btn('Close', close)]);
}
