// @ts-check
// ALCHEMY ARMS (Daggerfall Ultimate), THE BURST: what a thrown flask or bomb does where it breaks, and what it leaves on the ground.
// systems/alchemy/alchemyArms.js holds the rules; the flight, the foes in reach and their sinks are scenes/thrownItemsHost.js's.
//   fire    sets alight, and its pool burns      frost   holds them a while, its pool goes on biting, and it puts fire out
//   sparks  leaps to two more, takes magicka     gas     hangs where it broke - and fire in it goes up
//   blast   throws them back
import { ELEMENTS, BLAST_SHARE, SELF_SHARE, falloff } from '../systems/alchemy/alchemyArms.js';
import { alchemyEffectById, buildAlchemyEffectEntry } from '../systems/alchemy/alchemyEffects.js';
import { perkAlchemy } from '../systems/perks/perkRegistry.js';
import { computeThrownImpactDamage } from '../combat/thrownItems.js';
import { bossLike, holdFoe } from '../combat/bunnyfall/kits/kitCore.js';
import { isTargetImmuneToAlchemyPoison } from '../systems/alchemy/weaponPoison.js';
import { betterAmbience } from '../systems/betterAmbience.js';
import { applySpell } from '../systems/effects.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { hurtPlayer } from '../characters/playerEntity.js';
import { showFollowUp } from '../ui/hitNumbers.js';
import { SOUND } from '../systems/soundClips.js';
import { t } from '../systems/textManager.js';

/** The most that lie on the ground at once; the oldest goes first. */
export const MOST_POOLS = 8;
const LEAP_M = 5, LEAPS = 2, FLASH_S = 0.4;
const SOUNDS = /** @type {Record<string, number>} */ ({ fire: SOUND.SpellImpactFire, frost: SOUND.SpellImpactMagic, shock: SOUND.SpellImpactMagic, poison: SOUND.SpellImpactPoison, force: SOUND.SpellImpactMagic });
const WORD = (/** @type {string} */ el) => /** @type {any} */ ({ fire: t('alch.arms.tFire', 'FIRE'), frost: t('alch.arms.tFrost', 'FROST'), shock: t('alch.arms.tShock', 'SPARKS'), poison: t('alch.arms.tPoison', 'GAS'), force: t('alch.arms.tForce', 'BLAST') })[el];
const hurtSpell = (/** @type {string} */ name, /** @type {number} */ n, /** @type {number} */ element) => ({ name, rangeType: 1, element, effects: [{ type: 4, subType: 0, durationBase: 1, durationMod: 0, durationPerLevel: 1, chanceBase: 100, chanceMod: 0, chancePerLevel: 1,
  magnitudeBaseLow: n, magnitudeBaseHigh: n, magnitudeLevelBase: 0, magnitudeLevelHigh: 0, magnitudePerLevel: 1 }] });

/**
 * @param {{ entity: any, audio: any, fx: () => any, collider: () => any, camera: () => any, rolls: () => number, say: (s: string) => void,
 *   inReach: (point: number[], r: number, foe: any, allies: boolean, col: any) => any[], sinksOf: (foe: any, el: number) => any, provoke: (foe: any) => void,
 *   igniteFoe: ((f: any) => void)|null, hurtMe?: (n: number) => void, shake?: (k: number) => void }} o
 */
export function createAlchemyBursts({ entity, audio, fx, collider, camera, rolls, say, inReach, sinksOf, provoke, igniteFoe, hurtMe = (n) => hurtPlayer(entity, n), shake = (k) => betterAmbience.weaponKick(k) }) {
  /** @type {{ at: number[], el: string, r: number, each: number, left: number, next: number, flash: number, effects: any[] }[]} */
  let pools = [];
  const flash = (/** @type {string} */ el, /** @type {number[]} */ at, /** @type {number} */ scale) => { try { fx()?.showImpactFlash?.(ELEMENTS[el].archive, at, scale); } catch { /* no picture of it here */ } };
  const middle = (/** @type {any} */ foe, /** @type {number[]} */ at) => { const f = foe.ai?.feet; return f ? [f[0], f[1] + 1, f[2]] : at; };
  const gone = (/** @type {any} */ foe) => !foe?.entity || foe.dead || !(foe.entity.health > 0);

  /** `n` of an element on one foe, by the game's own saving throw and its resistances; what was taken. */
  function bite(/** @type {any} */ foe, /** @type {number} */ n, /** @type {string} */ el, /** @type {any[]} */ effects = []) {
    const target = foe.entity, x = ELEMENTS[el];
    if (el === 'poison' && isTargetImmuneToAlchemyPoison(target)) return 0;
    const before = target.health, spell = hurtSpell(WORD(el), Math.max(1, Math.round(n)), x.el);
    for (const e of effects) { const def = alchemyEffectById(e.id); if (def && !(def.id === 'paralyze' && bossLike(target))) spell.effects.push(/** @type {any} */ (buildAlchemyEffectEntry(def, e.mag, e.dur, e.chance))); }
    applySpell(/** @type {any} */ (spell), entity?.level ?? 1, target, sinksOf(foe, x.el), rolls, { entity });
    try { computeEntityMods(target); } catch { /* a foe with no mods of its own */ }
    return Math.max(0, before - target.health);
  }
  /** Thrown back from the middle of it, as far as the walls let. */
  function push(/** @type {any} */ foe, /** @type {number[]} */ at, /** @type {number} */ m) {
    const f = foe.ai?.feet;
    if (!f || gone(foe) || bossLike(foe.entity)) return;
    const dx = f[0] - at[0], dz = f[2] - at[2], l = Math.hypot(dx, dz);
    if (l < 1e-3) return;
    const u = [dx / l, 0, dz / l], wall = collider()?.raycast?.([f[0], f[1] + 0.5, f[2]], u, m + 0.35), go = Math.min(m, Number.isFinite(wall) ? Math.max(0, wall - 0.35) : m);
    if (go > 0.05) { f[0] += u[0] * go; f[2] += u[2] * go; }
  }
  function lay(/** @type {any} */ p) {
    pools.push({ next: 1, flash: 0, effects: [], ...p });
    if (pools.length > MOST_POOLS) pools.shift();
  }
  /** Gas that fire reaches goes up: all that was left of it at once. */
  function light(/** @type {number[]} */ at, /** @type {number} */ r) {
    const lit = pools.filter((p) => p.el === 'poison' && Math.hypot(p.at[0] - at[0], p.at[1] - at[1], p.at[2] - at[2]) < p.r + r);
    if (!lit.length) return 0;
    pools = pools.filter((p) => !lit.includes(p));
    for (const p of lit) burst({ form: 'bomb', el: 'fire', dmg: Math.round(p.each * p.left * 1.5 + p.each * 2), r: p.r + 1, pool: 0, effects: [] }, p.at);
    return lit.length;
  }

  /** It breaks at `at`: `a` the item's own `alch`. Answers how many it caught. */
  function burst(/** @type {any} */ a, /** @type {number[]} */ at, /** @type {any} */ direct = null) {
    const bomb = a.form === 'bomb', col = collider(), el = ELEMENTS[a.el] ? a.el : 'force', fire = el === 'fire';
    audio?.play3d?.(SOUNDS[el], at, 1, { maxDistance: bomb ? 60 : 30, pitch: bomb ? 0.7 : 1.1 });
    if (bomb) audio?.play3d?.(SOUND.PlayerDoorBash, at, 1, { maxDistance: 70, pitch: 0.55 });
    flash(el, [at[0], at[1] + 0.3, at[2]], bomb ? 3.2 : 1.8);
    if (bomb) for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + 0.6, d = a.r * 0.45; flash(fire || el === 'force' ? 'fire' : el, [at[0] + Math.cos(w) * d, at[1] + 0.5, at[2] + Math.sin(w) * d], 1.8); }
    const feet = camera()?.feet ?? null, away = feet ? Math.hypot(feet[0] - at[0], feet[1] + 0.9 - at[1], feet[2] - at[2]) : Infinity;
    if (away < 25) { try { shake((bomb ? 6 : 2) * (1 - away / 25)); } catch { /* no shaker */ } }
    const hit = new Set();
    for (const foe of inReach(at, a.r, direct, false, col)) {
      if (gone(foe)) continue;
      hit.add(foe); provoke(foe);
      const f = foe.ai?.feet, k = foe === direct || !f ? 1 : falloff(Math.hypot(f[0] - at[0], f[2] - at[2]), a.r) || 0.4, n = a.dmg * k, start = foe.entity.health;
      if (bomb) sinksOf(foe, 4).hurt(computeThrownImpactDamage(Math.round(n * BLAST_SHARE), foe.entity));
      if (!gone(foe)) bite(foe, bomb ? n * (1 - BLAST_SHARE) : n, el, a.effects ?? []);
      const took = Math.round(Math.max(0, start - foe.entity.health));
      if (took > 0) showFollowUp(took, WORD(el), foe.entity);
      if (gone(foe)) continue;
      if (fire && igniteFoe) { try { igniteFoe(foe); } catch { /* it will not burn */ } }
      if (bomb) push(foe, at, (el === 'force' ? 3.2 : 1.8) * k);
      if (!bossLike(foe.entity)) holdFoe(foe, el === 'frost' ? 1.8 * k : bomb ? 1.1 * k : 0.3);
      if (el === 'shock') {
        sinksOf(foe, 3).drainMagicka(Math.round(n * 0.5));
        // the sparks leap on, to those the burst itself did not reach
        for (const next of inReach(middle(foe, at), LEAP_M, null, false, col).filter((x) => !hit.has(x) && !gone(x)).slice(0, LEAPS)) {
          hit.add(next); provoke(next); flash('shock', middle(next, at), 1);
          const s = next.entity.health; bite(next, n * 0.5, 'shock'); const d = Math.round(Math.max(0, s - next.entity.health)); if (d > 0) showFollowUp(d, WORD('shock'), next.entity);
        }
      }
    }
    const mine = falloff(away, a.r);
    if (mine > 0) { const n = Math.round(a.dmg * mine * SELF_SHARE * (1 - perkAlchemy(entity, 'unhurt') / 100)); if (n > 0) hurtMe(n); }
    if (el === 'frost') pools = pools.filter((p) => p.el !== 'fire' || Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) > p.r + a.r);
    if (fire) light(at, a.r);
    if (a.pool > 0) lay({ at: [...at], el, r: Math.min(a.r, 3.5), each: Math.max(1, a.dmg * (bomb ? 0.12 : 0.2)), left: a.pool, effects: [] });
    return hit.size;
  }
  /** From the throwing host, in place of a plain bottle's splash. */
  function breakItem(/** @type {any} */ item, /** @type {number[]} */ at, /** @type {any} */ direct, /** @type {string} */ name) {
    const n = burst(item.alch, at, direct);
    if (n > 1) say(t('alch.arms.caught', '{item}: {n} caught in it.', { item: name, n }));
  }
  function tick(/** @type {number} */ dt) {
    if (!pools.length) return;
    for (const p of [...pools]) {
      if (!pools.includes(p)) continue;
      p.flash -= dt;
      if (p.flash <= 0) { p.flash = FLASH_S; const w = rolls() * Math.PI * 2, d = Math.sqrt(rolls()) * p.r * 0.8; flash(p.el, [p.at[0] + Math.cos(w) * d, p.at[1] + 0.25, p.at[2] + Math.sin(w) * d], 0.8); }
      p.next -= dt;
      if (p.next > 0) continue;
      p.next += 1; p.left -= 1;
      if (p.el === 'fire' && light(p.at, p.r * 0.5)) { /* the gas beside it went up */ }
      for (const foe of inReach(p.at, p.r, null, false, collider())) {
        if (gone(foe)) continue;
        provoke(foe);
        const s = foe.entity.health; bite(foe, p.each, p.el);
        const d = Math.round(Math.max(0, s - foe.entity.health)); if (d > 0) showFollowUp(d, WORD(p.el), foe.entity);
      }
    }
    pools = pools.filter((p) => p.left > 0);
  }
  return { burst, breakItem, tick, offsetAll(/** @type {number[]} */ o) { for (const p of pools) p.at = [p.at[0] + o[0], p.at[1] + o[1], p.at[2] + o[2]]; }, clear() { pools = []; }, get pools() { return pools; } };
}
