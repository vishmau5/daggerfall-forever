// @ts-check
// THE CREATION KIT, THE LAW (Daggerfall Ultimate): what a mod made in the game IS - one plain record: its people, their talk, its
// quests, items, spells, creatures, dungeons, builds and events. Everything that reads one (the editor, a file from a friend, the
// running world) reads it through `cleanMod`, so a broken or hostile file can only ever be a smaller mod.

import { cleanTraits, PACKAGES, USES } from '../radiant/radiantLaw.js';

export const KIT_V = 1;
/** The kinds a mod holds, in the object window's order. */
export const KINDS = Object.freeze(['quests', 'people', 'talks', 'chatter', 'items', 'spells', 'creatures', 'dungeons', 'builds', 'events', 'vars']);
export const MOST = Object.freeze({ quests: 40, people: 80, talks: 80, chatter: 80, items: 120, spells: 60, creatures: 60, dungeons: 12, builds: 20, events: 120, vars: 60 });
export const PIECES_MAX = 1600, PACKS_MAX = 10, NODES_MAX = 60, OPTS_MAX = 8, STAGES_MAX = 30, LIST_MAX = 12;
export const MOD_BYTES = 1_500_000;

const str = (/** @type {any} */ v, max = 60) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, max);
const num = (/** @type {any} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ or) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : or);
const int = (/** @type {any} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ or) => Math.round(num(v, lo, hi, or));
const idOk = (/** @type {any} */ v) => typeof v === 'string' && /^[a-z0-9]{2,16}$/.test(v);
const ref = (/** @type {any} */ v) => (idOk(v) ? v : '');
const list = (/** @type {any} */ v, most = LIST_MAX) => (Array.isArray(v) ? v.slice(0, most) : []);
const vec = (/** @type {any} */ v, r = 4000) => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v.map((x) => Math.round(Math.max(-r, Math.min(r, x)) * 1000) / 1000) : null);
const pair = (/** @type {any} */ v) => (Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x < 4096) ? [v[0], v[1]] : null);

let _n = 0;
export const newId = () => { _n = (_n + 1) % 1296; return (Date.now().toString(36).slice(-6) + _n.toString(36).padStart(2, '0') + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')); };

/** Where a thing stands or happens: `any` every town the player enters, `map` a place of the province map, `dun` a dungeon of the mod. */
export function cleanPlace(/** @type {any} */ p) {
  if (!p || typeof p !== 'object') return { k: 'any' };
  if (p.k === 'map' && Array.isArray(p.p) && p.p.length === 2 && p.p.every(Number.isInteger)) {
    const n = vec(p.n, 1e9);
    return { k: 'map', p: [int(p.p[0], 0, 999, 0), int(p.p[1], 0, 499, 0)], name: str(p.name), ...(n ? { n } : {}) };
  }
  if (p.k === 'dun' && ref(p.d)) return { k: 'dun', d: p.d };
  return { k: 'any' };
}

// ---- WHAT IS ASKED (if) and WHAT IS DONE (do): one vocabulary for talk, quests and events. `f` names each field and its kind.
export const ASKS = Object.freeze({
  level: { f: { n: 'num' } }, have: { f: { item: 'items', n: 'num' } }, gold: { f: { n: 'num' } },
  on: { f: { quest: 'quests' } }, stage: { f: { quest: 'quests', stage: 'stage' } }, past: { f: { quest: 'quests', stage: 'stage' } },
  done: { f: { quest: 'quests' } }, fresh: { f: { quest: 'quests' } }, var: { f: { v: 'vars', op: 'op', n: 'num' } },
  rep: { f: { n: 'num' } }, liked: { f: { who: 'people', n: 'num' } }, night: { f: {} }, sex: { f: { g: 'sex' } }, luck: { f: { n: 'num' } },
});
export const DOES = Object.freeze({
  say: { f: { text: 'text' } }, box: { f: { text: 'text' } }, start: { f: { quest: 'quests' } }, stage: { f: { quest: 'quests', stage: 'stage' } },
  finish: { f: { quest: 'quests' } }, fail: { f: { quest: 'quests' } }, give: { f: { item: 'items', n: 'num' } }, take: { f: { item: 'items', n: 'num' } },
  gold: { f: { n: 'num' } }, spell: { f: { spell: 'spells' } }, spawn: { f: { foe: 'foe', n: 'num' } }, talk: { f: { talk: 'talks' } },
  set: { f: { v: 'vars', n: 'num' } }, add: { f: { v: 'vars', n: 'num' } }, rep: { f: { n: 'num' } }, heal: { f: {} }, hurt: { f: { n: 'num' } },
  follow: { f: { who: 'people' } }, leave: { f: { who: 'people' } }, gone: { f: { who: 'people' } }, like: { f: { who: 'people', n: 'num' } }, fight: { f: { who: 'people' } },
  enter: { f: { dungeon: 'dungeons' } }, out: { f: {} }, wait: { f: { n: 'num' } }, sound: { f: { n: 'num' } },
});
export const OPS = Object.freeze(['is', 'least', 'most', 'not']);
/** A foe named: one of the mod's (`c`) or one of the game's own (`b`, its number). */
export const cleanFoe = (/** @type {any} */ f) => (ref(f?.c) ? { c: f.c } : { b: int(f?.b, 0, 255, 0) });
function field(/** @type {string} */ kind, /** @type {any} */ v) {
  if (kind === 'num') return num(v, -1e6, 1e6, 1);
  if (kind === 'text') return str(v, 600);
  if (kind === 'op') return OPS.includes(v) ? v : 'is';
  if (kind === 'sex') return v ? 1 : 0;
  if (kind === 'foe') return cleanFoe(v);
  return ref(v);
}
const word = (/** @type {any} */ table, /** @type {any} */ w, not = false) => {
  const def = Object.hasOwn(table, String(w?.k)) ? table[w.k] : null;
  if (!def) return null;
  const out = /** @type {any} */ ({ k: w.k });
  for (const [f, kind] of Object.entries(def.f)) out[f] = field(/** @type {string} */ (kind), w[f]);
  if (not && w.no) out.no = 1;
  return out;
};
export const cleanAsk = (/** @type {any} */ w) => word(ASKS, w, true);
export const cleanDo = (/** @type {any} */ w) => word(DOES, w);
const asks = (/** @type {any} */ v) => list(v).map(cleanAsk).filter(Boolean);
const dos = (/** @type {any} */ v) => list(v).map(cleanDo).filter(Boolean);

// ---- THE GOALS of a quest's step, and WHEN an event happens
export const GOALS = Object.freeze({
  talk: { who: 'people' }, fetch: { item: 'items', n: 'num' }, bring: { item: 'items', n: 'num', who: 'people' }, kill: { foe: 'foe', n: 'num' },
  reach: { at: 'place' }, escort: { who: 'people', at: 'place' }, wait: { n: 'num' }, own: {},
});
export const WHENS = Object.freeze({
  begin: {}, reach: { at: 'place' }, enter: { dungeon: 'dungeons' }, touch: {}, kill: { foe: 'foe' }, hour: { n: 'num' }, done: { quest: 'quests' }, got: { item: 'items' },
});
function goal(/** @type {any} */ table, /** @type {any} */ g, /** @type {string} */ or) {
  const k = Object.hasOwn(table, String(g?.k)) ? g.k : or, out = /** @type {any} */ ({ k });
  for (const [f, kind] of Object.entries(table[k])) out[f] = kind === 'place' ? cleanPlace(g?.[f]) : field(/** @type {string} */ (kind), g?.[f]);
  if ('n' in out) out.n = Math.max(k === 'hour' ? 0 : 1, Math.round(out.n));
  return out;
}

// ---- EACH KIND
export const ITEM_SORTS = Object.freeze(['weapon', 'armor', 'thing']);
/** What a dungeon's door outdoors may be: a mausoleum in its colours, a stair down, a laboratory's door. */
export const DOOR_MODELS = Object.freeze([43137, 43138, 43139, 43141, 43204, 43600, 43601]);
export const ELEMENTS = 5, RANGES = 5;
const CLEAN = /** @type {Record<string, (x: any) => any>} */ ({
  vars: (x) => ({ n: num(x.n, -1e6, 1e6, 0) }),
  people: (x) => ({
    look: ['class', 'walker'].includes(x.look) ? x.look : 'folk', wa: int(x.wa, 0, 999, 385), f: pair(x.f) ?? [182, 0], c: int(x.c, 0, 255, 144), g: x.g ? 1 : 0, p: int(x.p, 0, 2 ** 30, 1),
    at: cleanPlace(x.at), say: str(x.say, 300), talk: ref(x.talk), act: ['stand', 'walk', 'guard'].includes(x.act) ? x.act : 'stand', hide: x.hide ? 1 : 0,
    ai: cleanTraits(x.ai), like: int(x.like, -100, 100, 0), fence: x.fence ? 1 : 0,
    packs: list(x.packs, PACKS_MAX).map((p) => { const def = Object.hasOwn(PACKAGES, String(p?.k)) ? /** @type {any} */ (PACKAGES)[p.k] : null; if (!def) return null; const out = /** @type {any} */ ({ k: p.k, h: [int(p.h?.[0], 0, 23, 0), int(p.h?.[1], 0, 23, 0)], if: asks(p.if) }); for (const [f, kind] of Object.entries(def)) out[f] = kind === 'place' ? cleanPlace(p[f]) : kind === 'use' ? (USES.includes(p[f]) ? p[f] : 'bow') : kind === 'num' ? int(p[f], 2, 60, 10) : ref(p[f]); return out; }).filter(Boolean),
  }),
  chatter: (x) => ({ lines: list(x.lines, 8).map((l) => str(l, 200)), if: asks(x.if) }),
  talks: (x) => {
    const nodes = list(x.nodes, NODES_MAX).filter((n) => idOk(n?.id)).map((n) => ({
      id: n.id, say: str(n.say, 800), if: asks(n.if), do: dos(n.do), x: int(n.x, -4000, 4000, 0), y: int(n.y, -4000, 4000, 0),
      opts: list(n.opts, OPTS_MAX).map((o) => ({ say: str(o?.say, 200), if: asks(o?.if), do: dos(o?.do), to: ref(o?.to) })),
    }));
    return { nodes: nodes.length ? nodes : [{ id: 'n0', say: '', if: [], do: [], x: 0, y: 0, opts: [] }] };
  },
  quests: (x) => {
    const stages = list(x.stages, STAGES_MAX).filter((s) => idOk(s?.id)).map((s) => ({ id: s.id, log: str(s.log, 400), goal: goal(GOALS, s.goal, 'own'), do: dos(s.do), to: ref(s.to) }));
    return { about: str(x.about, 400), auto: x.auto ? 1 : 0, again: x.again ? 1 : 0, gold: int(x.gold, 0, 1e6, 0), reward: dos(x.reward), stages };
  },
  items: (x) => ({
    sort: ITEM_SORTS.includes(x.sort) ? x.sort : 'thing', t: int(x.t, 0, 4095, 0), g: str(x.g, 24), mat: int(x.mat, 0, 0x2ff, 0),
    value: int(x.value, 0, 1e6, 50), kg: num(x.kg, 0, 200, 1), about: str(x.about, 300), lo: int(x.lo, 0, 200, 0), hi: int(x.hi, 0, 400, 0),
    pow: list(x.pow, 8).map((p) => [int(p?.[0], 0, 64, 0), int(p?.[1], -1, 4095, -1)]), sold: x.sold ? 1 : 0,
  }),
  spells: (x) => ({
    el: int(x.el, 0, ELEMENTS - 1, 4), range: int(x.range, 0, RANGES - 1, 2), icon: int(x.icon, 0, 68, 0), cost: int(x.cost, 0, 999, 0),
    fx: list(x.fx, 3).map((f) => ({ t: int(f?.t, 0, 60, 4), s: int(f?.s, -1, 255, 0), lo: int(f?.lo, 1, 500, 5), hi: int(f?.hi, 1, 500, 10), up: int(f?.up, 0, 100, 1), du: int(f?.du, 0, 200, 0), ch: int(f?.ch, 0, 100, 100) })), sold: x.sold ? 1 : 0,
  }),
  creatures: (x) => ({
    b: int(x.b, 0, 255, 0), lvl: int(x.lvl, 0, 60, 0), hp: num(x.hp, 0.1, 20, 1), dmg: num(x.dmg, 0.1, 10, 1), size: num(x.size, 0.4, 4, 1), g: x.g ? 1 : 0,
    tint: list(x.tint, 3).length === 3 && x.tint.every(Number.isFinite) ? x.tint.map((/** @type {number} */ v) => Math.round(Math.max(0.2, Math.min(1.6, v)) * 100) / 100) : null,
    act: ['hunt', 'calm', 'flee'].includes(x.act) ? x.act : 'hunt', co: int(x.co, 0, 4, 4), loot: list(x.loot, 6).map((l) => ({ item: ref(l?.item), ch: int(l?.ch, 1, 100, 100) })).filter((l) => l.item),
    gold: int(x.gold, 0, 1e5, 0), wild: int(x.wild, 0, 100, 0),
  }),
  builds: (x) => ({
    at: cleanPlace(x.at), pieces: list(x.pieces, 300).map((p) => { const n = vec(p?.n, 1e9), f = pair(p?.f); return n && (Number.isInteger(p.m) || f) ? { ...(f ? { f } : { m: p.m }), n, y: num(p.y, 0, 360, 0), s: num(p.s, 0.2, 4, 1), ...(p.k === 0 ? { k: 0 } : {}) } : null; }).filter(Boolean),
  }),
  events: (x) => ({ when: goal(WHENS, x.when, 'begin'), once: x.once === 0 ? 0 : 1, if: asks(x.if), do: dos(x.do) }),
  dungeons: (x) => ({
    look: int(x.look, 0, 9999, 1), clime: int(x.clime, 0, 3, 2), water: x.water == null || x.water === '' ? null : num(x.water, -60, 60, 0), door: cleanPlace(x.door), dm: DOOR_MODELS.includes(x.dm) ? x.dm : DOOR_MODELS[0],
    objs: list(x.objs, PIECES_MAX).map(cleanObj).filter(Boolean),
  }),
});

// ---- A DUNGEON'S OBJECTS. `k`: m model, f picture, l light, e enemy, t treasure, s where you arrive, x the way out, z an event's spot, p a person
export const OBJ_KINDS = Object.freeze(['m', 'f', 'l', 'e', 't', 's', 'x', 'z', 'p']);
/** What a used thing does (`u`): the game's own action numbers, kept as an original block has them. */
function cleanUse(/** @type {any} */ u) {
  if (!u || typeof u !== 'object' || !(u.f > 0)) return null;
  return { f: int(u.f, 1, 255, 1), ax: int(u.ax, 0, 255, 0), du: int(u.du, 0, 65535, 16), mg: int(u.mg, 0, 65535, 0), tr: int(u.tr, 0, 255, 2), sn: int(u.sn, 0, 255, 0), nx: int(u.nx, 0, 1e6, 0) };
}
export function cleanObj(/** @type {any} */ o) {
  const at = vec(o?.at), i = int(o?.i, 1, 1e6, 0);
  if (!at || !i || !OBJ_KINDS.includes(o.k)) return null;
  const out = /** @type {any} */ ({ i, k: o.k, at }), r = vec(o.r, 360), u = cleanUse(o.u), f = pair(o.f);
  if (o.k === 'm') { if (!Number.isInteger(o.m) || o.m <= 0 || o.m > 999999) return null; out.m = o.m; if (typeof o.d === 'string' && /^[A-Z]{3}$/.test(o.d)) out.d = o.d; if (o.lk > 0) out.lk = int(o.lk, 0, 15, 0); }
  if (o.k === 'f') { if (!f) return null; out.f = f; if (o.fa > 0) out.fa = int(o.fa, 0, 65535, 0); }
  if (o.k === 'l') out.rad = num(o.rad, 1, 24, 8);
  if (o.k === 'e') { out.foe = cleanFoe(o.foe); if (o.calm) out.calm = 1; }
  if (o.k === 't') { const g = list(o.g, 8).map(ref).filter(Boolean); if (g.length) out.g = g; }
  if (o.k === 'z') { out.rad = num(o.rad, 0.5, 20, 2); out.v = ref(o.v); }
  if (o.k === 'p') out.who = ref(o.who);
  if ((o.k === 'm' || o.k === 'x' || o.k === 's') && r && r.some((v) => v)) out.r = r;
  if (u && (o.k === 'm' || o.k === 'f')) out.u = u;
  return out;
}

/** A new thing of a kind, named. */
export function newThing(/** @type {string} */ kind, /** @type {string} */ name, /** @type {any} */ from = {}) {
  return { id: newId(), name: str(name), ...CLEAN[kind](from) };
}
const cleanThing = (/** @type {string} */ kind) => (/** @type {any} */ x) => (x && typeof x === 'object' && idOk(x.id) ? { id: x.id, name: str(x.name), ...CLEAN[kind](x) } : null);
export const emptyMod = (name = 'My mod') => /** @type {any} */ ({ v: KIT_V, id: newId(), name: str(name), by: '', about: '', ver: 1, ...Object.fromEntries(KINDS.map((k) => [k, []])) });
/** A mod from anything at all, or null. */
export function cleanMod(/** @type {any} */ m) {
  if (!m || typeof m !== 'object' || !(m.v >= 1) || !idOk(m.id)) return null;
  const out = /** @type {any} */ ({ v: KIT_V, id: m.id, name: str(m.name) || 'Mod', by: str(m.by, 40), about: str(m.about, 600), ver: int(m.ver, 1, 9999, 1) });
  for (const k of KINDS) { const seen = new Set(); out[k] = list(m[k], MOST[/** @type {keyof typeof MOST} */ (k)]).map(cleanThing(k)).filter((x) => x && !seen.has(x.id) && seen.add(x.id)); }
  return out;
}
export const find = (/** @type {any} */ mod, /** @type {string} */ kind, /** @type {string} */ id) => mod?.[kind]?.find((/** @type {any} */ x) => x.id === id) ?? null;
/** How many things a mod holds. */
export const sizeOf = (/** @type {any} */ mod) => KINDS.reduce((n, k) => n + (mod?.[k]?.length ?? 0), 0);

/** Every thing that names `id`: [{ kind, id, name }], so nothing is removed unseen. */
export function usersOf(/** @type {any} */ mod, /** @type {string} */ id) {
  const out = [], q = `"${id}"`;
  for (const k of KINDS) for (const x of mod[k]) if (x.id !== id && JSON.stringify(x).includes(q)) out.push({ kind: k, id: x.id, name: x.name });
  return out;
}

// ---- THE CONSOLE: what would not work, in the order it matters
/** `[{ bad, kind, id, k, p }]`: `k` the sentence's key (kitWords.js), `p` what it names. */
export function checkMod(/** @type {any} */ mod) {
  const out = /** @type {any[]} */ ([]), say = (/** @type {boolean} */ bad, /** @type {string} */ kind, /** @type {any} */ x, /** @type {string} */ k, p = {}) => out.push({ bad, kind, id: x.id, k, p: { name: x.name, ...p } });
  const has = (/** @type {string} */ kind, /** @type {string} */ id) => !!find(mod, kind, id);
  const word = (/** @type {string} */ kind, /** @type {any} */ x, /** @type {any} */ table, /** @type {any} */ w) => {
    const def = table[w.k]?.f ?? table[w.k] ?? {};
    for (const [f, fk] of Object.entries(def)) {
      if (KINDS.includes(/** @type {any} */ (fk)) && !has(/** @type {string} */ (fk), w[f])) { say(true, kind, x, 'missing', { what: fk }); return; }
      if (fk === 'foe' && w[f]?.c && !has('creatures', w[f].c)) { say(true, kind, x, 'missing', { what: 'creatures' }); return; }
      if (fk === 'stage' && !find(mod, 'quests', w.quest)?.stages.some((/** @type {any} */ s) => s.id === w[f])) { say(true, kind, x, 'noStage'); return; }
      if (fk === 'place' && w[f]?.k === 'dun' && !has('dungeons', w[f].d)) { say(true, kind, x, 'missing', { what: 'dungeons' }); return; }
    }
  };
  for (const q of mod.quests) {
    if (!q.stages.length) { say(true, 'quests', q, 'noSteps'); continue; }
    const seen = new Set(), walk = (/** @type {any} */ s) => { if (!s || seen.has(s.id)) return; seen.add(s.id); walk(q.stages.find((/** @type {any} */ y) => y.id === s.to)); };
    walk(q.stages[0]);
    for (const s of q.stages) { word('quests', q, GOALS, s.goal); for (const d of s.do) word('quests', q, DOES, d); if (!s.log) say(false, 'quests', q, 'noLog'); if (s.to && !q.stages.some((/** @type {any} */ y) => y.id === s.to)) say(true, 'quests', q, 'noStage'); }
    for (const d of q.reward) word('quests', q, DOES, d);
    const begun = q.auto || JSON.stringify([mod.talks, mod.events, mod.quests]).includes(`{"k":"start","quest":"${q.id}"}`);
    if (!begun) say(true, 'quests', q, 'noStart');
  }
  for (const p of mod.people) { if (p.talk && !has('talks', p.talk)) say(true, 'people', p, 'missing', { what: 'talks' }); if (!p.talk && !p.say) say(false, 'people', p, 'mute'); if (p.at.k === 'dun' && !has('dungeons', p.at.d)) say(true, 'people', p, 'missing', { what: 'dungeons' }); }
  for (const p of mod.people) { for (const k of p.packs) { word('people', p, PACKAGES, k); for (const c of k.if) word('people', p, ASKS, c); } if (p.packs.length && p.look === 'folk') say(false, 'people', p, 'still'); }
  for (const c of mod.chatter) { if (c.lines.filter(Boolean).length < 2) say(false, 'chatter', c, 'short'); for (const a of c.if) word('chatter', c, ASKS, a); }
  for (const tk of mod.talks) {
    if (!mod.people.some((/** @type {any} */ p) => p.talk === tk.id) && !JSON.stringify([mod.events, mod.quests]).includes(`"talk":"${tk.id}"`)) say(false, 'talks', tk, 'unused');
    for (const n of tk.nodes) { if (!n.say) say(false, 'talks', tk, 'emptyLine'); for (const c of n.if) word('talks', tk, ASKS, c); for (const d of n.do) word('talks', tk, DOES, d); for (const o of n.opts) { for (const c of o.if) word('talks', tk, ASKS, c); for (const d of o.do) word('talks', tk, DOES, d); if (o.to && !tk.nodes.some((/** @type {any} */ y) => y.id === o.to)) say(true, 'talks', tk, 'noLine'); } }
  }
  for (const e of mod.events) { word('events', e, WHENS, e.when); for (const c of e.if) word('events', e, ASKS, c); for (const d of e.do) word('events', e, DOES, d); if (!e.do.length) say(false, 'events', e, 'idle'); if (e.when.k === 'touch' && !mod.dungeons.some((/** @type {any} */ d) => d.objs.some((/** @type {any} */ o) => o.v === e.id))) say(true, 'events', e, 'noSpot'); }
  for (const s of mod.spells) if (!s.fx.length) say(true, 'spells', s, 'noEffect');
  for (const c of mod.creatures) for (const l of c.loot) if (!has('items', l.item)) say(true, 'creatures', c, 'missing', { what: 'items' });
  for (const d of mod.dungeons) {
    if (!d.objs.some((/** @type {any} */ o) => o.k === 'm')) say(true, 'dungeons', d, 'empty');
    if (!d.objs.some((/** @type {any} */ o) => o.k === 's')) say(true, 'dungeons', d, 'noArrive');
    if (!d.objs.some((/** @type {any} */ o) => o.k === 'x')) say(true, 'dungeons', d, 'noExit');
    for (const o of d.objs) { if (o.k === 'e' && o.foe.c && !has('creatures', o.foe.c)) { say(true, 'dungeons', d, 'missing', { what: 'creatures' }); break; } if (o.k === 'z' && !has('events', o.v)) { say(true, 'dungeons', d, 'missing', { what: 'events' }); break; } if (o.k === 'p' && !has('people', o.who)) { say(true, 'dungeons', d, 'missing', { what: 'people' }); break; } }
  }
  return out.sort((a, b) => Number(b.bad) - Number(a.bad));
}
