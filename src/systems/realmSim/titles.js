// @ts-check
// THE REALM SIMULATION, WHO HOLDS WHAT (Daggerfall Ultimate): the Bay as a tree - three kingdoms by right, each region a duchy, its cities and towns the
// counties under it. Who should rule (deJure) and who does (liege) are two things, and the space between them is what wars are for. Villages stay as
// the towns' own law has them. Pure.
import { alive, isPlayer } from './characters.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Title} Title */
export const KINGDOMS = Object.freeze([17, 23, 20]);   // Daggerfall, Wayrest, Sentinel
export const COUNTIES_MOST = 12;
export const CONTRACT = Object.freeze({ duchy: Object.freeze({ tax: 0.1, levy: 0.25 }), county: Object.freeze({ tax: 0.25, levy: 0.5 }) });
export const kId = (/** @type {number} */ r) => `k.${r}`, dId = (/** @type {number} */ r) => `d.${r}`, cId = (/** @type {string} */ k) => `c.${k}`;
const RANK = Object.freeze({ kingdom: 3, duchy: 2, county: 1 });
export const rankOf = (/** @type {Title} */ t) => RANK[t.tier];
/** Who holds what, by person: made again each day it is asked on, never kept. */
export function index(/** @type {RealmState} */ s) {
  const holds = /** @type {Map<string, Title[]>} */ (new Map()), under = /** @type {Map<string, Title[]>} */ (new Map());
  for (const t of Object.values(s.titles)) {
    if (t.holder) { const l = holds.get(t.holder); if (l) l.push(t); else holds.set(t.holder, [t]); }
    if (t.liege) { const l = under.get(t.liege); if (l) l.push(t); else under.set(t.liege, [t]); }
  }
  for (const l of holds.values()) l.sort((a, b) => rankOf(b) - rankOf(a) || (a.id < b.id ? -1 : 1));
  Object.defineProperty(s, 'by', { value: { holds, under }, configurable: true, enumerable: false });
  return s;
}
export const heldBy = (/** @type {RealmState} */ s, /** @type {string} */ id) => s.by?.holds.get(id) ?? [];
export const primary = (/** @type {RealmState} */ s, /** @type {string} */ id) => heldBy(s, id)[0] ?? null;
export const under = (/** @type {RealmState} */ s, /** @type {string} */ title) => s.by?.under.get(title) ?? [];
/** The person a person serves, or null. */
export function liegeOf(/** @type {RealmState} */ s, /** @type {string} */ id) {
  for (const t of heldBy(s, id)) { const l = t.liege ? s.titles[t.liege] : null; if (l?.holder && l.holder !== id) return l.holder; }
  return null;
}
/** The living who serve somebody, each once. */
export const vassalsOf = (/** @type {RealmState} */ s, /** @type {string} */ id) => [...new Set(heldBy(s, id).flatMap((t) => under(s, t.id)).map((t) => t.holder))].filter((x) => !!x && x !== id && (isPlayer(x) || alive(s.chars[/** @type {string} */ (x)])));
/** Whether `a` stands over `b`, however far. */
export function over(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b) { let t = s.titles[b]?.liege ?? null; for (let i = 0; t && i < 4; i++) { if (t === a) return true; t = s.titles[t]?.liege ?? null; } return false; }
/** Soldiers a title can call: its own, and what those under it owe. */
export function levyOf(/** @type {RealmState} */ s, /** @type {Record<string, number>} */ men, /** @type {string} */ id, depth = 0) {
  const t = s.titles[id]; if (!t) return 0;
  let n = t.tier === 'county' ? men[id] ?? 0 : 0;
  if (depth < 3) for (const u of under(s, id)) n += levyOf(s, men, u.id, depth + 1) * (u.holder && u.holder === t.holder ? 1 : u.contract.levy);
  return n;
}
export function claim(/** @type {Title} */ t, /** @type {string} */ by, /** @type {'blood'|'forged'|'taken'} */ kind, /** @type {number} */ since) { if (t.holder !== by && !t.claims.some((c) => c.by === by)) { t.claims.push({ by, kind, since }); if (t.claims.length > 6) t.claims.shift(); } }
/** Whether `a` may march on `b` and why: [cause, title] or null. */
export function causeFor(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b) {
  const mine = heldBy(s, a), theirs = heldBy(s, b);
  for (const t of theirs) if (t.claims.some((c) => c.by === a)) return /** @type {const} */ (['claim', t]);
  for (const t of theirs) if (t.deJure && mine.some((m) => m.id === t.deJure) && t.liege !== t.deJure) return /** @type {const} */ (['dejure', t]);
  return null;
}
