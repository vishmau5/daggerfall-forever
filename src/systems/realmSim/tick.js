// @ts-check
// THE REALM SIMULATION, A DAY (Daggerfall Ultimate): schemes move every day; each person has one day of the month on which they age, marry and decide, so no day
// of the month is heavier than another. A generator: it stops after every few people, and whoever runs it says how long it may go on. Pure.
import { ADULT, MONTH, YEAR, ageOf, alive, bear, childrenOf, deathOdds, dice, forget, isPlayer, KIDS_MOST, make, seedOfSex, wed } from './characters.js';
import { opinion, remember, wear } from './opinions.js';
import { align } from './state.js';
import * as Schemes from './schemes.js';
import * as Factions from './factions.js';
import * as Wars from './wars.js';
import { die } from './succession.js';
import { dId, heldBy, index, liegeOf, primary, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Character} Character */
const EACH = 4;
/** One person's month. */
function month(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Character} */ c, /** @type {Event[]} */ out) {
  const age = ageOf(s, c);
  if (!c.kept && dice(s, c.seed, 0xdea, 10000) < deathOdds(age) * 10) { die(s, c, 'age', undefined, out); return; }
  const top = primary(s, c.id);
  if (c.dread > 0) c.dread = Math.max(0, c.dread - 0.5);
  life(s, c, age, top?.tier !== undefined && top.tier !== 'county');
  if (!top || age < ADULT) return;
  c.gold = Math.min(20000, c.gold + Math.round((top.tier === 'county' ? 12 : 60) * (0.6 + c.skills.stewardship / 20)));
  if (top.tier !== 'county') { Factions.weigh(s, snap, c.id, out); if (Wars.consider(s, snap, c.id, out)) return; }
  decide(s, snap, c, top.tier !== 'county', out);
}
/** Marriages and children, in the houses that rule a region. */
function life(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {number} */ age, /** @type {boolean} */ rules) {
  const noble = rules || [c.father, c.mother].some((p) => p && heldBy(s, p).some((t) => t.tier !== 'county'));
  if (!noble || c.kept || age < 18) return;
  if (!c.spouse && age < 50 && dice(s, c.seed, 0x3ed, 100) < 4) {
    // another ruling house first, whose head thinks the better of it; else somebody of no great name
    const pool = Object.values(s.chars).filter((x) => x !== c && alive(x) && !x.spouse && !x.kept && x.sex !== c.sex && x.region !== c.region && ageOf(s, x) >= 18 && ageOf(s, x) < 45 && [x.father, x.mother].some((p) => p && heldBy(s, p).length));
    const q = pool[dice(s, c.seed, 0x3ee, Math.max(1, pool.length))] ?? make(s, seedOfSex(dice(s, c.seed, 0x3ef, 0x7fffffff), c.sex === 'm' ? 'f' : 'm'), 18 + dice(s, c.seed, 0x3f0, 12), { region: c.region });
    wed(c, q);
    const heads = [c.father ?? c.mother ?? c.id, q.father ?? q.mother].filter((x) => x && s.chars[x]);
    if (heads.length === 2 && heads[0] !== heads[1]) { remember(s, /** @type {string} */ (heads[0]), /** @type {string} */ (heads[1]), 'wed', 20); remember(s, /** @type {string} */ (heads[1]), /** @type {string} */ (heads[0]), 'wed', 20); }
  }
  const mate = c.spouse ? s.chars[c.spouse] : null;
  if (rules && alive(mate) && mate && ageOf(s, c.sex === 'f' ? c : mate) < 44 && dice(s, c.seed, 0xb1b, 100) < 3 && childrenOf(s, c.id).length < KIDS_MOST) bear(s, c, mate);
}
/** What a holder does with the month: weighs those they have to do with, and sets one thing going. */
function decide(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Character} */ c, /** @type {boolean} */ great, /** @type {Event[]} */ out) {
  const roll = (/** @type {number} */ i, /** @type {number} */ n) => dice(s, c.seed, 0x900 + i, n), has = (/** @type {number} */ t) => c.traits.includes(t), think = (/** @type {string} */ id) => opinion(s, c.id, id, snap.player), of = (/** @type {string} */ id) => opinion(s, id, c.id);
  const liege = liegeOf(s, c.id), serve = vassalsOf(s, c.id), near = great ? (snap.beside[c.region] ?? []).map((r) => s.titles[dId(r)]?.holder).filter((x) => !!x && x !== c.id) : [];
  // a gift to whoever of theirs is nearest to rising
  if (great && c.gold > 400 && (has(2) || roll(0, 4) === 0)) { const v = serve.filter((x) => !isPlayer(x)).map((x) => ({ x, n: of(/** @type {string} */ (x)) })).sort((a, b) => a.n - b.n)[0]; if (v && v.n < -15) { c.gold -= 250; remember(s, /** @type {string} */ (v.x), c.id, 'gift', 14); } }
  if (!great && roll(1, 4)) return;   // a lesser lord plots a few times a year
  if (s.schemes.some((x) => x.by === c.id)) return;
  const all = [...new Set([...(liege ? [liege] : []), ...serve, ...near])].filter((x) => x && (isPlayer(x) || alive(s.chars[/** @type {string} */ (x)]))).slice(0, 30).map((id) => ({ id: /** @type {string} */ (id), n: think(/** @type {string} */ (id)) })).sort((a, b) => a.n - b.n);
  if (!all.length) return;
  const worst = all[0], pick = roll(2, 100);
  const dark = (has(15) ? 14 : 0) + (has(5) ? 9 : 0) + (has(9) ? 5 : 0) + (has(13) ? 4 : 0) - (has(4) ? 20 : 0) - (has(14) ? 20 : 0);
  if (isPlayer(worst.id)) { if (worst.n <= -25 && pick < 20 + dark) out.push({ t: 'plotPlayer', day: s.day, region: c.region, by: c.seed, k: primary(s, c.id)?.place, who: worst.id }); return; }
  if (worst.n <= -50 && pick < 3 + dark / 2) { Schemes.begin(s, 'murder', c.id, worst.id); return; }
  if (worst.n <= -15 && pick < 12 + dark) { Schemes.begin(s, 'hook', c.id, worst.id); return; }
  if (great && (has(10) || pick > 92)) { const t = near.map((x) => primary(s, /** @type {string} */ (x))).find((x) => x && x.tier !== 'county' && !isPlayer(x.holder) && !x.claims.some((q) => q.by === c.id) && think(/** @type {string} */ (x.holder)) < 20); if (t) { Schemes.begin(s, 'claim', c.id, /** @type {string} */ (t.holder), dId(t.region)); return; } }
  const win = [...(liege && !isPlayer(liege) ? [liege] : []), ...serve.filter((x) => !isPlayer(x))].map((x) => ({ x: /** @type {string} */ (x), n: of(/** @type {string} */ (x)) })).filter((x) => x.n < 30).sort((a, b) => a.n - b.n)[0];
  if (win && pick < 55 + c.skills.diplomacy) Schemes.begin(s, 'sway', c.id, win.x);
}
/** @param {RealmState} s @param {Snapshot} snap @param {Event[]} out */
export function* dayOf(s, snap, out) {
  s.day = snap.day;
  align(s, snap); index(s);
  yield;
  const turn = ((s.day % MONTH) + MONTH) % MONTH; let n = 0;
  for (const c of Object.values(s.chars)) { if (!alive(c) || c.seed % MONTH !== turn) continue; month(s, snap, c, out); if (++n % EACH === 0) yield; }
  Schemes.day(s, out); yield;
  Factions.day(s, out); Wars.day(s, snap, out); yield;
  if (turn === 0) { wear(s); yield; }
  if (s.day % YEAR === 0) { forget(s); index(s); }
}
