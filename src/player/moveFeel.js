// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/player/moveFeel.js):
// Subtle first-person movement feel layered over ClimbFeel:
//   - Critically-damped landing eye dip + pitch kick when touching down after air time >= 0.3 s.
//   - Smooth FOV widen (+4 deg) while running at speed.
// Respects DFU's Controls/HeadBobbing setting, OS prefers-reduced-motion, and DFF's `bfMoveFeel` pref.
import { getBool } from '../systems/settings/settings.js';
import { getPref } from '../systems/uiPrefs.js';
import { prefersReducedMotion } from '../systems/hitFlash.js';

const DEG = Math.PI / 180;

export const MOVE_FEEL = Object.freeze({
  LAND_MIN_AIR_S: 0.3,
  LAND_BASE_M: 0.035,
  LAND_PER_METRE: 0.02,
  LAND_MAX_M: 0.14,
  LAND_PITCH_DEG: 2.2,
  SPRING_K: 160,
  RUN_FOV_DEG: 4.0,
  RUN_FOV_TAU: 0.25,
  RUN_MIN_SPEED: 1.5,
});

/** Live runtime check for whether MoveFeel camera motion is enabled. */
export function moveFeelEnabled() {
  return getBool('Controls', 'HeadBobbing') && !prefersReducedMotion() && getPref('bfMoveFeel') !== false;
}

/**
 * Landing eye dip amplitude in metres for a touchdown after `airTime` seconds and `dropMetres` vertical drop.
 * @param {number} airTime
 * @param {number} [dropMetres]
 * @returns {number}
 */
export function landingDip(airTime, dropMetres = 0) {
  if (!Number.isFinite(airTime) || airTime < MOVE_FEEL.LAND_MIN_AIR_S) return 0;
  const drop = Number.isFinite(dropMetres) && dropMetres > 0 ? dropMetres : 0;
  return Math.min(MOVE_FEEL.LAND_MAX_M, MOVE_FEEL.LAND_BASE_M + drop * MOVE_FEEL.LAND_PER_METRE);
}

/** Exact critically damped spring step toward target 0: returns [x, v]. */
function springZero(x, v, k, dt) {
  const w = Math.sqrt(k);
  const e = Math.exp(-w * dt);
  const c = v + w * x;
  return [(x + c * dt) * e, (v - w * c * dt) * e];
}

export class MoveFeel {
  constructor() {
    this.fx = { pitch: 0, roll: 0, eye: [0, 0, 0], fov: 0 };
    this.reset();
  }

  reset() {
    this.airTime = 0;
    this.airPeakY = null;
    this.wasGrounded = true;
    this.dipX = 0;
    this.dipV = 0;
    this.pitchX = 0;
    this.pitchV = 0;
    this.fov = 0;
    this.fx.pitch = 0;
    this.fx.roll = 0;
    this.fx.eye[0] = 0;
    this.fx.eye[1] = 0;
    this.fx.eye[2] = 0;
    this.fx.fov = 0;
  }

  /**
   * Step camera movement feel for one render frame.
   * @param {number} dt
   * @param {any} motor
   * @param {{ enabled?: boolean }} [opts]
   */
  update(dt, motor, { enabled = moveFeelEnabled() } = {}) {
    const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;
    if (!motor || !enabled) {
      this.reset();
      return this.fx;
    }

    const grounded = !!motor.grounded;
    const riding = !!motor.riding;
    const swimming = !!motor.swimming || !!motor.levitating || !!motor.onWall || !!motor.mantling;
    const posY = motor.pos && typeof motor.pos.length === 'number' && motor.pos.length >= 2 && Number.isFinite(motor.pos[1])
      ? motor.pos[1]
      : null;

    if (swimming || riding) {
      this.airTime = 0;
      this.airPeakY = posY;
      this.wasGrounded = grounded;
    } else if (!grounded) {
      this.airTime += step;
      if (posY != null) this.airPeakY = this.airPeakY == null ? posY : Math.max(this.airPeakY, posY);
      this.wasGrounded = false;
    } else {
      if (!this.wasGrounded) {
        const drop = posY != null && this.airPeakY != null ? Math.max(0, this.airPeakY - posY) : 0;
        const dip = landingDip(this.airTime, drop);
        if (dip > 0) {
          const w = Math.sqrt(MOVE_FEEL.SPRING_K);
          // Kick critically damped spring so peak displacement reaches -dip
          this.dipV -= dip * w * Math.E;
          const share = dip / MOVE_FEEL.LAND_MAX_M;
          this.pitchV -= MOVE_FEEL.LAND_PITCH_DEG * DEG * share * w * Math.E;
        }
      }
      this.airTime = 0;
      this.airPeakY = posY;
      this.wasGrounded = true;
    }

    if (step > 0) {
      if (this.dipX !== 0 || this.dipV !== 0) {
        [this.dipX, this.dipV] = springZero(this.dipX, this.dipV, MOVE_FEEL.SPRING_K, step);
        if (Math.abs(this.dipX) < 1e-5 && Math.abs(this.dipV) < 1e-4) { this.dipX = 0; this.dipV = 0; }
      }
      if (this.pitchX !== 0 || this.pitchV !== 0) {
        [this.pitchX, this.pitchV] = springZero(this.pitchX, this.pitchV, MOVE_FEEL.SPRING_K, step);
        if (Math.abs(this.pitchX) < 1e-5 && Math.abs(this.pitchV) < 1e-4) { this.pitchX = 0; this.pitchV = 0; }
      }
    }

    const speed = Number.isFinite(motor.moveSpeed)
      ? motor.moveSpeed
      : (Number.isFinite(motor.speed) && !motor.standing ? motor.speed : 0);
    const sprinting = grounded && !swimming && !riding && !!motor.isRunning && !motor.standing && speed >= MOVE_FEEL.RUN_MIN_SPEED;
    const targetFov = sprinting ? MOVE_FEEL.RUN_FOV_DEG : 0;
    if (step > 0) {
      const k = 1 - Math.exp(-step / MOVE_FEEL.RUN_FOV_TAU);
      this.fov += (targetFov - this.fov) * k;
      if (Math.abs(this.fov - targetFov) < 1e-3) this.fov = targetFov;
    }

    this.fx.pitch = this.pitchX;
    this.fx.roll = 0;
    this.fx.eye[0] = 0;
    this.fx.eye[1] = this.dipX;
    this.fx.eye[2] = 0;
    this.fx.fov = this.fov;
    return this.fx;
  }
}
