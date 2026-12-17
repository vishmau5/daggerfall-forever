// @ts-check
// dff-bunnyfall kit (BF-REN1): Bunnyfall 0.2.239's SHIELD GUARD AND TIMED PARRY (Killbow/bunnyfall src/combat/shieldGuard.js
// + balance/defence.js DEFENCE.SHIELD_GUARD, AGPL-3.0). Hold the Guard action with a shield in the left hand and the
// weapon drawn: the raised shield lets through only a share of a foe's melee blow or arrow (Buckler 55%, Round 45%,
// Kite 35%, Tower 25%). Holding it, and every blow it takes, costs fatigue, and each guarded blow costs guard poise
// (more for telegraphed and iron blows); at zero the guard breaks for 1.5 s. Raise it again after half a second down and
// for 0.2 s a blow (not an iron one - the red hatched attacks) is PARRIED: it does nothing, and the attacker's wind-up
// breaks and it is held for a second. Daggerfall Forever's own Block / timed parry (combat/activeBlock.js) is separate.
// Off with the Controls switch "Bunnyfall shield guard".
import { getPref } from '../../../systems/uiPrefs.js';
import { registerBlowTakenMod } from '../../../systems/blowTaken.js';
import { registerPlayerStruckListener } from '../../formulas.js';
import { registerPlayerBlowEvasion } from '../../../characters/playerEntity.js';
import { heldShield } from '../meleeRework.js';
import { foeOf, holdFoe, localPlayer, kitNow } from '../kits/kitCore.js';
import { breakWindup } from '../../../ai/tactics.js';
import { tacticsNow } from '../../../ai/tacticsClock.js';
import { playerDoor } from '../../../systems/playerDoor.js';
import { setCrosshairGuard } from './bfReticle.js';

export const SHIELD_GUARD = Object.freeze({
  keep: Object.freeze({ 109: 0.55, 110: 0.45, 111: 0.35, 112: 0.25 }),
  poise: 100, poisePerHealth: 400, ironPoise: 2, regenPerS: 30, regenDelayS: 1, brokenS: 1.5,
  blockFatigue: 24, holdFatiguePerS: 2,   // KIT109: held, 0.5 stamina points a second (2 x 64 x the 0.25 of kit 107); classic fatigue units (a swing costs 8); x64 in the game's own
  parryS: 0.2, rearmS: 0.5, holdS: 1,
});
const P = SHIELD_GUARD;
const FATIGUE_UNIT = 64;   // systems/statMods.js FATIGUE_MULTIPLIER
const PARRY_HANDOFF_S = 0.25, BLOW_FX_FRESH_S = 0.5, PARRY_SOUND = 428;   // scenes/hostCombat.js PARRY_1

// BF-AB1: with the Active Block rules on (the default) one block serves every guard (combat/activeBlock.js), so this guard
// stands down - the two never stack
export const shieldGuardOn = () => getPref('bfShieldGuard') !== false && getPref('bfActiveBlockRules') === false;
const fresh = () => ({ shownUntil: -Infinity, up: false, upAt: -Infinity, downAt: -Infinity, poise: P.poise, hitAt: -Infinity, brokenUntil: -Infinity, parryUntil: -Infinity, parried: /** @type {any} */ (null), parryOpen: false, owed: 0, parries: 0, breaks: 0 });
let G = fresh();
export const guardState = () => G;
export function resetGuard() { G = fresh(); }

/** The share of a blow the raised shield lets through, or null with no shield in hand. */
export function guardKeepOf(/** @type {any} */ entity) {
  const s = heldShield(entity);
  return s ? /** @type {Record<number, number>} */ (P.keep)[s.templateIndex] ?? null : null;
}

/** One frame of the guard (the weapon rig): `want` the Guard action held, `able` nothing else holds the hands. */
export function stepGuard(/** @type {any} */ entity, /** @type {{ want: boolean, able: boolean, dt: number, now?: number }} */ { want, able, dt, now = kitNow() }) {
  if (now >= G.hitAt + P.regenDelayS && now >= G.brokenUntil) G.poise = Math.min(P.poise, G.poise + P.regenPerS * Math.max(0, dt));
  const can = shieldGuardOn() && !!want && !!able && localPlayer(entity) && guardKeepOf(entity) != null && now >= G.brokenUntil
    && (entity.fatigue ?? 0) >= P.blockFatigue * FATIGUE_UNIT;
  if (can && !G.up) {
    G.up = true; G.upAt = now;
    G.parryUntil = now - G.downAt >= P.rearmS ? now + P.parryS : -Infinity;
  } else if (!can && G.up) lower(now);
  if (G.up && dt > 0) spendFatigue(entity, P.holdFatiguePerS * dt);
  G.parryOpen = G.up && now < G.parryUntil;
  if (G.up) G.shownUntil = now + PIP_FADE_S;
  setCrosshairGuard(false);   // BF-REN3: the guard shows on the game's stamina pips now, not as crosshair bars
  return G;
}
function lower(/** @type {number} */ now) { G.up = false; G.downAt = now; G.parryUntil = -Infinity; }
function spendFatigue(/** @type {any} */ entity, /** @type {number} */ n) {
  G.owed += n * FATIGUE_UNIT * 0.25;   // KIT105 (the user: block takes 50% less); KIT107: half again
  const whole = Math.floor(G.owed);
  if (whole > 0) { G.owed -= whole; entity.fatigue = Math.max(0, (entity.fatigue ?? 0) - whole); }
}

/** The blow-taken door: the shield's keep while the guard is up, for a foe's melee blow or arrow on the player. */
export function guardTaken(/** @type {any} */ attacker, /** @type {any} */ target, /** @type {any} */ _weapon, /** @type {any} */ info) {
  if (!G.up || !localPlayer(target) || !attacker || attacker.isPlayer || info?.kind === 'spell') return 1;
  return guardKeepOf(target) ?? 1;
}

/** The telegraph of the blow a foe is landing, when fresh: { iron, mult }. */
function landingOf(/** @type {any} */ foe) {
  const ai = foe?.ai, fx = ai?._blowFx;
  if (!fx || !(tacticsNow() - fx.at <= BLOW_FX_FRESH_S)) return { iron: false, mult: 1 };
  return { iron: !!fx.iron, mult: Number(ai._blowMult) > 0 ? ai._blowMult : 1 };
}

/** A foe's blow struck the player: a parry inside the window, else poise and fatigue (and maybe a broken guard). */
export function guardStruck(/** @type {any} */ attacker, /** @type {any} */ target, /** @type {number} */ damage, now = kitNow()) {
  if (!G.up || !localPlayer(target) || !attacker || attacker.isPlayer || !(damage > 0)) return null;
  const foe = foeOf(attacker);
  const land = landingOf(foe);
  if (now < G.parryUntil && !land.iron) {
    G.parryUntil = -Infinity; G.parried = { at: now }; G.parries++;
    if (foe) { try { breakWindup(foe.ai); } catch { /* the hold still takes */ } holdFoe(foe, P.holdS); }
    const door = playerDoor(), feet = door?.feet?.();
    if (feet) try { door?.sfx?.(PARRY_SOUND, feet); } catch { /* the word still says */ }
    door?.say?.('Parried!');
    G.flashUntil = now + 0.6; G.flash = 'parry'; G.shownUntil = now + PIP_FADE_S + 0.6;
    return 'parry';
  }
  const health = Math.max(1, Number(target.maxHealth) || 100);
  G.poise -= (damage * land.mult / health) * P.poisePerHealth * (land.iron ? P.ironPoise : 1);
  G.hitAt = now;
  spendFatigue(target, P.blockFatigue);
  if (G.poise > 0) return 'guard';
  G.poise = P.poise; G.brokenUntil = now + P.brokenS; G.breaks++;
  lower(now);
  setCrosshairGuard(false);
  playerDoor()?.say?.('Your guard is broken!');
  G.flashUntil = now + P.brokenS; G.flash = 'broken'; G.shownUntil = now + P.brokenS + PIP_FADE_S;
  return 'broken';
}

/** The player door's evasion: the blow just parried does no harm. */
export function parryEvades(/** @type {any} */ entity, now = kitNow()) {
  if (!localPlayer(entity) || !G.parried || !(now - G.parried.at <= PARRY_HANDOFF_S)) return false;
  G.parried = null;
  return true;
}

const register = (/** @type {() => void} */ f) => { try { f(); } catch { queueMicrotask(() => { try { f(); } catch (e) { console.warn('[bf-guard] a seam did not take', e); } }); } };
register(() => registerBlowTakenMod('bf-shield-guard', guardTaken));
register(() => registerPlayerStruckListener('bf-shield-guard', (attacker, target, damage) => { guardStruck(attacker, target, damage); }));
register(() => registerPlayerBlowEvasion('bf-shield-parry', (entity) => parryEvades(entity)));

/** BF-REN2: one Block button - with the guard switch on and a shield in the left hand, the Block key raises this guard
 *  (and Daggerfall Forever's own active block stays down, so the two never stack); else the Block key is the game's. */
export const bfBlockIsGuard = (/** @type {any} */ entity) => shieldGuardOn() && localPlayer(entity) && guardKeepOf(entity) != null;

// ---- BF-REN3: the guard on Daggerfall Forever's stamina pips (combat/activeBlock.js drawBlockHud) ----
const PIP_FADE_S = 0.85;   // activeBlock.js HUD_FADE_S
/** Pips by shield, as the game's own block profiles count them: Buckler 3, Round 4, Kite and Tower 5. */
const GUARD_PIPS = Object.freeze({ 109: 3, 110: 4, 111: 5, 112: 5 });
export const bfGuardUp = () => G.up;
/** What the pips show while the guard is up (and fading after): its poise as the fill, gold in a parry window or just
 *  after a parry, red while broken. Null when the guard is not in play. */
export function guardPips(/** @type {any} */ entity, now = kitNow()) {
  if (!shieldGuardOn() || !localPlayer(entity)) return null;
  if (!G.up && !(now < (G.shownUntil ?? -Infinity))) return null;
  const s = heldShield(entity);
  const pips = (s && /** @type {Record<number, number>} */ (GUARD_PIPS)[s.templateIndex]) || 4;
  const broken = now < G.brokenUntil;
  const flash = now < (G.flashUntil ?? -Infinity) ? G.flash : null;
  return {
    pips,
    fill: broken ? 0 : Math.max(0, Math.min(1, G.poise / P.poise)),
    alpha: G.up ? 1 : Math.max(0, Math.min(1, ((G.shownUntil ?? now) - now) / PIP_FADE_S)),
    parry: G.parryOpen || flash === 'parry',
    broken: broken || flash === 'broken',
  };
}
