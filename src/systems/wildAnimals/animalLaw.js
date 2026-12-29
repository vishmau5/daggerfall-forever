// @ts-check
// WILD ANIMALS (Daggerfall Ultimate): deer, sheep, goats, chickens, rabbits and horses in the open country - who they are, what they leave,
// what frightens them and how a horse is won. They are foes of the pool like any other (scenes/animalHost.js stands them), so they are struck,
// shot, searched and shared in co-op as foes are; but not one of them ever fights. A leaf: no engine import but the words'.
import { t } from '../textManager.js';

export const ANIMAL_PREF = 'wildAnimals';
export const ANIMAL_ARCHIVE_BASE = 38700;
export const ANIMAL_IDS = Object.freeze({ Deer: 330, Sheep: 331, Goat: 332, Chicken: 333, Rabbit: 334, WildHorse: 335 });
const I = ANIMAL_IDS;
/** `ppm` its pictures' pixels a metre; `herd` how many keep together; `ear` how near (m) one lets a walking man come; `flee` its run, as a share of
 *  its walk; `meat` the pieces its body holds before the game's own halving (systems/survival/loot.js).
 *  @typedef {{ id: number, key: string, name: string, ppm: number, hp: number[], speed: number, weight: number, level: number, herd: number[], ear: number, flee: number, meat: number[], voice: number }} Animal */
const row = (/** @type {Animal} */ a) => Object.freeze(a);
export const ANIMALS = Object.freeze([
  row({ id: I.Deer, key: 'deer', name: 'Deer', ppm: 60, hp: [14, 24], speed: 90, weight: 90, level: 2, herd: [1, 3], ear: 20, flee: 1.75, meat: [6, 8], voice: -1 }),
  row({ id: I.Sheep, key: 'sheep', name: 'Sheep', ppm: 70, hp: [8, 14], speed: 45, weight: 70, level: 1, herd: [3, 5], ear: 8, flee: 0.95, meat: [4, 6], voice: -1 }),
  row({ id: I.Goat, key: 'goat', name: 'Goat', ppm: 72, hp: [8, 14], speed: 60, weight: 50, level: 1, herd: [2, 4], ear: 10, flee: 1.15, meat: [3, 5], voice: -1 }),
  row({ id: I.Chicken, key: 'chicken', name: 'Chicken', ppm: 130, hp: [2, 4], speed: 35, weight: 3, level: 1, herd: [2, 4], ear: 5, flee: 0.85, meat: [2, 2], voice: -1 }),
  row({ id: I.Rabbit, key: 'rabbit', name: 'Rabbit', ppm: 130, hp: [2, 5], speed: 80, weight: 3, level: 1, herd: [1, 2], ear: 11, flee: 1.35, meat: [2, 2], voice: -1 }),
  row({ id: I.WildHorse, key: 'horse', name: 'Wild Horse', ppm: 52, hp: [30, 45], speed: 95, weight: 450, level: 3, herd: [1, 3], ear: 14, flee: 1.9, meat: [6, 10], voice: 99 }),
]);
const BY_ID = new Map(ANIMALS.map((a) => [a.id, a]));
export const animalOf = (/** @type {number} */ id) => BY_ID.get(id) ?? null;
export const isWildAnimal = (/** @type {any} */ f) => BY_ID.has(f?.mobileType);
export const animalName = (/** @type {number} */ id) => { const a = BY_ID.get(id); return a ? t(`enemy.animal.${a.key}`, a.name) : null; };

/** Who lives in a climate (DFU's climate indices), by weight. */
const LAND = Object.freeze(/** @type {Record<number, Record<string, number>>} */ ({
  224: { goat: 3, rabbit: 3, horse: 2 }, 225: { goat: 3, rabbit: 3, horse: 2 }, 226: { goat: 4, deer: 2, sheep: 2, rabbit: 1, horse: 1 }, 227: { deer: 3, chicken: 3, rabbit: 2 }, 228: { deer: 3, chicken: 2, rabbit: 3 },
  229: { goat: 2, horse: 3, rabbit: 2, sheep: 1, chicken: 1 }, 230: { deer: 4, goat: 2, sheep: 2, rabbit: 2, horse: 2 }, 231: { deer: 3, sheep: 3, rabbit: 3, chicken: 2, horse: 3, goat: 1 }, 232: { deer: 3, rabbit: 2 },
}));
/** A herd for this climate - `{ animal, n }`, or null where none live (the sea). @param {number} climate @param {() => number} [rnd] */
export function rollHerd(climate, rnd = Math.random) {
  const land = LAND[climate];
  if (!land) return null;
  let at = rnd() * Object.values(land).reduce((a, b) => a + b, 0);
  const key = Object.keys(land).find((k) => (at -= land[k]) < 0) ?? Object.keys(land)[0], animal = /** @type {Animal} */ (ANIMALS.find((a) => a.key === key));
  return { animal, n: animal.herd[0] + Math.floor(rnd() * (animal.herd[1] - animal.herd[0] + 1)) };
}
/** How near (m) a man may come before it bolts: standing still or sneaking he is hardly seen, running or riding he is seen from afar.
 *  @param {Animal} a @param {{ speed?: number, sneaking?: boolean, riding?: boolean, calm?: boolean }} who */
export function alarmRange(a, { speed = 0, sneaking = false, riding = false, calm = false } = {}) {
  let k = speed < 0.4 ? 0.3 : speed < 4.2 ? 1 : 1.4;
  if (sneaking) k *= 0.35;
  if (riding) k *= 1.2;
  if (calm) k *= speed < 4.2 ? 0 : 0.5;   // a horse that has taken food from a hand stays, unless that hand comes running
  return a.ear * k;
}

/** WINNING A HORSE: trust from 0 to 100. Food always helps; a hand on its neck may, and may send it off. */
export const TRUST = Object.freeze({ won: 100, food: 40, stroke: 25, lost: 20 });
/** The chance (0-100) that it stands for a stroke. */
export const strokeChance = (/** @type {{ trust?: number, personality?: number, luck?: number }} */ { trust = 0, personality = 50, luck = 50 }) =>
  Math.round(Math.min(95, Math.max(10, 35 + trust * 0.35 + (personality - 50) * 0.5 + (luck - 50) * 0.2)));
/** One act on it. @param {number} trust @param {'food' | 'stroke'} act @param {{ chance?: number, rnd?: () => number }} [o] */
export function court(trust, act, { chance = 50, rnd = Math.random } = {}) {
  const ok = act === 'food' || rnd() * 100 < chance, now = Math.max(0, Math.min(TRUST.won, trust + (ok ? TRUST[act] : -TRUST.lost)));
  return { ok, trust: now, won: now >= TRUST.won };
}
