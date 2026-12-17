// Bunnyfall port (dff-bunnyfall kit): which grip the player's drawn weapon has, for the motor's double-tap dodge.
// After Bunnyfall's src/combat/weaponMovement.js (Killbow/bunnyfall, AGPL-3.0). 0 = none or sheathed, 1 = one hand, 2 = two hands.
import { getItemHands, ITEM_HANDS } from '../characters/equipTable.js';
import { ITEM_GROUPS } from '../characters/equipRules.js';

const rigs = new WeakMap();

export function registerMovementRig(entity, playerWeapon) {
  if (entity && playerWeapon) rigs.set(entity, playerWeapon);
}

export function movementGrip(entity) {
  const pw = entity ? rigs.get(entity) : null;
  const item = pw?.restingWeapon;
  if (!item || pw.sheathed || item.werecreatureClaws) return 0;
  if (item.group !== 'Weapons' && item.group !== ITEM_GROUPS.Weapons) return 0;
  const hands = getItemHands(item);
  return hands === ITEM_HANDS.Both ? 2 : hands === ITEM_HANDS.None ? 0 : 1;
}
