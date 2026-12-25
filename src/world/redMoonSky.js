// @ts-check
// THE RED MOON'S SKY (systems/redMoon/redMoon.js): Masser alone, full, red and high, on either enhanced sky. The night it hangs in is
// the sky's own midnight (redMoonLaw.js redMoonMinute); the crimson over it is the dread's grade (dreadSky.js), without its storm.
import { LUNAR_PHASES } from '../systems/gameDate.js';
import { moonDirection } from '../systems/dynamicSkies/dynamicSkies.js';

/** How far the sky and its haze are graded to the dread's crimson at full weight. */
export const RED_MOON_GRADE = 0.4;
export const RED_MOON_COLOR = Object.freeze([1, 0.17, 0.1]);
export const RED_MOON_RADIUS = 0.075;
export const RED_MOON_DIR = Object.freeze([0.3, 0.854, 0.425]);
/** The weight at which the red moon takes the sky from the two that were in it. */
const TAKES = 0.5;
const STARS_LEFT = 0.15;

/** The dome's state (render/enhancedSky.js skyState) under the red moon, written in place.
 *  @template {any} S @param {S} state @param {number} w @returns {S} */
export function redMoonState(state, w) {
  if (!(w > 0)) return state;
  const s = /** @type {any} */ (state);
  s.stars *= 1 - (1 - STARS_LEFT) * w;
  s.secunda.vis *= Math.max(0, 1 - w / TAKES);
  if (w < TAKES) { s.masser.vis *= 1 - w / TAKES; return state; }
  s.secunda.vis = 0;
  s.masser = { dir: RED_MOON_DIR, radius: RED_MOON_RADIUS, color: RED_MOON_COLOR, vis: (w - TAKES) / (1 - TAKES), phase: LUNAR_PHASES.Full };
  return state;
}

/** Dynamic Skies' material under the red moon: its own, read through, with Masser's orbit turned to the top of the sky and Secunda's
 *  under the ground. The mod's material is never written. */
export function createRedMoonMaterial() {
  let own = /** @type {any} */ (null), of = /** @type {any} */ (null), orbit = /** @type {any} */ (null);
  /** The orbit offset (degrees) that puts a moon highest (`up`) or lowest at midnight. */
  const offsetOf = (/** @type {any} */ mat, /** @type {string} */ which, /** @type {boolean} */ up) => {
    const probe = Object.create(mat), key = `_${which}OrbitOffset`;
    let best = 0, bestY = -Infinity;
    for (let d = 0; d < 360; d += 5) {
      probe[key] = d;
      const y = moonDirection(probe, which, 0)[1] * (up ? 1 : -1);
      if (y > bestY) { bestY = y; best = d; }
    }
    return best;
  };
  return (/** @type {any} */ mat, /** @type {number} */ w) => {
    if (!(w >= TAKES)) return mat;
    if (of !== mat || orbit !== mat._MoonOrbitAngle) {
      of = mat; orbit = mat._MoonOrbitAngle;
      own = Object.create(mat);
      own._WorldTime = 0;
      own._MoonColor = [...RED_MOON_COLOR, 1];
      own._MoonMaxSize = own._MoonMinSize = 0.18;
      own._MoonOrbitOffset = offsetOf(mat, 'Moon', true);
      own._SecundaOrbitOffset = offsetOf(mat, 'Secunda', false);
    }
    return own;
  };
}

/** The mod's moons as the world's light reads them (render/dynamicSkiesBridge.js), under the red moon, written in place.
 *  @param {any} moons @param {any} mat the material above @param {number} w */
export function redMoonMoons(moons, mat, w) {
  if (!moons || !(w > 0)) return moons;
  moons.secunda.vis *= Math.max(0, 1 - w / TAKES);
  if (w < TAKES) moons.masser.vis *= 1 - w / TAKES;
  else moons.masser = { dir: moonDirection(mat, 'Moon', 0), vis: (w - TAKES) / (1 - TAKES), phase: LUNAR_PHASES.Full, color: RED_MOON_COLOR };
  return moons;
}
