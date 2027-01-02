// @ts-check
// TOWN POLITICS, THE LAW (Daggerfall Ultimate): what every city, town and village of the Bay is, with no game round it.
//
// A settlement's people, soldiers, lord, laws and elections are all worked out of its place on the map and the day, so thousands
// of them cost nothing and nothing is kept for one the player never touched. What the player or a war changed is a RECORD, laid over
// that (townPolitics.js keeps the records and saves them):
//   s, v   soldiers and villagers, where fewer than its own number stand     l   the lord: { me, name } a player, { p } a person's seed
//   w      the laws a player set           own  the settlement that conquered it, od the day it fell
//   g      its treasury                    c    this term's campaign: { term, me: { [who]: { n, pts } }, back: [0,0,0] }
//   d      the last day counted            r    the record's turn (co-op: the later one stands)
import { mix } from '../cityEvents/cityEventLaw.js';
import { techDoes, techsOf } from './growthLaw.js';
import { wildMen } from './realmLaw.js';
import { diluted, housed, skillOf } from './townWorks.js';
import * as V from './villageLaw.js';

/** @typedef {{ name: string, region: number, px: number, py: number, type: number, wild?: string }} Place   `wild` who holds it, where it is no settlement (realmLaw.js) */
export const TERM_DAYS = 30;
export const OCCUPIED_DAYS = 60;   // a town another town's lord holds rises free after so long
export const MARCH_DAYS = 2;
export const MARCH_REACH = 14;   // map pixels a village's soldiers march
export const LEVY = 1.5;
export const VAULT_DAYS = 40;
/** By LOCATION_TYPES: a city, a town (the maps' hamlet), a village. */
export const KINDS = Object.freeze([
  Object.freeze({ id: 'city', folk: [600, 900], men: [60, 60], fee: 5000, level: 8, gift: 1000 }),
  Object.freeze({ id: 'town', folk: [120, 180], men: [16, 20], fee: 1500, level: 5, gift: 300 }),
  Object.freeze({ id: 'village', folk: [40, 70], men: [6, 10], fee: 400, level: 2, gift: 100 }),
  Object.freeze({ id: 'wild', folk: [30, 20], men: [6, 6], fee: 400, level: 2, gift: 60 }),   // land taken back from the wild lands: settlers come
]);
export const kindOf = (/** @type {Place} */ p) => KINDS[p.type] ?? KINDS[2];
export const keyOf = (/** @type {{ px: number, py: number }} */ p) => `${p.px},${p.py}`;
export const seedOf = (/** @type {{ px: number, py: number }} */ p) => mix(p.px * 1000 + p.py, 0x7061);
const between = (/** @type {number[]} */ [low, span], /** @type {number} */ seed) => low + (seed % (span + 1));
export const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));

/** A settlement's own number of villagers and soldiers: the same every day. */
export const folkOf = (/** @type {Place} */ p) => between(kindOf(p).folk, mix(seedOf(p), 1));
export const menOf = (/** @type {Place} */ p) => between(kindOf(p).men, mix(seedOf(p), 2));

// ---- elections
export const termOf = (/** @type {number} */ seed, /** @type {number} */ day) => Math.floor((day + (seed % TERM_DAYS)) / TERM_DAYS);
/** The day this term ends and the next lord is chosen. */
export const electionDay = (/** @type {number} */ seed, /** @type {number} */ day) => (termOf(seed, day) + 1) * TERM_DAYS - (seed % TERM_DAYS);
const rival = (/** @type {number} */ seed, /** @type {number} */ term, /** @type {number} */ i) => mix(mix(seed, term), i);
/** A third of the settlements pass from parent to child and hold no vote. */
export const inherited = (/** @type {number} */ seed) => mix(seed, 0x4e2) % 100 < 33;
/** Whether a term begins with another lord: voted out, or dead where the seat is inherited. */
const turnsOut = (/** @type {number} */ seed, /** @type {number} */ term) => mix(mix(seed, term), 9) % 100 < (inherited(seed) ? 5 : 35);
/** The person (a seed) who is lord in a term nobody meddled with. */
export function bornLord(/** @type {number} */ seed, /** @type {number} */ term) {
  let at = term;
  for (let i = 0; i < 240 && !turnsOut(seed, at); i++) at--;
  return rival(seed, at, 1);
}
/** THE REALM SIMULATION (realmSimPorts.js): who sits in a settlement nobody has a record of, where somebody is known to; null: as its own seed has it. */
let source = /** @type {((p: Place) => { p: number, n?: string, nt?: number }|null)|null} */ (null);
export function setLordSource(/** @type {typeof source} */ fn) { source = fn; }
/** Who the lord is: `{ me, name }` or `{ p }`. */
export function lordOfTown(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  if (rec?.l) return rec.l;
  const known = source?.(p); if (known) return known;
  const seed = seedOf(p);
  return { p: bornLord(seed, termOf(seed, day)) };
}
/**
 * The vote as it stands: the lord, two rivals, and every player who stands. `votes` are shares of 100. Untouched, it falls
 * as the town's own seed has it, so an election nobody meddled with ends the same for everyone.
 */
export function ballot(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  const seed = seedOf(p), term = termOf(seed, day), next = term + 1, camp = rec?.c?.term === term ? rec.c : null;
  const lord = lordOfTown(p, rec, day), out = turnsOut(seed, next), roll = (/** @type {number} */ i) => mix(mix(seed, next), 20 + i) % 9;
  const back = camp?.back ?? [0, 0, 0];
  const list = [
    { who: lord, sits: true, back: 0, w: (out ? 30 : 46) + roll(0) + back[0] },
    { who: { p: rival(seed, next, 1) }, sits: false, back: 1, w: (out ? 46 : 28) + roll(1) + back[1] },
    { who: { p: rival(seed, next, 2) }, sits: false, back: 2, w: 16 + roll(2) + back[2] },
  ];
  for (const [me, c] of Object.entries(camp?.me ?? {})) {
    const pts = Math.max(0, Number(/** @type {any} */ (c).pts) || 0);
    if (lord.me === me) list[0].w += pts;   // the lord in office speaks for the seat already held
    else list.push({ who: { me, name: /** @type {any} */ (c).n }, sits: false, back: -1, w: pts });
  }
  const all = list.reduce((n, c) => n + Math.max(0, c.w), 0) || 1;
  return list.map((c) => ({ ...c, votes: Math.round((Math.max(0, c.w) / all) * 100) })).sort((a, b) => b.w - a.w);
}
/** What a player's name is worth at the vote before a word is said. */
export const standingVotes = (/** @type {number} */ rep, /** @type {number} */ level) => Math.round(clamp(rep, 0, 100) * 0.35 + Math.min(20, level));

// ---- laws
export const LAWS = Object.freeze({ tax: 3, curfew: 2, arms: 2, levy: 2, vote: 2 });
/** The laws a lord who is no player lays down. */
export function lawsOfPerson(/** @type {number} */ p) {
  const r = mix(p, 0x1a3) % 100;
  return { tax: r < 25 ? 2 : r < 50 ? 0 : 1, curfew: mix(p, 5) % 100 < 15 ? 1 : 0, arms: mix(p, 6) % 100 < 15 ? 1 : 0, levy: mix(p, 7) % 100 < 20 ? 1 : 0, vote: 1 };
}
export function lawsOf(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  if (rec?.w) return rec.w;
  const l = lordOfTown(p, rec, day);
  return l.me ? { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 1 } : { ...lawsOfPerson(l.p), levy: p.wild ? 0 : lawsOfPerson(l.p).levy, vote: p.wild || inherited(seedOf(p)) ? 0 : 1 };
}
/** The soldiers a town keeps under its laws, and those who stand. */
export const menMost = (/** @type {Place} */ p, /** @type {any} */ laws, /** @type {any} */ rec = null) => Math.round((p.wild && !rec?.l ? wildMen(p) : menOf(p)) * (laws.levy ? LEVY : 1) * housed(rec));
export function menNow(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  const most = menMost(p, lawsOf(p, rec, day), rec);
  return Math.min(most, rec?.s ?? most);
}
export const folkNow = (/** @type {Place} */ p, /** @type {any} */ rec) => p.wild && !rec?.l ? 0 : Math.min(folkOf(p), rec?.v ?? folkOf(p));
/** Gold a day into a player lord's treasury: the villagers' tax less the soldiers' keep. */
export function incomeOf(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  const laws = lawsOf(p, rec, day);
  const folk = folkNow(p, rec), at = V.jobsNow(rec?.j, folk), hands = at.wood + at.fruit + at.ore;
  return Math.max(0, Math.round((folk - hands * V.WORKER_TAX) * V.taxGold(V.taxRate(laws)) * (laws.levy ? 0.8 : 1) - menNow(p, rec, day) * 0.5));
}
/** What a counter asks here against Daggerfall's price: the lord's tax, and the town's opinion of the player. */
export const priceFactor = (/** @type {any} */ laws, /** @type {number} */ rep) => V.taxPrice(V.taxRate(laws)) * (1 - clamp(rep, -100, 100) * 0.001);
/** What a player lord's laws do to their name there in a day. */
export const lawsName = (/** @type {any} */ w) => V.taxName(V.taxRate(w)) - (w.curfew ? 0.2 : 0) - (w.arms ? 0.1 : 0) - (w.levy ? 0.4 : 0) - (w.vote ? 0 : 0.5);

// ---- war
/** A battle nobody of flesh watched: `n` march on `d` behind their walls. `win` is the attackers'; what is left of each. */
export function reckon(/** @type {number} */ n, /** @type {number} */ d, /** @type {number} */ seed, edge = 1) {
  const luck = (/** @type {number} */ i) => 0.8 + (mix(seed, i) % 100) / 250;
  const a = Math.max(0.01, n * edge * luck(1)), b = Math.max(0.01, d * 1.2 * luck(2)), win = a > b;
  const winner = 1 - 0.55 * (Math.min(a, b) / Math.max(a, b)), loser = 0.3;
  return { win, n: Math.round(n * (win ? winner : loser)), d: Math.round(d * (win ? loser : winner)) };
}
export const oddsOf = (/** @type {number} */ n, /** @type {number} */ d, edge = 1) => {
  let won = 0;
  for (let i = 0; i < 100; i++) if (reckon(n, d, mix(i, 0x0dd5), edge).win) won++;
  return won;
};
export const apart = (/** @type {Place} */ a, /** @type {Place} */ b) => Math.max(Math.abs(a.px - b.px), Math.abs(a.py - b.py));
/** The settlements of a region a town's soldiers reach, nearest first. */
export const reachOf = (/** @type {Place} */ from, /** @type {Place[]} */ places) => {
  const maxReach = (from.region ?? 0) >= 62 ? 160 : MARCH_REACH;
  return places.filter((p) => p !== from && keyOf(p) !== keyOf(from) && apart(from, p) <= maxReach).sort((a, b) => apart(from, a) - apart(from, b) || (a.px - b.px) || (a.py - b.py));
};
/** The war one region's lords begin on a day, or null. `rec(key)` reads a record. */
export function warOfDay(/** @type {number} */ region, /** @type {Place[]} */ places, /** @type {number} */ day, /** @type {(key: string) => any} */ rec) {
  const roll = mix(mix(day, region + 1), 0x3a7);
  if (roll % 100 >= 10 || places.length < 2) return null;
  const a = places[mix(roll, 1) % places.length], ra = rec(keyOf(a));
  if (ra?.own || lordOfTown(a, ra, day).me) return null;
  const n = Math.floor(menNow(a, ra, day) * 0.7);
  // the nearest it could beat; its own conquests are no enemy
  const b = reachOf(a, places).slice(0, 8).find((p) => rec(keyOf(p))?.own !== keyOf(a) && n > menNow(p, rec(keyOf(p)), day));
  return b && n > 0 ? { a: keyOf(a), b: keyOf(b), day: day + MARCH_DAYS, n } : null;
}

/** One day over a record: the fallen replaced, the treasury filled. Changes it in place. */
export function dayOver(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day, trade = 0) {
  if (rec.ws?.s === 'empty') return;   // THE ANNALS: nobody is there to grow
  if (rec.v != null && !rec.ws) { rec.v += Math.ceil(folkOf(p) * 0.01 * (1 + techDoes(techsOf(p, rec, day), 'grow'))); if (rec.v >= folkOf(p)) delete rec.v; }
  if (rec.s != null && !(rec.nr > day)) {   // no new men where spies spoil the recruiting
    const most = menMost(p, lawsOf(p, rec, day), rec), new_ = Math.min(Math.max(0, most - rec.s), Math.ceil(menOf(p) * 0.04 * housed(rec)));
    rec.q = diluted(skillOf(rec), rec.s, new_) || undefined;
    if (rec.q === undefined) delete rec.q;
    if (rec.hr) rec.hr = diluted(rec.hr, rec.s, new_);
    if (rec.el) rec.el = diluted(rec.el, rec.s, new_);
    rec.s += new_;
    if (rec.s >= most) delete rec.s;
  }
  if (rec.l?.me) { const gold = incomeOf(p, rec, day) + trade; rec.g = Math.min(Math.max(rec.g ?? 0, VAULT_DAYS * Math.max(20, gold)), (rec.g ?? 0) + gold); }
}
/** The day an election falls: who won, laid on the record. Answers the winner, or null where none was held. */
export function holdElection(/** @type {Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) {
  const seed = seedOf(p);
  if (termOf(seed, day) === termOf(seed, day - 1)) return null;
  if (!rec.own && !rec.l?.me && inherited(seed)) {
    if (source?.(p)) { delete rec.c; return null; }   // whoever sits there dies when they die
    // no vote: the old lord dead, the heir in the seat
    delete rec.c;
    if (!rec.l || rec.l.kin || !turnsOut(seed, termOf(seed, day))) return null;
    delete rec.l; delete rec.w;
    return null;
  }
  if (rec.own || lawsOf(p, rec, day - 1).vote === 0) { delete rec.c; return null; }
  if (!rec.c && !rec.l?.me && source?.(p)) return null;   // a known lord nobody stands against keeps the seat
  const was = lordOfTown(p, rec, day - 1), list = ballot(p, rec, day - 1), won = list[0].who;
  delete rec.c;
  if (won.me) rec.l = { me: won.me, name: won.name };
  else if (won.p === (source?.(p)?.p ?? bornLord(seed, termOf(seed, day)))) delete rec.l;   // as the town would have had it
  else rec.l = { p: won.p };
  const same = won.me ? was.me === won.me : was.p === won.p;
  if (!same) { delete rec.w; if (!won.me) delete rec.g; }
  return { won, was, same, list };
}
/** Whether a record says nothing any more. */
export const isPlain = (/** @type {any} */ rec) => !['s', 'v', 'l', 'w', 'own', 'g', 'c', 'b', 'bq', 'bs', 'q', 'j', 'st', 'hr', 'cp', 'fm', 'up', 'sf', 'vf', 'ls', 'el', 'tc', 'tq', 'fa', 'nr', 'ws', 'wk', 'tr', 'sq', 'pp'].some((k) => rec[k] != null);

// ---- diplomacy
export const MOVES_REACH = 24;      // map pixels a trade route or an ally's soldiers cross
export const HATE_DAYS = 90;        // an enmity nobody feeds is forgotten
export const COALITION_MOST = 8;
export const ROUTES_MOST = 3;       // a town's carts serve so many
export const BANDIT_PRICE = 40, BANDIT_KEEP = 2;
export const banditsMost = (/** @type {number} */ level) => Math.min(30, 5 + level);
/** What a settlement is to the player: 'mine', 'ally', 'enemy' (at war), 'hostile' (they hate the name), 'neutral'. */
export function stanceOf(/** @type {{ mine?: boolean, ally?: boolean, enemy?: boolean, rep: number }} */ s) {
  return s.mine ? 'mine' : s.enemy ? 'enemy' : s.ally ? 'ally' : s.rep <= -20 ? 'hostile' : 'neutral';
}
/** Gold a day a trade route brings, by the people at both its ends. */
export const routeGold = (/** @type {Place} */ a, /** @type {any} */ ra, /** @type {Place} */ b, /** @type {any} */ rb, ally = false) =>
  Math.round((6 + (folkNow(a, ra) + folkNow(b, rb)) * 0.05) * (ally ? 1.25 : 1));
/** Of 100, how likely a lord is to take the player's hand. */
export const allyChance = (/** @type {number} */ rep, /** @type {number} */ speech, trading = false) => clamp(Math.round(5 + rep * 0.8 + speech * 0.2 + (trading ? 15 : 0)), 0, 95);
/** `n` soldiers left of a force, shared out over the parts it was made of: whole soldiers, never more than a part sent. @param {{ k: string, n: number }[]} parts */
export function shareOut(parts, /** @type {number} */ n) {
  const all = parts.reduce((s, p) => s + p.n, 0);
  let left = Math.min(all, Math.max(0, Math.round(n)));
  const out = parts.map((p) => Math.min(p.n, Math.floor((left * p.n) / (all || 1))));
  left -= out.reduce((s, x) => s + x, 0);
  for (let i = 0; left > 0 && i < parts.length; i++) { const more = Math.min(left, parts[i].n - out[i]); out[i] += more; left -= more; }
  return out;
}
export const total = (/** @type {{ n: number }[] | undefined} */ parts) => (parts ?? []).reduce((s, p) => s + p.n, 0);
