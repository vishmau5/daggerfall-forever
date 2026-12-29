// @ts-check
// AIR COMBAT (Daggerfall Ultimate), after Tears of the Kingdom's high-level fights: a perfect dodge opens a FLURRY RUSH, a bow held in the air
// slows the world (BULLET TIME), a raised shield is jumped off (SHIELD JUMP) and a blow met on it in the air throws the player up again
// (SHIELD BOUNCE). An arrow with an eye or a feather loosed in the air circles its mark first (systems/dwemer/dwemerFuse.js).
// The player's own world alone; with friends in the room the world keeps its pace, and only the player's own hands and fall change.
import { getPref } from '../systems/uiPrefs.js';
import { ownWorld } from '../systems/online/ownWorld.js';
import { t } from '../systems/textManager.js';
import { focusTime, focusNow } from './combatFeel.js';
import { showWord } from '../ui/hitNumbers.js';
import { foldGlider } from './mysticPowers.js';

export const AIR = Object.freeze({
  flurryS: 2.6, flurryScale: 0.3, flurryHands: 1.6, flurryCoop: 1.45, dashM: 7.5, nearM: 2, dash: 15,
  bulletScale: 0.28, bulletS: 6, bulletHigh: 1.2, bulletFall: -1.1, bulletTire: 150,
  jump: 9.6, bounce: 8.6, ahead: 3.5,
});
const fresh = () => ({ flurry: 0, foe: /** @type {any} */ (null), dashed: false, air: 0, bullet: false, wasDown: true, met: false, blocking: false, up: false });
let S = fresh();
export const airOn = () => getPref('airCombat') !== false && ownWorld();
export const resetAir = () => { S = fresh(); };
export const flurryLeft = () => S.flurry;
export const inBulletTime = () => S.bullet;
/** In the air, not merely off a step: what the arrows ask. */
export const airborne = () => S.up;

/** A perfect dodge of `foe`'s blow (scenes/hostCombat.js tellCues). */
export function perfectDodge(/** @type {any} */ foe) {
  if (!foe?.ai?.feet || !airOn()) return false;
  S.flurry = AIR.flurryS; S.foe = foe; S.dashed = false;
  focusTime(AIR.flurryS, AIR.flurryScale);
  return true;
}
/** A blow or a shot met on the guard (activeBlock.js). */
export const guardMet = () => { S.met = true; };
/** How fast the player's own hands go, over the slowed world. */
export function handsRate() {
  const f = focusNow();
  if (S.flurry > 0) return f < 1 ? AIR.flurryHands / f : AIR.flurryCoop;
  return S.bullet && f < 1 ? 1 / f : 1;
}

/** Once a frame, `dt` the real time. `bow` the bow held drawn, `striking` a melee swing begun, `shield` a shield on the arm, `coreShield` one that has its own leap,
 *  `high` how far the ground is under the feet (m). @param {any} o */
export function stepAir({ dt = 0, motor = null, yaw = 0, bow = false, striking = false, blocking = false, shield = false, coreShield = false, high = 0, tire = null, tired = false } = {}) {
  if (!motor || !airOn() || !(dt > 0)) { if (S.flurry || S.bullet) S = fresh(); S.met = false; return; }
  const down = motor.grounded !== false, ahead = [Math.sin(yaw), 0, Math.cos(yaw)], free = !motor.swimming && !motor.riding && !motor.climb?.isClimbing;
  S.up = !down && free && high > AIR.bulletHigh;
  // FLURRY RUSH: the first blow closes on the foe
  if (S.flurry > 0) {
    if (S.flurry === AIR.flurryS) showWord(t('combat.flurry', 'Flurry Rush'), 'perfect');
    S.flurry = Math.max(0, S.flurry - dt);
    const f = S.foe, p = f?.ai?.feet;
    if (!p || f.dead) { S.flurry = Math.min(S.flurry, 0.3); S.foe = null; } else if (striking || S.dashed) {
      const dx = p[0] - motor.pos[0], dz = p[2] - motor.pos[2], d = Math.hypot(dx, dz);
      if (!S.dashed && d <= AIR.dashM) S.dashed = true;
      if (S.dashed && d > AIR.nearM && d <= AIR.dashM + 1 && down && Number.isFinite(motor._pushX)) { motor._pushX = (dx / d) * AIR.dash; motor._pushZ = (dz / d) * AIR.dash; }
      else if (S.dashed && d <= AIR.nearM && striking && Number.isFinite(motor._pushX)) { motor._pushX = 0; motor._pushZ = 0; }
    }
  }
  // SHIELD JUMP: the ground left with the shield up
  if (S.wasDown && !down && blocking && S.blocking && shield && !coreShield && motor.velY > 1 && free) { if (motor.techniqueLaunch?.(ahead, AIR.ahead, AIR.jump)) { S.air = 0; showWord(t('combat.shieldJump', 'Shield Jump'), 'perfect'); } }
  // SHIELD BOUNCE: a blow met up there
  else if (S.met && S.up && shield && free && motor.techniqueLaunch?.([0, 0, 0], 0, AIR.bounce)) { S.air = 0; showWord(t('combat.shieldBounce', 'Shield Bounce'), 'perfect'); }
  S.met = false; S.blocking = !!blocking;
  // BULLET TIME: the bow held in the air
  if (down) S.air = 0;
  const was = S.bullet;
  S.bullet = !down && free && bow && !tired && S.air < AIR.bulletS && (was || S.up);
  if (S.bullet) {
    S.air += dt;
    foldGlider();
    if (focusNow() >= 0.99 || was) focusTime(0.65, AIR.bulletScale);
    if (motor.velY < AIR.bulletFall) motor.velY = AIR.bulletFall;
    tire?.(AIR.bulletTire * dt);
    if (!was) showWord(t('combat.bulletTime', 'Bullet Time'), 'perfect');
  }
  S.wasDown = down;
}
