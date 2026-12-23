// How many enemies the wilderness holds, offline and in private co-op. Written by more-enemies.mjs (level: more).
import { ownWorld } from '../systems/online/ownWorld.js';
export const WILD_ENEMIES = Object.freeze({
  cap: 14, // the most wandering enemies alive around the player at once (the game's own: 8)
  campChance: 0.8, // the chance that a new area holds camps and packs (0.5)
  campGroups: 4, // how many groups such an area holds (3)
  wandererAsks: 3, // how many times each lone-wanderer roll is asked (1)
});
/** The pool's cap: raised offline and on a private server; the public ones keep theirs. */
export const wildEnemyCap = (base, online = !ownWorld()) => (online || /** @type {any} */ (globalThis).__dffBusy ? base : Math.max(base, WILD_ENEMIES.cap));   // AUTO-SMOOTH: the game's own number while the phone is behind
/** The chunk-load camps' numbers; none of our own on the public servers. */
export const wildCampRoll = (online = !ownWorld()) =>
  online ? {} : { groups: WILD_ENEMIES.campGroups, chance: WILD_ENEMIES.campChance };
/** The lone wanderer's asks: the open wilderness on foot alone - never a town, a rest or a journey. */
export const wildWandererAsks = ({ inTown = false, travelling = false, inside = false } = {}, online = !ownWorld()) =>
  online || inTown || travelling || inside ? 1 : WILD_ENEMIES.wandererAsks;
