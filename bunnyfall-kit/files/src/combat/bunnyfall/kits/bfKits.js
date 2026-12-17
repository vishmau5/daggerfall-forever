// @ts-check
// dff-bunnyfall kit (BF-KIT1): Bunnyfall's WEAPON KITS and SHORT-BLADE SEALS (Killbow/bunnyfall src/combat/kits/kits.js +
// shortBlades/shortBlades.js, AGPL-3.0) wired into Daggerfall Forever. Each weapon family builds its own resource:
//   Long Blade  EDGE (varied swings, kills, hits in a wind-up) -> the next ability is stronger and leaves a Sword Light;
//               after an ability, Riposte Guard turns the next blow taken into a parry that staggers the attacker
//   Axe         REND bleeds on foes (Headsman finishes a low, fully rent foe), FURY from blows taken and dealt (a full
//               Fury makes the next axe ability heal), BLOODRUSH from kills (cuts axe cooldowns, adds Speed),
//               Hold the Line (the war axe's guards)
//   Blunt       DAZE fills on foes (full: held a moment, armour Shattered), Aftershock, Earthshaker kills, Unstoppable
//   Archery     FOCUS from far / unaware / full-draw-held-still hits -> a trick shot; Quarry marks; Tumble after a close shot
//   Bare hands  MOMENTUM (damage and swing speed per point; Ki fatigue at 5; Flow at 10; Rising Dragon on an ability)
//   Short blade SEALS from plain hits -> the next short blade ability is stronger and ends in the blade's finish (dagger
//               smoke, tanto fire, shortsword lightning, wakizashi caltrops); a backstab that kills vanishes you.
// Daggerfall Forever's hooks: the player's landed blows (combat/formulas.js registerPlayerStrikeListener - melee and
// arrows), the technique runner's used / landed listeners (Bunnyfall abilities spend the resource), a per-frame step
// from the weapon rig, the blow-taken and blow modifiers, and the enemy death handlers. Off with the Controls switch
// "Bunnyfall weapon kits".
import { getPref } from '../../../systems/uiPrefs.js';
import { KITS, HOLD_LINE_IDS } from './kitTuning.js';
import { kitFamily, localPlayer, kitNow, runDue, clearQueue, foeOf } from './kitCore.js';
import { setKitReaders, kitCutWaits } from './kitHooks.js';
import { longHit, longKill, longRelease, riposte, riposteUp, longView, clearLong } from './longBlade.js';
import { axeHit, axeKill, axeRelease, axeTaken, stepRend, rendBy, takeAxeCut, rushHeld, lineKeep, finisherBelow, axeView, clearAxe, holdTheLine } from './axe.js';
import { bluntHit, bluntKill, swinging, twoHandedBlunt, unstoppableKeep, shatterPierce, bluntView, clearBlunt } from './blunt.js';
import { archeryHit, archeryTaken, archeryFired, stepArchery, quarryMult, archeryView, clearArchery } from './archery.js';
import { fistHit, fistGlance, fistTaken, stepFist, momentumMult, momentumPace, ironBody, fistRelease, fistView, clearFist } from './handToHand.js';
import { sealKind, sealsHeld, noteSealHit, spendSeals, sealPower, sealFinish, clearSeals, SEALS } from './seals.js';
import { vanishAround, VANISH } from './vanish.js';
import { abilityMayStrike } from './kitMayStrike.js';
import { registerPlayerStruckListener, registerPlayerStrikeListener } from '../../formulas.js';
import { registerBlowTakenMod } from '../../../systems/blowTaken.js';
import { registerWeaponBlowMod } from '../../../systems/entityMods.js';
import { registerEnemyDeathHandler } from '../../../scenes/corpseMarker.js';
import { equipTableOf } from '../../../systems/equip.js';
import { registerSwingPaceMod } from '../../../characters/weaponStates.js';
import { playerDoor } from '../../../systems/playerDoor.js';
import { STRENGTH } from '../meleeRework.js';
import { registerTechniqueUsedListener, registerTechniqueLandedListener } from '../../technique/techniqueBlow.js';
import { BF_ABILITY_TECHNIQUES } from '../abilities/bfAbilityTechniques.js';
import { bfSelfEffectRecord } from '../abilities/bfAbilities.js';

export { HOLD_LINE_IDS, holdTheLine };
/** Each seam registered at once, or after the module graph has run when an import cycle has it mid-load. */
const register = (/** @type {() => void} */ f) => { try { f(); } catch { queueMicrotask(() => { try { f(); } catch (e) { console.warn('[bf-kits] a seam did not take', e); } }); } };
export const bfKitsOn = () => getPref('bfKits') !== false;
const ARCHERS_AXE = 513;
const VEIL_CUT = 'weapon.dagger.veil-cut', VEIL_CUT_VANISH = Object.freeze({ radiusM: 6, seconds: 2 });
const isShortBlade = (/** @type {any} */ w) => !!sealKind(w);

/** @type {WeakMap<object, { fam: string, actor: object, foe: any, at: number }>} foe entity -> the player's last hit */
const lastHit = new WeakMap();
/** What the rig last told: the player, the weapon in hand, the feet, the yaw, the motor. */
const _view = { entity: /** @type {any} */ (null), pw: /** @type {any} */ (null), feet: /** @type {number[] | null} */ (null), yaw: 0, motor: /** @type {() => any} */ (() => null), lastDraw: 0 };
const heldWeapon = () => _view.pw?.restingWeapon ?? _view.pw?.weapon ?? null;
const live = (/** @type {any} */ e) => bfKitsOn() && localPlayer(e);

// ---- the landed blow (melee or arrow) ----
export function bfKitStrike(attacker, target, damage, weapon, info) {
  if (!live(attacker) || !(damage > 0) || !target || target.isPlayer) return;
  const foe = foeOf(target);
  if (!foe?.entity || !abilityMayStrike(foe)) return;
  const fam = kitFamily(weapon ?? null);
  const before = Number.isFinite(target.health) ? target.health : 0, max = target.maxHealth > 0 ? target.maxHealth : before;
  const tb = _view.pw?.techniqueBlow ?? null;
  const ability = !!tb, abilityId = tb?.id ?? null, strike = _view.pw?.machine?.state ?? null;
  if (fam === 'bow') {
    lastHit.set(target, { fam: 'bow', actor: attacker, foe, at: kitNow() });
    const from = _view.feet, feet = foe.ai?.feet;
    const distance = Array.isArray(from) && Array.isArray(feet) ? Math.hypot(feet[0] - from[0], feet[2] - from[2]) : 0;
    archeryHit({ actor: attacker, weapon, foe, damage, distance, weakPoint: false, unaware: foe.ai?.detected === false, dir: null });
    if ((equipTableOf(attacker) ?? []).some((/** @type {any} */ it) => it?.templateIndex === ARCHERS_AXE))
      axeHit({ actor: attacker, weapon, foe, damage, ability, abilityId: null, before, max });
    return;
  }
  if (isShortBlade(weapon)) {
    noteSealHit(attacker, { off: false, paired: false, ability });
    if (info?.backstab && damage >= before && vanishNow(VANISH.killRadiusM, VANISH.killSeconds) > 0) playerDoor()?.say?.('Unseen: the others lose sight of you');
    return;
  }
  if (!fam) return;
  lastHit.set(target, { fam, actor: attacker, foe, at: kitNow() });
  const h = { actor: attacker, weapon, foe, damage, ability, abilityId, strike, before, max };
  if (fam === 'long') longHit(h);
  else if (fam === 'axe') axeHit(h);
  else if (fam === 'blunt') bluntHit(h);
  else if (fam === 'fist') fistHit(h);
}
register(() => registerPlayerStrikeListener('bf-kits', bfKitStrike));

/** Vanish from the foes around the player. */
function vanishNow(/** @type {number} */ radius, /** @type {number} */ seconds) {
  const door = playerDoor(), feet = door?.feet?.();
  if (!door || !feet) return 0;
  return vanishAround(door.foes?.() ?? [], feet, radius, seconds);
}

// ---- a Bunnyfall ability spends the family's resource ----
/** @type {{ use: any, power: number, land: ((foe: any, damage: number, final?: boolean) => void) | null, sealed: number, weapon: any, sealDone: boolean } | null} */
let _cast = null;
register(() => registerTechniqueUsedListener('bf-kits', ({ id, use, entity }) => {
  const t = BF_ABILITY_TECHNIQUES[id];
  if (!t || t.mech === 'self' || !live(entity)) return;
  const weapon = heldWeapon();
  let power = 1;
  const notes = [];
  const seals = isShortBlade(weapon) ? sealsHeld(entity) : 0;
  let sealed = 0;
  if (seals) { power *= sealPower(seals); sealed = spendSeals(entity, weapon); notes.push(`Seals ${sealed}`); }
  if (id === VEIL_CUT && vanishNow(VEIL_CUT_VANISH.radiusM, VEIL_CUT_VANISH.seconds) > 0) notes.push('Unseen');
  const fam = kitFamily(weapon);
  const r = { power: 1, note: /** @type {string | null} */ (null), land: /** @type {any} */ (null) };
  if (fam === 'long') Object.assign(r, longRelease({ actor: entity, capstone: !!t.bf.capstone, endsInS: 1, feet: _view.feet, yaw: _view.yaw }));
  else if (fam === 'axe') Object.assign(r, axeRelease({ actor: entity, heal: (n) => healPlayer(entity, n) }));
  else if (fam === 'blunt') { if (twoHandedBlunt(weapon)) swinging(entity, 1); }
  else if (fam === 'fist') Object.assign(r, fistRelease({ actor: entity, feet: _view.feet }));
  power *= r.power;
  if (r.note) notes.push(r.note);
  _cast = { use, power, land: r.land, sealed, weapon, sealDone: false };
  if (notes.length) try { playerDoor()?.say?.(`${t.name}: ${notes.join(', ')}`); } catch { /* a line */ }
}));
register(() => registerTechniqueLandedListener('bf-kits', ({ blow, foe, damage }) => {
  const c = _cast;
  if (!c || !blow || blow.use !== c.use || !(damage > 0) || !foe) return;
  try { c.land?.(foe, damage, true); } catch (e) { console.warn('[bf-kits] a landing threw', e); }
  if (c.sealed && !c.sealDone) { c.sealDone = true; sealFinish(c.weapon, c.sealed, foe, damage); }
}));
/** The power a kit gives a technique blow of the ability that spent it (combat/technique/techniqueBlow.js blowMult). */
export const bfKitPower = (/** @type {any} */ blow) => (_cast && blow?.use && blow.use === _cast.use && bfKitsOn() ? _cast.power : 1);

function healPlayer(/** @type {any} */ entity, /** @type {number} */ n) {
  if (!(n > 0) || !Number.isFinite(entity?.health) || !(entity.maxHealth > 0) || entity.health <= 0) return;
  entity.health = Math.min(entity.maxHealth, entity.health + Math.round(n));
}

// ---- every frame, from the weapon rig ----
const AXE_IDS = Object.keys(BF_ABILITY_TECHNIQUES).filter((id) => {
  const bf = BF_ABILITY_TECHNIQUES[id].bf;
  return bf.combo ? bf.family === 31 : !bf.race && bf.skills.length === 1 && bf.skills[0] === 31;
});
let _rush = 0, _prevFeet = /** @type {number[] | null} */ (null);
export function stepBfKits(/** @type {any} */ entity, /** @type {any} */ pw, /** @type {number} */ dt, /** @type {number[] | null} */ feet, /** @type {number} */ yaw, /** @type {() => any} */ motor) {
  _view.entity = entity; _view.pw = pw; _view.feet = feet ? [feet[0], feet[1], feet[2]] : null; _view.yaw = yaw || 0;
  if (typeof motor === 'function') _view.motor = motor;
  if (!live(entity)) return;
  const moving = !!(_prevFeet && feet && Math.hypot(feet[0] - _prevFeet[0], feet[2] - _prevFeet[2]) > 0.01);
  _prevFeet = _view.feet;
  runDue();
  stepRend(playerDoor()?.foes?.() ?? []);
  const weapon = heldWeapon(), fam = kitFamily(weapon);
  // a plain shot loosed: the bow's draw time is written at the loose (combat/playerWeapon.js lastDrawMs)
  if (pw?.lastDrawMs && pw.lastDrawMs !== _view.lastDraw) { _view.lastDraw = pw.lastDrawMs; if (fam === 'bow') archeryFired(entity); }
  if (fam === 'bow') {
    const m = (() => { try { return motor?.(); } catch { return null; } })();
    const free = m && m.grounded && !m.swimming && !m.isPlayerSwimming && !m.climb?.isClimbing && !m.riding ? m : null;
    stepArchery(entity, dt, { drawn: !!pw?._bowHeld, feet, yaw, motor: free });
  }
  stepFist(entity, dt, moving);
  const cut = takeAxeCut(entity);
  if (cut) kitCutWaits(AXE_IDS, cut / 1000);
  const rush = rushHeld(entity);
  if (rush !== _rush) {
    _rush = rush;
    if (rush > 0) try {
      const bundle = { name: 'Bloodrush', element: 4, rangeType: 0, effects: [bfSelfEffectRecord(entity, { type: 9, subType: 6, pct: KITS.bloodrush.speedPct * rush }, 2)] };
      playerDoor()?.castOnPlayer?.(bundle);
    } catch { /* the speed is a garnish */ }
  }
}

/** The kit counters for the HUD strip, the held weapon's family first. */
export function bfKitView(/** @type {any} */ entity = _view.entity) {
  if (!entity || !bfKitsOn()) return [];
  const fam = kitFamily(heldWeapon());
  const rows = [longView(entity), axeView(entity), bluntView(entity), archeryView(entity), fistView(entity)].filter(Boolean);
  const s = sealsHeld(entity);
  if (s > 0) rows.push({ key: 'seals', label: 'Seals', n: s, of: SEALS.max, shape: 'num' });
  const first = { long: 'edge', axe: 'axe', blunt: 'quake', bow: 'focus', fist: 'momentum' }[fam ?? ''] ?? (isShortBlade(heldWeapon()) ? 'seals' : '');
  return rows.sort((a, b) => Number(b?.key === first) - Number(a?.key === first));
}
/** One short line for the HUD: "Edge 2/3  Fury 40%". */
export function bfKitLine(/** @type {any} */ entity = _view.entity) {
  return bfKitView(entity).map((/** @type {any} */ r) => {
    if (r.key === 'axe') return `Fury ${Math.round((r.fill ?? 0) * 100)}%` + (r.n ? ` Rush ${r.n}` : '') + (r.line ? ' Line' : '');
    return `${r.label} ${r.n}/${r.of}`;
  }).join('  ');
}
globalThis.__dffKitLine = () => { try { return bfKitLine(); } catch { return ''; } };

export function clearBfKits(/** @type {any} */ entity) {
  if (!entity) return;
  clearLong(entity); clearAxe(entity); clearBlunt(entity); clearArchery(entity); clearFist(entity); clearSeals(entity);
  clearQueue();
}

// Kills: a kill is the player's when their last hit (or their Rend bleed) came within the credit window.
export function bfKitDeath(/** @type {any} */ entity) {
  if (!bfKitsOn() || !entity) return;
  const hit = lastHit.get(entity);
  const fresh = hit && kitNow() - hit.at <= KITS.bloodrush.creditS;
  const bled = rendBy(entity);
  if (bled && (!fresh || hit?.fam !== 'axe')) axeKill(bled);
  if (!fresh || !hit) return;
  if (hit.fam === 'long') longKill(hit.actor);
  else if (hit.fam === 'axe') axeKill(hit.actor);
  else if (hit.fam === 'blunt') bluntKill(hit.actor, hit.foe);
}
register(() => registerEnemyDeathHandler('bf-weapon-kits', bfKitDeath));

// Blows the player takes: Riposte Guard, Fury, Focus and Momentum costs.
export function bfKitStruck(/** @type {any} */ attacker, /** @type {any} */ target, /** @type {number} */ damage) {
  if (!live(target) || !(damage > 0)) return;
  const fam = kitFamily(heldWeapon());
  if (fam === 'long') riposte(target, foeOf(attacker), _view.feet);
  else if (fam === 'axe') axeTaken(target, damage, target.maxHealth, heldWeapon());
  else if (fam === 'bow') archeryTaken(target);
  else if (fam === 'fist') fistTaken(target);
}
register(() => registerPlayerStruckListener('bf-weapon-kits', bfKitStruck));

// The share of an enemy blow the player keeps: Riposte Guard, Hold the Line, Unstoppable.
register(() => registerBlowTakenMod('bf-weapon-kits', (/** @type {any} */ attacker, /** @type {any} */ target) => {
  if (!live(target) || !attacker || attacker.isPlayer) return 1;
  return (riposteUp(target) ? KITS.edge.riposte.keep : 1) * lineKeep(target) * unstoppableKeep(target);
}));

// The player's blows: Momentum on punches, Quarry on marked foes, the axe finisher lifted by Rend.
register(() => registerWeaponBlowMod('bf-weapon-kits', (/** @type {any} */ weapon, /** @type {number} */ damage, /** @type {any} */ attacker, /** @type {any} */ target, /** @type {any} */ info) => {
  if (!live(attacker) || !target || target.isPlayer) return damage;
  let d = damage * quarryMult(target);
  const fam = kitFamily(weapon);
  if (fam === 'fist' && !weapon) d *= momentumMult(attacker);
  if (fam === 'axe' && target.maxHealth > 0) {
    const share = Math.max(0, target.health ?? target.maxHealth) / target.maxHealth;
    if (share >= STRENGTH.FINISHER_BELOW && share < finisherBelow(target)) d *= STRENGTH.FINISHER;
  }
  return d;
}));

// Momentum's swing speed, for bare hands (Daggerfall Forever's pace is the per cent a swing is quickened by).
register(() => registerSwingPaceMod('bf-weapon-kits', (/** @type {any} */ ctx) => {
  const e = ctx?.entity;
  if (!live(e) || heldWeapon()) return 0;
  const pace = momentumPace(e);
  return pace < 1 ? (1 / pace - 1) * 100 : 0;
}));

register(() => setKitReaders({
  pierce: (attacker, target) => (live(attacker) ? shatterPierce(target) : 0),
  pace: (entity) => (live(entity) ? momentumPace(entity) : 1),
  glance: (entity) => (live(entity) && !heldWeapon() ? ironBody(entity) : 0),
  glanced: (entity) => { if (live(entity) && kitFamily(heldWeapon()) === 'fist') fistGlance(entity); },
  shot: () => {},
  foeBar: () => null,
  power: (blow) => bfKitPower(blow),
}));
