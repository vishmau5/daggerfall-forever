// TOWN-FIGHT: a townsperson has health and stands up for themselves. DFU's civilian is gone in one blow; here the first
// blow - or a drawn weapon held on them after a warning - stands them as a fighter of their own (the outdoor pool's class
// foe, weaker than a trained one), who may be fought, talked down or run from. Their end is followed as the turned watch's
// is (scenes/livingWorld/livingWatch.js): cut down by the player it is a Murder, let be they go back to their day.
import { t } from './textManager.js';
import { essentialOn, lastBreath } from './essentialFolk.js';
import { equipTableOf } from './equip.js';
import { mobileOrientation } from '../characters/mobile/mobileUnit.js';
import { MOVE_RECORDS, MOVE_FLIPS, PERSON_MOVE_FPS } from '../characters/mobile/mobilePerson.js';
import { standFrameOf } from '../characters/residentWalker.js';
import { recordWound } from './livingWorld/streetGrudges.js';
import { resolveBloodFeud } from './livingWorld/dfNpcMind.js';
import {
  isKenshiNpcsOn,
  kenshiStateOf,
  combatBonusOf,
  applyLimbInjury,
  knockdownNpc,
  recordSkillUse,
} from './livingWorld/kenshiNpcs.js';

/** Bard, Burglar, Rogue, Acrobat, Thief: whose fists and wind they fight with (their kit and their picture are left out). */
export const TOWN_FIGHTERS = Object.freeze([134, 135, 136, 137, 138]);
export const THREAT_REACH = 3;
export const THREAT_WARN_S = 1.5;
export const THREAT_FIGHT_S = 4.5;
/** A calmed one goes back to their day once the player is this far off (m); a fighting one lets it go at the second. */
export const CALM_LEAVE_M = 15;
export const FIGHT_LEAVE_M = 60;

/** Half the player's level: they are no soldiers. */
export const townFighterLevel = (playerLevel) => Math.max(1, Math.ceil((Number(playerLevel) || 1) / 2));
export const townFighterHealth = (level, rand = Math.random) => 14 + 5 * level + Math.floor(rand() * 9);

/** Whose name they fight under. */
export const townFighterName = (person) => {
  const own = person?.nameNPC || person?.living?.res?.name;
  return typeof own === 'string' && own.trim() ? own.trim() : t('townfight.name', 'Townsperson');
};

/** No armour and no weapon among what they carry - nor, once down, what the kill's own roll laid on them. */
const dropArms = (e) => { e.items = (e.items ?? []).filter((it) => it?.group !== 'Armor' && it?.group !== 'Weapons'); };

/**
 * THE SAME PERSON, FIGHTING: nothing goes on them. The class's armour, blade, bow and spells are left out - they fight
 * with their fists in what they had on - and they are drawn as they were: the walker's own picture (`tex` its archive;
 * it has no blow of its own, so the arms and feet go quick on one), or their own body (`look`) where bodies are drawn.
 */
export function dressTownsfolk(f, person, tex, look = null) {
  const e = f.entity;
  dropArms(e);
  equipTableOf(e).fill(null);
  e.weapon = null;
  if (Array.isArray(e.armorValues)) e.armorValues.fill(100);   // 100: no armour
  e.spells = [];
  f.caster = null;
  f.attack.rangedAttack = false;
  f.ai.hasBowAttack = false;
  f.mobile.basics = { ...f.mobile.basics, hasRangedAttack1: false, hasRangedAttack2: false };
  f.townBody = look;
  if (!tex) return f;
  f.archive = person.archive;
  f.tex = tex;
  f.batch.archive = person.archive;
  const out = { record: 0, frame: 0, flip: false };
  let clock = 0;
  const draw = (yaw, feet, eye, fps) => {
    const o = mobileOrientation(yaw, feet, eye);
    out.record = MOVE_RECORDS[o];
    out.flip = MOVE_FLIPS[o];
    const n = Math.max(1, tex.getFrameCount(out.record));
    out.frame = (fps ? Math.floor(clock * fps) : standFrameOf(out.record)) % n;
    return out;
  };
  const m = f.mobile, update = m.update.bind(m), held = m.heldPose?.bind(m);
  m.update = (dt, input, yaw, feet, eye) => {   // the class's own clock still runs beneath: when the blow lands is its word
    update(dt, input, yaw, feet, eye);
    clock += dt;
    return draw(yaw, feet, eye, m.isAttacking() ? PERSON_MOVE_FPS * 4 : input?.moving ? PERSON_MOVE_FPS * 2 : 0);
  };
  if (held) m.heldPose = (state, frame, yaw, feet, eye) => { held(state, frame, yaw, feet, eye); return draw(yaw, feet, eye, 0); };
  return f;
}

/**
 * CO-OP: A FRIEND'S FIGHTING TOWNSPERSON, stood here off the friend's record as a plain class foe. The record names the
 * resident (`livingId`), whom this machine knows too: their name, their clothes, their picture. `find(id)` the resident
 * here or null, `texture(archive)` a promise of the picture, `look(res)` their body or null. Asked each frame, done once.
 */
export function dressPeerTownsfolk(foes, { find, texture, look }) {
  for (const f of foes) {
    if (!f.puppet || f.dead || f._townDressed || typeof f.livingId !== 'string' || !TOWN_FIGHTERS.includes(f.mobileType)) continue;
    const res = find(f.livingId);
    if (!res) continue;
    f._townDressed = true;
    f.townsfolk = true;
    const archive = res.civvies ?? res.archive;
    const name = townFighterName({ living: { res } });
    f.entity.name = name;
    f.entity.properName = name;
    Promise.resolve(texture(archive)).catch(() => null).then((tex) => {
      if (!f.dead && !f._gone) dressTownsfolk(f, { archive }, tex, look(res));
    });
  }
}

/**
 * The host's half. `stand(mobileType, person, pos, yaw, level)` stands the foe (or null); `take(person)` the body off the
 * street; `remove(f)` a foe gone with no body; `foes()` the pool; `killed(f)` one the player cut down, told once.
 */
export function createTownFight({ stand, take, remove, foes, killed, say, playerLevel, trouble = () => false, weaponName = () => 'fists', dayNow = () => 0, rand = Math.random }) {
  const pending = new Set();
  /** @type {{ f: any, living: any, calm: number, lastHealth: number, woundRecorded: boolean }[]} */
  const standing = [];
  let eyed = null, held = 0, warned = false;

  /** The townsperson at `pos` turns to fight: the foe, `'pending'` while they are already turning, or null. */
  async function provoke({ person, pos, yaw = 0, bloodFeudVictimId = null }) {
    if (pending.has(person)) return 'pending';
    pending.add(person);
    try {
      const living = person.living ?? null;
      const level = townFighterLevel(playerLevel());
      const f = await stand(TOWN_FIGHTERS[Math.floor(rand() * TOWN_FIGHTERS.length)], person, pos, yaw, level);
      if (!f) return null;
      const name = townFighterName(person);
      f.townsfolk = true;
      if (bloodFeudVictimId) f.bloodFeudVictimId = String(bloodFeudVictimId);
      f.entity.name = name;
      f.entity.properName = name;
      f.entity.suppressInfighting = true;   // their quarrel is with the player alone
      f.entity.maxHealth = f.entity.health = townFighterHealth(level, rand);
      f.entity.damageScale = (f.entity.damageScale > 0 ? f.entity.damageScale : 1) * 0.6;
      if (isKenshiNpcsOn() && living?.res?.id != null) {
        const kb = combatBonusOf(String(living.res.id), 'player');
        f.entity.maxHealth += kb.hpBonus;
        f.entity.health = f.entity.maxHealth;
        f.entity.damageScale *= kb.damageMult;
      }
      f.essential = essentialOn();
      const kenshiLive = isKenshiNpcsOn() && living?.res?.id != null;
      const prevKenshi = kenshiLive ? kenshiStateOf(String(living.res.id)) : null;
      const kenshiProtect = kenshiLive && !f.essential && prevKenshi?.conscious !== 'unconscious';
      if (f.essential || kenshiProtect) lastBreath(f.entity);   // ESSENTIAL or KENSHI first knockdown: beaten unconscious, not instakilled
      f.kenshiProtect = kenshiProtect;
      f.ai.isHostile = true;
      f.ai.hasEncounteredPlayer = true;   // the sight roll is not theirs: they have met
      take(person);
      living?.town?.lend?.(living.res);
      if (living?.res?.id != null) f.livingFrom = { id: living.res.id };   // CO-OP: who they are, for a friend's street
      standing.push({ f, living, calm: 0, lastHealth: f.entity.health, woundRecorded: false });
      return f;
    } finally {
      pending.delete(person);
    }
  }

  /** THE STREET'S MIND: one of the brave runs to a fight in the street, on the player's side; back to their day when it is over. */
  async function rally({ person, pos, yaw = 0 }) {
    if (pending.has(person)) return null;
    pending.add(person);
    try {
      const living = person.living ?? null, level = townFighterLevel(playerLevel()) + 1;
      const f = await stand(TOWN_FIGHTERS[Math.floor(rand() * TOWN_FIGHTERS.length)], person, pos, yaw, level, true);
      if (!f) return null;
      const name = townFighterName(person);
      f.townsfolk = true; f.townAlly = true;
      f.entity.name = name; f.entity.properName = name;
      f.entity.maxHealth = f.entity.health = townFighterHealth(level, rand) + 10;
      f.essential = essentialOn();
      const kenshiProtect = isKenshiNpcsOn() && !f.essential && living?.res?.id != null;
      if (f.essential || kenshiProtect) lastBreath(f.entity);
      f.kenshiProtect = kenshiProtect;
      take(person);
      living?.town?.lend?.(living.res);
      if (living?.res?.id != null) f.livingFrom = { id: living.res.id };
      standing.push({ f, living, calm: 0, lastHealth: f.entity.health, woundRecorded: false });
      return f;
    } finally { pending.delete(person); }
  }

  /** One beat: how the ones standing ended. */
  function step(playerFeet) {
    const pool = foes();
    for (let i = standing.length - 1; i >= 0; i--) {
      const entry = standing[i];
      const { f, living } = entry;
      const curHp = Number(f.entity?.health ?? 0);
      if (curHp < entry.lastHealth) {
        const hitDmg = entry.lastHealth - curHp;
        entry.lastHealth = curHp;
        if (living?.res?.id != null) {
          const rid = String(living.res.id);
          if (!entry.woundRecorded) {
            entry.woundRecorded = true;
            recordWound(rid, { name: f.entity?.name || living.res.name || 'Townsperson', weapon: weaponName(), day: dayNow() });
          }
          if (isKenshiNpcsOn()) {
            applyLimbInjury(rid, { severity: Math.max(12, Math.round(hitDmg * 2.2)), name: f.entity?.name || living.res.name, role: living.res.guard ? 'guard' : 'townsfolk', day: dayNow() });
            recordSkillUse(rid, 'melee', 2);
          }
        }
      }
      const here = pool.includes(f);
      const kenshiKnockdown = isKenshiNpcsOn() && !f.dead && !f.essential && f.entity.health <= 1 && living?.res?.id != null;
      if (kenshiKnockdown) {
        const st = knockdownNpc(String(living.res.id), {
          name: f.entity.name,
          role: living.res.guard ? 'guard' : 'townsfolk',
          faction: living.res.guard ? 'guards' : 'townsfolk',
          essential: !!f.essential,
          damage: 25,
          attackerId: 'player',
          attackerName: 'Player',
          day: dayNow(),
        });
        if (st?.conscious === 'unconscious') {
          say(t('townfight.ko', '{name} collapses unconscious.', { name: f.entity.name }));
          if (here) remove(f);
        } else if (st?.conscious === 'dead') {
          f.dead = true;
          f.corpse = true;
          f.killedBy = 'player';
        }
      }
      const essentialBeaten = f.essential && !f.dead && f.entity.health <= 1;
      if (essentialBeaten) {
        say(f.townAlly ? t('townfight.down', '{name} is down, and crawls to safety.', { name: f.entity.name }) : t('townfight.yield', '{name} yields. You cannot kill them.', { name: f.entity.name }));
        if (here) remove(f);
      }
      const beaten = essentialBeaten || kenshiKnockdown;
      if (here && !f.dead && !beaten && f.townAlly) {
        standing[i].calm = trouble(f) ? 0 : standing[i].calm + 1;
        if (standing[i].calm < 200) continue;
        remove(f);
      } else if (here && !f.dead && !beaten) {
        const d = Math.hypot(f.ai.feet[0] - playerFeet[0], f.ai.feet[2] - playerFeet[2]);
        if (f.companion != null || d <= (f.ai.isHostile ? FIGHT_LEAVE_M : CALM_LEAVE_M)) continue;
        remove(f);
      }
      standing.splice(i, 1);
      if (f.bloodFeudVictimId) resolveBloodFeud(f.bloodFeudVictimId);
      if (f.dead && f.entity) dropArms(f.entity);
      if (f.dead && f.corpse && !f.essential) killed(f, living, f.killedBy === 'player');
      else living?.town?.back?.(living.res);
    }
  }

  /** One beat of a drawn weapon: `aim` the townsperson it is held on ({person, pos, yaw}), or null. */
  function threaten(aim, dt) {
    if (!aim) {
      held = Math.max(0, held - dt);
      if (held === 0) { eyed = null; warned = false; }
      return;
    }
    if (eyed !== aim.person) { eyed = aim.person; held = 0; warned = false; }
    held += dt;
    if (!warned && held >= THREAT_WARN_S) {
      warned = true;
      say(t('townfight.warn', '{name}: "Put that away, or I will defend myself!"', { name: townFighterName(aim.person) }));
    }
    if (held < THREAT_FIGHT_S) return;
    eyed = null; held = 0; warned = false;
    provoke(aim).then((f) => {
      if (f && f !== 'pending') say(t('townfight.fight', '{name}: "You were warned!"', { name: f.entity.name }));
    }).catch((e) => console.error('[townfight]', e));
  }

  return { provoke, rally, allies: () => standing.filter((s) => s.f.townAlly).length, step, threaten, standing: () => standing.map((s) => s.f) };
}
