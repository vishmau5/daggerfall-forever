// @ts-check
// PERK TREES (Daggerfall Ultimate), THE POWERS: what the perks a character has taken do (perkTrees.js, whose data this plays). Every
// one goes through a door the game already has for its own powers - the blow's modifiers, the folds, the spell's price - so both
// combat cores, the paper doll and the screens read them alike. Asleep on the public servers and in a refereed fight.
import { getPref } from '../uiPrefs.js';
import { ownWorld } from '../online/ownWorld.js';
import { sigilDueling } from '../sigil/sigil.js';
import { computeEntityMods, newMods, registerEntityFold, registerWeaponBlowMod, NUMBER_BODY_PARTS } from '../entityMods.js';
import { registerBlowTakenMod } from '../blowTaken.js';
import { registerPlayerBlowEvasion, registerPlayerDeathSave, registerPlayerHurtListener } from '../../characters/playerEntity.js';
import { registerPlayerStrikeListener, registerPlayerStruckListener } from '../../combat/formulas.js';
import { registerPlayerKillListener } from '../playerKills.js';
import { registerMagicRoundHook } from '../worldTick.js';
import { registerSwingPaceMod } from '../../characters/weaponStates.js';
import { registerRunSpeedMod } from '../../player/motor.js';
import { registerSpellPowerMod, registerSpellPierceMod, registerSpellLandedListener } from '../spell/spellPower.js';
import { registerSpellCostMod, castSchool } from '../spellcost.js';
import { registerCastSpeedMod } from '../castSpeed.js';
import { pendingPlayerBlow } from '../sigil/sigilSetPowers.js';
import { foeGroup } from '../loot/lootPowers.js';
import { regenShare } from '../courtRules.js';
import { healMine, manaMine } from '../playerHeal.js';
import { playerDoor, paidBack } from '../playerDoor.js';
import { maxFatigue } from '../statMods.js';
import { equipTableOf, EQUIP_SLOTS } from '../equip.js';
import { isShieldTemplate } from '../armorMaterials.js';
import { isDayFromMinutes } from '../gameDate.js';
import { hudText } from '../notify.js';
import { t } from '../textManager.js';
import { foeOf, foesNear, holdFoe, hurt, kitFamily, localPlayer } from '../../combat/bunnyfall/kits/kitCore.js';
import { sealKind } from '../../combat/bunnyfall/kits/seals.js';
import { setPerkReaders } from './perkRegistry.js';
import { registerBlockParryListener } from '../../combat/activeBlock.js';
import { registerBlowDodgedListener } from '../../ai/foeBlows.js';
import { getItemHands, ITEM_HANDS } from '../../characters/equipTable.js';
import { isLocalPlayerTarget } from '../../characters/enemy/enemyTargets.js';
import { tacticsNow } from '../../ai/tacticsClock.js';
import { WORN_STATES, effectsOf, perkById, perkName, pointsLeft, ranksOf } from './perkTrees.js';

export const PERK_POWERS = 'dffPerks';
/** What the perks may add up to, whatever is taken and whatever is awake at once. */
export const MOST = Object.freeze({ dmg: 150, twice: 60, guard: 50, dodge: 40, pace: 50, cost: 45, power: 100, refund: 40, thorns: 75, hold: 50, run: 40, buy: 30, sell: 45, mates: 75, shelter: 45, wear: 75, leech: 25, cleave: 100, pierce: 40, cast: 60,
  brew: 60, venom: 80, flask: 100, bomb: 100, blast: 60, linger: 100, toxin: 100, potent: 40, spare: 35, extra: 3, taste: 2, tools: 75, unhurt: 90 });
/** And what one round may give back, of each. */
export const ROUND_MOST = Object.freeze(/** @type {Record<string, number>} */ ({ health: 6, magicka: 9, fatigue: 9 }));
export const LASTS = Object.freeze({ hurt: 4, killed: 6, cast: 6, same: 5, parried: 5, dodged: 4 });

const real = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
let _now = real, _rand = Math.random;
const fresh = () => ({ until: /** @type {Record<string, number>} */ ({}), ready: /** @type {Record<string, number>} */ ({}), lastFoe: /** @type {any} */ (null), lastAt: -Infinity, feet: /** @type {number[]|null} */ (null), movedAt: -Infinity, night: false, bleeds: /** @type {any[]} */ ([]), level: 0, hour: /** @type {number|null} */ (null), weapon: /** @type {any} */ (null), said: -Infinity, inside: false, casts: new WeakSet() });
let _s = fresh();

/** What the world alone knows: { riding, speed (m/s), crouched, led } . */
let _world = /** @type {() => any} */ (() => null);
export const setPerkWorld = (/** @type {any} */ fn) => { _world = typeof fn === 'function' ? fn : () => null; };
const world = (/** @type {string} */ k) => { try { return _world()?.[k]; } catch { return undefined; } };
export const perksOn = () => getPref('perkTrees') !== false && ownWorld() && !sigilDueling();
const NONE = Object.freeze({});
let _kept = { list: /** @type {any} */ (null), n: -1, fx: /** @type {Record<string, any[]>} */ (NONE) };
/** Everything this player's perks do, kept while the list stands as it is. */
function mine(/** @type {any} */ e) {
  if (!localPlayer(e) || !perksOn()) return NONE;
  const list = e.unlockedPerks;
  if (!Array.isArray(list) || !list.length) return NONE;
  if (_kept.list !== list || _kept.n !== list.length) _kept = { list, n: list.length, fx: effectsOf(ranksOf(e)) };
  return _kept.fx;
}
/** The list was changed in place, or put back whole. */
export function perksChanged(/** @type {any} */ e) { _kept = { list: null, n: -1, fx: NONE }; if (e) computeEntityMods(e); }

// ---- the states an effect may wait for
const share = (/** @type {any} */ x) => (x?.maxHealth > 0 ? Math.max(0, x.health ?? x.maxHealth) / x.maxHealth : 1);
const mana = (/** @type {any} */ e) => (e?.maxMagicka > 0 ? (e.magicka ?? 0) / e.maxMagicka : 0);
const group = (/** @type {any} */ x) => { try { return foeGroup(x); } catch { return null; } };
const slot = (/** @type {any} */ e, /** @type {number} */ s) => { try { return equipTableOf(e)?.[s] ?? null; } catch { return null; } };
const feetOf = () => { try { return playerDoor()?.feet?.() ?? _s.feet; } catch { return _s.feet; } };
const away = (/** @type {any} */ target) => { const a = foeOf(target)?.ai?.feet, b = feetOf(); return a && b ? Math.hypot(a[0] - b[0], a[2] - b[2]) : null; };
const around = (/** @type {number} */ m) => { const f = feetOf(); return f ? foesNear(f, m).length : 0; };
/** Each: (me, the other or null, the blow's info) -> whether it holds now. */
export const STATES = /** @type {Record<string, (e: any, x?: any, info?: any) => boolean>} */ ({
  low: (e) => share(e) < 0.35, full: (e) => share(e) > 0.9, weak: (_e, x) => !!x && share(x) < 0.3, fresh: (_e, x) => !!x && share(x) >= 0.99,
  same: (_e, x) => !!_s.lastFoe && _now() - _s.lastAt < LASTS.same && (x == null || x === _s.lastFoe),
  duel: () => around(8) === 1, crowd: () => around(8) >= 3,
  hurt: () => _now() < (_s.until.hurt ?? 0), killed: () => _now() < (_s.until.killed ?? 0), cast: () => _now() < (_s.until.cast ?? 0),
  unseen: (_e, x, info) => (info && typeof info.unaware === 'boolean' ? info.unaware : !!x && foeOf(x)?.ai?.detected === false),
  night: () => _s.night, still: () => _now() - _s.movedAt > 0.4, moving: () => _now() - _s.movedAt <= 0.4,
  far: (_e, x) => (away(x) ?? 0) > 15, near: (_e, x) => (away(x) ?? 99) < 6,
  shield: (e) => isShieldTemplate(slot(e, EQUIP_SLOTS.LeftHand)?.templateIndex), bare: (e) => slot(e, EQUIP_SLOTS.ChestArmor) == null,
  undead: (_e, x) => group(x) === 'undead', beast: (_e, x) => group(x) === 'animal', daedra: (_e, x) => group(x) === 'daedra', human: (_e, x) => group(x) === 'humanoid',
  manaHigh: (e) => mana(e) > 0.7, manaLow: (e) => mana(e) < 0.25, blunt: () => familyOf(_s.weapon) === 'blunt',
  parried: () => _now() < (_s.until.parried ?? 0), dodged: () => _now() < (_s.until.dodged ?? 0),
  held: (_e, x) => (foeOf(x)?.ai?.staggerUntil ?? -Infinity) > tacticsNow(), bleeding: (_e, x) => { const f = x && _s.bleeds.length ? foeOf(x) : null; return !!f && _s.bleeds.some((b) => b.foe === f); },
  greater: (e, x) => (x?.level ?? 0) > (e?.level ?? 0), crouched: () => !!world('crouched'), riding: () => !!world('riding'), charging: () => !!world('riding') && (world('speed') ?? 0) > 5, led: () => !!world('led'),
  rested: (e) => { const most = maxFatigue(e); return most > 0 && (e.fatigue ?? 0) / most > 0.8; },
  twohand: (e) => { const w = slot(e, EQUIP_SLOTS.RightHand) ?? _s.weapon; return !!w && getItemHands(w) === ITEM_HANDS.Both && familyOf(w) !== 'bow'; },
  plated: (e) => (slot(e, EQUIP_SLOTS.ChestArmor)?.material ?? -1) >= 0x0200, leather: (e) => { const m = slot(e, EQUIP_SLOTS.ChestArmor)?.material; return m != null && m >= 0 && m < 0x0200; },
  cursed: (e) => !!e?.racialOverride && !e.racialOverride.ended });
/** The craft a weapon is of; null for none the trees know. */
export const familyOf = (/** @type {any} */ w) => (w && sealKind(w) ? 'short' : kitFamily(w ?? null));
const awake = (/** @type {any} */ f, /** @type {any} */ e, /** @type {any} */ x = null, /** @type {any} */ info = null, /** @type {any} */ fam = undefined) => {
  if (f.w && f.w !== (fam === undefined ? familyOf(_s.weapon) : fam)) return false;
  try { return !f.if || !!STATES[f.if]?.(e, x, info); } catch { return false; }
};
/** The sum of one kind of effect, those awake now, under its cap. */
function sum(/** @type {any} */ e, /** @type {string} */ what, /** @type {any} */ x = null, /** @type {any} */ info = null, /** @type {any} */ fam = undefined, /** @type {((f: any) => boolean)|null} */ only = null) {
  let n = 0;
  for (const f of mine(e)[what] ?? []) if ((!only || only(f)) && awake(f, e, x, info, fam)) n += f.n;
  return Math.min(/** @type {any} */ (MOST)[what] ?? Infinity, n);
}
const chance = (/** @type {number} */ pct) => pct > 0 && _rand() * 100 < pct;
/** Not a hard word on the screen every blow: one in six seconds. */
const word = (/** @type {string} */ s) => { if (_now() - _s.said < 6) return; _s.said = _now(); hudText(s); };

// ---- my blows
const foeOnly = (/** @type {any} */ x) => !!x && !x.isPlayer;
registerWeaponBlowMod(PERK_POWERS, (/** @type {any} */ weapon, /** @type {number} */ damage, /** @type {any} */ me, /** @type {any} */ x, /** @type {any} */ info) => {
  if (!foeOnly(x) || !(damage > 0) || mine(me) === NONE) return damage;
  const fam = familyOf(weapon), pct = sum(me, 'dmg', x, info, fam), two = sum(me, 'twice', x, info, fam);
  const d = damage * (1 + pct / 100);
  return info?.estimate ? d * (1 + two / 100) : chance(two) ? d * 2 : d;
});
registerPlayerStrikeListener(PERK_POWERS, (/** @type {any} */ me, /** @type {any} */ x, /** @type {number} */ damage, /** @type {any} */ weapon, /** @type {any} */ info) => {
  if (_s.inside || !foeOnly(x) || !(damage > 0) || mine(me) === NONE) return;
  const fam = familyOf(weapon), foe = foeOf(x), at = foe?.ai?.feet;
  const leech = sum(me, 'leech', x, info, fam);
  if (leech) healMine(me, Math.min(damage, Math.max(0, x.health ?? damage)) * leech / 100);
  const wounds = (mine(me).bleed ?? []).filter((f) => awake(f, me, x, info, fam));
  if (foe && wounds.length) { const n = wounds.reduce((a, f) => a + f.n, 0), s = Math.max(...wounds.map((f) => f.s)); addBleed(foe, damage * n / 100, s); }
  const holds = (mine(me).hold ?? []).filter((f) => awake(f, me, x, info, fam));
  if (foe && holds.length && chance(Math.min(MOST.hold, holds.reduce((a, f) => a + f.n, 0)))) holdFoe(foe, Math.max(...holds.map((f) => f.s)));
  const cleave = sum(me, 'cleave', x, info, fam);
  if (cleave && at) { _s.inside = true; try { for (const f of foesNear(at, 3, foe).slice(0, 3)) hurt(f, damage * cleave / 100); } finally { _s.inside = false; } }
  _s.lastFoe = x; _s.lastAt = _now();
});
/** One foe's wounds: the greater of two stands, and starts again. */
function addBleed(/** @type {any} */ foe, /** @type {number} */ all, /** @type {number} */ s) {
  const had = _s.bleeds.find((b) => b.foe === foe), each = all / s;
  if (had) { had.each = Math.max(had.each, each); had.left = Math.max(had.left, s); return; }
  _s.bleeds.push({ foe, each, left: s, next: _now() + 1, owed: 0 });
}
function stepBleeds() {
  if (!_s.bleeds.length) return;
  const now = _now();
  for (const b of _s.bleeds) while (now >= b.next && b.left > 0 && !b.foe.dead && b.foe.entity?.health > 0) {
    b.next += 1; b.left -= 1; b.owed += b.each;
    const n = Math.floor(b.owed); if (n >= 1) { b.owed -= n; _s.inside = true; try { hurt(b.foe, n); } finally { _s.inside = false; } }
  }
  _s.bleeds = _s.bleeds.filter((b) => b.left > 0 && !b.foe.dead && b.foe.entity?.health > 0);
}
registerSwingPaceMod(PERK_POWERS, (/** @type {any} */ ctx) => (mine(ctx?.entity).pace ? sum(ctx.entity, 'pace') : 0));

// ---- blows at me, and those of my own people
const ours = (/** @type {any} */ x) => !!x && !x.isPlayer && x.team === 'PlayerAlly';
registerBlowTakenMod(PERK_POWERS, (/** @type {any} */ from, /** @type {any} */ me) => (!from || from === me || !mine(me).guard ? 1 : 1 - sum(me, 'guard', from) / 100));
/** LEADERSHIP: what my followers and soldiers do and take, by my own perks. */
registerBlowTakenMod(`${PERK_POWERS}-mates`, (/** @type {any} */ from, /** @type {any} */ x) => {
  const a = ours(from), b = ours(x);
  if (a === b) return 1;
  const me = playerDoor()?.player?.(), fx = me ? mine(me) : NONE;
  if (a) return fx.mates && !x?.isPlayer ? 1 + sum(me, 'mates') / 100 : 1;
  return fx.shelter ? 1 - sum(me, 'shelter') / 100 : 1;
});
registerBlockParryListener(PERK_POWERS, (/** @type {any} */ { playerEntity: e } = {}) => { if (localPlayer(e) && mine(e) !== NONE) _s.until.parried = _now() + LASTS.parried; });
registerBlowDodgedListener(PERK_POWERS, (/** @type {any} */ ai) => { if (!isLocalPlayerTarget(ai?.target)) return; _s.until.dodged = _now() + LASTS.dodged; });
registerPlayerBlowEvasion(PERK_POWERS, (/** @type {any} */ me) => {
  if (!mine(me).dodge) return false;
  const p = pendingPlayerBlow();
  if (!p || !chance(sum(me, 'dodge', p.attacker))) return false;
  _s.until.dodged = _now() + LASTS.dodged;
  word(t('dff.perk.dodged', 'You avoid the blow.'));
  return true;
});
registerPlayerStruckListener(PERK_POWERS, (/** @type {any} */ from, /** @type {any} */ me, /** @type {number} */ damage) => {
  if (mine(me) === NONE || !(damage > 0)) return;
  _s.until.hurt = _now() + LASTS.hurt;
  const back = sum(me, 'thorns', from), foe = back ? foeOf(from) : null;
  if (foe) { _s.inside = true; try { hurt(foe, paidBack(foe, damage * back / 100)); } finally { _s.inside = false; } }
});
registerPlayerHurtListener(PERK_POWERS, (/** @type {any} */ me, /** @type {any} */ { after = 0, saved = false } = {}) => {
  const all = mine(me).wind;
  if (!all || saved || !(after > 0) || after >= me.maxHealth * 0.2) return;
  const f = all.filter((x) => _now() >= (_s.ready[x.id] ?? -Infinity)).sort((a, b) => b.n - a.n)[0];
  if (!f) return;
  _s.ready[f.id] = _now() + f.s;
  healMine(me, me.maxHealth * f.n / 100);
  hudText(t('dff.perk.wind', '{name}: you catch your breath.', { name: nameOf(f.id) }));
});
registerPlayerDeathSave(PERK_POWERS, (/** @type {any} */ me) => {
  const f = (mine(me).last ?? []).find((x) => _now() >= (_s.ready[x.id] ?? -Infinity));
  if (!f) return false;
  _s.ready[f.id] = _now() + f.s;
  hudText(t('dff.perk.last', '{name}: you should be dead.', { name: nameOf(f.id) }));
  return true;
});
const nameOf = (/** @type {string} */ id) => { const p = perkById(id); return p ? perkName(p) : ''; };

// ---- what a kill and a round give
const GIVE = /** @type {Record<string, (e: any, pct: number) => void>} */ ({
  health: (e, n) => { healMine(e, e.maxHealth * n / 100); }, magicka: (e, n) => { manaMine(e, e.maxMagicka * n / 100); },
  fatigue: (e, n) => { const most = maxFatigue(e); if (most > 0 && Number.isFinite(e.fatigue)) e.fatigue = Math.min(most, Math.max(e.fatigue, Math.round(e.fatigue + most * n / 100))); } });
registerPlayerKillListener(PERK_POWERS, (/** @type {any} */ dead) => {
  const me = playerDoor()?.player?.();
  if (!foeOnly(dead) || mine(me) === NONE) return;
  _s.until.killed = _now() + LASTS.killed;
  for (const f of mine(me).kill ?? []) if (awake(f, me, dead)) GIVE[f.k](me, f.n);
});
export function roundPerks(/** @type {any} */ e, /** @type {any} */ { nowMinutes = NaN } = {}) {
  if (!localPlayer(e)) return;
  if (Number.isFinite(nowMinutes)) _s.night = !isDayFromMinutes(nowMinutes);
  const hour = Math.floor(nowMinutes / 60);
  if (Number.isFinite(hour) && mine(e).mend) { if (_s.hour != null && hour > _s.hour) mendWorn(e, sum(e, 'mend') * Math.min(24, hour - _s.hour)); _s.hour = hour; }
  const back = /** @type {Record<string, number>} */ ({});
  for (const f of mine(e).regen ?? []) if (e.health > 0 && awake(f, e)) back[f.k] = (back[f.k] ?? 0) + f.n;
  for (const [k, n] of Object.entries(back)) { const m = Math.min(ROUND_MOST[k], n); GIVE[k](e, k === 'health' ? regenShare(m, 'perk', e) : m); }
}
registerMagicRoundHook(PERK_POWERS, roundPerks);

/** SMITHING: what is worn and wielded gets a share of its condition back; a broken thing stays broken. */
function mendWorn(/** @type {any} */ e, /** @type {number} */ pct) {
  let slots; try { slots = equipTableOf(e); } catch { return; }
  for (const it of new Set(Object.values(slots ?? {}))) if (it && (it.group === 'Weapons' || it.group === 'Armor') && it.maxCondition > 0 && it.currentCondition > 0 && it.currentCondition < it.maxCondition) it.currentCondition = Math.min(it.maxCondition, it.currentCondition + Math.max(1, Math.round(it.maxCondition * pct / 100)));
}

// ---- my spells
const spellOf = (/** @type {any} */ spell, /** @type {any} */ e, /** @type {number} */ school) => (spell?.effects ?? []).some((/** @type {any} */ x) => { try { return castSchool(e, spell, x) === school; } catch { return false; } });
registerSpellPowerMod(PERK_POWERS, (/** @type {any} */ me, /** @type {any} */ x) => (mine(me).power ? sum(me, 'power', x, null, null) : 0));
registerSpellPierceMod(PERK_POWERS, (/** @type {any} */ me, /** @type {any} */ x) => (mine(me).pierce ? sum(me, 'pierce', x, null, null) : 0));
registerSpellCostMod(PERK_POWERS, (/** @type {any} */ me, /** @type {number} */ sp, /** @type {any} */ spell) => (mine(me).cost ? sp * (1 - sum(me, 'cost', null, null, null, (f) => f.k == null || spellOf(spell, me, f.k)) / 100) : sp));
registerCastSpeedMod(PERK_POWERS, (/** @type {any} */ me) => (mine(me).cast ? sum(me, 'cast', null, null, null) : 0));
registerSpellLandedListener(PERK_POWERS, (/** @type {any} */ { caster, target, reflected = false, took = 0, cast = null }) => {
  if (mine(caster) === NONE || reflected) return;
  _s.until.cast = _now() + LASTS.cast;
  if (foeOnly(target) && took > 0) for (const f of mine(caster).drain ?? []) if (awake(f, caster, target, null, null)) { if (f.k === 'magicka') manaMine(caster, took * f.n / 100); else healMine(caster, took * f.n / 100); }
  if (!cast || _s.casts.has(cast)) return;   // one cast, however many it lands on
  _s.casts.add(cast);
  if (cast.cost > 0 && chance(sum(caster, 'refund', target, null, null))) { manaMine(caster, cast.cost); word(t('dff.perk.refund', 'The spell costs you nothing.')); }
});

// ---- what stands on the character
registerEntityFold(PERK_POWERS, (/** @type {any} */ e) => {
  const fx = mine(e);
  if (fx === NONE) return null;
  const m = /** @type {any} */ (newMods()), each = (/** @type {string} */ what, /** @type {(f: any) => void} */ fn) => { for (const f of fx[what] ?? []) if (!f.if || (WORN_STATES.includes(f.if) && awake(f, e))) fn(f); };
  each('stat', (f) => { m.stats[f.k] = (m.stats[f.k] ?? 0) + f.n; });
  each('skill', (f) => { for (const k of f.k) m.skills[k] = (m.skills[k] ?? 0) + f.n; });
  each('resist', (f) => { for (const k of f.k) m.resist[k] = (m.resist[k] ?? 0) + f.n; });
  each('armor', (f) => { for (let i = 0; i < NUMBER_BODY_PARTS; i++) m.armorParts[i] += f.n; });
  each('carry', (f) => { m.weightMult += f.n / 100; });
  each('fall', (f) => { m.fallLess += f.n; });
  each('tire', (f) => { m.fatigueLess += f.n; });
  each('magicka', (f) => { m.magicka += f.n; });
  return m;
});
registerRunSpeedMod(PERK_POWERS, () => { const me = playerDoor()?.player?.(); return mine(me).run ? 1 + sum(me, 'run') / 100 : 1; });
setPerkReaders({
  // read for a save's snapshot too, which is no live player: by the list alone, where the trees are on
  health: (e) => (Array.isArray(e?.unlockedPerks) && e.unlockedPerks.length && !e.peer && perksOn() ? (effectsOf(ranksOf(e)).health ?? []).reduce((a, f) => a + f.n, 0) : 0),
  gold: (e) => 1 + sum(e, 'gold') / 100,
  wear: (e) => sum(e, 'wear') / 100,
  alchemy: (e, what) => (mine(e)[what] ? sum(e, what, null, null, null) : 0),
  trade: (e, selling) => (selling ? 1 + sum(e, 'sell') / 100 : 1 - sum(e, 'buy') / 100),
});

/** Each frame, from the weapon rig: where the player stands, what is in hand, the wounds; and the word at a new level. */
export function stepPerks(/** @type {any} */ e, /** @type {any} */ pw, /** @type {number[]|null} */ feet) {
  _s.weapon = pw?.restingWeapon ?? pw?.weapon ?? null;
  if (feet) { if (_s.feet && Math.hypot(feet[0] - _s.feet[0], feet[2] - _s.feet[2]) > 0.01) _s.movedAt = _now(); _s.feet = [feet[0], feet[1], feet[2]]; }
  if (_s.lastFoe && _now() - _s.lastAt >= LASTS.same) _s.lastFoe = null;
  stepBleeds();
  if (!localPlayer(e) || !perksOn()) return;
  const level = Number(e.level) || 0;
  if (_s.level && level > _s.level) { const n = pointsLeft(e); if (n) hudText(globalThis.document?.documentElement?.classList?.contains('dff-pcplay') ? t('dff.perk.newPc', 'You have {n} perk points. Open Perks from the action menu.', { n }) : t('dff.perk.new', 'You have {n} perk points. Open Perks from the Tools menu.', { n })); }
  _s.level = level;
}
/** Clear transient runtime combat references (lastFoe, bleeds, cooldowns) on save load / quick-load. */
export function resetPerksRuntime() { _s = fresh(); _kept = { list: null, n: -1, fx: NONE }; }
export function _resetPerks(/** @type {{ now?: () => number, rand?: () => number }} */ o = {}) { resetPerksRuntime(); _now = o.now ?? real; _rand = o.rand ?? Math.random; }
export const _perkState = () => _s;
