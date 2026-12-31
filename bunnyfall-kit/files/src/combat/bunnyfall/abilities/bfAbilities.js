// @ts-check
// dff-bunnyfall kit: Bunnyfall's weapon abilities on Daggerfall Forever's technique runner (combat/techniques.js,
// BF-ABIL1). Every weapon type has four, one at each weapon-skill rank: 25, 50, 75 and 100. The Ability 1-4 keys (and the
// Android A1-A4 buttons) use the one at that rank for the weapon in hand (bare hands: Hand-to-Hand's). An ability is
// learned when the weapon's skill reaches its rank, as in Bunnyfall, and the game says so the moment it is.
// Off with the Controls switch "Bunnyfall weapon abilities".
import { BF_ABILITY_TECHNIQUES } from './bfAbilityTechniques.js';
import { getPref } from '../../../systems/uiPrefs.js';
import { appStorage } from '../../../systems/appStorage.js';
import { registerSkillRaisedListener } from '../../../systems/skills/skillRegistry.js';
import { registerTechniqueUsedListener, registerTechniqueLandedListener } from '../../technique/techniqueBlow.js';
import { applySpell } from '../../../systems/effects.js';
import { liveStat } from '../../../systems/statMods.js';
import { registerPlayerBlowEvasion } from '../../../characters/playerEntity.js';
import { grantAfterimages, strikeAfterimages, takeAfterimage, afterimagesLeft } from './bfAfterimages.js';
import { bfRaceKey, bfStartStance, bfStanceLeft, BF_RACIAL_TRAITS } from './bfRacial.js';
import { HOLD_LINE_IDS } from '../kits/kitTuning.js';   // BF-KIT1
import { holdTheLine } from '../kits/axe.js';   // BF-RACE1

export const BF_ABILITY_RANKS = Object.freeze([25, 50, 75, 100]);
export const BF_ABILITY_ACTIONS = Object.freeze(['Ability1', 'Ability2', 'Ability3', 'Ability4', 'Ability5', 'Ability6', 'Ability7', 'Ability8']);   // BF-ABIL5: 5 and 6 the combinations; BF-RACE1: 7 the racial; BF-UTIL1: 8 the utility (bfUtility.js reads it, not the runner)
const SKILL_NAMES = Object.freeze({ 28: 'Short Blade', 29: 'Long Blade', 30: 'Hand-to-Hand', 31: 'Axe', 32: 'Blunt Weapon', 33: 'Archery' });

/** `${template}:${rank}` -> ability id ('bare' for bare hands). */
const BY_SLOT = new Map();
for (const [id, t] of Object.entries(BF_ABILITY_TECHNIQUES)) if (!t.bf.combo) for (const tpl of t.bf.templates) BY_SLOT.set(`${tpl}:${t.bf.rank}`, id);
/** BF-ABIL5: a weapon template's family (its skill id), read off the combinations' templates; 'bare' Hand-to-Hand. */
const FAMILY_OF = new Map([['bare', 30]]);
for (const t of Object.values(BF_ABILITY_TECHNIQUES)) if (t.bf.combo) for (const tpl of t.bf.templates) FAMILY_OF.set(tpl, t.bf.family);

export const bfAbilitiesOn = () => getPref('bfAbilities') !== false;
// CLASS ARTS (combat/classArts/classArts.js): where the character's class gives its own three, they stand on Ability 1-3 in the weapon's place
let _class = /** @type {any} */ (null);
export function bindClassAbilities(/** @type {any} */ c) { _class = c; }
const classGives = (/** @type {any} */ entity) => !!_class?.on(entity);

/** The template an ability is read from: the weapon in the hand that swings, or 'bare'; null under the beast's claws. */
function templateInHand(/** @type {any} */ pw) {
  const w = pw?.restingWeapon ?? pw?.weapon ?? null;
  if (w?.werecreatureClaws) return null;
  return w ? w.templateIndex : 'bare';
}
const rawSkill = (/** @type {any} */ entity, /** @type {number} */ id) => (Array.isArray(entity?.skills) ? (entity.skills[id] ?? 0) : (entity?.skills?.[id] ?? 0));
/** Learned: every skill the ability names at its rank or above (Bunnyfall's progress.js trainedFor). */
export const bfAbilityLearned = (/** @type {any} */ entity, /** @type {any} */ t) => !!t && t.bf.skills.every((/** @type {number} */ s) => rawSkill(entity, s) >= t.bf.rank)
  && (!t.bf.race || bfRaceKey(entity) === t.bf.race);   // BF-RACE1: a racial ability is the race's own

/** The ability in slot 1-4 for the weapon in hand, learned or not: { id, tech } or null. */
export function bfAbilityFor(/** @type {number} */ slot, /** @type {any} */ pw, /** @type {any} */ entity = null) {
  if (slot === 7) return bfRacialFor(entity);   // BF-RACE1
  if (slot >= 5) return bfComboFor(slot, pw, entity);   // BF-ABIL5
  const tpl = templateInHand(pw);
  const rank = BF_ABILITY_RANKS[slot - 1];
  if (tpl == null || !rank) return null;
  const id = BY_SLOT.get(`${tpl}:${rank}`);
  return id ? { id, tech: BF_ABILITY_TECHNIQUES[id] } : null;
}

/** The runner's hand for slot 1-4 - { id, value, tech, item, known, signature } - when it is learned and the switch on. */
export function bfAbilityHand(/** @type {number} */ slot, /** @type {any} */ entity, /** @type {any} */ pw) {
  if (slot <= 4 && classGives(entity)) return _class.hand(slot, entity, pw);
  if (!bfAbilitiesOn()) return null;
  const a = bfAbilityFor(slot, pw, entity);
  if (!a || !bfAbilityLearned(entity, a.tech)) return null;
  if (a.tech.bf.capstone && capstoneLeft(a.id) > 0) return null;   // BF-ABIL3: the finishers' shared recovery
  if (a.tech.bf.race && !bfRacialFits(a.tech, pw)) return null;   // BF-RACE1: a melee one in a melee hand, the arrow from a bow
  if (a.tech.bf.link === 'follow') {   // BF-ABIL5: a bow combination's melee half needs its live mark, and goes for that body
    const m = liveMark(a.tech.bf.combo);
    if (!m) return null;
    if (a.tech.aim === 'foe' || a.tech.aim === 'target') {
      const tech = { ...a.tech, bfFoes: () => [m.foe] };
      return { id: a.id, value: 0, tech, item: pw?.restingWeapon ?? pw?.weapon ?? null, known: true, signature: 'bunnyfall' };
    }
  }
  // `signature`: a hand that needs no Loot rarity line (the runner's own word for one that is not a found line)
  return { id: a.id, value: 0, tech: a.tech, item: pw?.restingWeapon ?? pw?.weapon ?? null, known: true, signature: 'bunnyfall' };
}

/** Why slot 1-4 has no hand - the line the runner says. */
export function bfAbilityRefusalText(/** @type {number} */ slot, /** @type {any} */ entity, /** @type {any} */ pw) {
  if (slot <= 4 && classGives(entity)) return _class.refusal(slot, entity, pw);
  if (!bfAbilitiesOn()) return 'Bunnyfall weapon abilities are turned off (Settings > Controls).';
  if (slot === 7) return bfRacialRefusalText(entity, pw);   // BF-RACE1
  if (slot >= 5) return bfComboRefusalText(slot, entity, pw);   // BF-ABIL5
  const a = bfAbilityFor(slot, pw);
  if (!a) return `This weapon has no rank ${BF_ABILITY_RANKS[slot - 1]} ability.`;
  if (bfAbilityLearned(entity, a.tech) && a.tech.bf.capstone && capstoneLeft(a.id) > 0)
    return `Your rank 100 abilities are recovering (${Math.ceil(capstoneLeft(a.id))}s).`;
  const skills = a.tech.bf.skills.map((/** @type {number} */ s) => SKILL_NAMES[s] ?? 'its skill').join(' and ');
  return `${a.tech.name} needs ${skills} ${a.tech.bf.rank}.`;
}

/** Every ability for a template, in rank order, with whether it is learned (the Tool panel's list, the tests). */
export function bfAbilitiesForTemplate(/** @type {number | 'bare'} */ tpl, /** @type {any} */ entity) {
  return BF_ABILITY_RANKS.map((rank, i) => {
    const id = BY_SLOT.get(`${tpl}:${rank}`);
    const t = id ? BF_ABILITY_TECHNIQUES[id] : null;
    return t ? { slot: i + 1, id, name: t.name, rank, learned: bfAbilityLearned(entity, t), description: t.bf.description } : null;
  }).filter(Boolean);
}

// The moment a weapon skill reaches a rank, the abilities it opens are named (once per raise).
let _say = /** @type {((t: string) => void) | null} */ (null);
export function bindBfAbilitySay(/** @type {(t: string) => void} */ fn) { _say = typeof fn === 'function' ? fn : _say; }
registerSkillRaisedListener('bf-abilities', (entity, skillId, value) => {
  if (!bfAbilitiesOn() || !entity?.isPlayer || !BF_ABILITY_RANKS.includes(Number(value))) return;
  const names = Object.values(BF_ABILITY_TECHNIQUES)
    .filter((t) => !t.bf.combo && t.bf.rank === Number(value) && t.bf.skills.includes(Number(skillId)) && bfAbilityLearned(entity, t))
    .map((t) => t.name);
  if (names.length && !classGives(entity)) try { _say?.(`New ability: ${names.join(', ')}. Ability ${BF_ABILITY_RANKS.indexOf(Number(value)) + 1} uses it.`); } catch { /* a line is not the raise's problem */ }
  // BF-ABIL5: a combination opens when the second of its two skills reaches its rank
  const combos = [...new Set(Object.values(BF_ABILITY_TECHNIQUES)
    .filter((t) => t.bf.combo && t.bf.rank === Number(value) && t.bf.skills.includes(Number(skillId)) && bfAbilityLearned(entity, t))
    .map((t) => t.name))];
  if (combos.length) try { _say?.(`New combination: ${combos.join(', ')}. Ability ${Number(value) === 100 ? 6 : 5} uses it.`); } catch { /* a line */ }
});

// ---- BF-ABIL2: a combo's beats (the runner strikes each in turn: combat/techniques.js stepAct) ----
/** A beat's blow: its share of the ability's potency, and the combo's tempo (the swing runs that much faster). */
export function bfBeatBlow(/** @type {any} */ hand, /** @type {any} */ blow, /** @type {number} */ beat) {
  const bf = hand?.tech?.bf;
  if (blow && bf) {   // BF-ABIL3: the sneak bonus and the shove ride every Bunnyfall blow
    if (bf.unaware > 0) blow.bfUnaware = bf.unaware;
    if (bf.shove > 0) blow.bfShove = bf.shove;
  }
  if (beat === 0 && hand?.bfBeat > 0) beat = hand.bfBeat;   // a later stage's own hand knows its beat (its strike is asked as beat 0)
  if (!blow || !Array.isArray(bf?.shares)) return blow;
  blow.mult = blow.mult * (bf.shares[beat] ?? 0);
  blow.tempo = bf.tempo > 1 ? bf.tempo : 1;
  blow.bfBeat = beat;
  return blow;
}
/** The beat after `beat`, or null when the combo is done: { beat, strike }. */
export function bfNextBeat(/** @type {any} */ hand, /** @type {number} */ beat) {
  const bf = hand?.tech?.bf;
  if (beat === 0 && hand?.bfBeat > 0) beat = hand.bfBeat;
  if (!Array.isArray(bf?.shares) || !(beat + 1 < bf.shares.length)) return null;
  return { beat: beat + 1, strike: bf.strikes?.[beat + 1] ?? 'StrikeRight', stage: bf.stageTech?.[beat + 1] ?? null };
}

// ---- BF-ABIL3: a later stage that moves (a second dash), the finishers' shared recovery, the shove ----
/** A later stage's own hand: the ability's id and price already paid (bfFree), its own flight and strike. */
export function bfStageHand(/** @type {any} */ hand, /** @type {{ beat: number, stage: any }} */ nx) {
  return { ...hand, tech: { ...hand.tech, ...nx.stage }, bfFree: true, bfBeat: nx.beat };
}

/** Bunnyfall's CAPSTONE_RECOVERY_MS: a rank 100 ability makes every other wait 28 s. */
export const BF_CAPSTONE_RECOVERY_S = 28;
let _capstoneAt = -Infinity, _capstoneId = '';
const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;
/** Seconds the finisher `id` waits on another's recovery (its own cooldown is the runner's). */
const capKey = (/** @type {string} */ id) => BF_ABILITY_TECHNIQUES[id]?.bf?.combo ?? id;   // BF-ABIL5: a combination's two halves are one ability
const capstoneLeft = (/** @type {string} */ id) => (capKey(id) === _capstoneId ? 0 : Math.max(0, _capstoneAt + BF_CAPSTONE_RECOVERY_S - nowS()));
registerTechniqueUsedListener('bf-capstone', ({ id }) => {
  const t = BF_ABILITY_TECHNIQUES[id];
  if (t?.bf?.capstone) { _capstoneAt = nowS(); _capstoneId = capKey(id); }
});

/** Bunnyfall's control.shove: a landed blow pushes the body away (the enemy motor's own knockback, as a shield bash). */
export const BF_SHOVE_SPEED = 3.2;
registerTechniqueLandedListener('bf-shove', ({ blow, foe, damage }) => {
  if (!(blow?.bfShove > 0) || !(damage > 0) || !foe?.ai || !blow.feet || !foe.ai.feet || foe.dead) return;
  const dx = foe.ai.feet[0] - blow.feet[0], dz = foe.ai.feet[2] - blow.feet[2], l = Math.hypot(dx, dz);
  if (!(l > 1e-4)) return;
  foe.ai.knockbackSpeed = Math.max(Number(foe.ai.knockbackSpeed) || 0, BF_SHOVE_SPEED * blow.bfShove);
  foe.ai.knockbackDir = [dx / l, 0, dz / l];
});

// ---- BF-ABIL4: the self buffs, the afterimages, and the list the Android Tool panel shows ----
export const BF_ROUND_SECONDS = 5;
const STAT_OF_SUB = Object.freeze(['strength', 'intelligence', 'willpower', 'agility', 'endurance', 'personality', 'speed', 'luck']);
const FX_KEY = (/** @type {{ type: number, subType: number }} */ e) =>
  e.type === 9 ? `Fortify-${STAT_OF_SUB[e.subType] ?? 'speed'}` : e.type === 35 ? 'Shield' : e.type === 23 ? 'Chameleon-Normal'
    : e.type === 26 ? 'FreeAction' : e.type === 30 ? 'WaterBreathing' : undefined;   // BF-RACE1: the racial ones

/** One of an ability's self buffs as a classic effect record: Fortify (a share of the attribute), Shield (a share of
 *  maximum health) or concealment, for the rank's rounds (Bunnyfall's buffDuration.js: 10 / 13 / 16 / 20). */
export function bfSelfEffectRecord(/** @type {any} */ entity, /** @type {{ type: number, subType: number, pct: number }} */ e, /** @type {number} */ rounds) {
  let m = 1;
  if (e.type === 9) {
    let stat = 50;
    try { stat = Number(liveStat(entity, STAT_OF_SUB[e.subType] ?? 'speed')) || 50; } catch { /* the stat's own default */ }
    m = Math.max(1, Math.round((stat * e.pct) / 100));
  } else if (e.type === 35) m = Math.max(1, Math.round(((entity?.maxHealth ?? 100) * e.pct) / 100));
  return {
    type: e.type, subType: e.subType, key: FX_KEY(e),
    durationBase: rounds, durationMod: 0, durationPerLevel: 1,
    chanceBase: 100, chanceMod: 0, chancePerLevel: 1,
    magnitudeBaseLow: m, magnitudeBaseHigh: m, magnitudeLevelBase: 0, magnitudeLevelHigh: 0, magnitudePerLevel: 1,
  };
}

registerTechniqueUsedListener('bf-self-buffs', ({ id, entity }) => {
  const t = BF_ABILITY_TECHNIQUES[id];
  if (!t || !entity?.isPlayer || entity.peer) return;
  const bf = t.bf;
  // BF-KIT1: with the weapon kits on, the war axe's guards Hold the Line instead of raising a Shield (Bunnyfall's rig.js)
  const holdLine = HOLD_LINE_IDS.has(id) && getPref('bfKits') !== false;
  if (holdLine) { holdTheLine(entity, (bf.rounds ?? 10) * BF_ROUND_SECONDS); try { _say?.('Hold the Line.'); } catch { /* a line */ } }
  const selfs = holdLine ? (bf.self ?? []).filter((/** @type {any} */ e) => e.type !== 35) : bf.self;
  if (selfs?.length) {
    try {
      const effects = selfs.map((/** @type {any} */ e) => bfSelfEffectRecord(entity, e, bf.rounds ?? 10));
      applySpell({ name: t.name, effects, element: 4, rangeType: 0 }, entity.level ?? 1, entity, {}, Math.random, { entity });
    } catch (e) { console.warn('[bf-abilities] a self buff did not take', e); }
  }
  if (bf.afterimages > 0) {
    const n = grantAfterimages(entity, bf.afterimages, (bf.rounds ?? 10) * BF_ROUND_SECONDS, !!bf.guard);
    try { _say?.(bf.guard ? `Guard raised (${n}).` : `${n} afterimage${n === 1 ? '' : 's'} around you.`); } catch { /* a line */ }
  }
  if (bf.strikeImages > 0) strikeAfterimages(entity, bf.strikeImages);
});

// An afterimage stops one enemy blow outright (asked before any modifier, as the martial paths' dodges are)
registerPlayerBlowEvasion('bf-afterimages', (entity) => {
  if (getPref('bfAbilities') === false) return false;
  const took = takeAfterimage(entity);
  if (!took) return false;
  try { _say?.(took.guard ? `Your guard turns the blow (${took.left} left).` : `An afterimage takes the blow (${took.left} left).`); } catch { /* a line */ }
  return true;
});

// The Android Tool panel's Abilities tab reads the weapon in hand's four (globalThis.__dffAbilities)
let _view = /** @type {{ entity: any, pw: any } | null} */ (null);
export function bindBfAbilityView(/** @type {any} */ entity, /** @type {any} */ pw) { _view = { entity, pw }; }
let _wait = (/** @type {string} */ _id) => 0;
export function bindBfAbilityWait(/** @type {(id: string) => number} */ fn) { _wait = fn; }
globalThis.__dffAbilities = () => {
  if (!_view) return { weapon: null, list: [], afterimages: 0 };
  const w = _view.pw?.restingWeapon ?? _view.pw?.weapon ?? null;
  const tpl = w?.werecreatureClaws ? null : w ? w.templateIndex : 'bare';
  const list = tpl == null ? [] : bfAbilitiesForTemplate(tpl, _view.entity).map((a) => {
    const t = BF_ABILITY_TECHNIQUES[a.id];
    return { ...a, wait: Math.ceil(Math.max(_wait(a.id), a.learned && t.bf.capstone ? capstoneLeft(a.id) : 0)), cooldown: t.cooldown, fatigue: t.fatigue,
      skills: t.bf.skills.map((/** @type {number} */ s) => SKILL_NAMES[s] ?? '').join(' + '), beats: t.bf.beats };
  });
  // BF-ABIL5: the family's combinations, both ranks, the one each slot uses marked `active`
  const fam = bfFamilyInHand(_view.pw);
  const combos = [];
  if (fam != null) for (const slot of [5, 6]) {
    const rank = BF_COMBO_RANKS[/** @type {5|6} */ (slot)], cur = bfComboFor(slot, _view.pw, _view.entity);
    for (const c of bfCombosFor(fam, rank, _view.entity)) {
      const t = c.tech, learned = bfAbilityLearned(_view.entity, t);
      combos.push({ slot, rank, id: c.id, combo: t.bf.combo, name: t.name, learned, active: cur?.id === c.id, description: t.bf.description,
        wait: Math.ceil(Math.max(_wait(c.id), learned && t.bf.capstone ? capstoneLeft(c.id) : 0)), cooldown: t.cooldown, fatigue: t.fatigue,
        skills: t.bf.skills.map((/** @type {number} */ s) => SKILL_NAMES[s] ?? '').join(' + '), beats: t.bf.beats, link: t.bf.link ?? null });
    }
  }
  // BF-RACE1: the race's own ability and trait
  const ra = bfRacialFor(_view.entity);
  const racial = ra ? { name: ra.tech.name, description: ra.tech.bf.description, wait: Math.ceil(_wait(ra.id)), cooldown: ra.tech.cooldown,
    fatigue: ra.tech.fatigue, fits: bfRacialFits(ra.tech, _view.pw), equipment: ra.tech.bf.equipment, stance: Math.ceil(bfStanceLeft(_view.entity)),
    trait: BF_RACIAL_TRAITS[/** @type {keyof typeof BF_RACIAL_TRAITS} */ (ra.tech.bf.race)]?.text ?? '' } : null;
  const own = _class?.list(_view.entity, _wait) ?? null;
  return { weapon: w ? (w.shortName ?? w.name ?? 'Weapon') : 'Bare hands', cls: own ? _class.about(_view.entity) : null, list: own ?? list, combos, mark: bfComboMark(), racial, afterimages: afterimagesLeft(_view.entity), on: bfAbilitiesOn() || !!own };
};

// ---- BF-ABIL5: Bunnyfall's combinations (combinations.js, combinationLadders.js) on Ability 5 (rank 75) and 6 (100) ----
// Each joins two weapon skills and is learned when both reach its rank. The weapon in hand picks its family; of that
// family's combinations at the rank, the one chosen in the Android Abilities tab (or with __dffComboPick) is used, else
// the learned one whose other skill is highest. A bow combination is two presses: its shot marks the enemy it hits
// (15 s), then with the other weapon drawn the same key strikes that enemy.
export const BF_COMBO_RANKS = Object.freeze({ 5: 75, 6: 100 });
const COMBO_PICK_KEY = (/** @type {number} */ fam, /** @type {number} */ rank) => `dff.bfCombo.${fam}.${rank}`;
const recallPick = (/** @type {string} */ k) => { try { return appStorage()?.getItem(k) ?? null; } catch { return null; } };
const rememberPick = (/** @type {string} */ k, /** @type {string} */ v) => { try { appStorage()?.setItem(k, v); } catch { /* the pick holds for the session */ } };
const _picks = new Map();

/** The weapon in hand's family (a skill id), or null (claws, or a weapon no combination knows). */
export function bfFamilyInHand(/** @type {any} */ pw) {
  const tpl = templateInHand(pw);
  return tpl == null ? null : (FAMILY_OF.get(tpl) ?? null);
}
/** Every combination variant for a family at a rank, the other skill highest first. */
export function bfCombosFor(/** @type {number} */ fam, /** @type {number} */ rank, /** @type {any} */ entity) {
  const other = (/** @type {any} */ t) => rawSkill(entity, t.bf.skills.find((/** @type {number} */ s) => s !== fam) ?? fam);
  return Object.entries(BF_ABILITY_TECHNIQUES)
    .filter(([, t]) => t.bf.combo && t.bf.family === fam && t.bf.rank === rank)
    .sort((a, b) => other(b[1]) - other(a[1]))
    .map(([id, tech]) => ({ id, tech }));
}
/** The combination on slot 5 or 6 for the weapon in hand: { id, tech } or null. */
export function bfComboFor(/** @type {number} */ slot, /** @type {any} */ pw, /** @type {any} */ entity) {
  const rank = BF_COMBO_RANKS[/** @type {5|6} */ (slot)], fam = bfFamilyInHand(pw);
  if (!rank || fam == null) return null;
  const list = bfCombosFor(fam, rank, entity);
  if (!list.length) return null;
  const marked = list.find((c) => c.tech.bf.link === 'follow' && liveMark(c.tech.bf.combo) && bfAbilityLearned(entity, c.tech));
  if (marked) return marked;
  const k = COMBO_PICK_KEY(fam, rank);
  const pick = _picks.get(k) ?? recallPick(k);
  const chosen = list.find((c) => c.tech.bf.combo === pick);
  if (chosen && bfAbilityLearned(entity, chosen.tech)) return chosen;
  const learned = list.filter((c) => bfAbilityLearned(entity, c.tech));
  return learned.find((c) => c.tech.bf.link !== 'follow') ?? learned[0] ?? chosen ?? list[0];   // unchosen, one that needs no mark first
}
/** Choose the combination its family's slot uses (by the combination's id); false when no such combination. */
export function bfPickCombo(/** @type {string} */ comboId) {
  const v = Object.values(BF_ABILITY_TECHNIQUES).filter((t) => t.bf.combo === comboId);
  if (!v.length) return false;
  for (const t of v) { const k = COMBO_PICK_KEY(t.bf.family, t.bf.rank); _picks.set(k, comboId); rememberPick(k, comboId); }
  return true;
}
globalThis.__dffComboPick = bfPickCombo;

function bfComboRefusalText(/** @type {number} */ slot, /** @type {any} */ entity, /** @type {any} */ pw) {
  const rank = BF_COMBO_RANKS[/** @type {5|6} */ (slot)];
  const c = bfComboFor(slot, pw, entity);
  if (!c) return `This weapon has no rank ${rank} combination.`;
  const bf = c.tech.bf;
  if (!bfAbilityLearned(entity, c.tech)) {
    const skills = bf.skills.map((/** @type {number} */ s) => SKILL_NAMES[s] ?? 'its skill').join(' and ');
    return `${c.tech.name} needs ${skills} ${rank}.`;
  }
  if (bf.capstone && capstoneLeft(c.id) > 0) return `Your rank 100 abilities are recovering (${Math.ceil(capstoneLeft(c.id))}s).`;
  if (bf.link === 'follow') {
    const shot = BF_ABILITY_TECHNIQUES[`${bf.combo}@33`];
    return `${c.tech.name}: first mark an enemy with its bow shot (Ability ${slot} with a bow), then strike within ${shot?.bf?.linkS ?? 15}s.`;
  }
  return `${c.tech.name} is not ready.`;
}

// The mark a bow combination's shot leaves on the first enemy it hurts
/** @type {{ combo: string, foe: any, until: number, use: any } | null} */
let _mark = null;
function liveMark(/** @type {string} */ combo) {
  const m = _mark;
  if (!m || m.combo !== combo) return null;
  if (nowS() > m.until || !m.foe || m.foe.dead || (Number.isFinite(m.foe.entity?.health) && m.foe.entity.health <= 0)) { _mark = null; return null; }
  return m;
}
export const bfComboMark = () => (_mark && liveMark(_mark.combo) ? { combo: _mark.combo, left: Math.ceil(_mark.until - nowS()) } : null);
registerTechniqueLandedListener('bf-combo-mark', ({ blow, foe, damage }) => {
  const t = BF_ABILITY_TECHNIQUES[blow?.id];
  if (t?.bf?.link !== 'mark' || !(damage > 0) || !foe || foe.dead) return;
  if (_mark?.combo === t.bf.combo && _mark.use === blow.use) return;   // a volley marks its first body
  _mark = { combo: t.bf.combo, foe, until: nowS() + (t.bf.linkS ?? 15), use: blow.use };
  try { _say?.(`Marked (${t.bf.linkS ?? 15}s). Draw ${t.bf.switchTo || 'the other weapon'} and use ${t.name} again.`); } catch { /* a line */ }
});
registerTechniqueUsedListener('bf-combo-follow', ({ id }) => {
  const t = BF_ABILITY_TECHNIQUES[id];
  if (t?.bf?.link === 'follow' && _mark?.combo === t.bf.combo) _mark = null;
});

// ---- BF-RACE1: the racial ability on Ability 7 (Android R) - Bunnyfall's racialProfiles.js ----
const RACIAL_OF = new Map(Object.entries(BF_ABILITY_TECHNIQUES).filter(([, t]) => t.bf.race).map(([id, t]) => [t.bf.race, id]));
const BOWS = new Set([129, 130, 5864]);
/** The player's racial ability: { id, tech } or null (a race with none here, or none known). */
export function bfRacialFor(/** @type {any} */ entity) {
  const id = RACIAL_OF.get(bfRaceKey(entity) ?? '');
  return id ? { id, tech: BF_ABILITY_TECHNIQUES[id] } : null;
}
/** Whether the hand suits it: a melee one with a melee weapon or bare hands, the ranged one with a bow, a stance always. */
export function bfRacialFits(/** @type {any} */ tech, /** @type {any} */ pw) {
  const tpl = templateInHand(pw);
  if (tpl == null) return false;
  const bow = tpl !== 'bare' && (BOWS.has(/** @type {number} */ (tpl)) || FAMILY_OF.get(tpl) === 33);
  if (tech.bf.equipment === 'ranged') return bow;
  if (tech.bf.equipment === 'melee') return !bow;
  return true;
}
function bfRacialRefusalText(/** @type {any} */ entity, /** @type {any} */ pw) {
  const r = bfRacialFor(entity);
  if (!r) return entity?.isInBeastForm ? 'Not in this form.' : 'Your race has no racial ability.';
  if (!bfRacialFits(r.tech, pw)) return r.tech.bf.equipment === 'ranged' ? `${r.tech.name} needs a bow.` : `${r.tech.name} needs a melee weapon or bare hands.`;
  return `${r.tech.name} is not ready.`;
}
registerTechniqueUsedListener('bf-racial-stance', ({ id, entity }) => {
  const t = BF_ABILITY_TECHNIQUES[id];
  if (!t?.bf?.stance || !entity?.isPlayer || entity.peer) return;
  bfStartStance(entity, t.bf.stance);
  const st = t.bf.stance;
  const dmg = st.perLevels > 0 ? `, +${Math.max(st.min ?? 0, Math.trunc((entity.level ?? 1) / st.perLevels))} damage` : '';
  try { _say?.(`${t.name}: +${st.bonus} to hit${dmg} for ${st.seconds}s.`); } catch { /* a line */ }
});
