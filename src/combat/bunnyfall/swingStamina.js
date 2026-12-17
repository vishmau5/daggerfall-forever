// Daggerfall Ultimate - EVERY SWING COSTS STAMINA (the user: "Each swing use fatigue"). DFU's swing charges 11 raw
// fatigue (about 1/6 of a point), which nobody feels. Under pref bfSwingStamina (on by default) a swing or a shot costs
// whole stamina points instead: a dagger or bare fists 1, most weapons 2, a two-handed weapon 3 (a bow 2), times the
// game's own material and racial multipliers. A swing never takes the last point - it stops at 1 - so swinging alone
// cannot knock the player out the way an empty bar does (the host's onExhausted); blocks, dodges and spells still can.
import { weaponTypeForItem, WEAPON_TYPES } from '../fpsWeapon.js';
import { getItemHands, ITEM_HANDS } from '../../characters/equipTable.js';

export const SWING_POINTS = Object.freeze({ light: 1, normal: 2, heavy: 3 });
const FATIGUE_MULTIPLIER = 64;

export function swingPoints(weapon) {
  if (!weapon) return SWING_POINTS.light;
  let type = WEAPON_TYPES.None;
  try { type = weaponTypeForItem(weapon); } catch { type = WEAPON_TYPES.None; }
  if (type === WEAPON_TYPES.Dagger || type === WEAPON_TYPES.Dagger_Magic || type === WEAPON_TYPES.Melee || type === WEAPON_TYPES.Werecreature) return SWING_POINTS.light;
  if (type === WEAPON_TYPES.Bow) return SWING_POINTS.normal;
  let hands = ITEM_HANDS.None;
  try { hands = getItemHands(weapon); } catch { hands = ITEM_HANDS.None; }
  return hands === ITEM_HANDS.Both ? SWING_POINTS.heavy : SWING_POINTS.normal;
}

/** The swing's cost in fatigue units, never more than leaves the player 1 point. */
export function swingStaminaCost(weapon, entity, mult = 1) {
  const want = Math.max(1, Math.round(swingPoints(weapon) * FATIGUE_MULTIPLIER * mult));
  const have = Number(entity?.fatigue);
  if (!Number.isFinite(have)) return want;
  return Math.max(0, Math.min(want, Math.floor(have) - FATIGUE_MULTIPLIER));
}
