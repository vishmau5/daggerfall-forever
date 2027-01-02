// @ts-check
// TOWN POLITICS, THE CROWNS' LAW (Daggerfall Ultimate): each province's king and when kings go to war; what gives a lord the right to
// march (casus belli); how a war is counted (war score) and what a peace costs; truces; how conquest frightens the neighbours
// (aggressive expansion); trust and favours; and the ways one settlement serves another. Pure: townCrown.js plays it.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import { cleanCourts } from './courtsLaw.js';

// ---- kings
/** A province's seat: the city of its own name, else its greatest settlement. */
export function seatOf(/** @type {L.Place[]} */ places, /** @type {string} */ name) {
  const kind = Math.min(...places.map((p) => p.type), 3), all = places.filter((p) => p.type === kind);
  return all.find((p) => p.name === name) ?? all.sort((a, b) => L.menOf(b) - L.menOf(a) || a.px - b.px || a.py - b.py)[0] ?? null;
}
export const KING_WAR_DAYS = 60, KING_MARCH_DAYS = 5, KING_REST = 90, KING_BATTLE_EVERY = 9;
/** The war a province's king begins on a day against one of `next`, or null: the same in every game. */
export function kingWarOf(/** @type {number} */ region, /** @type {number[]} */ next, /** @type {number} */ day) {
  const roll = mix(mix(day, region + 1), 0x4b1);
  if (roll % 100 >= 2 || !next.length) return null;
  const b = next[mix(roll, 1) % next.length];
  return { id: `${region}-${b}@${day}`, a: region, b, d: day, n: 0, cb: KING_CAUSES[mix(roll, 2) % KING_CAUSES.length], nx: day + 2 };
}
export const KING_CAUSES = Object.freeze(['claim', 'border', 'insult', 'reconquest']);
/** The province a banner is owed to first, and what each battle is worth to its winner. */
export const kingBattle = (/** @type {L.Place} */ p, /** @type {boolean} */ taken) => 15 + C.landWorth(p) * (taken ? 4 : 2);
export const kingPay = (/** @type {number} */ level, /** @type {number} */ deeds, /** @type {boolean} */ won) => Math.round((won ? 400 : 100) + level * 40 + deeds * (won ? 300 : 100));

// ---- casus belli
/** The rights to march, the best first: `ae` how much of a conquest's fear it brings, `rep` what the town minds, of a bare attack's. */
export const CAUSES = Object.freeze({
  reconquest: Object.freeze({ ae: 0.1, rep: 0.2 }), claim: Object.freeze({ ae: 0.5, rep: 0.35 }), defence: Object.freeze({ ae: 0.5, rep: 0.35 }),
  king: Object.freeze({ ae: 0.4, rep: 0.4 }), free: Object.freeze({ ae: 0.4, rep: 0.3 }), none: Object.freeze({ ae: 1, rep: 1 }) });
/** @typedef {keyof typeof CAUSES} Cause */
export const GRUDGE_DAYS = 90;

// ---- war score, peace and truce
export const SCORE = Object.freeze({ won: 15, lost: -15, held: 20, town: 10, land: 8, lostTown: -20, burn: 5 });
export const WAR_COLD = 60, TRUCE_DAYS = 60;
/** What a peace asks of the score: 0 is to stop as things stand. */
export const PEACE = Object.freeze({ white: -5, keep: 15, gold: 20, serve: 35, cede: 50 });
export const peaceGold = (/** @type {number} */ fee, /** @type {number} */ score) => Math.round(fee * (0.3 + Math.max(0, score) / 100));
export const buyOff = (/** @type {number} */ fee, /** @type {number} */ score) => Math.round(fee * (0.5 + Math.max(0, -score) / 100));

// ---- aggressive expansion
export const AE_PER = 10, AE_FADE = 0.4, AE_FEARED = 50, AE_MOST = 100;
export const fearOf = (/** @type {L.Place} */ p, /** @type {Cause} */ cause, truce = false) => C.landWorth(p) ** 0.6 * AE_PER * CAUSES[cause].ae * (truce ? 2 : 1);

// ---- trust and favours
/** How far a person trusts anybody, before anything has passed. */
export const trustBorn = (/** @type {number} */ p) => { const tr = C.traitsOf(p); return 40 + (tr.includes(12) ? 10 : 0) - (tr.includes(13) ? 15 : 0) + (tr.includes(4) ? 5 : 0) - (tr.includes(5) ? 5 : 0); };
export const FAVOR = Object.freeze({ gold: 15, men: 20, word: 15, call: 10, claim: 35, land: 60 });

// ---- subjects
/** `gold` of its taxes, `men` what it sends of what a vassal does, `want` how much it chafes. */
export const SUBJECTS = Object.freeze([null, Object.freeze({ id: 'vassal', gold: 0.25, men: 1, want: 0 }), Object.freeze({ id: 'march', gold: 0.05, men: 1.5, want: -10 }), Object.freeze({ id: 'tributary', gold: 0.4, men: 0, want: -5 })]);
export const subjectOf = (/** @type {any} */ v) => SUBJECTS[v === 2 || v === 3 ? v : 1] ?? /** @type {any} */ (SUBJECTS[1]);
export const JOIN_DAYS = 60;
export const joinGold = (/** @type {L.Place} */ p) => C.landWorth(p) * 500;
/** Of 100, how much a subject wishes to be free. */
export const wantsOut = (/** @type {{ opinion: number, trust: number, theirs: number, mine: number, fear: number, kind: number }} */ x) =>
  L.clamp(Math.round(40 - x.opinion / 2 - (x.trust - 40) / 2 + Math.min(40, (x.theirs / Math.max(1, x.mine)) * 30) + x.fear / 4 + subjectOf(x.kind).want), 0, 100);
export const RISES_AT = 75;

// ---- what is kept: the player's own, but for `kw` (co-op: one history, told by townShare.js)
/** kw kings' wars { id, a, b, d, n: the score for a, cb, nx: the next march, side: 'a'|'b' mine, ct my deeds, no: asked }   kt { 'a-b': the day kings may fight again }
 *  dw { town: { d, g: what I came for, cb, n: the score, l: the last blow } }   truce { town: until }   ae { region: n }   tf { person: { t, f } }   lost { town: day }   gr { town: day }   vd { town: since when mine } */
export const freshCrown = () => ({ kw: /** @type {any[]} */ ([]), kt: /** @type {Record<string, number>} */ ({}), dw: /** @type {Record<string, any>} */ ({}), truce: /** @type {Record<string, number>} */ ({}), ae: /** @type {Record<string, number>} */ ({}),
  tf: /** @type {Record<string, any>} */ ({}), lost: /** @type {Record<string, number>} */ ({}), gr: /** @type {Record<string, number>} */ ({}), vd: /** @type {Record<string, number>} */ ({}) });
const KEY = /^-?\d+,-?\d+$/, isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), num = (/** @type {any} */ v, a = -100, b = 100) => L.clamp(Number(v) || 0, a, b);
export function cleanKingWar(/** @type {any} */ w) {
  if (!isObj(w) || typeof w.id !== 'string' || !/^\d+-\d+@\d+$/.test(w.id) || ![w.a, w.b, w.d, w.nx].every(Number.isInteger) || w.id !== `${w.a}-${w.b}@${w.d}`) return null;
  return { id: w.id, a: w.a, b: w.b, d: w.d, n: num(w.n), cb: KING_CAUSES.includes(w.cb) || w.cb === 'betrayal' ? w.cb : 'border', nx: w.nx, v: num(w.v, 0, 1e6), ...(w.side === 'a' || w.side === 'b' ? { side: w.side } : {}), ...(w.ct > 0 ? { ct: num(w.ct, 0, 99) } : {}), ...(w.no ? { no: 1 } : {}), ...(w.lv ? { lv: 1 } : {}) };
}
export function cleanCrown(/** @type {any} */ v) {
  const c = freshCrown();
  if (!isObj(v)) return c;
  if (Number.isInteger(v.bn)) /** @type {any} */ (c).bn = v.bn;
  if (isObj(v.ks)) /** @type {any} */ (c).ks = cleanCourts(v.ks);   // THE KINGS' COURTS (kingCourts.js)
  if (Array.isArray(v.kw)) c.kw = v.kw.map(cleanKingWar).filter(Boolean).slice(0, 12);
  for (const [k, n] of Object.entries(isObj(v.kt) ? v.kt : {})) if (/^\d+-\d+$/.test(k) && Number.isInteger(n)) c.kt[k] = Number(n);
  for (const f of /** @type {const} */ (['truce', 'lost', 'gr', 'vd'])) for (const [k, n] of Object.entries(isObj(v[f]) ? v[f] : {})) if (KEY.test(k) && Number.isInteger(n)) c[f][k] = Number(n);
  for (const [k, n] of Object.entries(isObj(v.ae) ? v.ae : {})) if (/^\d+$/.test(k) && Number(n) > 0) c.ae[k] = num(n, 0, AE_MOST);
  for (const [k, x] of Object.entries(isObj(v.tf) ? v.tf : {})) if (/^\d+$/.test(k) && isObj(x)) c.tf[k] = { t: num(x.t), f: num(x.f, 0) };
  for (const [k, x] of Object.entries(isObj(v.dw) ? v.dw : {})) if (KEY.test(k) && isObj(x) && KEY.test(String(x.g)) && Number.isInteger(x.d)) c.dw[k] = { d: x.d, g: x.g, cb: Object.hasOwn(CAUSES, String(x.cb)) ? x.cb : 'none', n: num(x.n), l: Number.isInteger(x.l) ? x.l : x.d };
  return c;
}
