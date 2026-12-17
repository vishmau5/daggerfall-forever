// Daggerfall Ultimate - THE DODGE'S PRICE AND THE STAMINA REFILL.
// A dodge (Bunnyfall's double tap, or the Android Dodge button - player/motor.js BF-DODGE) costs 10 stamina points
// (10 x FATIGUE_MULTIPLIER 64 = 640 fatigue) and cannot be made again for three seconds; with less than that left there
// is no dodge. Stamina refills on its own, Skyrim's way: 2 s after it last went DOWN (a dodge, a block, a sprint,
// a swing - anything that spends it), it climbs back, empty to full in 60 s. Ticked by the motor's update, so it
// stops whenever the game holds the motor (menus, the pause, the death screen).
import { maxFatigue } from '../../systems/statMods.js';

export const DODGE_COOLDOWN_MS = 3000;
export const DODGE_STAMINA_POINTS = 10;
export const REFILL_DELAY_S = 2;
export const REFILL_FULL_S = 60;
const FATIGUE_MULTIPLIER = 64;
let _lastMs = -Infinity;
const nowMs = () => (globalThis.performance?.now?.() ?? Date.now());
export const dodgeCost = () => DODGE_STAMINA_POINTS * FATIGUE_MULTIPLIER;
/** May the player dodge now? Off its cooldown, with the stamina to pay. */
export function dodgeReady(entity) {
  if (nowMs() - _lastMs < DODGE_COOLDOWN_MS) return false;
  return (entity?.fatigue ?? 0) >= dodgeCost();
}
/** A dodge made: its stamina paid, its cooldown begun. */
export function dodgeSpent(entity) {
  _lastMs = nowMs();
  if (entity) entity.fatigue = Math.max(0, (entity.fatigue ?? 0) - dodgeCost());
}
export const dodgeWait = () => Math.max(0, DODGE_COOLDOWN_MS - (nowMs() - _lastMs));

// The refill. `_seen` is the fatigue the last tick left; a lower reading means something spent it, so the delay restarts.
let _seen = null, _calm = 0, _carry = 0;
export function staminaTick(entity, dt) {
  if (!entity || !(dt > 0)) return;
  const f = Number(entity.fatigue) || 0;
  if (_seen != null && f < _seen - 0.5) _calm = 0; else _calm += dt;
  const max = maxFatigue(entity) || 3200;
  if (_calm >= REFILL_DELAY_S && f < max && (entity.health ?? 1) > 0) {
    _carry += max / REFILL_FULL_S * dt;
    const add = Math.floor(_carry);
    if (add > 0) { _carry -= add; entity.fatigue = Math.min(max, f + add); }
  } else _carry = 0;
  _seen = Number(entity.fatigue) || 0;
}

let _entity = null;
export function bindDodgeEntity(e) { _entity = e; }
globalThis.__dffDodgeState = () => ({ wait: dodgeWait(), tired: _entity ? (_entity.fatigue ?? 0) < dodgeCost() : false });
