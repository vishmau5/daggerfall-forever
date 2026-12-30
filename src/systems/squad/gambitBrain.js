// @ts-check
// GAMBITS, THE BRAIN (Daggerfall Ultimate): each of the player's fighters looks about them a few times a second, reads their list (gambitLaw.js), and does
// what it says. What is ordered by hand in Tactical Mode comes before the list; what neither says is their behaviour's. Whom to fight and where to stand is
// told to the body's own motor (ai/gambitSteer.js) - it walks, swings and shoots as it always did; the deeds beyond that are done here.
import { AP, PP, VALOR, VALOR_MOST, apart, BEHAVE, BEHAVIOURS, DEEDS, canDo, cleanProfile, costOf, decide, deedWord, leadOf, parse, rowOf } from './gambitLaw.js';
import { tell, untell } from '../../ai/gambitSteer.js';
import { ENEMY_BASICS } from '../../characters/enemy/enemyBasics.js';
import { isPlayerTarget } from '../../characters/enemy/enemyTargets.js';
import { enemyEntityGroup } from '../../combat/enemyGroups.js';
import { foePosture, foeOpen } from '../../combat/posture.js';
import { pressQi, staggerFoe } from '../../combat/mysticForms.js';
import { startBleed } from '../blowEffects.js';
import { cureAllOfKind, applySpell } from '../effects.js';
import { computeEntityMods } from '../entityMods.js';
import { tacticsNow } from '../../ai/tacticsClock.js';
import { t } from '../textManager.js';

export const THINK = 0.35, THINK_MEN = 0.6, SIGHT = 45;
const kinds = (/** @type {any} */ e) => new Set((e?.activeEffects ?? []).filter((/** @type {any} */ x) => !x.ended).map((/** @type {any} */ x) => x.kind));
const BAD = ['disease', 'poison', 'paralyze', 'silenced', 'chronoStasis', 'chronoSlow', 'continuousDamage'];
const groups = ['undead', 'daedra', 'human', 'animal'];
const arr = (/** @type {ArrayLike<number>} */ p) => [p[0], p[1], p[2]];
const spell = (/** @type {number} */ type, /** @type {string} */ key, /** @type {number} */ rounds, mag = 1) => ({ name: key, rangeType: 1, element: 4, effects: [{ type, subType: 255, key, durationBase: rounds, durationMod: 0, durationPerLevel: 1, chanceBase: 100, chanceMod: 0, chancePerLevel: 1, magnitudeBaseLow: mag, magnitudeBaseHigh: mag, magnitudeLevelBase: 0, magnitudeLevelHigh: 0, magnitudePerLevel: 1 }] });

/**
 * `units()` those under the player's word [{ key, rec, name, who { c, x }, men? a soldier }]; `foes()` the bodies about; `me()` { feet, entity } or null; `profile(key, who)` their list's
 * record, or null for one who fights as they always did; `mine()` the foe the player fights; `facts()` { sneaking, sheathed, inside, night }; `fx(name, at, o)`; `sfx(name, at)`;
 * `say(line)`; `trained(unit, skill, n)`; `roll()`.
 * @param {any} o
 */
export function createGambitBrain(o) {
  const roll = o.roll ?? Math.random, st = /** @type {Map<string, any>} */ (new Map()), queue = /** @type {Map<string, any[]>} */ (new Map()), boosts = /** @type {Map<any, any>} */ (new Map());
  let clock = 0, marked = /** @type {any} */ (null), began = -1, quiet = 99, lastSay = -9, valor = 0, events = /** @type {any[]} */ ([]), before = /** @type {any} */ (null), leader = /** @type {any} */ (null);
  const stateOf = (/** @type {string} */ k) => { let s = st.get(k); if (!s) st.set(k, s = { mana: 1, ap: 2, pp: PP.most, hp: null, saw: null, next: 0, wait: {}, rule: {}, last: null, b: null, spot: null }); return s; };
  const first = (/** @type {any} */ u) => String(u.name).split(' ')[0];

  // ---- what is known
  function bodyOf(/** @type {any} */ rec, /** @type {any} */ e, /** @type {any} */ feet) {
    const k = kinds(e);
    return { id: rec ?? e, rec, e, at: feet, d: 0, poison: k.has('poison') || k.has('disease') || k.has('continuousDamage'), held: k.has('paralyze') || k.has('chronoStasis') || (Number(rec?.ai?.staggerUntil) || 0) > tacticsNow(), silent: k.has('silenced'), ward: k.has('shield'),
      stamina: e.maxFatigue > 0 ? e.fatigue / e.maxFatigue : 1, mana: 1 };
  }
  function foeOf(/** @type {any} */ f, /** @type {any} */ me, /** @type {any[]} */ mates) {
    const u = /** @type {any} */ (bodyOf(f, f.entity, f.ai.feet)), b = /** @type {any} */ (ENEMY_BASICS)[f.mobileType ?? f.entity.mobileType] ?? {}, tg = f.ai.target;
    u.on = tg == null ? null : isPlayerTarget(tg) ? me : mates.find((m) => m.rec === tg) ?? (tg.entity?.team === 'PlayerAlly' ? tg : null);
    u.type = f.caster || b.castsMagic ? 'caster' : f.attack?.rangedAttack || b.hasRangedAttack1 ? 'archer' : 'melee';
    u.kind = groups[enemyEntityGroup(f.entity.careerIndex ?? f.mobileType)] ?? (Number(f.mobileType) >= 128 ? 'human' : '');
    u.boss = !!(f.elite || f.entity.eliteFoe || f.entity.bossTraits?.length || f.entity.revenant || f.entity.raidLeader || f.entity.pacifyImmune);
    const av = f.entity.armorValues; u.armor = Array.isArray(av) || av?.length ? (100 - Array.from(av).reduce((/** @type {number} */ a, /** @type {any} */ x) => a + Number(x), 0) / av.length) / 5 : 10 - (b.armorValue ?? 10);
    u.row = u.type === 'melee' ? 1 : 2;
    u.winding = f.ai._tac?.state === 'windup'; u.open = foeOpen(f.entity); u.posture = foePosture(f.entity);
    return u;
  }
  function look() {
    const me0 = o.me(); if (!me0) return null;
    const me = /** @type {any} */ (bodyOf(null, me0.entity, me0.feet)), mp = Number(me0.entity.maxMagicka ?? me0.entity.maxSpellPoints) || 0, mine = o.mine?.() ?? null;
    me.mana = mp > 0 ? Number(me0.entity.magicka ?? me0.entity.spellPoints ?? 0) / mp : 1; me.fights = mine; me.name = t('dff.gb.me', 'Me');
    const mates = o.units().filter((/** @type {any} */ u) => u.rec?.ai?.feet && !u.rec.dead && !u.rec.puppet && (u.rec.entity?.health ?? 0) > 0).map((/** @type {any} */ u) => { const b = /** @type {any} */ (bodyOf(u.rec, u.rec.entity, u.rec.ai.feet)), s = stateOf(u.men ? u.id : u.key); b.unit = u; b.name = u.name; b.row = rowOf(o.profile(u.key, u.who), u.who); b.mana = s.mana; b.s = s; b.fights = u.rec.ai.target && !isPlayerTarget(u.rec.ai.target) ? u.rec.ai.target : null; return b; });
    const foes = o.foes().filter((/** @type {any} */ f) => f?.ai?.feet && !f.dead && (f.entity?.health ?? 0) > 0 && f.entity.team !== 'PlayerAlly' && f.ai.isHostile !== false && apart(f.ai.feet, me0.feet) < SIGHT).map((/** @type {any} */ f) => foeOf(f, me, mates));
    return { me, mates, friends: [me, ...mates], foes };
  }

  // ---- what is done
  const level = (/** @type {any} */ u) => Math.max(1, Math.min(60, Number(u.e.level) || 1));
  const might = (/** @type {any} */ u, /** @type {string} */ s) => (2 + level(u) * 0.8) * (0.7 + (u.unit.who.x?.[s] ?? 20) / 90) * (s === 'fight' && u.e.damageScale > 0 ? Math.min(2, u.e.damageScale) : 1) * (u.row === 1 ? 1.08 : 1);   // the front row hits harder
  const hurt = (/** @type {any} */ u, /** @type {any} */ f, /** @type {number} */ n) => { const d = Math.hypot(f.at[0] - u.at[0], f.at[2] - u.at[2]) || 1; f.rec.hurtFromFoe?.(Math.max(1, Math.round(n)), [(f.at[0] - u.at[0]) / d, 0, (f.at[2] - u.at[2]) / d], u.rec); };
  const bolt = (/** @type {any} */ u, /** @type {any} */ f) => { const from = [u.at[0], u.at[1] + 1.35, u.at[2]], to = [f.at[0], f.at[1] + 1, f.at[2]], d = to.map((v, i) => v - from[i]), len = Math.hypot(d[0], d[1], d[2]) || 1; o.fx?.('tracer', from, { dir: d.map((v) => v / len), len }); return to; };
  const cast = (/** @type {any} */ u, /** @type {any} */ v, /** @type {any} */ b) => { try { applySpell(/** @type {any} */ (b), level(u), v.e, {}, roll, { entity: u.e }, { bypassSavingThrows: true, bypassChance: true }); computeEntityMods(v.e); } catch (e) { console.warn('[gambits]', e); } };
  const around = (/** @type {any} */ c, /** @type {any} */ at, /** @type {number} */ r) => c.foes.filter((/** @type {any} */ f) => apart(f.at, at) <= r);
  /** One told to fight what it does not see (it looks another way, or a wall is between) walks to it first: the motor alone would stand by its leader. */
  const seek = (/** @type {any} */ u, /** @type {any} */ to, far = 99) => (u.rec.ai.inSight === false && apart(to.at, u.at) > 2.5 && apart(to.at, u.home ?? u.at) <= far ? { go: () => arr(to.rec.ai.feet), stop: 2, leash: 60, reach: 60 } : {});
  /** Hand to hand, or with the bow, for one whose body has both; `null` as they always chose. The bow is put by and taken up again on the body itself. */
  function arm(/** @type {any} */ rec, /** @type {'melee'|'shoot'|null} */ how) {
    const ai = rec.ai, had = (rec._gambitBow ??= { ai: !!ai.hasBowAttack, at: !!rec.attack?.rangedAttack });
    if (!had.ai && !had.at) return;
    const by = how === 'melee'; if (ai.hasBowAttack === (!by && had.ai) && !by) return;
    ai.hasBowAttack = !by && had.ai; if (rec.attack) rec.attack.rangedAttack = !by && had.at;
  }
  /** The ground kept between: a behaviour's own, or the back row's. */
  const keepOf = (/** @type {any} */ u) => BEHAVE[u.b]?.keep ?? (!u.unit.men && u.row === 2 && u.b === 'normal' ? 8 : 0);
  const handOf = (/** @type {any} */ u) => u.s.hand ?? (u.unit.men ? null : keepOf(u) || [141, 142].includes(u.unit.who.c) ? 'shoot' : 'melee');
  const chat = (/** @type {string} */ s) => { if (clock - lastSay > 12) { lastSay = clock; o.say?.(s); } };
  /** Whether it was done (its wait begins), or is only on its way. */
  function deed(/** @type {any} */ u, /** @type {string} */ d, /** @type {any} */ to, /** @type {any} */ c, n = 0) {
    const s = u.s, near = (/** @type {number} */ r) => u.d_(to) <= r, combo = to?.held ? 1.8 : to?.open ? 1.6 : 1, rec = u.rec, heavy = to?.boss ? 0.5 : 1;
    u.d_ = (/** @type {any} */ x) => apart(x.at, u.at);
    const fight = (/** @type {any} */ x = {}) => tell(rec, { foe: to.rec, ...lead(u, c, to), ...(keepOf(u) && u.s.hand !== 'melee' ? {} : seek(u, to, u.unit.men ? 14 : (BEHAVE[u.b] ?? BEHAVE.normal).leash)), ...x });
    if (d === 'attack') { fight(); return false; }
    if (d === 'call') { marked = to.id; fight(); chat(t('dff.gb.sCall', '{name}: "That one! Take that one!"', { name: first(u.unit) })); return true; }
    if (['blow', 'down', 'sweep', 'guardbreak', 'bleed'].includes(d)) {
      fight();
      if (!near(3.4)) return false;
      const hit = might(u, d === 'bleed' ? 'scout' : 'fight');
      if (d === 'blow') { hurt(u, to, hit * 2.2 * combo); pressQi(to.rec, 0.3); o.fx?.('punch', arr(to.at), {}); } else if (d === 'down') { hurt(u, to, hit); staggerFoe(to.rec, 2.4 * heavy); o.fx?.('shock', arr(to.at), { r: 1.6 }); } else if (d === 'sweep') { for (const f of around(c, u.at, 3.6)) { hurt(u, f, hit * 1.1); staggerFoe(f.rec, 0.5); } o.fx?.('edge-line', arr(u.at), { r: 3.4 }); } else if (d === 'guardbreak') { hurt(u, to, hit * 0.8); pressQi(to.rec, 0.75); o.fx?.('daze-stars', arr(to.at), {}); } else { hurt(u, to, hit); startBleed(to.e, hit * 2.2 * combo, to.rec); o.fx?.('blood-fountain', arr(to.at), {}); }
      return true;
    }
    if (d === 'backstab') {
      const yaw = Number(to.rec.ai.yaw) || 0, back = () => [to.at[0] - Math.sin(yaw) * 1.5, to.at[1], to.at[2] - Math.cos(yaw) * 1.5], v = [u.at[0] - to.at[0], u.at[2] - to.at[2]], len = Math.hypot(v[0], v[1]) || 1, behind = (v[0] * Math.sin(yaw) + v[1] * Math.cos(yaw)) / len < 0.2;
      if (near(2.6) && (behind || !to.on || to.held)) { s.stalk = 0; hurt(u, to, might(u, 'scout') * (to.on ? 2.6 : 4.2) * combo); o.fx?.('blood-fountain', arr(to.at), {}); fight(); return true; }
      s.stalk = (s.stalk ?? 0) + 1;
      if (s.stalk > 14) { s.stalk = 0; fight(); return true; }   // it will not turn its back: later
      tell(rec, { calm: true, go: back, stop: 0.7, leash: 40 });
      return false;
    }
    if (d === 'aim' || d === 'pin') { fight(); bolt(u, to); hurt(u, to, might(u, 'scout') * (d === 'aim' ? 2 : 0.9) * combo); if (d === 'pin') staggerFoe(to.rec, 2 * heavy); return true; }
    if (d === 'taunt') { for (const f of [to, ...around(c, u.at, 5).filter((/** @type {any} */ x) => x !== to)].slice(0, 3)) { tell(f.rec, { foe: rec }, f.boss ? 3 : 6); f.rec.ai.target = rec; } o.fx?.('shock', arr(u.at), { r: 2.2 }); fight(); return true; }
    if (DEEDS[d].g === 'spell') {
      s.mana = Math.max(0, s.mana - (DEEDS[d].mp ?? 0) / 100);
      const at = bolt(u, to), m = (2.5 + level(u) * 1.05) * (0.8 + (u.unit.who.x?.heal ?? 10) / 200);
      o.sfx?.(d, arr(u.at)); fight({ reach: 30 });
      if (d === 'fire') { hurt(u, to, m * 2); o.fx?.('flare', at, { r: 1.2 }); } else if (d === 'frost') { hurt(u, to, m * 1.3); staggerFoe(to.rec, 1.6 * heavy); o.fx?.('shock', arr(to.at), { r: 1.4 }); } else if (d === 'shock') { hurt(u, to, m * 1.8 * (to.type === 'caster' ? 1.4 : 1)); o.fx?.('daze-stars', at, {}); }
      else if (d === 'blast') { for (const f of around(c, to.at, 5)) hurt(u, f, m * (f === to ? 1.7 : 1.1)); o.fx?.('flare', at, { r: 4 }); o.fx?.('ground-crack', arr(to.at), { r: 4 }); } else if (d === 'hold') { if (!to.boss) cast(u, to, spell(0, 'Paralyze', 1)); staggerFoe(to.rec, to.boss ? 1.2 : 5); o.fx?.('daze-stars', at, {}); } else if (d === 'hush') { cast(u, to, spell(19, 'Silence', 3)); o.fx?.('smoke', arr(to.at), { r: 1 }); }
      else { const n0 = m * 1.5; hurt(u, to, n0); u.e.health = Math.min(u.e.maxHealth, Math.round(u.e.health + n0)); o.fx?.('flare', arr(u.at), { r: 0.8 }); }
      o.trained?.(u.unit, 'heal', 0.05);
      return true;
    }
    const mend = (/** @type {any} */ x, /** @type {number} */ n0) => { x.e.health = Math.min(x.e.maxHealth, Math.round(x.e.health + n0)); o.fx?.('flare', arr(x.at), { r: 1 }); };
    if (d === 'heal') { mend(to, 3 + level(u) * 0.8 + (u.unit.who.x?.heal ?? 10) / 5); if (to === c.me) chat(t('dff.sq.heals', '{name}: "Hold still. I have you."', { name: first(u.unit) })); o.trained?.(u.unit, 'heal', 0.15); return true; }
    if (d === 'healall') { s.mana = Math.max(0, s.mana - 0.3); for (const x of c.friends) if (apart(x.at, u.at) < 16) mend(x, 2 + level(u) * 0.6 + (u.unit.who.x?.heal ?? 10) / 7); o.trained?.(u.unit, 'heal', 0.4); return true; }
    if (d === 'cure') { for (const k of BAD) cureAllOfKind(to.e, k); try { computeEntityMods(to.e); } catch { /* a bare body */ } o.fx?.('flare', arr(to.at), { r: 1 }); o.trained?.(u.unit, 'heal', 0.2); return true; }
    if (d === 'ward') { s.mana = Math.max(0, s.mana - 0.24); cast(u, to, spell(35, 'Shield', 4, Math.round(6 + level(u) * 1.5))); o.fx?.('shock', arr(to.at), { r: 1.5 }); return true; }
    if (d === 'mana') { s.mana = Math.max(0, s.mana - 0.45); if (to === c.me) { const e = to.e, key = Number.isFinite(e.magicka) ? 'magicka' : 'spellPoints', most = Number(e.maxMagicka ?? e.maxSpellPoints) || 0; e[key] = Math.min(most, Math.round(e[key] + most * 0.25)); } else if (to.s) to.s.mana = Math.min(1, to.s.mana + 0.35); o.fx?.('flare', arr(to.at), { r: 0.8 }); return true; }
    if (d === 'rally') { for (const x of c.mates) if (!boosts.has(x.e)) { const was = x.e.damageScale > 0 ? x.e.damageScale : 1; x.e.damageScale = was * 1.25; boosts.set(x.e, { left: 12, was: 1.25 }); } o.fx?.('shock', arr(u.at), { r: 6 }); chat(t('dff.gb.sRally', '{name}: "On me! Hold the line!"', { name: first(u.unit) })); return true; }
    if (d === 'potion') { mend(u, u.e.maxHealth * 0.35); return true; }
    if (d === 'mpotion') { s.mana = Math.min(1, s.mana + 0.6); return true; }
    // where to stand
    const foe = c.foes.reduce((/** @type {any} */ a, /** @type {any} */ b) => (a && u.d_(a) <= u.d_(b) ? a : b), null), me = c.me.at;
    const away = (/** @type {number} */ r) => { const dx = u.at[0] - foe.at[0], dz = u.at[2] - foe.at[2], l = Math.hypot(dx, dz) || 1; let p = [foe.at[0] + dx / l * r, u.at[1], foe.at[2] + dz / l * r]; const h = apart(p, me); if (h > 22) p = [me[0] + (p[0] - me[0]) * 22 / h, u.at[1], me[2] + (p[2] - me[2]) * 22 / h]; return p; };
    if (d === 'guard') { const at = foe ? (() => { const dx = foe.at[0] - to.at[0], dz = foe.at[2] - to.at[2], l = Math.hypot(dx, dz) || 1, r = Math.min(1.8, l * 0.5); return [to.at[0] + dx / l * r, to.at[1], to.at[2] + dz / l * r]; })() : null; const by = foe && apart(foe.at, to.at) < 5 ? foe.rec : null; tell(rec, { ...(by ? { foe: by } : { calm: true }), go: () => at ?? arr(to.at), stop: at ? 0.9 : 2, leash: 6, reach: 7 }); return false; }
    if (d === 'keep' || d === 'run') { const r = d === 'run' ? 18 : n || 10, near_ = foe ? u.d_(foe) : 99, p = near_ < r ? away(r + 2) : arr(u.at); tell(rec, d === 'run' ? { calm: true, go: () => p, stop: 1, leash: 40 } : { ...(c.pick ? { foe: c.pick.rec } : {}), go: () => p, stop: 1.2, leash: 3, reach: 30 }); return false; }
    if (d === 'close') { tell(rec, { calm: true, leash: 0.1 }); return false; }
    if (d === 'stay' || d === 'nothing') { s.spot ??= arr(u.at); const p = s.spot; tell(rec, { calm: true, ...(d === 'stay' ? { go: () => p, stop: 0.6, leash: 40 } : {}) }); s.kept = true; return false; }
    if (d === 'spread') { const i = c.mates.indexOf(u), a = (i / Math.max(1, c.mates.length)) * Math.PI * 2, p = [me[0] + Math.sin(a) * 7, me[1], me[2] + Math.cos(a) * 7]; tell(rec, { go: () => p, stop: 1.2, leash: 7, reach: 24 }); return false; }
    return false;
  }
  /** The leash of their behaviour, and the ground a shooter keeps. */
  function lead(/** @type {any} */ u, /** @type {any} */ c, /** @type {any} */ to) {
    const b = BEHAVE[u.b] ?? BEHAVE.normal;
    if (u.unit.men) return {};   // a soldier's leash is the order they stand under
    const keep = keepOf(u);
    if (!keep || !to || u.s.hand === 'melee') return { leash: b.leash };
    const foe = c.foes.reduce((/** @type {any} */ a, /** @type {any} */ x) => (a && apart(a.at, u.at) <= apart(x.at, u.at) ? a : x), null), d = foe ? apart(foe.at, u.at) : 99;
    if (d >= keep - 3) return { leash: b.leash + 10 };
    const dx = u.at[0] - foe.at[0], dz = u.at[2] - foe.at[2], l = Math.hypot(dx, dz) || 1, p = [foe.at[0] + dx / l * keep, u.at[1], foe.at[2] + dz / l * keep];
    return apart(p, c.me.at) > 22 ? { leash: b.leash + 10 } : { go: () => p, stop: 1.2, leash: 3, reach: 30 };
  }
  /** No rule spoke: as they are. */
  function manner(/** @type {any} */ u, /** @type {any} */ c) {
    const b = BEHAVE[u.b] ?? BEHAVE.normal;
    if (b.flee && u.e.health < u.e.maxHealth * b.flee && c.foes.some((/** @type {any} */ f) => f.on === u)) { tell(u.rec, { calm: true, leash: 0.1 }); return; }
    if (b.only === 'none') { tell(u.rec, { calm: true }); return; }
    const l = c.foes.filter((/** @type {any} */ f) => (b.only === 'ours' ? f.on != null : true) && apart(f.at, u.unit.men ? u.at : c.me.at) < b.seek), to = l.reduce((/** @type {any} */ a, /** @type {any} */ x) => (a && apart(a.at, u.at) <= apart(x.at, u.at) ? a : x), null);
    if (to) tell(u.rec, { foe: to.rec, ...lead(u, c, to), ...(keepOf(u) ? {} : seek(u, to, u.unit.men ? 14 : b.leash)) }); else if (b.only === 'ours' && c.foes.length) tell(u.rec, { calm: true }); else untell(u.rec);
  }

  // ---- by the player's own hand
  /** The first of what they were told; false once there is nothing left. */
  function byHand(/** @type {any} */ u, /** @type {any} */ c, /** @type {any[]} */ q) {
    while (q.length) {
      const x = q[0];
      if (x.d === 'go') { tell(u.rec, { go: () => x.at, stop: 0.9, leash: x.hold && apart(u.at, x.at) < 3 ? 8 : 0.1, reach: 20 }); if (apart(u.at, x.at) < 1.8 && q.length > 1) { q.shift(); continue; } u.s.last = { d: 'go', at: clock, hand: true }; return x.hold && q.length === 1 && apart(u.at, x.at) < 9 && c.foes.some((/** @type {any} */ f) => apart(f.at, x.at) < 14) ? { spot: x.at } : true; }
      const foe = DEEDS[x.d]?.on === 'foe', to = foe ? c.foes.find((/** @type {any} */ f) => f.id === x.to) : c.friends.find((/** @type {any} */ f) => f.id === x.to) ?? u;
      if (!to || !canDo(u.unit.who, x.d)) { q.shift(); continue; }
      const mp = (DEEDS[x.d].mp ?? 0) / 100, ready = !(u.s.wait[x.d] > clock) && mp <= u.s.mana && costOf(x.d) <= u.s.ap;
      if (!ready) { if (foe) tell(u.rec, { foe: to.rec, leash: 40, reach: 40 }); return true; }
      if (DEEDS[x.d].on === 'friend' && DEEDS[x.d].r && apart(to.at, u.at) > /** @type {number} */ (DEEDS[x.d].r) - 2) { tell(u.rec, { calm: true, go: () => arr(to.at), stop: 3, leash: 40 }); return true; }
      if (foe && (DEEDS[x.d].r ?? 0) > 5 && apart(to.at, u.at) > /** @type {number} */ (DEEDS[x.d].r)) { tell(u.rec, { foe: to.rec, leash: 45, reach: 45 }); return true; }
      if (x.d === 'attack') u.s.last = { d: x.d, at: clock, hand: true, to: to.e?.name ?? '' };
      const did = deed(u, x.d, to, c, x.n ?? 0);
      if (x.d === 'attack') tell(u.rec, { foe: to.rec, leash: 45, reach: 45, ...seek(u, to) });
      u.s.last = { d: x.d, at: clock, hand: true, to: to.e?.name ?? '' };
      if (x.d === 'attack') return { foe: to };
      if (did) { u.s.wait[x.d] = clock + DEEDS[x.d].wait; u.s.ap = Math.max(0, u.s.ap - costOf(x.d)); q.shift(); }
      return true;
    }
    return false;
  }

  // ---- what happens, and who answers it
  /** The fight as it was at the last look, against the fight as it is. */
  function happen(/** @type {any} */ w) {
    const now = { hp: new Map(), open: new Set(), wind: new Set() }, say_ = (/** @type {string} */ ev, who = /** @type {any} */ (null), foe = /** @type {any} */ (null)) => events.push({ ev, who: who?.id ?? null, foe: foe?.id ?? null, n: ++serial, at: clock });
    for (const u of [...w.friends, ...w.foes]) now.hp.set(u.id, u.e.health);
    for (const f of w.foes) { if (f.open || f.held) now.open.add(f.id); if (f.winding) now.wind.add(f.id); }
    const was = before; before = now;
    now.foes = new Set(w.foes.map((/** @type {any} */ f) => f.id)); now.mates = new Set(w.mates.map((/** @type {any} */ m) => m.id));
    if (w.foes.length && !was?.foes.size) {   // a fight begins
      say_('start', null, w.foes.reduce((/** @type {any} */ a, /** @type {any} */ b) => (apart(a.at, w.me.at) <= apart(b.at, w.me.at) ? a : b)));
      if (leader?.gift === 'first') for (const m of w.mates) { m.s.ap = AP.most; m.s.pp = PP.most; }
    }
    if (!was) return;
    for (const u of w.friends) if (u.e.health < (was.hp.get(u.id) ?? 0) - 0.5) say_(u === w.me ? 'me' : 'ally', u, w.foes.filter((/** @type {any} */ f) => f.on === u).sort((/** @type {any} */ a, /** @type {any} */ b) => apart(a.at, u.at) - apart(b.at, u.at))[0] ?? null);
    for (const f of w.foes) { if (now.open.has(f.id) && !was.open.has(f.id)) say_('opening', f.on, f); if (now.wind.has(f.id) && !was.wind.has(f.id)) say_('windup', f.on, f); }
    for (const id of was.foes ?? []) if (!now.foes.has(id) && (id.dead || !(id.entity?.health > 0))) { valor = Math.min(VALOR_MOST, valor + (id.elite || id.entity?.eliteFoe || id.entity?.bossTraits?.length ? 3 : 1)); say_('kill'); }
    for (const id of was.mates ?? []) if (id.dead || !(id.entity?.health > 0)) say_('fall');
    while (events.length && clock - events[0].at > 1.2) events.shift();
  }
  let serial = 0, seenAt = 0, lookedAt = -9;
  /** The leader's gift, while they stand. */
  function gift(/** @type {any} */ w) {
    for (const [e, k] of led) if (!leader || leader.gift !== 'might' || !w.mates.some((/** @type {any} */ m) => m.e === e)) { if (e.damageScale > 0) e.damageScale /= k; led.delete(e); }
    if (!leader) return;
    if (leader.gift === 'might') { for (const m of w.mates) if (!led.has(m.e)) { m.e.damageScale = (m.e.damageScale > 0 ? m.e.damageScale : 1) * 1.12; led.set(m.e, 1.12); } }
    else if (leader.gift === 'mend' && w.foes.length) for (const m of w.friends) if (m.e.health > 0) { m.e._gambitMend = (m.e._gambitMend ?? 0) + m.e.maxHealth * 0.003; if (m.e._gambitMend >= 1) { m.e.health = Math.min(m.e.maxHealth, m.e.health + Math.floor(m.e._gambitMend)); m.e._gambitMend %= 1; } }
  }
  const led = /** @type {Map<any, number>} */ (new Map());
  /** The passives of one: the first that fits what has happened since they last looked is done at once, and does not take their turn. */
  function passives(/** @type {any} */ u, /** @type {any} */ c, /** @type {any} */ l) {
    const s = u.s, news = events.filter((e) => e.n > (s.heard ?? 0)); s.heard = serial;
    if (!news.length || !l.q?.length) return;
    for (const e of news) for (let i = 0; i < l.q.length; i++) {
      const r = parse(l.q[i]); if (!r?.on) continue;
      if (e.ev !== r.ev && !(r.ev === 'self' && e.ev === 'ally' && e.who === u.id)) continue;
      if (r.ev === 'ally' && e.who === u.id) continue;
      const cost = costOf(r.d); if (cost > s.pp) { continue; }
      const got = decide([l.q[i]], { ...c, event: { who: c.friends.find((/** @type {any} */ x) => x.id === e.who) ?? null, foe: c.foes.find((/** @type {any} */ x) => x.id === e.foe) ?? null } }, { who: u.unit.who, roll, ready: (/** @type {string} */ d, /** @type {number} */ _i, /** @type {number} */ wait) => !(s.wait[d] > clock) && !(wait > 0 && s.rule[`q.${i}`] > clock) });
      const a = got.acts[0]; if (!a) continue;
      if (!deed(u, a.d, a.to, c, a.n) && DEEDS[a.d].wait > 0) continue;   // out of reach: the moment has passed
      s.pp = Math.max(0, s.pp - cost); s.wait[a.d] = clock + DEEDS[a.d].wait; if (r.wait) s.rule[`q.${i}`] = clock + r.wait;
      s.passive = { d: a.d, n: a.n, at: clock, i }; o.answered?.(u.unit, r.ev, a.d);
      return;
    }
  }
  /** VALOR spent: whether it was. */
  function shout(/** @type {string} */ k) {
    const cost = VALOR[k], w = look(); if (!cost || valor < cost || !w) return false;
    if (k === 'charge') for (const m of w.mates) { m.s.ap = AP.most; if (!boosts.has(m.e)) { m.e.damageScale = (m.e.damageScale > 0 ? m.e.damageScale : 1) * 1.3; boosts.set(m.e, { left: 15, was: 1.3 }); } }
    else if (k === 'mend') for (const m of w.friends) { m.e.health = Math.min(m.e.maxHealth, Math.round(m.e.health + m.e.maxHealth * 0.35)); o.fx?.('flare', arr(m.at), { r: 1.2 }); }
    else if (k === 'dread') { const l = w.foes.filter((/** @type {any} */ f) => apart(f.at, w.me.at) < 16); if (!l.length) return false; for (const f of l) staggerFoe(f.rec, f.boss ? 1 : 3); }
    else if (k === 'volley') { const c = w.foes.find((/** @type {any} */ f) => f.id === marked) ?? w.foes[0]; if (!c || !w.mates.length) return false; const by = w.mates[0], n = 6 + w.mates.reduce((/** @type {number} */ a, /** @type {any} */ m) => a + level(m), 0) * 0.8; for (const f of around(w, c.at, 9)) { hurt(by, f, n); o.fx?.('ground-crack', arr(f.at), { r: 1.4 }); } }
    else if (k === 'raise') { if (!o.raise?.()) return false; }
    o.fx?.('shock', arr(w.me.at), { r: 6 }); valor -= cost;
    return true;
  }
  /** What is likely to come of the fight, roughly: each side's share of health lost by the time the other is down. Null where there is none. */
  function forecast() {
    const w = look(); if (!w || !w.foes.length) return null;
    const hp = (/** @type {any[]} */ l) => l.reduce((n, u) => n + Math.max(0, u.e.health), 0), most = (/** @type {any[]} */ l) => l.reduce((n, u) => n + Math.max(1, u.e.maxHealth), 0);
    const ours = w.mates.reduce((/** @type {number} */ n, /** @type {any} */ m) => n + might(m, m.row === 2 ? 'scout' : 'fight') * 0.55, 0) + (4 + (Number(w.me.e.level) || 1) * 1.6), theirs = w.foes.reduce((/** @type {number} */ n, /** @type {any} */ f) => { const b = /** @type {any} */ (ENEMY_BASICS)[f.rec.mobileType] ?? {}; return n + ((b.minDamage ?? 2) + (b.maxDamage ?? 8 + (f.e.level ?? 1))) / 2 * 0.22 * (f.e.damageScale > 0 ? f.e.damageScale : 1) * (f.held ? 0.5 : 1); }, 0);
    const mend = w.mates.reduce((/** @type {number} */ n, /** @type {any} */ m) => n + (canDo(m.unit.who, 'heal') ? (3 + level(m) * 0.8) / 7 : 0), 0), them = hp(w.foes), us = hp(w.friends), net = Math.max(0.05, theirs - mend), down = them / Math.max(0.1, ours), fall = us / net;
    return { win: down <= fall, us: Math.round(Math.min(us, net * Math.min(down, fall)) / most(w.friends) * 100), them: Math.round(Math.min(them, ours * Math.min(down, fall)) / most(w.foes) * 100), secs: Math.round(Math.min(down, fall)) };
  }

  /** One of them thinks. */
  function think(/** @type {any} */ u, /** @type {any} */ base) {
    const p = o.profile(u.unit.key, u.unit.who), s = u.s, q = queue.get(u.unit.id ?? u.unit.key);
    const c = { ...base, self: u, foes: base.foes.map((/** @type {any} */ f) => ({ ...f, d: apart(f.at, u.at), on: f.on })), marked, pick: null };
    for (const x of c.friends) x.d = apart(x.at, u.at);
    u.d_ = (/** @type {any} */ x) => apart(x.at, u.at);
    s.kept = false; if (!q?.length && p?.on) passives(u, c, p.l[p.s]); u.home = u.unit.men ? u.at : c.me.at;
    const l = p?.l[p.s] ?? null; u.b = s.b ?? l?.b ?? 'normal';
    arm(u.rec, p?.on || q?.length ? handOf(u) : null);
    /** An order that leaves them their skill: this foe with all they know, or this ground with their own list. */
    const told = q?.length ? /** @type {any} */ (byHand(u, c, q)) : false;
    if (told === true || (told && !p?.on)) return;
    if (told?.foe) c.foes = c.foes.filter((/** @type {any} */ f) => f.id === told.foe.id);
    if (told?.spot) { u.home = told.spot; c.foes = c.foes.filter((/** @type {any} */ f) => apart(f.at, told.spot) < 14); }
    if (q && !told) queue.delete(u.unit.id ?? u.unit.key);
    if (!p?.on) { untell(u.rec); s.last = null; return; }
    if (!c.foes.length && !l.r.some((/** @type {string} */ r) => /(?:self|me|ally|fight)\./.test(r))) { untell(u.rec); return; }
    const got = decide(l.r, c, { who: u.unit.who, roll, afford: (/** @type {string} */ d) => s.ap >= costOf(d), ready: (/** @type {string} */ d, /** @type {number} */ i, /** @type {number} */ wait) => !(s.wait[d] > clock) && !(wait > 0 && s.rule[`${p.s}.${i}`] > clock) });
    s.why = got.why; s.whyAt = clock;
    let ended = false;
    for (const a of got.acts) {
      const D = DEEDS[a.d];
      if (told && (D.g === 'move' || D.g === 'plan' || a.d === 'attack')) continue;
      if (a.d === 'behave') { s.b = BEHAVIOURS[a.n - 1]; u.b = s.b; s.last ??= { i: a.i, d: a.d, n: a.n, at: clock }; continue; }
      if (a.d === 'melee' || a.d === 'shoot') { s.hand = a.d; arm(u.rec, a.d); continue; }
      if (a.d === 'list') { if (p.l[a.n - 1] && p.s !== a.n - 1) { p.s = a.n - 1; s.b = null; o.changed?.(); s.last = { i: a.i, d: a.d, n: a.n, at: clock }; break; } continue; }
      if (D.on === 'foe') c.pick = a.to;
      const did = deed(u, a.d, a.to, c, a.n);
      if (did) { s.wait[a.d] = clock + D.wait; s.ap = Math.max(0, s.ap - costOf(a.d)); }
      const r = /~(\d{1,3})/.exec(l.r[a.i]); if (r && (did || D.wait === 0)) s.rule[`${p.s}.${a.i}`] = clock + Number(r[1]);
      s.last = { i: a.i, d: a.d, n: a.n, at: clock, to: a.to === u ? '' : a.to === c.me ? c.me.name : a.to.name ?? a.to.e?.name ?? '' };
      if (!['potion', 'mpotion', 'heal', 'healall', 'cure', 'ward', 'mana', 'rally'].includes(a.d)) ended = true;
    }
    if (told) { if (told.foe) tell(u.rec, { foe: told.foe.rec, leash: 45, reach: 45, ...seek(u, told.foe) }); else if (!ended) { const f = c.foes.reduce((/** @type {any} */ a, /** @type {any} */ b) => (a && u.d_(a) <= u.d_(b) ? a : b), null); tell(u.rec, { ...(f ? { foe: f.rec } : {}), go: () => told.spot, stop: 1, leash: 9, reach: 24 }); } return; }
    if (!s.kept) s.spot = null;
    if (!ended) { if (c.foes.length) manner(u, c); else untell(u.rec); }
    if (!got.acts.length) s.last = null;
  }

  return {
    /** Each frame of play. */
    frame(/** @type {number} */ dt) {
      if (!(dt > 0)) return;
      clock += dt;
      for (const [e, b] of boosts) if ((b.left -= dt) <= 0) { if (e.damageScale > 0) e.damageScale /= b.was; boosts.delete(e); }
      const units = o.units(); if (!units.length) return;
      if (!units.some((/** @type {any} */ u) => stateOf(u.men ? u.id : u.key).next <= clock)) return;
      const w = look(); if (!w) return;
      if (w.foes.length) { if (began < 0) began = clock; quiet = 0; } else if ((quiet += THINK) > 4) { began = -1; marked = null; before = null; events.length = 0; for (const s of st.values()) { s.b = null; s.hand = null; } }
      if (marked && !w.foes.some((/** @type {any} */ f) => f.id === marked)) marked = null;
      if ((seenAt -= dt) <= 0 || clock - lookedAt > 0.3) { lookedAt = clock; seenAt = 0.3; const lead = o.leader?.() ?? null, l = lead ? w.mates.find((/** @type {any} */ m) => m.unit.key === lead) ?? null : null; leader = l ? { u: l, gift: leadOf(l.unit.who) } : null; happen(w); gift(w); }
      const base = { ...w, lasted: began < 0 ? 0 : clock - began, ...(o.facts?.() ?? {}) };
      for (const u of w.mates) {
        const s = u.s; if (s.next > clock) continue;
        const step = u.unit.men ? THINK_MEN : THINK;
        s.mana = Math.min(1, s.mana + step * (w.foes.length ? 0.018 : 0.06)); u.mana = s.mana;
        const quick = leader?.gift === 'points' ? 1.34 : 1;
        s.ap = Math.min(AP.most, s.ap + step / AP.every * quick); s.pp = Math.min(PP.most, s.pp + step / PP.every * quick);
        s.next = clock + step * (0.85 + roll() * 0.3);
        try { think(u, base); } catch (e) { console.warn('[gambits]', first(u.unit), /** @type {any} */ (e)?.message ?? e); }
      }
      if (st.size > 200) { const live = new Set(units.map((/** @type {any} */ u) => (u.men ? u.id : u.key))); for (const k of st.keys()) if (!live.has(k)) st.delete(k); }
    },
    /** What each is doing now: the word, and which rule said it. */
    doing(/** @type {any} */ u) { const s = st.get(u.men ? u.id : u.key), l = s?.last; return !l || clock - l.at > 3 ? null : { i: l.hand ? -1 : l.i, hand: !!l.hand, text: `${l.d === 'go' ? t('dff.gb.going', 'Going there') : deedWord(l.d, l.n || null)}${l.to ? `: ${l.to}` : ''}` }; },
    /** Points now: { ap, pp }, whole ones. */
    pointsOf: (/** @type {any} */ u) => { const s = st.get(u.men ? u.id : u.key); return { ap: Math.floor(s?.ap ?? 2), pp: Math.floor(s?.pp ?? PP.most) }; },
    /** The passive last answered with, while it is fresh. */
    answer: (/** @type {any} */ u) => { const x = st.get(u.men ? u.id : u.key)?.passive; return x && clock - x.at < 4 ? x : null; },
    get valor() { return valor; }, set valor(n) { valor = Math.max(0, Math.min(VALOR_MOST, n)); }, shout, forecast,
    manaOf: (/** @type {any} */ u) => st.get(u.men ? u.id : u.key)?.mana ?? 1,
    waitOf: (/** @type {any} */ u, /** @type {string} */ d) => Math.max(0, (st.get(u.men ? u.id : u.key)?.wait[d] ?? 0) - clock),
    /** What became of each rule at the last reading, or null when they have not read lately. */
    trial(/** @type {any} */ u) { const s = st.get(u.men ? u.id : u.key); return s?.why && clock - s.whyAt < 5 ? s.why : null; },
    /** By hand: `add` after what they were told before. */
    order(/** @type {any} */ u, /** @type {any} */ what, add = false) { const k = u.men ? u.id : u.key, q = add ? queue.get(k) ?? [] : []; if (q.length < 6) q.push(what); queue.set(k, q); stateOf(k).next = 0; },
    release(/** @type {any} */ u) { const k = u.men ? u.id : u.key; queue.delete(k); stateOf(k).hand = null; untell(u.rec); },
    /** Which weapon, by hand. */
    hand(/** @type {any} */ u, /** @type {'melee'|'shoot'} */ how) { stateOf(u.men ? u.id : u.key).hand = how; arm(u.rec, how); },
    orders: (/** @type {any} */ u) => queue.get(u.men ? u.id : u.key) ?? [],
    mark(/** @type {any} */ f) { marked = marked === f ? null : f; }, get marked() { return marked; },
    calm(/** @type {any} */ u) { stateOf(u.men ? u.id : u.key).b = null; },
  };
}
export { cleanProfile };
