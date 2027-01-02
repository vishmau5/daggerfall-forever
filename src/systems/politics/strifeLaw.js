// @ts-check
// THE REALM IN DANGER, THE LAW (Daggerfall Ultimate): what makes a great realm as fragile as a small one. The right to rule, honour and dread and what
// is never forgiven, what each lord who serves the player wants, the seats of the small council and who abuses them, factions, who rides in a civil war and who
// waits, how a realm is divided among heirs, blood feuds, hostages, what a peace costs, who joins a coalition, and winters nobody can count. Pure:
// realmRule.js, realmLords.js, realmWar.js, realmPeace.js and longWinter.js play it.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';

const has = (/** @type {number} */ p, /** @type {number} */ trait) => C.traitsOf(p).includes(trait);
const BRAVE = 0, CRAVEN = 1, GREEDY = 3, HONEST = 4, DECEITFUL = 5, JUST = 6, CALM = 8, WRATHFUL = 9, AMBITIOUS = 10, CONTENT = 11, TRUSTING = 12, PARANOID = 13, KIND = 14, CRUEL = 15;

// ---- the right to rule
/** How a settlement came to its lord, and what that is worth: `lg` to the right to rule, for each of its weight. */
export const RIGHTS = Object.freeze({ born: 5, vote: 4, charter: 4, dejure: 3, gift: 2, claim: 1, treaty: 1, won: -1, forged: 0, sword: -6 });
/** @typedef {keyof typeof RIGHTS} Right */
/** What a cause of war leaves behind once the town is taken. */
export const rightOf = (/** @type {string} */ cause) => /** @type {Right} */ (({ reconquest: 'claim', claim: 'claim', defence: 'won', king: 'won', free: 'won', none: 'sword' })[cause] ?? 'sword');
export const BLESS_DAYS = 90, BLESS_GIVES = 12;
/** `lands` [{ right, worth }]; `crown` they wear a province's; `new_` days since the last succession, or null. Of 100. */
export function legitimacy(/** @type {{ lands: { right: Right, worth: number }[], honour: number, brands: number, blessed: boolean, crown: boolean, unsure: number, deeds?: number }} */ x) {
  let n = 50, all = 0, sum = 0;
  for (const l of x.lands) { const w = Math.sqrt(Math.max(1, l.worth)); all += w; sum += RIGHTS[l.right] * w; }
  if (all) n += (sum / all) * 4 + Math.min(0, sum);   // the share of it that is rightful, and the bare weight of what is not
  n += (x.honour - 50) / 4 - x.brands * 8 + (x.blessed ? BLESS_GIVES : 0) + (x.crown ? 10 : 0) - x.unsure + (x.deeds ?? 0);
  return L.clamp(Math.round(n), 0, 100);
}
/** How much more, or less, a conquest frightens for who did it. */
export const fearFactor = (/** @type {number} */ lg) => L.clamp(1.5 - lg / 100, 0.6, 1.5);
export const charterGold = (/** @type {L.Place} */ p, /** @type {number} */ likes) => Math.round(C.landWorth(p) * 350 * L.clamp(1.3 - likes / 100, 0.5, 2) / 10) * 10;
export const blessGold = (/** @type {number} */ level, /** @type {number} */ brands) => (300 + level * 60) * (1 + brands);

// ---- honour and dread, and what is never forgiven
export const DEEDS = Object.freeze(/** @type {Record<string, { h: number, d: number }>} */ ({
  kept: { h: 4, d: 0 }, broke: { h: -20, d: 4 }, pardon: { h: 8, d: -6 }, punish: { h: -2, d: 10 }, execute: { h: -6, d: 16 }, sack: { h: -6, d: 10 }, spare: { h: 5, d: -3 },
  yield: { h: 2, d: -12 }, humble: { h: -4, d: 9 }, guest: { h: -40, d: 30 }, kin: { h: -35, d: 20 }, child: { h: -35, d: 30 }, returned: { h: 6, d: -2 }, warded: { h: 3, d: 0 }, murder: { h: -12, d: 10 }, expose: { h: -3, d: 5 }, blessed: { h: 2, d: 0 } }));
export const TABOOS = Object.freeze(['guest', 'kin', 'child']);
export const PENANCE_DAYS = 120;
/** A day's drift: honour heals slowly, dread fades. */
export const drift = (/** @type {number} */ h, /** @type {number} */ d) => ({ h: h + Math.sign(50 - h) * Math.min(Math.abs(50 - h), h < 50 ? 0.1 : 0.05), d: Math.max(0, d - 0.25) });
/** What a lord makes of the player's name for honour and for dread. */
export function nameThinks(/** @type {number} */ p, /** @type {number} */ honour, /** @type {number} */ dread) {
  const h = (honour - 50) * (has(p, HONEST) || has(p, JUST) ? 0.5 : has(p, DECEITFUL) ? 0.1 : 0.3), d = -dread * (has(p, KIND) ? 0.4 : has(p, CRUEL) ? 0 : 0.15);
  return Math.round(h + d);
}
/** Dread keeps a craven lord in line, and provokes a brave one. */
export const cowed = (/** @type {number} */ p, /** @type {number} */ dread) => Math.round(dread * (has(p, CRAVEN) ? 0.4 : has(p, BRAVE) || has(p, WRATHFUL) ? -0.05 : 0.18));

// ---- the lords who serve: what each wants
export const WANTS = Object.freeze(['gold', 'dues', 'office', 'land', 'glory', 'peace', 'crown']);
/** @typedef {'gold'|'dues'|'office'|'land'|'glory'|'peace'|'crown'} Want */
/** What a lord sets their heart on, by what they are. */
export function wantOf(/** @type {number} */ p, /** @type {number} */ turn) {
  const pool = /** @type {Want[]} */ (['gold', 'dues', 'office', 'glory']);
  if (has(p, GREEDY)) pool.push('gold', 'gold', 'dues');
  if (has(p, AMBITIOUS)) pool.push('office', 'land', 'land', 'crown', 'crown');
  if (has(p, BRAVE) || has(p, WRATHFUL)) pool.push('glory', 'glory');
  if (has(p, CONTENT) || has(p, CALM) || has(p, CRAVEN)) pool.push('peace', 'peace', 'peace');
  if (has(p, DECEITFUL)) pool.push('office', 'office');
  return pool[mix(p, 0x3a7 + turn) % pool.length];
}
export const WANT_DAYS = 30, WANT_REST = 24;
export const wantGold = (/** @type {L.Place} */ p, /** @type {number} */ level) => Math.round((150 + level * 30) * Math.sqrt(C.landWorth(p)) / 10) * 10;
/** A realm past what one hand can hold: the more of it there is, the less each of its lords is held. */
export const strainOf = (/** @type {number} */ towns, /** @type {number} */ vassals) => Math.min(40, Math.max(0, (towns + vassals * 0.7 - 2) * 4));
/** Of 100, how loyal one who serves is. `kind` 'vassal' or 'captain' (who holds a town of the player's for them). */
export function loyaltyOf(/** @type {{ p: number, kind: string, opinion: number, trust: number, rep: number, mood: number, strain: number, lg: number, dread: number, seat: boolean, unsure: number, hostage: boolean, kin?: boolean, winter?: number }} */ x) {
  const born = (has(x.p, HONEST) ? 8 : 0) + (has(x.p, CONTENT) ? 8 : 0) + (has(x.p, TRUSTING) ? 4 : 0) - (has(x.p, AMBITIOUS) ? 12 : 0) - (has(x.p, DECEITFUL) ? 7 : 0) - (has(x.p, PARANOID) ? 4 : 0);
  const base = x.kind === 'captain' ? 62 + x.rep * 0.15 : 52 + x.opinion * 0.45 + (x.trust - 45) * 0.15;
  return L.clamp(Math.round(base + born + x.mood - x.strain * (x.kind === 'captain' ? 0.8 : 1) + (x.lg - 50) * 0.35 + cowed(x.p, x.dread) + (x.seat ? 16 : 0) - x.unsure + (x.hostage ? 22 : 0) + (x.kin ? 12 : 0) - (x.winter ?? 0)), 0, 100);
}

// ---- the small council
export const SEATS = Object.freeze(/** @type {const} */ (['hand', 'coin', 'war', 'whispers']));
export const seatSkill = (/** @type {number} */ p, /** @type {string} */ seat) => L.clamp(5 + (mix(p, seat.length * 131) % 11) + Math.round((seat === 'war' ? C.does(C.traitsOf(p), 'war') : seat === 'coin' ? C.does(C.traitsOf(p), 'tax') : C.does(C.traitsOf(p), 'scheme')) / 3), 1, 20);
/** What a minister does behind the player's back: null, or what. */
export function treachery(/** @type {number} */ p, /** @type {string} */ seat, /** @type {number} */ loyal) {
  const line = 42 + (has(p, DECEITFUL) ? 14 : 0) + (has(p, GREEDY) && seat === 'coin' ? 14 : 0) + (has(p, AMBITIOUS) && seat === 'hand' ? 12 : 0) - (has(p, HONEST) ? 25 : 0);
  return loyal >= line ? null : seat === 'coin' ? 'skims' : seat === 'war' ? 'leaks' : seat === 'whispers' ? 'hides' : 'plots';
}
export const SKIM = 0.03;
export const auditChance = (/** @type {number} */ power, /** @type {number} */ skill) => L.clamp(Math.round(45 + power * 0.5 - skill * 1.5), 15, 90);

// ---- factions
export const JOINS_AT = 36, LEAVES_AT = 48, WAITS_AT = 58, DARES_AT = 0.8, DARE_DAYS = 6, ANSWER_DAYS = 6, FACTION_MOST = 3;
/** What those who have had enough ask for. */
export function causeOf(/** @type {number} */ p, /** @type {string} */ want, /** @type {string} */ kind, /** @type {boolean} */ rival) {
  if (want === 'crown' || (rival && has(p, AMBITIOUS))) return 'claim';
  if (kind === 'captain') return mix(p, 0x91) % 2 && rival ? 'claim' : 'free';
  return want === 'dues' || want === 'gold' || want === 'peace' ? 'dues' : mix(p, 0x92) % 3 ? 'free' : 'dues';
}

// ---- civil war: who rides, and who waits
/** Where a house stands when the realm breaks: 1 the crown's, -1 the rebels', 0 it waits to see who wins. `score` the crown's so far. */
export function rides(/** @type {number} */ loyal, /** @type {number} */ p, /** @type {number} */ score) {
  const lean = loyal + score * (has(p, CRAVEN) || has(p, DECEITFUL) ? 0.7 : has(p, HONEST) || has(p, BRAVE) ? 0.15 : 0.4);
  return lean >= WAITS_AT + 4 ? 1 : lean < JOINS_AT - 6 ? -1 : 0;
}
/** Whether a bannerman is there in time: those who are not sure find the roads bad. */
export const late = (/** @type {number} */ loyal, /** @type {number} */ dice) => dice % 100 < L.clamp(85 - loyal, 5, 60);
export const WAR_SEND = 0.35, CIVIL_DAYS = 90, CIVIL_MARCH = 7, CIVIL_WON = 60;

// ---- who follows
export const LAWS = Object.freeze(['partition', 'eldest', 'vote']);
/** A realm among `n` heirs, the first the player: lists of keys. The chief seat, and as much as anybody gets, is the first's; under one heir all of it. */
export function divide(/** @type {{ k: string, worth: number, home?: boolean }[]} */ lands, /** @type {number} */ n, /** @type {string} */ law) {
  const out = /** @type {string[][]} */ (Array.from({ length: Math.max(1, n) }, () => [])), sum = out.map(() => 0);
  const all = [...lands].sort((a, b) => Number(!!b.home) - Number(!!a.home) || b.worth - a.worth || (a.k < b.k ? -1 : 1));
  if (law !== 'partition' || n < 2) return [all.map((x) => x.k), ...out.slice(1)];
  all.forEach((x, i) => { let to = 0; if (i) for (let j = 1; j < n; j++) if (sum[j] < sum[to] * (to ? 1 : 0.7)) to = j; out[to].push(x.k); sum[to] += x.worth; });
  return out;
}
export const UNSURE_DAYS = 60, UNSURE = 16;
export const unsureOf = (/** @type {number|null} */ since, /** @type {number} */ day) => (since == null || day - since >= UNSURE_DAYS || day < since ? 0 : Math.round(UNSURE * (1 - (day - since) / UNSURE_DAYS)));
/** Of a dead king's land: how many would be king (1 nobody disputes it), and whether its custom divides it. */
export const claimants = (/** @type {number} */ r, /** @type {number} */ d, /** @type {boolean} */ bastard) => (bastard ? 2 + (mix(r, d) % 2) : mix(mix(r, d), 0x5c1) % 100 < 60 ? 2 + (mix(r, d ^ 9) % 2) : 1);
export const divides = (/** @type {number} */ r) => mix(r + 1, 0x9a17) % 3 === 0;
export const KING_STRIFE_DAYS = 50, KING_STRIFE_EVERY = 6, KING_STRIFE_WON = 50;
/** One heir in four of a crown is no child of the king's. */
export const bastard = (/** @type {number} */ kingP) => mix(kingP, 0xba5) % 100 < 28;

// ---- blood feuds
export const FEUD_NEEDS = 60;   // days before blood money is taken
export const bloodGold = (/** @type {L.Place} */ p, /** @type {number} */ level) => Math.round((400 + level * 80) * Math.sqrt(C.landWorth(p)) / 50) * 50;
export const feudActs = (/** @type {number} */ seed, /** @type {number} */ d) => mix(mix(seed, d), 0xfe0d) % 100 < 4;

// ---- hostages
export const WARD_TURNS = 100;   // days in another's hall before a ward is more theirs than yours
/** How far a ward has turned, of 100. */
export const turned = (/** @type {number} */ days) => L.clamp(Math.round((days / WARD_TURNS) * 100), 0, 100);

// ---- the table: what each thing asked costs of the score
export const TERMS = Object.freeze({ gold: 15, ransom: 30, serve: 30, cede: 40, free: 20, hostage: 20, humble: 15, keep: 15, ward: -25 });
/** `taken` [cost]: what is asked together. The first is at its price, each after it a fifth dearer, so nobody is undone in one peace. */
export const bill = (/** @type {number[]} */ taken) => { const up = taken.filter((x) => x > 0).sort((a, b) => b - a); return Math.round(up.reduce((s, x, i) => s + x * (1 + i * 0.2), 0) + taken.filter((x) => x < 0).reduce((s, x) => s + x, 0)); };

// ---- coalitions
export const COAL_AT = 40, COAL_ENDS = 22, COAL_MOST = 8, COAL_MARCH = 9, COAL_SEND = 0.3;
/** Whether a lord would swear against the player. */
export const swears = (/** @type {number} */ opinion, /** @type {number} */ fear, /** @type {number} */ brands) => fear + brands * 10 - opinion * 0.6 >= COAL_AT + 10 && opinion < 15;

// ---- winters nobody can count
export const ERA = 300, EPOCH_SEED = 0x51a7e;
/** @typedef {{ s: 'summer'|'autumn'|'winter'|'spring', from: number, to: number, hard: number, era: number }} Season */
/** The season a day falls in: an era is one turn of the wheel, and no two have winters of one length. The same in every game. */
export function seasonAt(/** @type {number} */ day) {
  const era = Math.floor(day / ERA), start = era * ERA, dice = mix(era + 7, EPOCH_SEED), winter = 30 + (dice % 91), autumn = 15 + ((dice >>> 8) % 20), spring = 15 + ((dice >>> 13) % 15), hard = ((dice >>> 18) % 100) / 100;
  const summer = ERA - winter - autumn - spring, at = day - start;
  const cut = /** @type {const} */ ([['summer', summer], ['autumn', autumn], ['winter', winter], ['spring', spring]]);
  let from = start;
  for (const [s, n] of cut) { if (at < from - start + n) return /** @type {Season} */ ({ s, from, to: from + n, hard, era }); from += n; }
  return /** @type {Season} */ ({ s: 'spring', from: start + ERA - spring, to: start + ERA, hard, era });
}
/** What the old people say of when it ends: two guesses, neither sure, the truth between them more often than not. */
export function guess(/** @type {Season} */ x, /** @type {number} */ day) {
  const left = x.to - day, a = mix(x.era, x.s.length + 3) % 40, b = 20 + (mix(x.era, x.s.length + 5) % 50);
  return [Math.max(1, Math.round(left * (0.6 + a / 100))), Math.max(3, Math.round(left * (1.1 + b / 100)) + 4)];
}
export const HARVEST = Object.freeze({ summer: 1.3, autumn: 0.9, winter: 0.15, spring: 0.7 });
/** What a town eats of its store in a winter's day, and what of it on half rations. */
export const eats = (/** @type {number} */ folk, /** @type {number} */ men, /** @type {number} */ hard, half = false) => (folk * 0.006 + men * 0.03) * (0.7 + hard * 0.6) * (half ? 0.5 : 1);
/** Of an army on the road in winter, how many are left after one more day; the far north is worst. */
export const marchLeft = (/** @type {number} */ n, /** @type {number} */ hard, /** @type {boolean} */ north) => Math.max(1, Math.floor(n * (1 - (0.06 + hard * 0.08) * (north ? 1.8 : 1))));
export const grainGold = (/** @type {number} */ n, /** @type {string} */ s, /** @type {number} */ hard) => Math.round(n * ({ summer: 1, autumn: 1.3, winter: 3 + hard * 2, spring: 2 })[/** @type {'summer'} */ (s)]);

// ---- what is kept: the player's own, but for `su` (co-op: one history)
/** rt { town: Right }, h honour, dr dread, br [{ t, d }] what is never forgiven, bl blessed until, lb the deeds' own mark on the right to rule, un the last succession's day, law
 *  m { town: { p, w, d, n, i } } each lord's want, since when, their mood, which want it is    cn { seat: town }   cf { seat: day it was found out }
 *  f [{ t, k: [towns], d, u the ultimatum's day, kin }]   cw { t, d, k: [towns], n the crown's score, nx, kin, back, sd: { town: side } }   low dues are low until
 *  co { region: { k: [towns], d, n, nx, war } }   fd { town: { d, why } }   hs [{ k, p, n, d }] held   hg [{ id, k, d }] given   bd { region: 1 } bastards known
 *  su { region: { d, u, n, nx, c: [{ k, p, why, back }], sd, me } } crowns in dispute   q [{ t, ... }] to be asked   rat rations */
export const freshStrife = () => ({ rt: /** @type {Record<string, Right>} */ ({}), h: 50, dr: 0, br: /** @type {any[]} */ ([]), bl: 0, lb: 0, un: /** @type {number|null} */ (null), law: 'partition', m: /** @type {Record<string, any>} */ ({}), cn: /** @type {Record<string, string>} */ ({}), cf: /** @type {Record<string, number>} */ ({}),
  f: /** @type {any[]} */ ([]), cw: /** @type {any} */ (null), low: 0, co: /** @type {Record<string, any>} */ ({}), fd: /** @type {Record<string, any>} */ ({}), hs: /** @type {any[]} */ ([]), hg: /** @type {any[]} */ ([]), bd: /** @type {Record<string, number>} */ ({}), su: /** @type {Record<string, any>} */ ({}), q: /** @type {any[]} */ ([]), rat: 0 });
const KEY = /^-?\d+,-?\d+$/, obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), num = (/** @type {any} */ v, a = 0, b = 100, or = 0) => (Number.isFinite(Number(v)) && v != null ? L.clamp(Number(v), a, b) : or), day = (/** @type {any} */ v) => (Number.isInteger(v) ? v : 0);
const keys = (/** @type {any} */ v, n = 24) => (Array.isArray(v) ? [...new Set(v.filter((x) => KEY.test(String(x))))].slice(0, n) : []), each = (/** @type {any} */ v, /** @type {RegExp} */ re) => Object.entries(obj(v) ? v : {}).filter(([k]) => re.test(k));
const sides = (/** @type {any} */ v) => Object.fromEntries(each(v, KEY).filter(([, n]) => [-1, 0, 1, 2, 3].includes(Number(n))).map(([k, n]) => [k, Number(n)]));
/** A crown in dispute, as it may be kept or told. */
export function cleanDispute(/** @type {any} */ x) {
  if (!obj(x) || !Number.isInteger(x.d) || !Number.isInteger(x.u) || !Array.isArray(x.c)) return null;
  const c = x.c.filter((/** @type {any} */ y) => obj(y) && KEY.test(String(y.k)) && Number.isInteger(y.p)).slice(0, 3).map((/** @type {any} */ y) => ({ k: y.k, p: y.p, why: String(y.why ?? 'blood').slice(0, 12), s: num(y.s, 0, 200), ...(Number.isInteger(y.back) ? { back: y.back } : {}) }));
  return c.length < 2 ? null : { d: x.d, u: x.u, nx: day(x.nx), c, sd: sides(x.sd), ...(Number.isInteger(x.me) && x.me >= 0 && x.me < c.length ? { me: x.me } : {}), ...(x.bs ? { bs: 1 } : {}) };
}
export function cleanStrife(/** @type {any} */ v) {
  const s = freshStrife();
  if (!obj(v)) return s;
  for (const [k, x] of each(v.rt, KEY)) if (Object.hasOwn(RIGHTS, String(x))) s.rt[k] = /** @type {Right} */ (x);
  s.h = num(v.h, 0, 100, 50); s.dr = num(v.dr); s.bl = day(v.bl); s.lb = num(v.lb, -40, 40); s.un = Number.isInteger(v.un) ? v.un : null; s.low = day(v.low); s.rat = v.rat ? 1 : 0;
  if (LAWS.includes(v.law)) s.law = v.law;
  if (Array.isArray(v.br)) s.br = v.br.filter((/** @type {any} */ x) => obj(x) && TABOOS.includes(x.t) && Number.isInteger(x.d)).slice(-6).map((/** @type {any} */ x) => ({ t: x.t, d: x.d }));
  for (const [k, x] of each(v.m, KEY)) if (obj(x) && Number.isInteger(x.p)) s.m[k] = { p: x.p, w: WANTS.includes(x.w) ? x.w : null, d: day(x.d), n: num(x.n, -60, 60), i: day(x.i) };
  for (const x of SEATS) { if (KEY.test(String(v.cn?.[x]))) s.cn[x] = v.cn[x]; if (Number.isInteger(v.cf?.[x])) s.cf[x] = v.cf[x]; }
  if (Array.isArray(v.f)) s.f = v.f.filter((/** @type {any} */ x) => obj(x) && ['dues', 'free', 'claim'].includes(x.t)).slice(0, FACTION_MOST).map((/** @type {any} */ x) => ({ t: x.t, k: keys(x.k), d: day(x.d), ...(Number.isInteger(x.u) ? { u: x.u } : {}), ...(Number.isInteger(x.hot) ? { hot: x.hot } : {}), ...(typeof x.kin === 'string' ? { kin: x.kin } : {}) }));
  if (obj(v.cw) && ['dues', 'free', 'claim'].includes(v.cw.t) && keys(v.cw.k).length) s.cw = { t: v.cw.t, d: day(v.cw.d), k: keys(v.cw.k), n: num(v.cw.n, -100, 100), nx: day(v.cw.nx), sd: sides(v.cw.sd), ...(typeof v.cw.kin === 'string' ? { kin: v.cw.kin } : {}), ...(Number.isInteger(v.cw.back) ? { back: v.cw.back } : {}) };
  for (const [r, x] of each(v.co, /^\d+$/)) if (obj(x) && keys(x.k).length) s.co[r] = { k: keys(x.k, COAL_MOST), d: day(x.d), n: num(x.n, -100, 100), nx: day(x.nx), ...(Number.isInteger(x.war) ? { war: x.war } : {}) };
  for (const [k, x] of each(v.fd, KEY)) if (obj(x)) s.fd[k] = { d: day(x.d), why: String(x.why ?? 'seat').slice(0, 12), ...(x.w ? { w: 1 } : {}) };
  if (Array.isArray(v.hs)) s.hs = v.hs.filter((/** @type {any} */ x) => obj(x) && KEY.test(String(x.k)) && Number.isInteger(x.p)).slice(0, 12).map((/** @type {any} */ x) => ({ k: x.k, p: x.p, d: day(x.d) }));
  if (Array.isArray(v.hg)) s.hg = v.hg.filter((/** @type {any} */ x) => obj(x) && KEY.test(String(x.k)) && typeof x.id === 'string').slice(0, 6).map((/** @type {any} */ x) => ({ id: x.id, k: x.k, d: day(x.d) }));
  for (const [r] of each(v.bd, /^\d+$/)) s.bd[r] = 1;
  for (const [r, x] of each(v.su, /^\d+$/)) { const y = cleanDispute(x); if (y) s.su[r] = y; }
  if (Array.isArray(v.q)) s.q = v.q.filter((/** @type {any} */ x) => obj(x) && typeof x.t === 'string').slice(-6);
  return s;
}
