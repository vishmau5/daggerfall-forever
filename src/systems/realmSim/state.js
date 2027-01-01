// @ts-check
// THE REALM SIMULATION, THE WORLD IT HOLDS (Daggerfall Ultimate): made once from the map, then kept in step with what the towns' own records say of who
// sits where. Headless: no page, no renderer, no clock. Pure.
import { mix } from '../cityEvents/cityEventLaw.js';
import { MONTH, alive, bear, dice, isPlayer, make, seedOfSex, strangerAfter, wed } from './characters.js';
import { ensureHouse } from './dynasties.js';
import { remember } from './opinions.js';
import { CONTRACT, KINGDOMS, cId, claim, dId, index, kId, primary } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Title} Title */
/** What the maps say, once: each region's seat and its greater settlements. `p` the seed of who sits there by the towns' law.
 *  @typedef {{ r: number, seat: string, people: number|null, at: [number, number], towns: { k: string, p: number }[] }} Land */

const title = (/** @type {string} */ id, /** @type {Title['tier']} */ tier, /** @type {number} */ region, /** @type {string|null} */ place, /** @type {string} */ holder, /** @type {string|null} */ deJure, /** @type {string|null} */ liege) =>
  /** @type {Title} */ ({ id, tier, region, place, holder, deJure, liege, contract: { ...(CONTRACT[tier === 'county' ? 'county' : 'duchy']) }, law: /** @type {const} */ (['partition', 'primogeniture', 'vote'])[mix(region + 3, id.length) % 3], claims: [] });
/** Which kingdom a region is of by right: one of its own people's, the nearest. */
export function kingdomOf(/** @type {Land} */ land, /** @type {Land[]} */ kings) {
  const own = kings.filter((k) => land.people == null || k.people == null || k.people === land.people), far = (/** @type {Land} */ k) => Math.max(Math.abs(k.at[0] - land.at[0]), Math.abs(k.at[1] - land.at[1]));
  return [...(own.length ? own : [])].sort((a, b) => far(a) - far(b) || a.r - b.r)[0]?.r ?? null;
}
/** @param {{ seed: number, day: number, lands: Land[] }} o @returns {RealmState} */
export function create({ seed, day, lands }) {
  const s = /** @type {RealmState} */ ({ v: 1, seed, day, day0: day, next: 1, chars: {}, titles: {}, opinions: {}, hooks: [], schemes: [], factions: [], wars: [] });
  const kings = lands.filter((l) => KINGDOMS.includes(l.r));
  for (const l of lands) {
    const p = l.towns.find((t) => t.k === l.seat)?.p ?? mix(l.r, 0x619), ruler = make(s, p, 28 + (mix(p, 0x31) % 34), { region: l.r, gold: 600 + (mix(p, 0x32) % 900) });
    ensureHouse(s, ruler, l.r);
    // the ruler's own: a husband or wife, children, and perhaps somebody who was born too late
    const mate = make(s, seedOfSex(mix(p, 0x33), ruler.sex === 'm' ? 'f' : 'm'), 24 + (mix(p, 0x34) % 24), { region: l.r }); wed(ruler, mate);
    for (let i = 0; i < 1 + (mix(p, 0x35) % 3); i++) bear(s, ruler, mate, 1 + (mix(p, 0x36 + i) % 20));
    const k = KINGDOMS.includes(l.r) ? kId(l.r) : null, right = k ?? (kings.length ? (() => { const r = kingdomOf(l, kings); return r == null ? null : kId(r); })() : null), d = dId(l.r);
    if (k) s.titles[k] = title(k, 'kingdom', l.r, l.seat, ruler.id, null, null);
    s.titles[d] = title(d, 'duchy', l.r, l.seat, ruler.id, right, k);   // by right under a king; in truth, until somebody makes it so, their own master
    for (const t of l.towns) { const c = cId(t.k), h = t.k === l.seat ? ruler : make(s, t.p, 24 + (mix(t.p, 0x31) % 38), { region: l.r }); s.titles[c] = title(c, 'county', l.r, t.k, h.id, d, d); }
  }
  return index(s);
}

/** A title passes. The county a duchy is ruled from takes the duchy with it, and the kingdom too. */
export function pass(/** @type {RealmState} */ s, /** @type {Title} */ t, /** @type {string} */ to, /** @type {import('./types.d.ts').Event[]|null} */ out = null) {
  if (t.holder === to) return;
  t.holder = to; t.claims = t.claims.filter((c) => c.by !== to);
  if (t.tier === 'county') { const d = s.titles[dId(t.region)], k = s.titles[kId(t.region)]; if (d?.place === t.place) d.holder = to; if (k?.place === t.place) k.holder = to; }
  else if (t.place) { const c = s.titles[cId(t.place)]; if (c && c.holder !== to) { c.holder = to; if (out && !isPlayer(to)) out.push({ t: 'holder', day: s.day, k: t.place, p: s.chars[to].seed, name: s.chars[to].name }); } const k = s.titles[kId(t.region)]; if (k && t.tier === 'duchy') k.holder = to; }
  if (out && t.tier === 'county' && t.place && !isPlayer(to)) out.push({ t: 'holder', day: s.day, k: t.place, p: s.chars[to].seed, name: s.chars[to].name });
}
/** The day's word from the game laid on the state: who has taken what, who serves a player, who the story names. */
export function align(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap) {
  let moved = false;
  const bySeed = new Map(); for (const c of Object.values(s.chars)) if (alive(c)) bySeed.set(c.seed, c);
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'county') continue;
    const h = snap.holders[t.id], had = t.holder, was = had && !isPlayer(had) ? s.chars[had] : null;
    let to = /** @type {string|null} */ (null);
    if (h?.player) to = `P:${h.player}`;
    else if (h?.p != null) { const c = bySeed.get(h.p) ?? make(s, h.p, 22 + (mix(h.p, 0x31) % 36), { region: t.region }); bySeed.set(h.p, c); if (h.name && !c.name) c.name = h.name; to = c.id; }
    else if (isPlayer(had) || !alive(was)) { const c = make(s, mix(mix(s.seed, s.day), s.next) & 0x7fffffff, 30, { region: t.region }); bySeed.set(c.seed, c); to = c.id; }
    if (to && to !== had) { pass(s, t, to); moved = true; if (was && alive(was)) { claim(t, was.id, 'taken', s.day); remember(s, was.id, to, 'seized', -60); } }
  }
  if (moved) index(s);
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'county' || isPlayer(t.holder)) continue;
    const who = snap.served[t.id], top = who ? primary(s, `P:${who}`) : null;
    if (top && t.liege !== top.id) { t.liege = top.id; moved = true; }
    else if (!who && t.liege && t.liege !== t.deJure && isPlayer(s.titles[t.liege]?.holder)) { t.liege = t.deJure; moved = true; }
  }
  for (const [r, name] of Object.entries(snap.named)) { const d = s.titles[dId(Number(r))], c = d?.holder && !isPlayer(d.holder) ? s.chars[d.holder] : null; if (c && !c.kept && !c.name && s.day - s.day0 < 3 * MONTH) { c.name = name; c.kept = true; styled(s, c); } }   // somebody of the game's own story
  if (moved) index(s);
}
/** A name with its title says whether they are a man or a woman; whoever they were married to by chance alone goes home. */
function styled(/** @type {RealmState} */ s, /** @type {import('./types.d.ts').Character} */ c) {
  const sex = /^(Queen|Lady|Duchess|Countess|Baroness|Marchioness|Princess|Marquise)\b/.test(c.name ?? '') ? 'f' : /^(King|Lord|Duke|Count|Baron|Marquis|Prince|Sir)\b/.test(c.name ?? '') ? 'm' : c.sex;
  if (sex === c.sex) return;
  c.sex = sex; const m = c.spouse ? s.chars[c.spouse] : null; delete c.spouse; if (m) delete m.spouse;
}
export { dice, strangerAfter };
