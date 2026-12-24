// @ts-check
// MYSTIC-FORMS (Daggerfall Ultimate): three more Akaviri Arts, after Where Winds Meet - Tai Chi (pull a foe in and throw it), Serene Breeze
// (shake off what holds you) and Blinding Mist (a cloud no one sees you through). They need no luck: they work on any foe, and a boss takes the
// blow alone. Each has its own wait. What a stagger, a throw and a blinding are is the game's own (ai/tactics.js, bunnyfall/kits).
import { t } from '../systems/textManager.js';
import { SKILLS, skillValue, tallySkill } from '../systems/skills.js';
import { liveStat, FATIGUE_MULTIPLIER } from '../systems/statMods.js';
import { cureAllOfKind } from '../systems/effects.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { EQUIP_SLOTS, equipTableOf, unequipItem } from '../systems/equip.js';
import { isShieldTemplate } from '../systems/armorMaterials.js';
import { clearPlayerStagger } from '../systems/blowEffects.js';
import { forceStaggerFoe } from '../ai/tactics.js';
import { vanishAround } from './bunnyfall/kits/vanish.js';
import { throwFoe, groundDir, fx } from './bunnyfall/kits/kitCore.js';
import { isSparProtected } from '../systems/living/sparSurrender.js';

export const TAI_CHI = Object.freeze({ cooldown: 16, magicka: 8, fatigue: 10, pullS: 0.9, reach: 2.2, throwS: 0.25, speed: 6.35 * 3.95, crash: 3, stagger: 1.6 });
export const BREEZE = Object.freeze({ cooldown: 25, magicka: 10, fatigue: 0, radius: 5, stagger: 0.7 });
export const MIST = Object.freeze({ cooldown: 30, magicka: 12, fatigue: 6, radius: 5, seconds: 5, stagger: 0.9 });
const RULES = Object.freeze({ 'tai-chi': TAI_CHI, 'serene-breeze': BREEZE, 'blinding-mist': MIST });

/** The arts as rows of the acupoints' list; `form` - no point on a body to press. */
export const MYSTIC_FORMS = Object.freeze([
  Object.freeze({
    id: 'tai-chi', form: true, bodyY: 0.55, offsetX: 0,
    get name() { return t('mystic.form.taichi.name', 'Tai Chi'); },
    get tag() { return t('mystic.form.taichi.tag', 'PULL · THROW'); },
    get desc() { return t('mystic.form.taichi.desc', 'Draw a foe in, strip its shield, and throw it into the others.'); },
  }),
  Object.freeze({
    id: 'serene-breeze', form: true, bodyY: 0.55, offsetX: 0,
    get name() { return t('mystic.form.breeze.name', 'Serene Breeze'); },
    get tag() { return t('mystic.form.breeze.tag', 'CLEANSE'); },
    get desc() { return t('mystic.form.breeze.desc', 'Shake off paralysis, silence and curses, even while held.'); },
  }),
  Object.freeze({
    id: 'blinding-mist', form: true, bodyY: 0.55, offsetX: 0,
    get name() { return t('mystic.form.mist.name', 'Blinding Mist'); },
    get tag() { return t('mystic.form.mist.tag', 'BLIND · AREA'); },
    get desc() { return t('mystic.form.mist.desc', 'A stinging cloud: foes in it lose sight of you.'); },
  }),
]);
export const isMysticForm = (id) => Object.hasOwn(RULES, id);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const read = (fn, or) => { try { const v = fn(); return Number.isFinite(v) ? v : or; } catch { return or; } };
const levelOf = (e) => clamp(Number(e?.level) || 1, 1, 60);

/** An art's numbers, in the acupoints' own shape. @param {any} entity @param {any} acupoint its row @param {any} foe @param {boolean} boss */
export function formProfile(entity, acupoint, foe, boss) {
  const rule = RULES[acupoint.id], level = levelOf(entity);
  const str = read(() => liveStat(entity, 'strength'), 50), int = read(() => liveStat(entity, 'intelligence'), 50);
  const myst = clamp(read(() => skillValue(entity, SKILLS.Mysticism), 0), 0, 200), h2h = clamp(read(() => skillValue(entity, SKILLS.HandToHand), 0), 0, 200);
  const base = (1 + level * 0.4) * (0.5 + (str + int) / 200);   // the touches' own damage (mysticArts.js computeMeridianProfile)
  const share = acupoint.id === 'tai-chi' ? 1.3 : acupoint.id === 'blinding-mist' ? 0.5 : 0;
  const foeLevel = Number(foe?.entity?.level);
  const gap = clamp(level - (foeLevel > 0 ? foeLevel : level), -10, 10);
  return {
    acupoint, boss, successChance: 100, durationRounds: 0, fatigueDrain: 0, cooldown: rule.cooldown, staggerS: rule.stagger,
    damage: share ? Math.max(1, Math.round(base * share)) : 0,
    blindS: acupoint.id === 'blinding-mist' ? clamp(MIST.seconds + gap * 0.2, 3, 7) : 0,
    magickaCost: Math.max(2, Math.round(rule.magicka * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015)))),
    fatigueCost: rule.fatigue ? Math.max(2, Math.round(rule.fatigue * (1 - Math.min(0.35, h2h * 0.0025 + str * 0.001)))) : 0,
  };
}

/** What holds or hampers a body and passes by itself - never a disease or a poison (a cure's work), nor a drained attribute (a healer's). */
export const HOLDS = Object.freeze(['paralyze', 'chronoStasis', 'chronoSlow', 'silenced', 'dffWeakness', 'dffMarkedForDeath', 'dffTurned', 'dffDemoralized',
  'continuousDamage', 'continuousDamageFatigue', 'continuousDamageSpellPoints']);

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const arr = (p) => [p[0], p[1], p[2]];
const anger = (foe, entity, feet) => { if (!isSparProtected(foe)) foe.ai?.makeEnemyHostileToAttacker?.(entity, feet); };
const tally = (entity) => { for (const s of [SKILLS.Mysticism, SKILLS.HandToHand]) try { tallySkill(entity, s, 1); } catch { /* a bare entity */ } };

/** A stagger in the game's own hand: a foe's `ai.stagger` where a host gives one, else the forced stagger every motor obeys. */
export function staggerFoe(foe, seconds) {
  if (!foe?.ai || foe.puppet || !(seconds > 0)) return;
  if (typeof foe.ai.stagger === 'function') { try { foe.ai.stagger(seconds); } catch { /* the foe's own */ } return; }
  forceStaggerFoe(foe.ai, foe.entity, seconds);
}

/** Tai Chi's shield: off the arm and into the foe's pack, where its body keeps it. */
function stripShield(ent) {
  const s = equipTableOf(ent)?.[EQUIP_SLOTS.LeftHand];
  if (!s || s.questItem || !isShieldTemplate(s.templateIndex)) return false;
  try { unequipItem(ent, s); } catch { /* the slot below */ }
  const slots = equipTableOf(ent);
  if (slots[EQUIP_SLOTS.LeftHand] === s) slots[EQUIP_SLOTS.LeftHand] = null;
  delete s.equipSlot;
  try { computeEntityMods(ent); } catch { /* a bare entity */ }
  return true;
}

/**
 * An art done. `profile` its numbers (paid for by the caller), `foes` the foes it may touch (the caller's own test), `boss(foe)` who only takes
 * the blow. Answers as the touches do; Tai Chi's `whirl` is the pull stepWhirl carries.
 */
export function executeForm({ entity, target, profile, foes = [], boss = () => false, door = null, playerFeet = null }) {
  const id = profile.acupoint.id, cooldown = profile.cooldown, foe = target?.foe ?? null;
  const me = playerFeet ?? door?.feet?.() ?? null;
  const hurt = (f, n) => { if (!(n > 0)) return; if (door?.hurtFoe) door.hurtFoe(f, n); else f.entity.health = Math.max(0, (f.entity.health ?? 0) - n); };
  tally(entity);

  if (id === 'serene-breeze') {
    const before = entity.activeEffects?.length ?? 0;
    for (const k of HOLDS) cureAllOfKind(entity, k);
    const n = before - (entity.activeEffects?.length ?? 0);
    try { clearPlayerStagger(entity); computeEntityMods(entity); } catch { /* a bare entity */ }
    let near = 0;
    if (me) {
      for (const f of foes) {
        if (f.puppet || boss(f) || flat(f.ai.feet, me) > BREEZE.radius) continue;
        throwFoe(f, groundDir(me, f.ai.feet), TAI_CHI.speed * 0.6);
        staggerFoe(f, profile.staggerS);
        if (Number.isFinite(f.entity.fatigue)) f.entity.fatigue = Math.max(0, f.entity.fatigue - (6 + levelOf(entity) * 0.6) * FATIGUE_MULTIPLIER);
        near++;
      }
      fx('shock', arr(me), { r: BREEZE.radius });
    }
    return { ok: true, outcome: 'breeze', damage: 0, cooldown, cleansed: n, pushed: near,
      message: n ? t('mystic.msg.breeze', 'Serene Breeze: what held you lets go.') : t('mystic.msg.breezeNone', 'Serene Breeze settles you.') };
  }

  if (id === 'blinding-mist') {
    const at = arr(target?.feet ?? foe.ai.feet);
    const hit = foes.filter((f) => f === foe || flat(f.ai.feet, at) <= MIST.radius);
    let blind = 0;
    for (const f of hit) {
      anger(f, entity, playerFeet);
      if (!f.puppet && !boss(f)) {
        staggerFoe(f, profile.staggerS);
        if (vanishAround([{ ai: f.ai }], arr(f.ai.feet), 1, profile.blindS)) blind++;
      }
      hurt(f, profile.damage);
    }
    fx('smoke', at, { r: MIST.radius * 0.6, material: 'shadow' });
    return { ok: true, outcome: 'mist', damage: profile.damage, cooldown, blinded: blind, struck: hit.length,
      message: blind ? t('mystic.msg.mist', 'Blinding Mist: {n} lose sight of you!', { n: blind }) : t('mystic.msg.mistBoss', 'Blinding Mist stings, but they still see you.') };
  }

  // Tai Chi
  anger(foe, entity, playerFeet);
  if (foe.puppet || boss(foe)) {
    hurt(foe, profile.damage);
    if (!foe.puppet) staggerFoe(foe, profile.staggerS * 0.4);
    return { ok: true, outcome: 'taichi-held', damage: profile.damage, cooldown,
      message: t('mystic.msg.taichiHeld', 'Tai Chi strikes {target} for {dmg} damage, but it stands its ground.', { target: target.name, dmg: profile.damage }) };
  }
  const shield = stripShield(foe.entity);
  staggerFoe(foe, profile.staggerS);
  return { ok: true, outcome: 'taichi', damage: 0, cooldown, whirl: { foe, damage: profile.damage, left: TAI_CHI.pullS, thrown: 0 },
    message: shield ? t('mystic.msg.taichiShield', 'Tai Chi pulls {target} in and tears its shield away!', { target: target.name }) : t('mystic.msg.taichi', 'Tai Chi pulls {target} in!', { target: target.name }) };
}

/**
 * Tai Chi's pull and throw, a frame of it: in to arm's reach (or till the pull is spent), then away, into whoever stands where it lands.
 * Answers false once it is over. `struck(foe, damage)` says each blow.
 */
export function stepWhirl(w, dt, { me, foes = [], boss = () => false, hurt, struck = null }) {
  const f = w.foe;
  if (!me || !f?.ai?.feet || f.dead || (f.entity?.health ?? 0) <= 0) return false;
  if (!w.thrown) {
    w.left -= dt;
    if (w.left > 0 && flat(f.ai.feet, me) > TAI_CHI.reach) { throwFoe(f, groundDir(f.ai.feet, me), TAI_CHI.speed); return true; }
    w.dir = groundDir(me, f.ai.feet);
    w.thrown = TAI_CHI.throwS;
    staggerFoe(f, TAI_CHI.stagger);
    const near = foes.filter((o) => o !== f && !o.dead && flat(o.ai.feet, f.ai.feet) <= TAI_CHI.crash);
    fx('shock', arr(f.ai.feet), { r: TAI_CHI.crash });
    f.ai.knockbackSpeed = 0;   // the pull's own speed goes
    throwFoe(f, w.dir, TAI_CHI.speed * 1.6);
    hurt(f, w.damage); struck?.(f, w.damage);
    const half = Math.max(1, Math.round(w.damage * 0.5));
    for (const o of near) {
      if (!o.puppet && !boss(o)) { throwFoe(o, groundDir(f.ai.feet, o.ai.feet), TAI_CHI.speed * 0.6); staggerFoe(o, TAI_CHI.stagger * 0.5); }
      hurt(o, half); struck?.(o, half);
    }
    return true;
  }
  w.thrown -= dt;
  if (w.thrown <= 0) return false;
  throwFoe(f, w.dir, TAI_CHI.speed * 1.6);
  return true;
}
