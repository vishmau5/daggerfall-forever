// Daggerfall Ultimate - THE DODGE'S PRICE AND THE STAMINA REFILL.
// A dodge (Bunnyfall's double tap, or the Android Dodge button - player/motor.js BF-DODGE) costs 5 stamina points
// (5 x FATIGUE_MULTIPLIER 64 = 320 fatigue) and cannot be made again for three seconds; with less than that left there
// is no dodge. Stamina refills on its own, Skyrim's way: 2 s after it last went DOWN (a dodge, a block, a sprint,
// a swing - anything that spends it), it climbs back, empty to full in 180 s. Ticked by the motor's update, so it
// stops whenever the game holds the motor (menus, the pause, the death screen).
import { maxFatigue } from '../../systems/statMods.js';
import { getPref } from '../../systems/uiPrefs.js';

/** v0.9.2's four stamina modes (combat/combatStamina.js): this port's own prices and its slow refill are the Classic+ mode's. Combat
 *  Stamina brings its own of both, and Classic DFU is the original's. */
export const portStamina = () => getPref('fatigueMode') === 'classicPlus';

export const DODGE_COOLDOWN_MS = 1000;   // KIT107: a second
export const DODGE_STAMINA_POINTS = 0.5;   // KIT106: a tenth of kit 83's 5
export const REFILL_DELAY_S = 3;   // KIT108: 3 s after the last spend
export const REFILL_FULL_S = 180;   // KIT108: twice as fast (was 180) - KIT112: half as fast again (the user: "Stamina regen 0.5 x current")
const FATIGUE_MULTIPLIER = 64;
let _lastMs = -Infinity;
const nowMs = () => (globalThis.performance?.now?.() ?? Date.now());
/** KIT107: 1% of the full stamina bar (never under 1 fatigue unit). */
export const DODGE_SHARE = 0.01;
export const dodgeCost = (entity = null) => Math.max(1, Math.round(((entity ? maxFatigue(entity) : 0) || 3200) * DODGE_SHARE));
/** May the player dodge now? Off its cooldown, with the stamina to pay. */
export function dodgeReady(entity) {
  if (nowMs() - _lastMs < DODGE_COOLDOWN_MS) return false;
  return (entity?.fatigue ?? 0) >= dodgeCost(entity);
}
/** A dodge made: its stamina paid, its cooldown begun. */
export function dodgeSpent(entity) {
  _lastMs = nowMs();
  if (entity) entity.fatigue = Math.max(0, (entity.fatigue ?? 0) - dodgeCost(entity));
}
export const dodgeWait = () => Math.max(0, DODGE_COOLDOWN_MS - (nowMs() - _lastMs));

// KIT92 (the user: "Running and sprint reduce fatigue more"): RUNNING DRAINS AS IT GOES - RUN_POINTS_PER_S points a second
// while the player runs (the motor's isRunning and not standing), never taking the last point, on top of the game's own
// per-minute run drain; and no refill while running. Under pref bfRunStamina (on).
export const RUN_POINTS_PER_S = 0.5;   // KIT107: a sprint costs 1 point a second - KIT110: a quarter - KIT112: half a point
// KIT105 (the user: "sprint takes less, running 50% less than sprint, walk 50% less"): the motor hands a tier - 3 sprint
// (the Run key, a full stick), 2 run (most of the stick), 1 walk, 0 still - and each tier drains half the one above.
export const MOVE_TIER_SHARE = Object.freeze([0, 0, 0, 1]);   /* KIT108: only a sprint drains */   // KIT106: walking drains nothing - it refills; KIT107: a run keeps kit 106's 0.006 a second
let _running = false, _runCarry = 0;
export function staminaRun(entity, running, dt) {
  const tier = running === true ? 3 : Math.max(0, Math.min(3, Number(running) || 0));
  _running = tier >= 3;   // KIT108: no refill only while sprinting; walking and running let it come back
  if (!entity || !tier || !(dt > 0) || !portStamina()) { _runCarry = 0; return; }
  _runCarry += RUN_POINTS_PER_S * MOVE_TIER_SHARE[tier] * FATIGUE_MULTIPLIER * dt;
  const take = Math.floor(_runCarry);
  if (take <= 0) return;
  _runCarry -= take;
  const f = Number(entity.fatigue) || 0;
  entity.fatigue = Math.max(Math.min(f, FATIGUE_MULTIPLIER), f - take);
}

// The refill. `_seen` is the fatigue the last tick left; a lower reading means something spent it, so the delay restarts.
let _seen = null, _calm = 0, _carry = 0;
export function staminaTick(entity, dt) {
  if (!entity || !(dt > 0)) return;
  if (!portStamina()) { _seen = null; _calm = _carry = 0; return; }
  const f = Number(entity.fatigue) || 0;
  if (_running || (_seen != null && f < _seen - 0.5)) _calm = 0; else _calm += dt;   // KIT92: and none while running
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
globalThis.__dffDodgeState = () => ({ wait: dodgeWait(), tired: _entity ? (_entity.fatigue ?? 0) < dodgeCost(_entity) : false });

// KIT110: A BOW HELD DRAWN drains 1 stamina point a second (never the last point) - stepFullDraw asks every frame.
export const BOW_HOLD_POINTS_PER_S = 1;
let _bowAt = 0, _bowCarry = 0;
export function bowHoldDrain(holding) {
  const now = nowMs();
  const dt = _bowAt ? Math.min(0.25, (now - _bowAt) / 1000) : 0;
  _bowAt = now;
  if (!holding || !_entity || !(dt > 0) || !portStamina()) { _bowCarry = 0; return; }
  _bowCarry += BOW_HOLD_POINTS_PER_S * FATIGUE_MULTIPLIER * dt;
  const take = Math.floor(_bowCarry);
  if (take <= 0) return;
  _bowCarry -= take;
  const f = Number(_entity.fatigue) || 0;
  _entity.fatigue = Math.max(Math.min(f, FATIGUE_MULTIPLIER), f - take);
}
