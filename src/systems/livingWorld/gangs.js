// @ts-check
// THE GANGS AND THE ARMIES ON THE ROAD (Daggerfall Ultimate): the outlaws of a hideout (outlaws.js) ride out and work the road between two
// towns, and the soldiers of a war walk to it. Both are trips of the living world's own shape (trips.js), so where each is at any minute is a
// function of the map, a seed and the clock: every player of one world meets the same gang at the same bend. Pure.
//
// `quiet`: nobody of the town's census - no greeting, no talk, no regard kept. `raid` a gang's: { band }. `army`: { id, a, b, n, men }.
import { lwRng, lwSeed, textSeed, rollInt, pickOf } from './seed.js';
import { DAY_MIN } from './dayPlan.js';
import { WALK_FROM_H, WALK_TO_H, partyAt, wayOf, wayTrims, whenWalked, walkedMinutes } from './trips.js';
import { OUTLAW_CLASSES } from './outlaws.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';

/** A band rides out every so many days, this likely, this many of them, at this pace (native a minute at a walk of 1). */
export const GANG_DAYS = 5, GANG_CHANCE = 0.85, GANG_SIZE = Object.freeze([3, 5]), GANG_PACE = 1.05, GANG_REST_DAYS = 1;
/** How many of an army are seen walking; each of them stands for its share of the rest. */
export const ARMY_SEEN = 12;
export const GANG = 0x67616e67, ARMY = 0x61726d79;

/** @param {any} band @param {number} k @param {(seed: number, female: boolean) => string} name */
export function gangPeople(band, k, name) {
  const rng = lwRng(textSeed(band.key), GANG, k), n = rollInt(rng, GANG_SIZE[0], GANG_SIZE[1]), out = [];
  for (let i = 0; i < n; i++) {
    const female = rng() < 0.3, cls = i ? pickOf(rng, OUTLAW_CLASSES) : pickOf(rng, [MOBILE_TYPES.Rogue, MOBILE_TYPES.Barbarian, MOBILE_TYPES.Nightblade]);
    out.push({ id: `${band.key}.g${k}.${i}`, name: name(lwSeed(textSeed(band.key), k, i, GANG), female), cls, level: Math.max(1, band.level - 3 + (i ? rollInt(rng, -1, 1) : 2)), sex: female ? 'female' : 'male', job: 'outlaw', slot: i, quiet: true });
  }
  return out;
}

/** A trip there and back along the road between two towns, begun at `outT0`. */
function walkOut(/** @type {any} */ x, /** @type {any} */ way, /** @type {number} */ pace, /** @type {number} */ outT0, /** @type {number} */ stay) {
  const [trim0, trim1] = wayTrims(x.from, x.to, way), walk = Math.max(0, way.len - trim0 - trim1);
  if (!(walk > 0)) return null;
  const mins = walk / pace, outT1 = whenWalked(outT0, mins), backT0 = whenWalked(outT1 + stay * DAY_MIN, 0);
  return { ...x, way, pace, trim0, trim1, outT0, outT1, backT0, backT1: whenWalked(backT0, mins), quiet: true };
}

/**
 * The gang of a hideout that is out at minute `t`, or null; undefined while its road is still being planned.
 * @param {any} h @param {(t: number) => any} bandAt the band holding the hideout at a minute
 * @param {any} world trips.js TripWorld @param {number} t @param {{ pace: number, name: (seed: number, female: boolean) => string, towns: (h: any) => [any, any] | null, dry?: any, gone?: (id: string) => boolean }} o
 */
export function gangOf(h, bandAt, world, t, o) {
  const two = o.towns(h);
  if (!two) return null;
  const day = Math.floor(t / DAY_MIN), off = textSeed(h.key) % GANG_DAYS;
  for (let k = Math.floor((day - off) / GANG_DAYS), i = 0; i < 4 && k >= 0; i++, k--) {
    const rng = lwRng(textSeed(h.key), GANG, k, 1);
    if (rng() >= GANG_CHANCE) continue;
    const d = k * GANG_DAYS + off, outT0 = d * DAY_MIN + (WALK_FROM_H + 1 + 4 * rng()) * 60;
    if (outT0 > t) continue;
    const band = bandAt(outT0), id = `gang:${h.key}:${k}`;
    if (!band || o.gone?.(id)) return null;
    const [from, to] = rng() < 0.5 ? two : [two[1], two[0]], plan = world.routeOf(from, to);
    if (plan === undefined) return undefined;
    if (!plan?.pixels?.length) return null;
    const people = gangPeople(band, k, o.name);
    const trip = walkOut({ id, k, kind: 'gang', title: band.name, leader: people[0], party: people, from, to, raid: { band: band.key, name: band.name } }, wayOf(plan, o.dry ?? null), GANG_PACE * o.pace, outT0, GANG_REST_DAYS);
    if (!trip) return null;
    return t < trip.backT1 ? trip : null;   // a gang still on the road goes out no second time
  }
  return null;
}

/**
 * A war's soldiers on their way: they set out the morning after the war is called and are there on its day, however far it is.
 * @param {{ a: string, b: string, n: number, day: number }} w @param {{ from: any, to: any, days: number, named: string, foe: boolean, name: (seed: number, female: boolean) => string, dry?: any }} o @param {any} world
 */
export function armyOf(w, o, world) {
  const plan = world.routeOf(o.from, o.to);
  if (plan === undefined) return undefined;
  if (!plan?.pixels?.length || !(w.n > 0)) return null;
  const way = wayOf(plan, o.dry ?? null), [trim0, trim1] = wayTrims(o.from, o.to, way), walk = Math.max(0, way.len - trim0 - trim1);
  const outT0 = (w.day - o.days) * DAY_MIN + (WALK_FROM_H + 1) * 60, outT1 = (w.day - 1) * DAY_MIN + (WALK_TO_H - 1) * 60, mins = walkedMinutes(outT0, outT1);
  if (!(walk > 0) || !(mins > 0)) return null;
  const id = `army:${w.a}>${w.b}@${w.day}`, seen = Math.min(ARMY_SEEN, Math.max(2, Math.ceil(w.n / 8))), rng = lwRng(textSeed(id), ARMY), party = [];
  for (let i = 0; i < seen; i++) { const female = rng() < 0.2; party.push({ id: `${id}.${i}`, name: o.name(lwSeed(textSeed(id), i, ARMY), female), cls: i ? pickOf(rng, [MOBILE_TYPES.Warrior, MOBILE_TYPES.Archer, MOBILE_TYPES.Warrior]) : MOBILE_TYPES.Knight, level: i ? 4 + (i % 3) : 9, sex: female ? 'female' : 'male', job: 'soldier', slot: i, quiet: true }); }
  return { id, kind: 'army', title: o.named, leader: party[0], party, from: o.from, to: o.to, way, pace: walk / mins, trim0, trim1, outT0, outT1, backT0: outT1, backT1: outT1 + 1, quiet: true, army: { a: w.a, b: w.b, day: w.day, n: w.n, each: w.n / seen, foe: o.foe, ...(/** @type {any} */ (o).r != null ? { r: /** @type {any} */ (o).r } : {}) } };
}

/** Where one is now, if it is on the road within `rPx` map squares of a place. @param {any} trip @param {number} px @param {number} py @param {number} t */
export function nearNow(trip, px, py, t, rPx = 6) {
  const at = partyAt(trip, t);
  if ((at.phase !== 'out' && at.phase !== 'back') || at.x == null) return null;
  return Math.max(Math.abs(Math.floor(at.x / 32768) - px), Math.abs(499 - Math.floor(/** @type {number} */ (at.z) / 32768) - py)) <= rPx ? { trip, at } : null;
}

/** What a gang asks to let one by, by the level of who is asked and what they carry. */
export const tollOf = (/** @type {number} */ level, /** @type {number} */ gold, /** @type {number} */ men) => Math.max(10, Math.min(Math.round(gold * 0.3), 25 * men + 15 * level * men));
/** The chance in 100 of talking past them. */
export const talkPast = (/** @type {number} */ speech, /** @type {number} */ men) => Math.max(5, Math.min(75, Math.round(speech * 0.7) - 4 * men + 10));
/** What a gang has on it when it is beaten. */
export const lootOf = (/** @type {any} */ trip) => { const rng = lwRng(textSeed(trip.id), GANG, 9); return Math.round(40 + trip.party.reduce((/** @type {number} */ n, /** @type {any} */ p) => n + 12 * p.level, 0) * (0.7 + rng() * 0.9)); };
