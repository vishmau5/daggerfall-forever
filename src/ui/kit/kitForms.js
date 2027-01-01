// @ts-check
// THE CREATION KIT, THE FORMS (Daggerfall Ultimate): the page's small parts - a field, a choice out of a list, a row of questions or of
// acts - each bound to one value of a mod. `F.changed()` says a value moved; `F.draw()` that the page's shape did.
import { ASKS, DOES, OPS, newId, newThing, find, KINDS, cleanAsk, cleanDo } from '../../systems/kit/kitLaw.js';
import { ASK_WORD, DO_WORD, OP_WORD, ONE_WORD } from '../../systems/kit/kitWords.js';
import { t } from '../../systems/textManager.js';

export const el = (/** @type {string} */ tag, /** @type {any} */ at = {}, /** @type {any[]} */ ...kids) => {
  const e = /** @type {any} */ (document.createElement(tag));
  for (const [k, v] of Object.entries(at)) { if (v == null || v === false) continue; if (k === 'on') for (const [n, f] of Object.entries(/** @type {any} */ (v))) e.addEventListener(n, f); else if (k === 'class') e.className = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c);
  return e;
};
export const btn = (/** @type {string} */ text, /** @type {() => void} */ fn, kind = '', /** @type {any} */ at = {}) => el('button', { type: 'button', class: `k-b ${kind}`, textContent: text, on: { click: fn }, ...at });

/** `o`: { root, mod(), changed(), draw(), open(kind, id), foes(), places() }. @param {any} o */
export function createForms(o) {
  // ---- the sheet: one question over the page
  let sheetUp = /** @type {any} */ (null);
  const shut = () => { sheetUp?.remove(); sheetUp = null; };
  function sheet(/** @type {string} */ title, /** @type {any[]} */ kids, /** @type {any[]} */ acts = []) {
    shut();
    sheetUp = el('div', { class: 'k-veil', on: { pointerdown: (/** @type {any} */ e) => { if (e.target === sheetUp) shut(); } } }, el('div', { class: 'k-sheet', role: 'dialog', 'aria-label': title }, el('header', {}, el('b', { textContent: title }), btn(t('dff.kit.close', 'Close'), shut)), kids, acts.length ? el('div', { class: 'k-acts' }, acts) : null));
    o.root.append(sheetUp);
    return sheetUp;
  }
  /** Choose one of `rows` [{ name, note, pick }]; a long list has a search. */
  function choose(/** @type {string} */ title, /** @type {any[]} */ rows, /** @type {any[]} */ acts = []) {
    const list = el('div', { class: 'k-list' });
    const draw = (q = '') => { const w = q.trim().toLowerCase(), hit = w ? rows.filter((r) => `${r.name} ${r.note ?? ''}`.toLowerCase().includes(w)) : rows; list.replaceChildren(...hit.slice(0, 250).map((r) => el('button', { type: 'button', class: `k-row ${r.on ? 'on' : ''}`, on: { click: () => { shut(); r.pick(); } } }, el('span', { textContent: r.name }), r.note ? el('i', { textContent: r.note }) : null)), ...(hit.length > 250 ? [el('p', { textContent: t('dff.kit.more', '{n} more. Type to narrow the list.', { n: hit.length - 250 }) })] : []), ...(hit.length ? [] : [el('p', { class: 'k-body', textContent: t('dff.kit.noneHere', 'Nothing here.') })])); };
    const find1 = rows.length > 12 ? el('input', { class: 'k-find', type: 'search', placeholder: t('dff.kit.search', 'Search'), 'aria-label': t('dff.kit.search', 'Search'), on: { input: (/** @type {any} */ e) => draw(e.target.value) } }) : null;
    draw(); sheet(title, [find1, list], acts);
  }

  // ---- fields
  const row = (/** @type {string} */ label, /** @type {any} */ ...kids) => el('div', { class: 'k-f' }, el('label', { textContent: label }), kids.length > 1 ? el('div', { class: 'k-two' }, kids) : kids);
  const text = (/** @type {any} */ at, /** @type {string} */ k, max = 60, ph = '') => el('input', { type: 'text', value: at[k] ?? '', maxLength: max, placeholder: ph, 'aria-label': ph || k, on: { input: (/** @type {any} */ e) => { at[k] = e.target.value; o.changed(); } } });
  const area = (/** @type {any} */ at, /** @type {string} */ k, max = 600, ph = '') => el('textarea', { value: at[k] ?? '', maxLength: max, placeholder: ph, 'aria-label': ph || k, on: { input: (/** @type {any} */ e) => { at[k] = e.target.value; o.changed(); } } });
  const num = (/** @type {any} */ at, /** @type {string|number} */ k, lo = 0, hi = 9999, step = 1, label = '') => el('input', { type: 'number', value: String(at[k] ?? 0), min: lo, max: hi, step, 'aria-label': label || String(k), on: { change: (/** @type {any} */ e) => { const v = Number(e.target.value); at[k] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : at[k]; e.target.value = String(at[k]); o.changed(true); } } });
  const tick = (/** @type {any} */ at, /** @type {string} */ k, /** @type {string} */ label) => el('label', { class: 'k-two', style: 'margin:6px 0;flex-wrap:nowrap' }, el('input', { type: 'checkbox', checked: !!at[k], style: 'flex:none', on: { change: (/** @type {any} */ e) => { at[k] = e.target.checked ? 1 : 0; o.changed(); } } }), el('span', { textContent: label }));
  /** A choice: `opts` [{ v, name, note }]. */
  const pick = (/** @type {string} */ title, /** @type {any} */ now, /** @type {() => any[]} */ opts, /** @type {(v: any) => void} */ set, /** @type {any[]} */ acts = []) => { const all = opts(), is = all.find((x) => x.v === now); return el('button', { type: 'button', class: `k-b k-pick ${is ? '' : 'none'}`, textContent: is?.name ?? t('dff.kit.choose', 'Choose...'), 'aria-label': `${title}: ${is?.name ?? t('dff.kit.choose', 'Choose...')}`, on: { click: () => choose(title, opts().map((x) => ({ ...x, on: x.v === now, pick: () => { set(x.v); o.changed(); o.draw(); } })), acts) } }); };
  /** One of the mod's own things of a kind, or a new one made on the spot. */
  const thing = (/** @type {any} */ at, /** @type {string} */ k, /** @type {string} */ kind, none = false) => pick(ONE_WORD[kind](), at[k], () => [...(none ? [{ v: '', name: t('dff.kit.none', 'None') }] : []), ...o.mod()[kind].map((/** @type {any} */ x) => ({ v: x.id, name: x.name || '-' }))], (v) => { at[k] = v; },
    [btn(t('dff.kit.newOf', 'New {what}', { what: ONE_WORD[kind]() }), () => { shut(); const x = o.add(kind); if (x) { at[k] = x.id; o.changed(); o.open(kind, x.id); } }, 'main')]);
  /** Where: every town, a place of the map, or a dungeon of the mod. */
  function place(/** @type {any} */ at, /** @type {string} */ k, dungeons = true) {
    const p = at[k] ??= { k: 'any' }, name = p.k === 'any' ? t('dff.kit.anyTown', 'Every town') : p.k === 'dun' ? find(o.mod(), 'dungeons', p.d)?.name ?? '?' : `${p.name || `${p.p}`}${p.n ? t('dff.kit.exact', ' (exact spot)') : ''}`;
    const set = (/** @type {any} */ v) => { at[k] = v; o.changed(); o.draw(); };
    return el('button', { type: 'button', class: 'k-b k-pick', textContent: name, 'aria-label': `${t('dff.kit.where', 'Where')}: ${name}`, on: { click: () => choose(t('dff.kit.where', 'Where'), [{ name: t('dff.kit.anyTown', 'Every town'), pick: () => set({ k: 'any' }) }, ...(dungeons ? o.mod().dungeons.map((/** @type {any} */ d) => ({ name: d.name, note: ONE_WORD.dungeons(), pick: () => set({ k: 'dun', d: d.id }) })) : []), ...o.places().map((/** @type {any} */ x) => ({ name: x.name, note: x.region, pick: () => set({ k: 'map', p: [...x.p], name: x.name }) }))]) } });
  }
  const foe = (/** @type {any} */ at, /** @type {string} */ k) => { const f = at[k] ??= { b: 0 }; return pick(t('dff.kit.enemy', 'Enemy'), f.c ? `c${f.c}` : `b${f.b}`, () => [...o.mod().creatures.map((/** @type {any} */ c) => ({ v: `c${c.id}`, name: c.name, note: t('dff.kit.yours', 'yours') })), ...o.foes().map((/** @type {any} */ x) => ({ v: `b${x.b}`, name: x.name }))], (v) => { at[k] = v[0] === 'c' ? { c: v.slice(1) } : { b: Number(v.slice(1)) }; }); };
  const stage = (/** @type {any} */ at) => pick(t('dff.kit.step', 'Step'), at.stage, () => (find(o.mod(), 'quests', at.quest)?.stages ?? []).map((/** @type {any} */ s, /** @type {number} */ i) => ({ v: s.id, name: `${i + 1}. ${s.log || GOAL(s)}` })), (v) => { at.stage = v; });
  const GOAL = (/** @type {any} */ s) => o.goalWord(s.goal);

  /** The field of one word, by its kind. */
  function part(/** @type {any} */ w, /** @type {string} */ f, /** @type {string} */ kind) {
    if (KINDS.includes(/** @type {any} */ (kind))) return thing(w, f, kind);
    if (kind === 'num') return num(w, f, -100000, 100000);
    if (kind === 'text') return area(w, f, 600, t('dff.kit.words', 'What it says'));
    if (kind === 'foe') return foe(w, f);
    if (kind === 'place') return place(w, f);
    if (kind === 'stage') return stage(w);
    if (kind === 'op') return pick(t('dff.kit.compare', 'Compare'), w.op, () => OPS.map((v) => ({ v, name: OP_WORD[v]() })), (v) => { w.op = v; });
    if (kind === 'sex') return pick(t('dff.make.sex', 'Man or woman'), w.g, () => [{ v: 0, name: t('dff.make.man', 'Man') }, { v: 1, name: t('dff.make.woman', 'Woman') }], (v) => { w.g = v; });
    return null;
  }
  /** A list of questions (`if`) or of acts (`do`). */
  function words(/** @type {any[]} */ list, /** @type {'if'|'do'} */ what) {
    const table = /** @type {any} */ (what === 'if' ? ASKS : DOES), say = what === 'if' ? ASK_WORD : DO_WORD, clean = what === 'if' ? cleanAsk : cleanDo;
    const add = () => choose(what === 'if' ? t('dff.kit.addIf', 'Only if...') : t('dff.kit.addDo', 'Do this'), Object.keys(table).map((k) => ({ name: say[k](), pick: () => { const w = clean({ k }); if (w) { const q = o.mod().quests[0]; if ('quest' in w && q) w.quest = q.id; list.push(w); o.changed(); o.draw(); } } })));
    return el('div', {}, list.map((w, i) => el('div', { class: 'k-word' }, el('span', { class: 'k-say', textContent: say[w.k]() }),
      Object.entries(table[w.k].f).map(([f, kind]) => part(w, f, /** @type {string} */ (kind))),
      what === 'if' ? btn(w.no ? t('dff.kit.not', 'Not') : t('dff.kit.yes', 'Yes'), () => { if (w.no) delete w.no; else w.no = 1; o.changed(); o.draw(); }, `k-x ${w.no ? 'on' : ''}`, { title: t('dff.kit.notHelp', 'Turn the question round') }) : null,
      list.length > 1 && i ? btn('\u2191', () => { list.splice(i - 1, 0, ...list.splice(i, 1)); o.changed(); o.draw(); }, 'k-x', { 'aria-label': t('dff.kit.up', 'Move up') }) : null,
      btn('\u2715', () => { list.splice(i, 1); o.changed(); o.draw(); }, 'k-x bad', { 'aria-label': t('dff.make.remove', 'Remove') }))),
      list.length < 12 ? btn(what === 'if' ? t('dff.kit.plusIf', '+ Only if') : t('dff.kit.plusDo', '+ Do this'), add) : null);
  }
  return { el, btn, sheet, choose, shut, row, text, area, num, tick, pick, thing, place, foe, part, words, isUp: () => !!sheetUp, newId, newThing };
}
