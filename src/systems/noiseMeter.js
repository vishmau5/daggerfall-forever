// @ts-check
// THE NOISE METER: how loud the player is, for the HUD's wave (ui/hud/hudNoise.js).
//
// It reads and never writes: the foes' senses stay characters/enemy/enemyMotor.js's. Its one hard line is theirs -
// `movingLessThanHalfSpeed`, under which a stealth roll is asked every other minute only (StealthCheck) - so the wave
// is `loud` exactly while the player is rolled for every minute. How high it stands is this module's: the pace, a
// landing, a blow, a spell, less what the Stealth skill takes off.
// A leaf: the HUD's stylesheet and widget read it, so it imports nothing; the world tells it of a blow and a spell.

export const NOISE_PREF = 'dffNoiseMeter';
/** How high each pace stands, 0..1. */
export const PACE = Object.freeze({ still: 0, crouch: 0.14, slow: 0.24, walk: 0.5, run: 0.8, swim: 0.45, climb: 0.2, ride: 0.62, gallop: 0.95 });
/** What an act adds for a moment. */
export const BURST = Object.freeze({ swing: 0.7, cast: 0.6, landMost: 1 });
/** The most the Stealth skill takes off, at 100. */
export const STEALTH_HUSH = 0.5;
const RISE = 14, FALL = 3.2;   // a second, toward the pace: up at once, down slowly
const BURST_S = 0.7;

/** The pace a motor (player/motor.js PlayerMotor) goes at. @param {any} p @returns {keyof typeof PACE} */
export function paceOf(p) {
  if (!p || p.freezeMotor > 0) return 'still';
  if (p.climb?.isClimbing || p.onWall || p.mantling) return 'climb';
  if (p.swimming || p.isPlayerSwimming) return p.standing ? 'still' : 'swim';
  if (p.standing || !p.grounded) return 'still';
  if (p.riding) return p.isRunning ? 'gallop' : p.slowRide ? 'slow' : 'ride';
  if (p.isRunning) return 'run';
  if (p.crouching) return 'crouch';
  return p.isSneaking || p.movingLessThanHalfSpeed ? 'slow' : 'walk';
}
/** What is left of a noise under a Stealth skill. @param {number} stealth */
export const hushOf = (stealth) => 1 - STEALTH_HUSH * Math.max(0, Math.min(100, Number(stealth) || 0)) / 100;

/** A meter over a motor. @param {{ motor: () => any, stealth: () => number }} o */
export function createNoiseMeter({ motor, stealth }) {
  let level = 0, burst = 0;
  return {
    /** A sudden noise. */
    burst(/** @type {number} */ n) { if (Number.isFinite(n)) burst = Math.max(burst, Math.min(1, n)); },
    /** A frame of `dt` seconds. `level` 0..1 how high the wave stands; `loud` whether foes roll for the player every minute. */
    frame(/** @type {number} */ dt) {
      const p = motor(), step = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
      const fell = Number(p?.landedFallDistance) || 0;
      if (fell > 0.6) this.burst(Math.min(BURST.landMost, 0.3 + fell * 0.12) * (p.crouching ? 0.7 : 1));
      const want = Math.max(PACE[paceOf(p)], burst) * hushOf(stealth());
      level += (want - level) * Math.min(1, step * (want > level ? RISE : FALL));
      if (level < 0.004) level = 0;
      burst = Math.max(0, burst - step / BURST_S);
      return { level, loud: !!p && !p.standing && !p.movingLessThanHalfSpeed };
    },
  };
}

/** @type {ReturnType<typeof createNoiseMeter>|null} */
let live = null;
/** The world's: the meter of the player who plays, or null. @param {Parameters<typeof createNoiseMeter>[0]|null} o */
export function setNoiseSource(o) { live = o ? createNoiseMeter(o) : null; }
/** A sudden noise of the player's. @param {number} n 0..1 */
export const noiseBurst = (n) => { live?.burst(n); };
/** The HUD's read of a frame, or null where nobody plays. @param {number} dt */
export const noiseFrame = (dt) => live?.frame(dt) ?? null;
