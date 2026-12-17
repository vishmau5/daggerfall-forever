// @ts-check
// dff-bunnyfall kit: Bunnyfall's armour pierce (Killbow/bunnyfall src/combat/armorPierce.js, AGPL-3.0). A leaf, so the
// melee rework registers the share the armour formula reads (combat/pcaao.js, BF-COMBAT2) without an import cycle.
import { kitArmorPierce } from './kits/kitHooks.js';   // BF-KIT1 (a zero-import leaf)
/** @type {((attacker: any, target: any, weapon: any) => number) | null} */
let _pierce = null;
export function registerArmorPierce(/** @type {any} */ fn) { _pierce = typeof fn === 'function' ? fn : null; }
/** The share (0..1) of what the target's armour kept back that this blow takes through anyway. */
export function armorPierceShare(/** @type {any} */ attacker, /** @type {any} */ target, /** @type {any} */ weapon) {
  let kit = 0;
  try { kit = Number(kitArmorPierce(attacker, target)) || 0; } catch { kit = 0; }   // BF-KIT1: a Shattered foe's armour
  if (!_pierce) return Math.max(0, Math.min(1, kit));
  try { const p = _pierce(attacker, target, weapon); return Number.isFinite(p) ? Math.max(0, Math.min(1, p + kit)) : Math.max(0, Math.min(1, kit)); } catch { return Math.max(0, Math.min(1, kit)); }
}
