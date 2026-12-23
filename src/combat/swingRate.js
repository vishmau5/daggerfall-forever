// SWING-RATE (Daggerfall Ultimate): the player's melee swings a quarter faster, in a world of the player's own - offline or a private co-op
// game. The public servers keep the game's own pace: everyone there fights by one clock.
//
// A swing steps on whole frames (weaponStates.js machineStep drops the rest), so on a phone held to 30 a second a fifth off a frame's time is
// often no step fewer: nothing gained at some Speeds, a third at others. There the time is fitted to the frames: a quarter faster by the nearest
// whole step, and always at least one fewer.
import { setSwingRate } from '../characters/weaponStates.js';
import { ownWorld } from '../systems/online/ownWorld.js';
import { frameCapFps } from '../systems/frameCap.js';

export const SWING_RATE = 1.25;
/** The frame of a phone capped at thirty. */
export const PHONE_FRAME = 1 / 30;
/** Under the frame's edge by this much, so a frame a hair short still takes the step. */
const EDGE = 0.004;

/** A swing step's seconds, quickened. @param {number} t @param {boolean} phone */
export function quickened(t, phone) {
  if (!phone) return t / SWING_RATE;
  const was = Math.ceil(t / PHONE_FRAME - 1e-9);
  if (was <= 2) return t; // two frames a step is as quick as the picture can show
  return Math.max(2, Math.min(was - 1, Math.round(was / SWING_RATE))) * PHONE_FRAME - EDGE;
}

setSwingRate((t, ctx) => (ctx.entity.isPlayer && ownWorld() ? quickened(t, !!(/** @type {any} */ (globalThis).DffAndroid) && frameCapFps() === 30) : t));
