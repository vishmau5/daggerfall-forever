// @ts-check
// MYSTIC-POWERS (Daggerfall Ultimate): eleven more Akaviri Arts, after Crimson Desert - blows of the open palm, a tether, light, earth, time
// and the air. Each waits on a recharge of its own, so one leads into the next: Ambush into Stab, Explosive Leap into Crow Wings. A boss takes
// the blow and stands its ground. What lasts (a pull, a stone in flight, a ward, the wings) is stepped here once a frame by the rig.
import { t } from '../systems/textManager.js';
import { SKILLS, skillValue, tallySkill } from '../systems/skills.js';
import { liveStat } from '../systems/statMods.js';
import { startBleed } from '../systems/blowEffects.js';
import { isSparProtected, isPlayerAllyFoe } from '../systems/living/sparSurrender.js';
import { vanishAround } from './bunnyfall/kits/vanish.js';
import { throwFoe, groundDir, fx } from './bunnyfall/kits/kitCore.js';
import { forceStaggerFoe } from '../ai/tactics.js';
import { staggerFoe } from './mysticForms.js';
import { postureOn, pressFoe } from './posture.js';
import { focusTime } from './combatFeel.js';

/** wait s, magicka, fatigue, the share of the touches' own damage; `self`: aimed at nobody. */
const RULES = Object.freeze({
  'force-palm': { wait: 8, mp: 6, fp: 5, share: 1.2 },
  'healing-palm': { wait: 40, mp: 18, fp: 0, share: 0, self: true },
  'axiom-force': { wait: 14, mp: 7, fp: 6, share: 1.5 },
  ambush: { wait: 14, mp: 7, fp: 8, share: 1.4 },
  'blinding-flash': { wait: 22, mp: 9, fp: 0, share: 0, self: true },
  'natures-snare': { wait: 24, mp: 10, fp: 0, share: 1, self: true },
  'natures-grasp': { wait: 14, mp: 8, fp: 10, share: 1.7 },
  focus: { wait: 45, mp: 0, fp: 8, share: 0, self: true },
  stab: { wait: 9, mp: 3, fp: 6, share: 1.3 },
  'explosive-leap': { wait: 12, mp: 8, fp: 6, share: 1, self: true },
  'crow-wings': { wait: 10, mp: 6, fp: 4, share: 0, self: true },
});
export const POWER = Object.freeze({
  palmR: 5, palmLifts: 3, liftUp: 9, liftAlong: 4.5, lookDown: -0.65,
  healR: 12, healAlly: 0.4, healSelf: 0.15,
  pullS: 1.9, reach: 2.3, pullSpeed: 6.35 * 3.95, slamR: 3.5,
  leapS: 0.55, leapStop: 1.5, killSpared: 0.35,
  flashR: 12, flashDot: 0.4, blindS: 4,
  wardS: 7, wardR: 2.4,
  stoneSpeed: 17, stoneR: 3.6,
  focusS: 5, focusScale: 0.35, focusMagicka: 0.15,
  stabReach: 3.4, bleed: 1.2, holdS: 2,
  blastR: 4.5, blastUp: 12, blastAlong: 3,
  wingS: 12, wingUp: 9, wingSpeed: 9.5,
});
const row = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ tag, /** @type {string} */ desc) => Object.freeze({
  id, form: true, power: true, bodyY: 0.55, offsetX: 0,
  get name() { return t(`mystic.power.${id}.name`, name); }, get tag() { return t(`mystic.power.${id}.tag`, tag); }, get desc() { return t(`mystic.power.${id}.desc`, desc); } });
export const MYSTIC_POWERS = Object.freeze([
  row('force-palm', 'Force Palm', 'BLAST · LIFT', 'A blast that breaks a guard and throws foes back. Look down, or use it in the air, and it lifts you: three times before you land.'),
  row('healing-palm', 'Healing Palm', 'HEAL', 'Heals your soldiers and companions near you, and you a little.'),
  row('axiom-force', 'Axiom Force', 'WINCH · SLAM', 'A tether that yanks a foe in and slams it down among the others.'),
  row('ambush', 'Ambush', 'LEAP · KILL', 'The tether pulls you to a foe. One that has not noticed you is slain.'),
  row('blinding-flash', 'Blinding Flash', 'BLIND', 'Light off your blade blinds everyone before you and leaves them open.'),
  row('natures-snare', 'Nature\u2019s Snare', 'WARD · RETURN', 'Turning energy stops arrows and spells for a while and sends them back.'),
  row('natures-grasp', 'Nature\u2019s Grasp', 'BOULDER', 'Tear a boulder out of the ground and hurl it.'),
  row('focus', 'Focus', 'SLOW TIME', 'The world slows round you, and some magicka returns.'),
  row('stab', 'Stab', 'BLEED · HOLD', 'Up close: a thrust that bleeds a foe and holds it on the blade.'),
  row('explosive-leap', 'Explosive Leap', 'BLAST · SKYWARD', 'A blast at your feet throws foes away and you into the sky.'),
  row('crow-wings', 'Crow Wings', 'GLIDE', 'Black wings carry you where you look, until you land or fold them by using this again.'),
]);
export const isMysticPower = (/** @type {string} */ id) => Object.hasOwn(RULES, id);
/** Whether it is aimed at nobody. Force Palm is, when it is to lift the player. */
export const powerIsSelf = (/** @type {string} */ id, /** @type {any} */ o = {}) => !!(/** @type {any} */ (RULES)[id]?.self) || (id === 'force-palm' && liftWanted(o));
export const liftWanted = (/** @type {any} */ { pitch = 0, motor = null } = {}) => pitch < POWER.lookDown || (!!motor && motor.grounded === false && !motor.swimming && !motor.levitating);

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const read = (/** @type {() => any} */ fn, /** @type {number} */ or) => { try { const v = fn(); return Number.isFinite(v) ? v : or; } catch { return or; } };

/** An art's numbers, in the touches' own shape: they grow with the player's level, Strength and Intelligence, as the touches do. */
export function powerProfile(/** @type {any} */ entity, /** @type {any} */ acupoint, /** @type {any} */ foe, /** @type {boolean} */ boss) {
  const rule = /** @type {any} */ (RULES)[acupoint.id], level = clamp(Number(entity?.level) || 1, 1, 60);
  const str = read(() => liveStat(entity, 'strength'), 50), int = read(() => liveStat(entity, 'intelligence'), 50);
  const myst = clamp(read(() => skillValue(entity, SKILLS.Mysticism), 0), 0, 200), h2h = clamp(read(() => skillValue(entity, SKILLS.HandToHand), 0), 0, 200);
  const base = (1 + level * 0.4) * (0.5 + (str + int) / 200);
  return { acupoint, boss, successChance: 100, durationRounds: 0, fatigueDrain: 0, cooldown: rule.wait, staggerS: 1.2, damage: rule.share ? Math.max(1, Math.round(base * rule.share)) : 0,
    magickaCost: rule.mp ? Math.max(2, Math.round(rule.mp * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015)))) : 0,
    fatigueCost: rule.fp ? Math.max(2, Math.round(rule.fp * (1 - Math.min(0.35, h2h * 0.0025 + str * 0.001)))) : 0 };
}

// ---- what lasts
const fresh = () => ({ pull: /** @type {any} */ (null), leap: /** @type {any} */ (null), stone: /** @type {any} */ (null), ward: 0, wardHit: 1, wings: 0, opened: false, glider: false, lifts: 0 });
let S = fresh();
export function resetPowers() { S = fresh(); }
export const wingsUp = () => S.wings > 0 && S.opened;
/** Crow Wings called up, open or about to: using them again folds them, whatever their recharge. The glider is not them. */
export const wingsLive = () => S.wings > 0 && !S.glider;
/** THE GLIDER (systems/tools/toolBelt.js): Crow Wings' own glide, on brass and cloth and for as long as the fall lasts. Opened in the air alone. */
export function glide(/** @type {any} */ motor) {
  if (S.glider) { foldGlider(); return false; }
  if (!motor || motor.grounded !== false || motor.swimming || motor.riding || motor.climb?.isClimbing) return null;
  S.wings = Infinity; S.glider = true; S.opened = !(motor.velY > 0.5);
  if (S.opened) motor.techFlight = false;
  return true;
}
export const gliding = () => S.glider;
export function foldGlider() { if (!S.glider) return; S.glider = false; S.wings = 0; S.opened = false; }
export const wardUp = () => S.ward > 0;
/** What the screen draws of them (ui/mysticArtsUi.js). */
export const powersShown = () => (S.stone || S.ward > 0 || S.wings > 0 ? { stone: S.stone ? { at: S.stone.at, r: S.stone.r } : null, ward: S.ward, wings: wingsUp() && !S.glider, glider: wingsUp() && S.glider } : null);

const flat = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const arr = (/** @type {any} */ p) => [p[0], p[1], p[2]];
const alive = (/** @type {any} */ f) => !!f?.ai?.feet && !f.dead && (f.entity?.health ?? 0) > 0;
const press = (/** @type {any} */ f, /** @type {number} */ n) => { if (!f.puppet && postureOn()) pressFoe(f.ai, f.entity, n, (ai, e, s) => forceStaggerFoe(ai, e, s, { source: 'parry' })); };
const anger = (/** @type {any} */ f, /** @type {any} */ entity, /** @type {any} */ feet) => { if (!isSparProtected(f)) f.ai?.makeEnemyHostileToAttacker?.(entity, feet); };

/**
 * An art done; its price is paid (mysticArts.js executeMeridianTouch). `foes` who it may touch, `everyone` the pool with the player's allies,
 * `boss(foe)`, `door` (hurtFoe), `motor` the player's body, `yaw`, `pitch` the look, `unaware(foe)`.
 * @param {any} o
 */
export function executePower({ entity, target, profile, foes = [], everyone = [], boss = () => false, door = null, playerFeet = null, motor = null, yaw = 0, pitch = 0, unaware = () => false }) {
  const id = profile.acupoint.id, foe = target?.foe ?? null, me = playerFeet ?? door?.feet?.() ?? null, dmg = profile.damage;
  const ahead = [Math.sin(yaw), 0, Math.cos(yaw)];
  const hurt = (/** @type {any} */ f, /** @type {number} */ n) => { if (!(n > 0)) return; if (door?.hurtFoe) door.hurtFoe(f, Math.round(n)); else f.entity.health = Math.max(0, f.entity.health - Math.round(n)); };
  const push = (/** @type {any} */ f, /** @type {number[]} */ from, /** @type {number} */ speed, /** @type {number} */ s) => { if (f.puppet || boss(f)) return; throwFoe(f, groundDir(from, f.ai.feet), speed); staggerFoe(f, s); };
  const done = (/** @type {string} */ message, /** @type {any} */ more = {}) => ({ ok: true, outcome: id, damage: dmg, cooldown: profile.cooldown, message, ...more });
  const no = (/** @type {string} */ message) => ({ ok: false, refund: true, message });
  for (const s of [SKILLS.Mysticism, SKILLS.HandToHand]) try { tallySkill(entity, s, 1); } catch { /* a bare entity */ }

  if (id === 'force-palm' && (!foe || liftWanted({ pitch, motor }))) {
    if (S.lifts >= POWER.palmLifts || !motor?.techniqueLaunch?.(ahead, POWER.liftAlong, POWER.liftUp)) return no(t('mystic.msg.noLift', 'You cannot push off from here.'));
    S.lifts++;
    if (me) fx('shock', arr(me), { r: 1.6 });
    return done(S.lifts === 1 ? t('mystic.msg.lift', 'Force Palm lifts you!') : '', { damage: 0, cooldown: S.lifts < POWER.palmLifts ? 0.35 : profile.cooldown });
  }
  if (id === 'force-palm') {
    const at = arr(foe.ai.feet), hit = foes.filter((/** @type {any} */ f) => f === foe || flat(f.ai.feet, at) <= POWER.palmR * 0.5);
    for (const f of hit) { anger(f, entity, me); if (me) push(f, me, POWER.pullSpeed, profile.staggerS); press(f, f === foe ? 0.55 : 0.3); hurt(f, f === foe ? dmg : dmg * 0.5); }
    fx('shock', at, { r: POWER.palmR * 0.5 });
    return done(t('mystic.msg.palm', 'Force Palm strikes {target}!', { target: target.name }));
  }
  if (id === 'healing-palm') {
    let n = 0;
    for (const f of everyone) if (alive(f) && !f.puppet && isPlayerAllyFoe(f) && me && flat(f.ai.feet, me) <= POWER.healR) { const most = f.entity.maxHealth || 0; if (f.entity.health < most) { f.entity.health = Math.min(most, Math.round(f.entity.health + most * POWER.healAlly)); fx('flare', arr(f.ai.feet), { r: 1 }); n++; } }
    entity.health = Math.min(entity.maxHealth ?? entity.health, Math.round((entity.health ?? 0) + (entity.maxHealth ?? 0) * POWER.healSelf));
    if (me) fx('flare', arr(me), { r: 1.4 });
    return done(n ? t('mystic.msg.healed', 'Healing Palm: {n} beside you are mended, and so are you.', { n }) : t('mystic.msg.healedSelf', 'Healing Palm mends you.'), { damage: 0, healed: n });
  }
  if (id === 'axiom-force') {
    anger(foe, entity, me);
    if (foe.puppet || boss(foe)) { hurt(foe, dmg); press(foe, 0.4); if (!foe.puppet) staggerFoe(foe, 0.5); return done(t('mystic.msg.axiomHeld', 'The tether holds, but {target} will not be moved.', { target: target.name })); }
    staggerFoe(foe, POWER.pullS + 0.6);
    S.pull = { foe, damage: dmg, left: POWER.pullS };
    return done(t('mystic.msg.axiom', 'Axiom Force drags {target} in!', { target: target.name }), { damage: 0 });
  }
  if (id === 'ambush') {
    const d = me ? flat(foe.ai.feet, me) : 0, quiet = unaware(foe), go = Math.max(0, d - POWER.leapStop), rise = (foe.ai.feet[1] - (me?.[1] ?? foe.ai.feet[1])) / POWER.leapS;
    if (go > 0.5 && !motor?.techniqueLaunch?.(groundDir(/** @type {number[]} */ (me), foe.ai.feet), go / POWER.leapS, 0.5 * 20 * POWER.leapS + clamp(rise, -8, 12))) return no(t('mystic.msg.noLeap', 'You cannot leap from here.'));
    S.leap = { foe, damage: dmg, left: go > 0.5 ? POWER.leapS : 0.05, quiet, entity };
    return done('', { damage: 0 });
  }
  if (id === 'blinding-flash') {
    let n = 0;
    for (const f of foes) {
      if (!me || flat(f.ai.feet, me) > POWER.flashR) continue;
      const g = groundDir(me, f.ai.feet);
      if (g[0] * ahead[0] + g[2] * ahead[2] < POWER.flashDot && flat(f.ai.feet, me) > 1.5) continue;
      if (f.puppet) continue;
      press(f, 0.4); staggerFoe(f, boss(f) ? 0.4 : 1.1);
      if (!boss(f)) vanishAround([{ ai: f.ai }], arr(f.ai.feet), 1, POWER.blindS);
      n++;
    }
    if (me) fx('flare', [me[0] + ahead[0] * 1.5, me[1] + 1.4, me[2] + ahead[2] * 1.5], { r: 3 });
    return done(n ? t('mystic.msg.flash', 'Blinding Flash: {n} cannot see you!', { n }) : t('mystic.msg.flashNone', 'The light finds nobody.'), { damage: 0, blinded: n });
  }
  if (id === 'natures-snare') {
    S.ward = POWER.wardS; S.wardHit = Math.max(1, dmg);
    if (me) fx('shock', arr(me), { r: POWER.wardR });
    return done(t('mystic.msg.snare', 'Energy turns about you: arrows and spells will not reach you.'), { damage: 0 });
  }
  if (id === 'natures-grasp') {
    const to = arr(foe.ai.feet), from = me ? [me[0] + ahead[0] * 1.2, me[1] + 2.4, me[2] + ahead[2] * 1.2] : [to[0], to[1] + 4, to[2]], s = clamp(Math.hypot(to[0] - from[0], to[2] - from[2]) / POWER.stoneSpeed, 0.25, 1.2);
    S.stone = { foe, damage: dmg, from, to, at: [...from], s, left: s, r: 0.55, entity };
    if (me) fx('ground-crack', arr(me), { r: 1.5 });
    return done(t('mystic.msg.stone', 'You tear a boulder from the ground!'), { damage: 0 });
  }
  if (id === 'focus') {
    const most = Number(entity.maxMagicka ?? entity.maxSpellPoints) || 0, key = Number.isFinite(entity.magicka) ? 'magicka' : 'spellPoints';
    if (most > 0 && Number.isFinite(entity[key])) entity[key] = Math.min(most, Math.round(entity[key] + most * POWER.focusMagicka));
    const slowed = focusTime(POWER.focusS, POWER.focusScale);
    return done(slowed ? t('mystic.msg.focus', 'Focus: the world slows.') : t('mystic.msg.focusCalm', 'Focus steadies you.'), { damage: 0, slowed });
  }
  if (id === 'stab') {
    if (me && flat(foe.ai.feet, me) > POWER.stabReach) return no(t('mystic.msg.tooFar', 'Too far: get closer, or use Ambush.'));
    anger(foe, entity, me);
    press(foe, 0.3);
    if (!foe.puppet) { startBleed(foe.entity, dmg * POWER.bleed, foe); staggerFoe(foe, boss(foe) ? 0.5 : POWER.holdS); }
    fx('blood-fountain', arr(foe.ai.feet), {});
    hurt(foe, dmg);
    return done(t('mystic.msg.stab', 'You run {target} through: it bleeds.', { target: target.name }));
  }
  if (id === 'explosive-leap') {
    if (!motor?.techniqueLaunch?.([-ahead[0], 0, -ahead[2]], POWER.blastAlong, POWER.blastUp)) return no(t('mystic.msg.noLeap', 'You cannot leap from here.'));
    let n = 0;
    if (me) { for (const f of foes) if (flat(f.ai.feet, me) <= POWER.blastR) { anger(f, entity, me); push(f, me, POWER.pullSpeed * 0.9, 1.1); press(f, 0.3); hurt(f, dmg); n++; } fx('ground-crack', arr(me), { r: POWER.blastR }); fx('shock', arr(me), { r: POWER.blastR }); }
    return done(n ? t('mystic.msg.blast', 'The blast throws {n} back!', { n }) : '', { struck: n });
  }
  // Crow Wings
  if (S.wings > 0 && !S.glider) { S.wings = 0; S.opened = false; return done(t('mystic.msg.wingsFold', 'You fold the wings.'), { damage: 0, cooldown: 1, refundAll: true }); }
  if (motor?.grounded !== false && !motor?.techniqueLaunch?.(ahead, POWER.liftAlong, POWER.wingUp)) return no(t('mystic.msg.noLeap', 'You cannot leap from here.'));
  S.wings = POWER.wingS; S.opened = false; S.glider = false;
  return done(t('mystic.msg.wings', 'Crow Wings open.'), { damage: 0 });
}

/**
 * Once a frame while the game runs. `me` the player's feet, `motor` their body, `yaw` the look, `foes` who may be struck; `struck(foe, damage, id)`
 * says a blow that lands later. @param {any} o
 */
export function stepPowers(/** @type {number} */ dt, { me = null, motor = null, yaw = 0, foes = [], boss = () => false, hurt = () => {}, struck = null }) {
  if (!(dt > 0)) return;
  if (motor?.grounded !== false && S.lifts) S.lifts = 0;
  if (S.ward > 0) S.ward = Math.max(0, S.ward - dt);
  const land = (/** @type {any} */ f, /** @type {number} */ n, /** @type {string} */ id) => { const d = Math.max(1, Math.round(n)); hurt(f, d); struck?.(f, d, id); };
  if (S.pull) {
    const p = S.pull, f = p.foe;
    p.left -= dt;
    if (!me || !alive(f)) S.pull = null;
    else if (p.left > 0 && flat(f.ai.feet, me) > POWER.reach) throwFoe(f, groundDir(f.ai.feet, me), POWER.pullSpeed);
    else {   // down among the others
      S.pull = null;
      f.ai.knockbackSpeed = 0;
      staggerFoe(f, 1.8); press(f, 0.6);
      const at = arr(f.ai.feet);
      fx('ground-crack', at, { r: POWER.slamR });
      for (const o of foes) if (o !== f && alive(o) && flat(o.ai.feet, at) <= POWER.slamR) { if (!o.puppet && !boss(o)) { throwFoe(o, groundDir(at, o.ai.feet), POWER.pullSpeed * 0.5); staggerFoe(o, 0.8); } land(o, p.damage * 0.5, 'axiom-force'); }
      land(f, p.damage, 'axiom-force');
    }
  }
  if (S.leap) {
    const l = S.leap, f = l.foe;
    l.left -= dt;
    if (!alive(f)) S.leap = null;
    else if (l.left <= 0) {
      S.leap = null;
      if (me && flat(f.ai.feet, me) <= POWER.leapStop + 2.2) {
        const great = f.puppet || boss(f), dies = l.quiet && !great;
        anger(f, l.entity, me);
        if (!f.puppet) staggerFoe(f, great ? 0.5 : 1.3);
        press(f, 0.4);
        fx('blood-fountain', arr(f.ai.feet), {});
        land(f, dies ? f.entity.health + 1 : l.quiet ? Math.max(l.damage * 2, f.puppet ? 0 : f.entity.maxHealth * 0.1) : l.damage, 'ambush');
      }
    }
  }
  if (S.stone) {
    const s = S.stone;
    s.left -= dt;
    if (alive(s.foe)) s.to = arr(s.foe.ai.feet);
    const k = clamp(1 - s.left / s.s, 0, 1);
    s.at = [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k + Math.sin(k * Math.PI) * 1.6, s.from[2] + (s.to[2] - s.from[2]) * k];
    if (s.left <= 0) {
      S.stone = null;
      fx('ground-crack', s.to, { r: POWER.stoneR }); fx('shock', s.to, { r: POWER.stoneR });
      for (const f of foes) if (alive(f) && flat(f.ai.feet, s.to) <= POWER.stoneR) { anger(f, s.entity, me); if (!f.puppet && !boss(f)) { throwFoe(f, groundDir(s.from, f.ai.feet), POWER.pullSpeed * 0.6); staggerFoe(f, 1.4); } press(f, 0.45); land(f, f === s.foe ? s.damage : s.damage * 0.6, 'natures-grasp'); }
    }
  }
  if (S.wings > 0) {
    S.wings -= dt;
    if (!motor || motor.swimming || motor.riding || motor.climb?.isClimbing) { S.wings = 0; S.opened = false; } else if (!S.opened) {
      if (motor.grounded === false && !(motor.velY > 0.5)) { S.opened = true; motor.techFlight = false; } else if (motor.grounded !== false && (S.glider || S.wings < POWER.wingS - 0.6)) S.wings = 0;   // it never left the ground or landed before cresting
    } else if (motor.grounded !== false) { S.wings = 0; S.opened = false; }
    if (S.opened) { motor._airVelX = Math.sin(yaw) * POWER.wingSpeed; motor._airVelZ = Math.cos(yaw) * POWER.wingSpeed; }
    if (S.wings <= 0) { S.wings = 0; S.opened = false; }
    if (S.wings === 0) S.glider = false;
  }
}

/** RECALL (systems/dwemer/dwemerDesk.js): shots turn back on who sent them for `s` seconds, `hit` the least each does. */
export function turnShots(/** @type {number} */ s, hit = 1) { S.ward = Math.max(S.ward, s); S.wardHit = Math.max(1, hit); }

/** A shot at the player while the ward turns: taken, and thrown back at who sent it (`foe`, or whoever stands at `from`). Whether it was. */
export function wardTakes(/** @type {{ foe?: any, from?: any, damage?: number, door?: any }} */ { foe = null, from = null, damage = 0, door = null }) {
  if (!(S.ward > 0)) return false;
  const f = foe ?? (from ? (door?.foes?.() ?? []).find((/** @type {any} */ x) => x?.ai?.feet === from) : null);
  if (alive(f)) { fx('daze-stars', arr(f.ai.feet), {}); door?.hurtFoe?.(f, Math.max(1, Math.round(damage > 0 ? damage : S.wardHit))); }
  return true;
}
