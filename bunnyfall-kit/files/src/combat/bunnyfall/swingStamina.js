// Daggerfall Ultimate - EVERY SWING COSTS STAMINA (the user: "Each swing use fatigue"). DFU's swing charges 11 raw
// fatigue (about 1/6 of a point), which nobody feels. Under pref bfSwingStamina (on by default) a swing or a shot costs
// whole stamina points instead: a dagger or bare fists 1, most weapons 2, a two-handed weapon 3 (a bow 2), times the
// game's own material and racial multipliers. A swing never takes the last point - it stops at 1 - so swinging alone
// cannot knock the player out the way an empty bar does (the host's onExhausted); blocks, dodges and spells still can.
import { weaponTypeForItem, WEAPON_TYPES } from '../fpsWeapon.js';
import { getItemHands, ITEM_HANDS } from '../../characters/equipTable.js';

export const SWING_POINTS = Object.freeze({ light: 0.05, normal: 0.1, heavy: 0.15 });   // KIT106: a tenth of kit 105's   // KIT105: halved (the user: swings take less)
const FATIGUE_MULTIPLIER = 64;

// KIT110 (the user): short weapons (dagger, tanto, shortsword, wakazashi) and fists half a point a swing, axes 0.76,
// every other weapon 1 point, and a bow 5 points a shot (its draw drains 1 point a second - dodgeCost.js bowHoldDrain).
export const SHORT_WEAPONS = Object.freeze([113, 114, 116, 117]);
export const AXES = Object.freeze([127, 128]);
export const BOWS = Object.freeze([129, 130]);
export function swingPoints(weapon) {
  if (!weapon) return 0.5;
  const t = Number(weapon.templateIndex);
  let type = WEAPON_TYPES.None;
  try { type = weaponTypeForItem(weapon); } catch { type = WEAPON_TYPES.None; }
  if (BOWS.includes(t) || type === WEAPON_TYPES.Bow) return 5;
  if (SHORT_WEAPONS.includes(t) || type === WEAPON_TYPES.Dagger || type === WEAPON_TYPES.Dagger_Magic || type === WEAPON_TYPES.Melee || type === WEAPON_TYPES.Werecreature) return 0.5;
  if (AXES.includes(t) || type === WEAPON_TYPES.Battleaxe || type === WEAPON_TYPES.Battleaxe_Magic) return 0.76;
  return 1;
}

/** The swing's cost in fatigue units, never more than leaves the player 1 point. */
export function swingStaminaCost(weapon, entity, mult = 1) {
  const want = Math.max(1, Math.round(swingPoints(weapon) * FATIGUE_MULTIPLIER * mult));
  const have = Number(entity?.fatigue);
  if (!Number.isFinite(have)) return want;
  return Math.max(0, Math.min(want, Math.floor(have) - FATIGUE_MULTIPLIER));
}
