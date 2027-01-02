// @ts-check
// TOWN POLITICS SHARED (Daggerfall Ultimate): private co-op's one history of the settlements (townPolitics.js holds it, coopBus.js carries it).
//
// WHO KEEPS A TOWN: its lord, while that player is here; else the lowest id here. The keeper turns its days and says the whole record
// ('town'). Another who changes it - soldiers sent, a building burned, a vote bought - says only what changed ('towndiff'), and the
// keeper lays it on and says the whole again: two hands on one town never undo each other.
// WHO SETTLES A WAR: the town's lord, else who marches, joined or defends, else the lowest id of those in the region. The rest wait for the word.
// A BATTLE is fought in one game; the others hear of it each second ('townfield') and stand in it as its host's friends or foes.
import { coopHas, coopId, coopNameOf, coopOnJoin, coopOnWord, coopSend, coopSendNow } from '../online/coopBus.js';
import * as L from './townLaw.js';
import * as V from './villageLaw.js';

const KEY = /^-?\d+,-?\d+$/, BAND = /^bandit@/;
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (/** @type {any} */ v) => (Number.isFinite(v) ? v : 0);
const COUNTS = Object.freeze(['sf', 'vf', 'g']), APART = Object.freeze(['r', 'd', 's', 'v', 'st', 'c', ...COUNTS]);
const HERE_S = 5, FIELD_GONE_MS = 9000, SWEEP_S = 2, WAIT_DAYS = 3;

/** What `now` has that `was` had not, or null: people and gold as differences, all else as it stands. */
export function townDiff(/** @type {L.Place} */ p, /** @type {any} */ was, /** @type {any} */ now, /** @type {number} */ day) {
  const d = /** @type {any} */ ({}), m = L.menNow(p, now, day) - L.menNow(p, was, day), f = L.folkNow(p, now) - L.folkNow(p, was);
  if (m) d.m = m;
  if (f) d.f = f;
  for (const k of COUNTS) { const n = num(now[k]) - num(was[k]); if (n) d[k] = n; }
  const st = /** @type {any} */ ({});
  for (const g of V.GOODS) { const n = num(now.st?.[g]) - num(was.st?.[g]); if (n) st[g] = n; }
  if (Object.keys(st).length) d.st = st;
  if (JSON.stringify(was.c) !== JSON.stringify(now.c)) {
    if (!now.c) d.c = null; else {
      const same = was.c?.term === now.c.term, old = same ? was.c : null;
      d.c = { term: now.c.term, me: Object.fromEntries(Object.entries(now.c.me ?? {}).filter(([w, x]) => JSON.stringify(x) !== JSON.stringify(old?.me?.[w]))), back: (now.c.back ?? []).map((/** @type {any} */ n, /** @type {number} */ i) => num(n) - num(old?.back?.[i])) };
    }
  }
  const set = /** @type {any} */ ({});
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (!APART.includes(k) && JSON.stringify(was[k]) !== JSON.stringify(now[k])) set[k] = now[k] ?? null;
  if (Object.keys(set).length) d.set = set;
  return Object.keys(d).length ? d : null;
}
/** A friend's change laid on the record, in place. */
export function layDiff(/** @type {L.Place} */ p, /** @type {any} */ r, /** @type {any} */ d, /** @type {number} */ day) {
  const men = L.menNow(p, r, day), folk = L.folkNow(p, r);
  if (isObj(d.set)) for (const [k, v] of Object.entries(d.set)) if (!APART.includes(k) && k !== '__proto__') { if (v == null) delete r[k]; else r[k] = v; }
  const now = L.menNow(p, r, day);
  if (Number.isFinite(d.m)) { r.s = Math.max(0, men + Math.round(d.m)); if (r.s >= L.menMost(p, L.lawsOf(p, r, day), r)) delete r.s; } else if (now > men && r.s == null) r.s = men;   // room for more is not more
  if (Number.isFinite(d.f)) { r.v = Math.max(0, folk + Math.round(d.f)); if (r.v >= L.folkOf(p)) delete r.v; }
  for (const k of COUNTS) if (Number.isFinite(d[k])) r[k] = Math.max(0, num(r[k]) + d[k]);
  if (isObj(d.st)) { r.st = { wood: num(r.st?.wood), fruit: num(r.st?.fruit), ore: num(r.st?.ore) }; for (const g of V.GOODS) if (Number.isFinite(d.st[g])) r.st[/** @type {'wood'} */ (g)] = Math.max(0, r.st[/** @type {'wood'} */ (g)] + d.st[g]); }
  if (d.c === null) delete r.c;
  else if (isObj(d.c) && Number.isInteger(d.c.term)) {
    if (r.c?.term !== d.c.term) r.c = { term: d.c.term, me: {}, back: [0, 0, 0] };
    for (const [w, x] of Object.entries(isObj(d.c.me) ? d.c.me : {})) if (isObj(x) && Number.isFinite(x.pts) && w !== '__proto__') r.c.me[w] = { n: String(x.n ?? '?').slice(0, 40), pts: x.pts };
    r.c.back = r.c.back.map((/** @type {number} */ n, /** @type {number} */ i) => num(n) + num(d.c.back?.[i]));
  }
  V.cleanTown(r);
  return r;
}
/** Two tellings of one side of a war made one: each part once, the greater. */
export function joinParts(/** @type {any[]|undefined} */ a, /** @type {any[]|undefined} */ b) {
  const by = new Map();
  for (const side of [a ?? [], b ?? []]) { const own = new Map(); for (const x of side) own.set(x.k, (own.get(x.k) ?? 0) + x.n); for (const [k, n] of own) by.set(k, Math.max(by.get(k) ?? 0, n)); }
  return [...by].map(([k, n]) => ({ k, n }));
}

/**
 * `S()`, `me()`, `name()`, `place(k)`, `today()`, `at()`, `region()`, `alive()` the player's; `cleanWar(w)` a war read or null, `warId(w)`;
 * told of: `onLord(k, was, now, tie)`, `onWar(w)`, `onOver(m, from)`, `onField(m, from)`, `onBand(k, n)`, `onVassal(k, name)`, `onKing(w)` a kings' war; `kings()` says those known here.
 * @param {any} c
 */
export function createTownShare(c) {
  const { S, me, place, today } = c;
  /** Who is here: bus id -> { who, name, at, rg, up }. */
  const met = /** @type {Map<string, any>} */ (new Map()), fields = /** @type {Map<string, any>} */ (new Map());
  const snaps = /** @type {Map<string, string>} */ (new Map());
  let said = '', hereIn = 0, sweepIn = SWEEP_S;
  const now = () => c.clock?.() ?? performance.now();
  const friends = () => [...met].filter(([id]) => coopHas(id)).map(([id, f]) => ({ id, ...f }));
  const idOf = (/** @type {any} */ who) => (who == null ? null : who === me() ? coopId() : friends().find((f) => f.who === who)?.id ?? null);
  const lowest = () => friends().every((f) => coopId() < f.id);
  const lorded = (/** @type {string} */ k) => S().rec[k]?.l?.me ?? null;
  const keeperId = (/** @type {string} */ k) => idOf(lorded(k)) ?? [coopId(), ...friends().map((f) => f.id)].sort()[0];
  const keep = (/** @type {string} */ k) => keeperId(k) === coopId();
  const plain = (/** @type {any} */ r) => { const x = { ...r }; delete x.r; delete x.d; return x; };
  const snap = (/** @type {string} */ k) => { const r = S().rec[k]; if (r) snaps.set(k, JSON.stringify(plain(r))); else snaps.delete(k); };
  const snapOf = (/** @type {string} */ k) => { const s = snaps.get(k); return s ? JSON.parse(s) : {}; };
  /** A settlement changed by this player's hand. */
  function changed(/** @type {string} */ k) {
    const r = (S().rec[k] ??= { r: 0 }), p = place(k), was = snapOf(k);
    if (!p) { snap(k); return; }
    if (keep(k) || was.l?.me !== r.l?.me) {   // a lord made or unmade is said whole, by whoever did it
      r.r = (r.r ?? 0) + 1;
      coopSend('town', { k, r, o: me(), ...(was.l?.me !== r.l?.me ? { was: was.l?.me ?? null } : {}) });
    } else { const d = townDiff(p, was, plain(r), today()); if (d) coopSend('towndiff', { k, d }); }
    snap(k);
  }
  /** Whatever was changed and not told. */
  function sweep() { for (const [k, r] of Object.entries(S().rec)) { const s = snaps.get(k); if (s === undefined ? !L.isPlain(r) : s !== JSON.stringify(plain(r))) changed(k); } }
  /** One whole record heard. */
  function take(/** @type {any} */ m, /** @type {string} */ from) {
    if (typeof m?.k !== 'string' || !KEY.test(m.k) || !isObj(m.r) || !Number.isInteger(m.r.r)) return;
    const k = m.k, cur = S().rec[k] ?? null, r = V.cleanTown({ ...m.r }), a = cur?.l?.me ?? null, b = r.l?.me ?? null, who = m.o ?? null;
    let tie = false;
    if (cur) {
      const own = (b != null && b === who && a === b) || (m.was !== undefined && m.was === a && a !== b);   // its lord's word, or the seat taken from the one I knew
      if (a === me() && b === me()) { cur.r = Math.max(cur.r ?? 0, r.r); return; }   // mine: my own copy is the one
      if (!own && r.r < (cur.r ?? 0)) return;
      if (!own && r.r === (cur.r ?? 0)) { if (a != null && b != null && a !== b) { if (b > a) return; } else if (from !== keeperId(k)) return; }
      tie = a === me() && b != null && m.was === null;   // they were given it when it was nobody's, as I was
      r.r = Math.max(r.r, cur.r ?? 0);
      for (const x of Object.keys(cur)) delete cur[x];   // in place: a page open on it goes on with it
      Object.assign(cur, r);
    } else S().rec[k] = r;
    snap(k);
    if (a !== b) c.onLord(k, a, b, tie);
  }
  coopOnWord('town', (/** @type {string} */ from, /** @type {any} */ m) => take(m, from));
  coopOnWord('towns', (/** @type {string} */ from, /** @type {any} */ m) => { if (Array.isArray(m?.t)) for (const [k, r] of m.t.slice(0, 4000)) take({ k, r, o: m.o }, from); });
  coopOnWord('towndiff', (/** @type {string} */ _f, /** @type {any} */ m) => {
    if (typeof m?.k !== 'string' || !KEY.test(m.k) || !isObj(m.d) || !place(m.k) || !keep(m.k)) return;
    const r = (S().rec[m.k] ??= { r: 0 }), a = r.l?.me ?? null;
    if (a != null && m.d.set && 'l' in m.d.set && m.d.set.l?.me !== a) delete m.d.set.l;   // a lord is not unseated by a word gone astray
    layDiff(place(m.k), r, m.d, today());
    changed(m.k);
  });
  coopOnWord('townhere', (/** @type {string} */ from, /** @type {any} */ m) => {
    if (typeof m?.w !== 'string') return;
    const fresh = !met.has(from);
    met.set(from, { who: m.w, name: String(m.n ?? coopNameOf(from)).slice(0, 40), at: typeof m.at === 'string' ? m.at : null, rg: Number.isInteger(m.rg) ? m.rg : -1, up: m.up !== 0 });
    if (fresh) hereIn = 0;
  });
  coopOnWord('townwar', (/** @type {string} */ from, /** @type {any} */ w) => {
    if (w?.over) { c.onOver(w, from); return; }
    const ok = isObj(w) ? c.cleanWar(w) : null;
    if (ok) c.onWar(ok);
  });
  coopOnWord('townking', (/** @type {string} */ _f, /** @type {any} */ w) => { if (isObj(w)) c.onKing(w); });
  coopOnWord('townband', (/** @type {string} */ _f, /** @type {any} */ m) => { if (typeof m?.k === 'string' && BAND.test(m.k) && Number.isInteger(m.n) && m.n > 0) c.onBand(m.k, Math.min(m.n, 60)); });
  coopOnWord('townsworn', (/** @type {string} */ _f, /** @type {any} */ m) => { if (typeof m?.k === 'string' && KEY.test(m.k)) c.onVassal(m.k, String(m.n ?? '?').slice(0, 40)); });
  coopOnWord('townfield', (/** @type {string} */ from, /** @type {any} */ m) => {
    if (!isObj(m) || m.off) { fields.delete(from); return; }
    if (typeof m.k !== 'string' || !KEY.test(m.k)) return;
    fields.set(from, { ...m, from, t: now(), m: new Map((Array.isArray(m.m) ? m.m : []).filter((/** @type {any} */ x) => Array.isArray(x) && Number.isInteger(x[0])).slice(0, 40)) });
    c.onField(m, from);
  });
  const here = () => { said = JSON.stringify({ w: me(), n: c.name(), at: c.at(), rg: c.region(), up: c.alive() ? 1 : 0 }); hereIn = HERE_S; coopSendNow('townhere', JSON.parse(said)); };
  coopOnJoin(() => {
    here();
    const t = Object.entries(S().rec).filter(([, r]) => r.r > 0 || r.l?.me);
    if (t.length) coopSend('towns', { o: me(), t });
    for (const w of S().wars) coopSend('townwar', w);
    c.kings?.();
  });
  const live = (/** @type {any} */ f) => f && coopHas(f.from) && now() - f.t < FIELD_GONE_MS;
  return {
    friends, keep, lowest, changed, sweep, snap, idOf,
    here: (/** @type {string} */ k) => friends().filter((f) => f.at === k && f.up),
    /** Who of the players rolls what a region's own lords do. */
    rolls(/** @type {number} */ region) {
      const cares = (/** @type {string} */ who, /** @type {number} */ rg) => rg === region || Object.entries(S().rec).some(([k, r]) => r.l?.me === who && place(k)?.region === region);
      const all = [[coopId(), me(), c.region()], ...friends().map((f) => [f.id, f.who, f.rg])].filter((x) => cares(x[1], x[2])).map((x) => x[0]).sort();
      return all.length ? all[0] === coopId() : lowest();
    },
    /** Whether this game says how a war nobody fought has ended. */
    judges(/** @type {any} */ w) {
      if (w.day < today() - WAIT_DAYS) return lowest();
      for (const who of [lorded(w.b), w.by, w.hm, w.gm]) { const id = idOf(who); if (id) return id === coopId(); }
      return this.rolls(place(w.b)?.region ?? -1);
    },
    /** Whether a record's day is this game's to turn; the days nobody turned are run first by `late(day)`. */
    due(/** @type {string} */ k, /** @type {any} */ r, /** @type {number} */ d, /** @type {(day: number) => void} */ late) {
      if (r.l?.me && !keep(k)) return false;
      if (Number.isInteger(r.d) && r.d >= d) return false;
      if (r.l?.me && Number.isInteger(r.d)) for (let x = Math.max(r.d + 1, d - 60); x < d; x++) late(x);
      r.d = d;
      return true;
    },
    /** The days are turned: what each game works out for itself needs no word; the players' towns are told together. */
    daily() {
      const t = /** @type {any[]} */ ([]);
      for (const [k, r] of Object.entries(S().rec)) { if (snapOf(k).l?.me && !r.l?.me) changed(k); if (r.l?.me && keep(k) && snaps.get(k) !== JSON.stringify(plain(r))) { r.r = (r.r ?? 0) + 1; t.push([k, r]); } if (!r.l?.me || keep(k)) snap(k); }
      if (t.length) coopSend('towns', { o: me(), t });
    },
    war: (/** @type {any} */ w) => coopSend('townwar', w),
    king: (/** @type {any} */ w) => coopSend('townking', w),
    over: (/** @type {string} */ id, /** @type {any} */ end = null) => coopSend('townwar', { over: id, ...(end ? { end } : {}) }),
    band: (/** @type {string} */ k, /** @type {number} */ n) => coopSend('townband', { k, n }),
    sworn: (/** @type {string} */ k) => coopSend('townsworn', { k, n: c.name() }),
    tellField: (/** @type {any} */ f) => coopSendNow('townfield', f),
    /** A friend's battle in a settlement, or null. */
    field: (/** @type {string|null} */ k) => (k ? [...fields.values()].find((f) => f.k === k && live(f)) ?? null : null),
    fieldOf: (/** @type {string} */ from) => { const f = fields.get(from); return live(f) ? f : null; },
    fieldWar: (/** @type {string} */ id) => [...fields.values()].some((f) => f.id === id && live(f)),
    frame(/** @type {number} */ dt) {
      for (const id of [...met.keys()]) if (!coopHas(id)) { met.delete(id); fields.delete(id); }
      hereIn -= dt; sweepIn -= dt;
      if (hereIn <= 0 || said !== JSON.stringify({ w: me(), n: c.name(), at: c.at(), rg: c.region(), up: c.alive() ? 1 : 0 })) here();
      if (sweepIn <= 0) { sweepIn = SWEEP_S; sweep(); }
    },
    forget() { snaps.clear(); fields.clear(); hereIn = 0; for (const k of Object.keys(S().rec)) snap(k); },
  };
}
