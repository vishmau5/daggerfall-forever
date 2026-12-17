// @ts-check
// dff-bunnyfall kit (BF-RACE1): Bunnyfall's racial identity (Killbow/bunnyfall src/combat/abilities/racialIdentity.js +
// racialProfiles.js RACIAL_TRAITS, AGPL-3.0) for Daggerfall Forever's eight races:
//  - a racial GUARD: 15% less damage from enemy blows of one kind (melee, or every weapon blow) while a condition holds
//    (Redguard 10% at half fatigue or more);
//  - a racial PACE: walk or run 15% faster while a condition holds;
//  - the racial ability's accuracy STANCE (Sword-Song, Perfect Focus): weapon skills (so the chance to hit) up by its
//    points, and Sword-Song's flat weapon damage, for 75 seconds.
// Bunnyfall's saving-throw lines (Breton magic, Nord frost, High Elf paralysis) are the classic race's own here already.
// Off with the Controls switch "Bunnyfall racial traits" (the stance rides the ability switch).
import { getPref } from '../../../systems/uiPrefs.js';
import { raceById } from '../../../systems/races.js';
import { registerBlowTakenMod } from '../../../systems/blowTaken.js';
import { registerEntityFold, registerWeaponBlowMod, computeEntityMods } from '../../../systems/entityMods.js';
import { registerFootSpeedMod, registerRunSpeedMod } from '../../../player/motor.js';
import { maxFatigue } from '../../../systems/statMods.js';

export const bfRacialTraitsOn = () => getPref('bfRacialTraits') !== false;
const SHARE = 0.15;

/** The race's key ('Breton' .. 'Argonian'), or null (a werecreature's form, or none known). */
export function bfRaceKey(/** @type {any} */ entity) {
  if (!entity || entity.isInBeastForm) return null;
  return raceById(entity.raceId)?.key ?? null;
}

/** Bunnyfall's RACIAL_TRAITS for the races here: guard (kind, condition, share), pace (mode, condition) and the line. */
export const BF_RACIAL_TRAITS = Object.freeze({
  Breton: { pace: 'walk', condition: 'readied', text: 'Walk 15% faster with a weapon or spell readied.' },
  Redguard: { guard: 'melee', guardCondition: 'rested', guardShare: 0.10, pace: 'run', condition: 'rested',
    text: 'Martial Discipline: 10% less melee damage, and run 15% faster, at half fatigue or more.' },
  Nord: { pace: 'walk', condition: 'wounded', text: 'Walk 15% faster below half health.' },
  DarkElf: { guard: 'physical', guardCondition: 'wounded', pace: 'run', condition: 'wounded',
    text: 'Ash Veil: 15% less weapon damage, and run 15% faster, below half health.' },
  HighElf: { pace: 'walk', condition: 'spell', text: 'Walk 15% faster with a spell readied.' },
  WoodElf: { guard: 'physical', guardCondition: 'concealed', pace: 'run', condition: 'outdoors',
    text: 'Cover Sense: 15% less weapon damage while concealed. Run 15% faster outdoors.' },
  Khajiit: { guard: 'melee', guardCondition: 'wounded', pace: 'climb', condition: 'rested',
    text: 'Close-Quarters Agility: 15% less melee damage below half health.' },
  Argonian: { guard: 'physical', guardCondition: 'amphibious', pace: 'swim',
    text: 'Waterwise: 15% less weapon damage while swimming or with Water Breathing.' },
});

// What the conditions read: the player, the weapon in hand, the motor, the readied spell, and whether outdoors -
// told by the weapon rig every frame (bindBfRaceView) and by the world (bindBfOutdoors).
/** @type {{ entity: any, pw: any, motor: () => any, spell: () => any }} */
const _view = { entity: null, pw: null, motor: () => null, spell: () => null };
let _outdoors = () => true;
export function bindBfRaceView(/** @type {any} */ entity, /** @type {any} */ pw, /** @type {() => any} */ motor, /** @type {() => any} */ spell) {
  _view.entity = entity; _view.pw = pw;
  if (typeof motor === 'function') _view.motor = motor;
  if (typeof spell === 'function') _view.spell = spell;
  stepStance();
}
export function bindBfOutdoors(/** @type {() => boolean} */ fn) { if (typeof fn === 'function') _outdoors = fn; }

const fx = (/** @type {any} */ e, /** @type {string[]} */ kinds) => !!e?.activeEffects?.some((/** @type {any} */ x) => !x.ended && kinds.includes(x.kind));
const safe = (/** @type {() => any} */ f) => { try { return f(); } catch { return null; } };
function meets(/** @type {string|undefined} */ condition, /** @type {any} */ e) {
  const m = safe(_view.motor);
  switch (condition) {
    case 'rested': { const max = Number(safe(() => maxFatigue(e))) || 0; return max > 0 && (e.fatigue ?? 0) >= max * 0.5; }
    case 'wounded': return e.maxHealth > 0 && e.health < e.maxHealth * 0.5;
    case 'readied': { const pw = _view.pw; return !!safe(_view.spell) || (!!pw && pw.sheathed === false && !!(pw.weapon ?? pw.restingWeapon)); }
    case 'spell': return !!safe(_view.spell);
    case 'outdoors': return !!safe(_outdoors);
    case 'concealed': return fx(e, ['chameleonNormal', 'chameleonTrue', 'decoy']);
    case 'amphibious': return !!(m && (m.swimming || m.isPlayerSwimming) && !m.waterWalking) || fx(e, ['waterBreathing']);
    default: return condition == null;
  }
}
const traitOf = (/** @type {any} */ e) => (e?.isPlayer && !e.peer && bfRacialTraitsOn() ? BF_RACIAL_TRAITS[/** @type {keyof typeof BF_RACIAL_TRAITS} */ (bfRaceKey(e))] ?? null : null);

/** Each seam registered at once, or after the module graph has run when an import cycle has it mid-load. */
const register = (/** @type {() => void} */ f) => { try { f(); } catch { queueMicrotask(() => { try { f(); } catch (e) { console.warn('[bf-racial] a seam did not take', e); } }); } };

// the pace: the walk on every pace on foot that is not a run, the run on the run
register(() => registerFootSpeedMod('bf-racial-walk', () => {
  const e = _view.entity, t = traitOf(e), m = safe(_view.motor);
  if (!t || t.pace !== 'walk' || !m || m.isRunning || m.swimming || m.isPlayerSwimming) return 1;
  return meets(t.condition, e) ? 1 + SHARE : 1;
}));
register(() => registerRunSpeedMod('bf-racial-run', () => {
  const e = _view.entity, t = traitOf(e);
  return t && t.pace === 'run' && meets(t.condition, e) ? 1 + SHARE : 1;
}));

// the guard: the share of an enemy's weapon blow kept off
register(() => registerBlowTakenMod('bf-racial-guard', (attacker, target, _weapon, info) => {
  const t = traitOf(target);
  if (!t?.guard || !attacker || attacker.isPlayer || attacker.peer) return 1;
  const kind = info?.kind ?? 'melee';
  if (kind === 'spell') return 1;
  if (t.guard === 'melee' && kind !== 'melee') return 1;
  return meets(t.guardCondition, target) ? 1 - (t.guardShare ?? SHARE) : 1;
}));

// ---- the accuracy stance (Sword-Song, Perfect Focus) ----
const WEAPON_SKILLS = [28, 29, 30, 31, 32, 33];
/** @type {WeakMap<any, { until: number, bonus: number, damage: number }>} */
const _stance = new WeakMap();
const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;
/** Start a racial stance on the player: { bonus, perLevels, min, seconds } (Bunnyfall's accuracy profile). */
export function bfStartStance(/** @type {any} */ entity, /** @type {any} */ s) {
  if (!entity || !s) return;
  const damage = s.perLevels > 0 ? Math.max(s.min ?? 0, Math.trunc((entity.level ?? 1) / s.perLevels)) : 0;
  _stance.set(entity, { until: nowS() + (s.seconds ?? 75), bonus: s.bonus ?? 0, damage });
  safe(() => computeEntityMods(entity));
}
export function bfStanceLeft(/** @type {any} */ entity) {
  const s = entity && _stance.get(entity);
  return s ? Math.max(0, s.until - nowS()) : 0;
}
function stepStance() {
  const e = _view.entity, s = e && _stance.get(e);
  if (s && nowS() >= s.until) { _stance.delete(e); safe(() => computeEntityMods(e)); }
}
register(() => registerEntityFold('bf-racial-stance', (entity) => {
  const s = _stance.get(entity);
  if (!s || !(s.bonus > 0) || nowS() >= s.until) return null;
  return { skills: Object.fromEntries(WEAPON_SKILLS.map((id) => [id, s.bonus])) };
}));
register(() => registerWeaponBlowMod('bf-racial-stance', (weapon, damage, attacker) => {
  const s = attacker?.isPlayer ? _stance.get(attacker) : null;
  if (!s || !(s.damage > 0) || !weapon || !(damage > 0) || nowS() >= s.until) return damage;
  return damage + s.damage;
}));
