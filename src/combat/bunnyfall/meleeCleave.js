// @ts-check
// dff-bunnyfall kit: Bunnyfall's CLEAVE (Killbow/bunnyfall src/combat/meleeCleave.js + meleeRework.js, AGPL-3.0). A
// two-handed melee weapon's blow carries on into the bodies beside the one it struck: two more within 3 m for half
// the blow, a claymore three for 60%. One cleave per swing, never into a body the swing already struck. Bunnyfall
// takes the first body's armour off the share and puts each cleaved body's own back on (PCAAO); here the share is of
// the blow as it landed, a simpler and slightly gentler rule. The scenes hand over their foes (setCleaveDoor); off with
// the Controls switch "Two-handed cleave".
import { registerPlayerStrikeListener } from '../formulas.js';
import { registerPlayerSwingListener } from '../playerWeapon.js';
import { getItemHands, ITEM_HANDS } from '../../characters/equipTable.js';
import { weaponSkillUsed } from '../../characters/weapons.js';
import { SKILLS } from '../../systems/skills.js';
import { getPref } from '../../systems/uiPrefs.js';

export const TWO_HANDED_CLEAVE = Object.freeze({ count: 2, metres: 3, share: 50 });
export const CLAYMORE_CLEAVE = Object.freeze({ count: 3, metres: 3, share: 60 });
export const cleaveOf = (/** @type {any} */ weapon) => (weapon?.templateIndex === 122 ? CLAYMORE_CLEAVE : TWO_HANDED_CLEAVE);
/** A cleaved body more than this above or below the struck one is out of the swing's reach. */
const REACH_RISE_M = 1.2;

/**
 * The scene's foes: `foes()` the live records (with `entity`, `ai.feet`, `dead`), `hurt(f, n)` a blow of n from the
 * player, `spared(f)` one the player may not strike (an ally, a calm townsman). The world and the dungeon each set it
 * while they run.
 * @typedef {{ foes: () => any[], hurt: (f: any, n: number) => void, spared?: (f: any) => boolean }} CleaveDoor
 */
/** @type {CleaveDoor | null} */
let door = null;
export function setCleaveDoor(/** @type {CleaveDoor | null} */ d) { door = d; }

export function cleaves(/** @type {any} */ weapon) {
  if (getPref('bfCleave') === false || !weapon || !Number.isInteger(weapon.templateIndex)) return false;
  if (weaponSkillUsed(weapon.templateIndex) === SKILLS.Archery) return false;
  try { return getItemHands(weapon) === ITEM_HANDS.Both; } catch { return false; }
}

/** @type {{ struck: Set<any>, first: any } | null} */
let swing = null;
function openSwing() {
  const s = { struck: new Set(), first: /** @type {any} */ (null) };
  swing = s;
  Promise.resolve().then(() => { if (swing === s) closeSwing(); });
  return s;
}
export function closeSwing() {
  const s = swing;
  swing = null;
  const p = s?.first;
  if (!p || !door) return;
  const c = cleaveOf(p.weapon);
  const amount = (p.damage * c.share) / 100;
  if (!(amount > 0)) return;
  let foes = [];
  try { foes = door.foes() ?? []; } catch { return; }
  const struck = foes.find((f) => f?.entity === p.target);
  if (!struck?.ai?.feet) return;
  const near = [];
  for (const f of foes) {
    if (!f || f === struck || f.dead || f.puppet || !f.ai?.feet || s.struck.has(f.entity)) continue;
    if (f.ai.isHostile === false || f.fortCalm) continue;   // a calm body (a townsman, a fort's garrison at peace) is no target
    try { if (door.spared?.(f)) continue; } catch { continue; }
    if (Math.abs(f.ai.feet[1] - struck.ai.feet[1]) > REACH_RISE_M) continue;
    if ((f.entity?.minMetalToHit ?? -1) > (p.weapon?.material ?? 0)) continue;
    const d = Math.hypot(f.ai.feet[0] - struck.ai.feet[0], f.ai.feet[2] - struck.ai.feet[2]);
    if (d <= c.metres) near.push([d, f]);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, f] of near.slice(0, c.count)) {
    try { door.hurt(f, Math.max(1, Math.round(amount))); } catch { /* a body gone mid-swing */ }
  }
}

let swingHooked = false;
function hookSwing() {
  if (swingHooked) return;
  try { registerPlayerSwingListener('bf-melee-cleave', () => closeSwing()); swingHooked = true; } catch { /* playerWeapon.js still loading: the first strike tries again */ }
}
hookSwing();

registerPlayerStrikeListener('bf-melee-cleave', (/** @type {any} */ attacker, /** @type {any} */ target, /** @type {number} */ damage, /** @type {any} */ weapon) => {
  if (!(damage > 0) || !target || target.isPlayer || target.peer || !attacker?.isPlayer || attacker.peer) return;
  hookSwing();
  const s = swing ?? openSwing();
  s.struck.add(target);
  if (!s.first && cleaves(weapon)) s.first = { attacker, target, damage, weapon };
});
