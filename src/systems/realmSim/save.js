// @ts-check
// THE REALM SIMULATION, KEPT (Daggerfall Ultimate): what a seed says is not written down, so a thousand people are a few tens of kilobytes. A record that does
// not read is let go whole, and the world is made again from the map. Pure.
import { traitsOf } from '../politics/courtLaw.js';
import { isPlayer, skillsOf } from './characters.js';
import { index } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState */
const TIER = Object.freeze({ k: 'kingdom', d: 'duchy', c: 'county' }), obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), int = Number.isInteger;
export function pack(/** @type {RealmState} */ s) {
  return { v: 1, seed: s.seed, day: s.day, day0: s.day0, next: s.next,
    c: Object.values(s.chars).map((c) => { const x = /** @type {any} */ ({ i: c.id, s: c.seed, b: c.born, r: c.region, g: Math.round(c.gold) }); if (c.sex !== (c.seed & 1 ? 'f' : 'm')) x.x = c.sex; if (c.name) x.n = c.name; if (c.dread) x.d = Math.round(c.dread * 10) / 10; if (c.house != null) x.h = c.house; if (c.father) x.f = c.father; if (c.mother) x.m = c.mother; if (c.spouse) x.w = c.spouse; if (c.kept) x.k = 1; if (c.died) x.e = [c.died.day, c.died.cause, c.died.by ?? 0]; return x; }),
    t: Object.values(s.titles).map((t) => [t.id, t.region, t.place, t.holder, t.deJure, t.liege, Math.round(t.contract.tax * 100), Math.round(t.contract.levy * 100), t.law, t.claims.map((c) => [c.by, c.kind, c.since])]),
    o: Object.entries(s.opinions).map(([k, l]) => [k, l.map((m) => [m.why, Math.round(m.value * 10) / 10, m.since, m.until ?? 0])]), h: s.hooks, q: s.schemes.map((x) => ({ ...x, progress: Math.round(x.progress * 10) / 10 })), f: s.factions, w: s.wars, u: s.risings ?? [], ...(s.truces ? { z: s.truces } : {}) };
}
/** @returns {RealmState|null} */
export function unpack(/** @type {any} */ v) {
  if (!obj(v) || v.v !== 1 || !int(v.seed) || !int(v.day) || !int(v.next) || !Array.isArray(v.c) || !Array.isArray(v.t) || v.c.length > 6000) return null;
  const s = /** @type {RealmState} */ ({ v: 1, seed: v.seed, day: v.day, day0: int(v.day0) ? v.day0 : v.day, next: v.next, chars: {}, titles: {}, opinions: {}, hooks: [], schemes: [], factions: [], wars: [] });
  for (const x of v.c) {
    if (!obj(x) || typeof x.i !== 'string' || !int(x.s) || !int(x.b)) return null;
    const traits = traitsOf(x.s), c = /** @type {any} */ ({ id: x.i, seed: x.s, sex: x.x === 'm' || x.x === 'f' ? x.x : x.s & 1 ? 'f' : 'm', born: x.b, traits, skills: skillsOf(x.s, traits), dread: Number(x.d) || 0, gold: Number(x.g) || 0, region: int(x.r) ? x.r : -1 });
    if (typeof x.n === 'string') c.name = x.n.slice(0, 80); if (int(x.h)) c.house = x.h; if (x.k) c.kept = true; if (Array.isArray(x.e)) c.died = { day: Number(x.e[0]) || 0, cause: String(x.e[1]).slice(0, 20), ...(x.e[2] ? { by: String(x.e[2]) } : {}) };
    for (const [a, b] of /** @type {const} */ ([['f', 'father'], ['m', 'mother'], ['w', 'spouse']])) if (typeof x[a] === 'string') c[b] = x[a];
    s.chars[c.id] = c;
  }
  const known = (/** @type {any} */ id) => typeof id === 'string' && (isPlayer(id) || !!s.chars[id]);
  for (const c of Object.values(s.chars)) for (const k of /** @type {const} */ (['father', 'mother', 'spouse'])) if (c[k] && !s.chars[/** @type {string} */ (c[k])]) delete c[k];
  for (const t of v.t) { if (!Array.isArray(t) || typeof t[0] !== 'string' || !(t[0][0] in TIER) || !int(t[1])) return null; s.titles[t[0]] = /** @type {any} */ ({ id: t[0], tier: /** @type {any} */ (TIER)[t[0][0]], region: t[1], place: t[2] ?? null, holder: known(t[3]) ? t[3] : null, deJure: t[4] ?? null, liege: t[5] ?? null, contract: { tax: (Number(t[6]) || 0) / 100, levy: (Number(t[7]) || 0) / 100 }, law: ['partition', 'eldest', 'vote'].includes(t[8]) ? t[8] : 'eldest', claims: (Array.isArray(t[9]) ? t[9] : []).filter((/** @type {any} */ c) => known(c?.[0])).map((/** @type {any} */ c) => ({ by: c[0], kind: c[1], since: Number(c[2]) || 0 })) }); }
  for (const t of Object.values(s.titles)) { if (t.liege && !s.titles[t.liege]) t.liege = null; if (t.deJure && !s.titles[t.deJure]) t.deJure = null; }
  for (const [k, l] of Array.isArray(v.o) ? v.o : []) { const [a, b] = String(k).split('>'); if (s.chars[a] && known(b) && Array.isArray(l)) s.opinions[k] = l.filter(Array.isArray).slice(0, 8).map((m) => ({ why: String(m[0]).slice(0, 16), value: Number(m[1]) || 0, since: Number(m[2]) || 0, ...(m[3] ? { until: Number(m[3]) } : {}) })); }
  const arr = (/** @type {any} */ x) => (Array.isArray(x) ? x.filter(obj) : []);
  s.hooks = arr(v.h).filter((h) => known(h.on) && known(h.by)); s.schemes = arr(v.q).filter((x) => s.chars[x.by] && s.chars[x.on] && ['sway', 'hook', 'claim', 'murder'].includes(x.kind));
  s.factions = arr(v.f).filter((f) => s.chars[f.against] && s.titles[f.title] && Array.isArray(f.members)); s.wars = arr(v.w).filter((w) => s.titles[w.a] && s.titles[w.b]); const u = arr(v.u).filter((r) => s.chars[r.liege] && s.chars[r.lead] && s.titles[r.title] && Array.isArray(r.members)); if (u.length) s.risings = u;
  if (obj(v.z)) s.truces = Object.fromEntries(Object.entries(v.z).filter(([, d]) => int(d)));
  return index(s);
}
