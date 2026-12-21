// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/basicPose.js):
// First-person weapon pose for plain swings (0.4x), charged heavy swings (1.0x),
// and the charge pullback + full-charge shiver while holding attack.
import { strikePose, strikeMotionKind } from './strikeMotion.js';
import { chargeDraw, HEAVY } from './heavySwing.js';
import { blowSchedule } from '../../characters/weaponStates.js';

export const PLAIN_SWING_SHARE = 0.4;

const _pose = { x: 0, y: 0, scale: 1 };
let _swingStart = 0;
let _swingDur = 0;
let _swingState = 'Idle';
let _swingMachine = null;

/** Reset cached swing timing (scene change, quickload, tests). */
export function resetBasicPose() {
  _swingStart = 0;
  _swingDur = 0;
  _swingState = 'Idle';
  _swingMachine = null;
}

/**
 * Compute the current procedural screen-space pose `{ x, y, scale }` for `playerWeapon`,
 * or null when idle with no charge. Zero-GC: returns a reused pose object.
 * @param {any} playerWeapon
 * @param {{ strength?: number, nowS?: number }} [opts]
 * @returns {{ x: number, y: number, scale: number } | null}
 */
export function basicPose(playerWeapon, { strength = 1, nowS = (globalThis.performance?.now?.() ?? Date.now()) / 1000 } = {}) {
  const s = Number.isFinite(strength) ? Math.max(0, strength) : 0;
  if (!playerWeapon || !(s > 0)) return null;
  const m = playerWeapon.machine;
  if (!m || m.isBow || m.ranged || playerWeapon.sheathed) {
    _swingState = 'Idle';
    return null;
  }
  // Active melee swing
  if (m.state && m.state !== 'Idle') {
    if (m !== _swingMachine || m.state !== _swingState) {
      _swingMachine = m;
      _swingState = m.state;
      _swingStart = m.now ?? 0;
      const sched = blowSchedule(m, playerWeapon.liveSpeed ?? 50, playerWeapon.animCtx?.() ?? null, 0);
      const tempo = Number.isFinite(playerWeapon.swingTempo) && playerWeapon.swingTempo > 0 ? playerWeapon.swingTempo : 1;
      _swingDur = sched?.seconds > 0 ? sched.seconds / tempo : 0.45 / tempo;
    }
    const elapsed = Math.max(0, (m.now ?? 0) - _swingStart);
    const t = _swingDur > 1e-4 ? Math.min(1, elapsed / _swingDur) : 1;
    const share = playerWeapon.heavy != null ? 1 : PLAIN_SWING_SHARE;
    return strikePose(strikeMotionKind(m.state), t, s * share, _pose);
  }
  _swingState = 'Idle';
  // Charging a heavy swing: smooth pullback, plus subtle shiver at full charge
  const ch = playerWeapon.charge;
  if (ch && ch.held > 0) {
    const d = chargeDraw(ch.held);
    if (!(d > 0)) return null;
    const shiver = ch.held >= HEAVY.fullS ? Math.sin(nowS * 70) * 0.006 * s : 0;
    _pose.x = (0.08 * d) * s + shiver;
    _pose.y = (-0.17 * d) * s;
    _pose.scale = 1 + 0.12 * d * s;
    return _pose;
  }
  return null;
}
