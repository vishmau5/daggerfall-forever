// @ts-check
// dff-bunnyfall kit: Bunnyfall's SPELL SHIELD GATE (Killbow/bunnyfall src/combat/shieldGate.js, AGPL-3.0). When a
// character's last Spell Shield breaks, the rest of that blow is lost, up to twice the Shield's starting points. The
// gate then rests for two magic rounds on the game clock, and a Spell Shield breaking meanwhile passes its overflow
// on. Daggerfall Forever's shield pool asks it (characters/playerEntity.js damageShieldPool, BF-COMBAT2). Off with the
// Controls switch "Spell Shield gate".
import { getPref } from '../../systems/uiPrefs.js';

export const ROUND_SECONDS = 5;
export const SHIELD_GATE_ROUNDS = 2;
export const SHIELD_GATE_VOID_MOST = 2;

/** What still passes on after the gate takes a blow at a Shield that started with `points`. */
export const shieldGateLeft = (/** @type {number} */ overflow, /** @type {number} */ points) =>
  Math.max(0, overflow - SHIELD_GATE_VOID_MOST * Math.max(0, Number(points) || 0));

const realMs = () => globalThis.performance?.now?.() ?? Date.now();
let _minutes = () => realMs() / 1000 / ROUND_SECONDS;
/** @type {WeakMap<object, number>} */
let _readyAt = new WeakMap();

/** @param {(() => number) | null} fn the game clock in minutes, or null for the real-time stand-in */
export function setShieldGateClock(fn) { _minutes = typeof fn === 'function' ? fn : () => realMs() / 1000 / ROUND_SECONDS; }

/** Game rounds until the gate is ready again (0 when ready). A clock that went back, as on a load, frees it. */
export function shieldGateRoundsLeft(/** @type {any} */ entity, now = _minutes()) {
  const at = entity && typeof entity === 'object' ? _readyAt.get(entity) : undefined;
  if (at == null || !Number.isFinite(now)) return 0;
  const left = at - now;
  return left > 0 && left <= SHIELD_GATE_ROUNDS ? left : 0;
}
export const shieldGateReady = (/** @type {any} */ entity, now = _minutes()) => shieldGateRoundsLeft(entity, now) === 0;

/** Takes the blow at a broken last Spell Shield when the gate is ready, and starts its rest. */
export function shieldGateTakes(/** @type {any} */ entity, /** @type {number} */ overflow) {
  if (getPref('bfShieldGate') === false) return false;
  if (!(overflow > 0) || !entity || typeof entity !== 'object' || !shieldGateReady(entity)) return false;
  _readyAt.set(entity, _minutes() + SHIELD_GATE_ROUNDS);
  return true;
}
