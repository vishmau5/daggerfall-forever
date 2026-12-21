// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/heavySwing.js): charged heavy melee swings.
// Holding the attack button in click swing modes charges a heavier, slower swing that multiplies damage
// (1.3x at min hold up to 1.8x at full charge) and staggers non-boss foes on contact.
import { getPref } from '../../systems/uiPrefs.js';

export const HEAVY = Object.freeze({
  minS: 0.35,      // minimum hold before release counts as a heavy swing
  fullS: 1.0,      // hold for maximum damage and stagger
  multMin: 1.3,    // damage multiplier at minS
  multFull: 1.8,   // damage multiplier at fullS
  tempo: 0.82,     // slower animation tempo for heavy strikes
  holdMinS: 0.25,  // non-boss stagger duration at minS
  holdFullS: 0.7,  // non-boss stagger duration at fullS
});

/** Live runtime check for whether charged heavy swings are enabled. */
export const heavySwingsOn = () => getPref('bfHeavySwings') !== false;

/**
 * Charge completion in [0, 1] once held >= HEAVY.minS, or null if released too early.
 * @param {number} heldS
 * @returns {number | null}
 */
export function chargeLevel(heldS) {
  if (!Number.isFinite(heldS) || heldS < HEAVY.minS) return null;
  const span = Math.max(1e-6, HEAVY.fullS - HEAVY.minS);
  return Math.min(1, Math.max(0, (heldS - HEAVY.minS) / span));
}

/**
 * Visual pullback amount in [0, 1] while holding attack to charge a heavy swing.
 * @param {number} heldS
 * @returns {number}
 */
export function chargeDraw(heldS) {
  if (!Number.isFinite(heldS) || heldS <= 0) return 0;
  return Math.min(1, Math.max(0, heldS / HEAVY.fullS));
}

/**
 * Damage multiplier for a heavy swing at `level` in [0, 1].
 * @param {number} level
 * @returns {number}
 */
export function heavyMult(level) {
  const k = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  return HEAVY.multMin + (HEAVY.multFull - HEAVY.multMin) * k;
}

/**
 * Stagger hold duration (seconds) for a heavy swing at `level` in [0, 1].
 * @param {number} level
 * @returns {number}
 */
export function heavyHoldS(level) {
  const k = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  return HEAVY.holdMinS + (HEAVY.holdFullS - HEAVY.holdMinS) * k;
}
