// @ts-check
// MYSTIC-ARTS RIG: 4-host per-frame controller stepped from weaponRig.js.
// Reads ONLY canonical registry actions (MysticArt, MysticWheel) for full KB1 Law 5 compliance.
// Bridges live scene foes (playerDoor + torches), ground loot (activeLootForRenderer),
// pointer lock, audio cues, floating hit numbers, and WWM-styled Daggerfall UI.

import {
  mysticArtsEnabled,
  MYSTIC_ART_ACTION,
  MYSTIC_WHEEL_ACTION,
  MERIDIAN_ACUPOINTS,
  mysticArtById,
  acupointById,
  pickMysticTarget,
  computeMeridianProfile,
  computeSeizeProfile,
  executeMeridianTouch,
  executeCelestialSeize,
} from './mysticArts.js';
import {
  updateMysticHud,
  hideMysticHud,
  openMysticWheel,
  commitMysticWheel,
  closeMysticWheel,
  isMysticWheelOpen,
  bindMysticAimListeners,
  unbindMysticAimListeners,
  drawMysticOverlay,
  hideMysticOverlay,
  triggerMysticCastFx,
  resetMysticArtsUi,
} from '../ui/mysticArtsUi.js';
import { playerDoor } from '../systems/playerDoor.js';
import { activeLootForRenderer } from '../scenes/droppedLoot.js';
import { restoresSoFar } from '../systems/save/save.js';
import { releaseLook, requestLook } from '../player/pointerLock.js';
import { audio } from '../systems/audio.js';
import { SOUND } from '../systems/soundClips.js';
import { showFollowUp } from '../ui/hitNumbers.js';
import { touchHeld } from '../ui/touch/touchHeld.js';
import { t } from '../systems/textManager.js';
import { castHook, pullPlan, grappleCooldownLeft, triggerMysticGrapple } from './bunnyfall/heavyGear/grapple.js';
import { GRAPPLE_RANGE } from './bunnyfall/heavyGear/heavyGearIds.js';

const WHEEL_HOLD_S = 0.22;

const S = {
  /** @type {'meridian-touch' | 'celestial-seize'} */
  activeArt: 'meridian-touch',
  acupointIndex: 0,
  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0 },
  aiming: false,
  aimCancelled: false,
  castWasDown: false,
  wheelWasDown: false,
  wheelHoldTime: 0,
  wheelOpenedByHold: false,
  wheelOpenedByClick: false,
  /** @type {Element | null} */
  lockEl: null,
  lastRestoreGen: -1,
  touchCastDown: false,
  touchWheelDown: false,
  pendingCycle: 0,
  pendingSwitchArt: false,
  pendingCancel: false,
  /** @type {'meridian-touch' | 'celestial-seize' | null} */
  pendingClickArt: null,
  pendingClickWheel: false,
};

if (typeof globalThis !== 'undefined') {
  globalThis.__dffMysticArts = {
    enabled: () => mysticArtsEnabled(),
    isAiming: () => S.aiming,
    isWheelOpen: () => isMysticWheelOpen(),
    activeArt: () => S.activeArt,
    acupoint: () => MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    cooldowns: () => ({ ...S.cooldowns }),
    setCastHeld: (down) => { S.touchCastDown = !!down; },
    setWheelHeld: (down) => { S.touchWheelDown = !!down; },
    openWheel: () => { S.pendingClickWheel = true; },
    selectArt: (artId, acuId = null) => {
      if (artId === 'meridian-touch' || artId === 'celestial-seize') S.activeArt = artId;
      if (acuId) {
        const idx = MERIDIAN_ACUPOINTS.findIndex((a) => a.id === acuId);
        if (idx >= 0) S.acupointIndex = idx;
      }
    },
    cycleAcupoint: (delta = 1) => { S.pendingCycle += delta > 0 ? 1 : -1; },
    cancel: () => { S.pendingCancel = true; },
  };
}

/** True while aiming a Mystic Art or choosing from the Mystic Wheel (suppresses weapon swings). */
export const isMysticArtsActive = () => S.aiming || isMysticWheelOpen();

/** Reset all Mystic Arts runtime state cleanly (on dispose, scene unload, or save/QuickLoad). */
export function resetMysticArtsRig() {
  S.cooldowns['meridian-touch'] = 0;
  S.cooldowns['celestial-seize'] = 0;
  S.aiming = false;
  S.aimCancelled = false;
  S.castWasDown = false;
  S.wheelWasDown = false;
  S.wheelHoldTime = 0;
  S.wheelOpenedByHold = false;
  S.wheelOpenedByClick = false;
  S.lockEl = null;
  S.touchCastDown = false;
  S.touchWheelDown = false;
  S.pendingCycle = 0;
  S.pendingSwitchArt = false;
  S.pendingCancel = false;
  S.pendingClickArt = null;
  S.pendingClickWheel = false;
  resetMysticArtsUi();
}

function collectFoes(torches) {
  const doorFoes = playerDoor()?.foes?.();
  if (Array.isArray(doorFoes) && doorFoes.length) return doorFoes;
  const pool = typeof torches === 'function' ? torches() : torches;
  const tf = pool?.foesNow?.();
  return Array.isArray(tf) ? tf : [];
}

function openWheelNow(say) {
  if (isMysticWheelOpen()) return;
  const doc = globalThis.document;
  S.lockEl = doc?.pointerLockElement ?? null;
  if (S.lockEl) releaseLook();
  openMysticWheel({
    activeArt: S.activeArt,
    acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    onSelect: ({ artId, acupointId }) => {
      S.activeArt = artId;
      if (acupointId) {
        const idx = MERIDIAN_ACUPOINTS.findIndex((a) => a.id === acupointId);
        if (idx >= 0) S.acupointIndex = idx;
      }
      audio.playOneShot(SOUND.ButtonClick, 0.7);
      const art = mysticArtById(S.activeArt);
      const acu = acupointById(MERIDIAN_ACUPOINTS[S.acupointIndex]?.id);
      say?.(S.activeArt === 'meridian-touch'
        ? t('mystic.msg.selectedMeridian', 'Mystic Art: {art} ({acu})', { art: art.name, acu: acu.name })
        : t('mystic.msg.selectedSeize', 'Mystic Art: {art}', { art: art.name }));
    },
    onClose: () => {
      S.wheelOpenedByHold = false;
      S.wheelOpenedByClick = false;
      const el = S.lockEl;
      S.lockEl = null;
      if (el) {
        try { requestLook(el); } catch { /* ignore */ }
      }
    },
  });
}

/**
 * Per-frame step called from `weaponRig.frame()` across all four scene hosts.
 * @param {{
 *   dt: number,
 *   entity: any,
 *   renderer: any,
 *   canvas: any,
 *   camera: any,
 *   collider: any,
 *   actionDown?: ((action: string) => boolean) | null,
 *   torches?: (() => any) | null,
 *   drainFatigue?: ((n: number) => void) | null,
 *   say?: ((msg: string) => void) | null,
 *   paralyzed?: boolean,
 *   blocked?: boolean,
 *   climbing?: boolean,
 *   cursorActive?: boolean,
 * }} o
 */
export function stepMysticArtsRig(o) {
  // Pitfall 13: Reset cooldowns & transient UI cleanly across Save Load / QuickLoad
  const gen = restoresSoFar();
  if (gen !== S.lastRestoreGen) {
    S.lastRestoreGen = gen;
    S.cooldowns['meridian-touch'] = 0;
    S.cooldowns['celestial-seize'] = 0;
    if (S.aiming) {
      S.aiming = false;
      unbindMysticAimListeners();
      hideMysticOverlay();
    }
    if (isMysticWheelOpen()) closeMysticWheel(false);
  }

  const enabled = mysticArtsEnabled();
  if (!enabled) {
    if (S.aiming || isMysticWheelOpen() || S.castWasDown || S.wheelWasDown) {
      resetMysticArtsRig();
    } else {
      hideMysticHud();
      hideMysticOverlay();
    }
    return;
  }

  const dt = Math.max(0, Math.min(0.1, o.dt || 0));
  const paused = !!o.blocked;

  // Pause-safe cooldown ticks (Pitfall 6)
  if (!paused && dt > 0) {
    if (S.cooldowns['meridian-touch'] > 0) S.cooldowns['meridian-touch'] = Math.max(0, S.cooldowns['meridian-touch'] - dt);
    if (S.cooldowns['celestial-seize'] > 0) S.cooldowns['celestial-seize'] = Math.max(0, S.cooldowns['celestial-seize'] - dt);
  }

  const hardBlocked = !!(o.blocked || o.paralyzed || o.climbing);

  const curAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
  const isGrappleSelected = S.activeArt === 'meridian-touch' && curAcuId === 'grapple';

  // Sync bottom-right WWM Mystic Skill HUD cluster (dirty-checked)
  updateMysticHud(
    {
      enabled: true,
      hidden: paused,
      activeArt: S.activeArt,
      acupointId: curAcuId,
      cooldowns: {
        'meridian-touch': isGrappleSelected ? grappleCooldownLeft() : S.cooldowns['meridian-touch'],
        'celestial-seize': S.cooldowns['celestial-seize'],
      },
      aiming: S.aiming,
    },
    {
      onSlotClick: (artId) => { S.pendingClickArt = artId; },
      onWheelClick: () => { S.pendingClickWheel = true; },
    },
  );

  // Handle clicks from bottom-right HUD medallions (free mouse / Tactical Pause / touch)
  if (S.pendingClickArt) {
    const clicked = S.pendingClickArt;
    S.pendingClickArt = null;
    if (S.activeArt === clicked && clicked === 'meridian-touch') {
      S.acupointIndex = (S.acupointIndex + 1) % MERIDIAN_ACUPOINTS.length;
    } else {
      S.activeArt = clicked;
    }
    audio.playOneShot(SOUND.ButtonClick, 0.65);
  }
  if (S.pendingClickWheel) {
    S.pendingClickWheel = false;
    if (isMysticWheelOpen()) closeMysticWheel(false);
    else if (!hardBlocked) {
      S.wheelOpenedByClick = true;
      openWheelNow(o.say);
    }
  }

  // Handle MysticWheel action (Tap = quick switch; Hold >= 0.22s = WWM Radial Wheel)
  const wheelDown = !hardBlocked && (S.touchWheelDown || !!o.actionDown?.(MYSTIC_WHEEL_ACTION) || touchHeld(MYSTIC_WHEEL_ACTION));
  const wheelJustPressed = wheelDown && !S.wheelWasDown;
  const wheelJustReleased = !wheelDown && S.wheelWasDown;
  S.wheelWasDown = wheelDown;

  if (hardBlocked && isMysticWheelOpen()) {
    closeMysticWheel(false);
  } else if (wheelJustPressed) {
    S.wheelHoldTime = 0;
    S.wheelOpenedByHold = false;
  } else if (wheelDown) {
    S.wheelHoldTime += dt;
    if (!isMysticWheelOpen() && S.wheelHoldTime >= WHEEL_HOLD_S) {
      if (S.aiming) {
        S.aiming = false;
        unbindMysticAimListeners();
        hideMysticOverlay();
      }
      S.wheelOpenedByHold = true;
      openWheelNow(o.say);
    }
  } else if (wheelJustReleased) {
    if (S.wheelOpenedByHold && isMysticWheelOpen()) {
      commitMysticWheel();
    } else if (!isMysticWheelOpen() && S.wheelHoldTime > 0 && S.wheelHoldTime < WHEEL_HOLD_S) {
      // Quick tap toggles Meridian Touch <-> Celestial Seize
      S.activeArt = S.activeArt === 'meridian-touch' ? 'celestial-seize' : 'meridian-touch';
      audio.playOneShot(SOUND.ButtonClick, 0.65);
      const art = mysticArtById(S.activeArt);
      o.say?.(t('mystic.msg.selectedSeize', 'Mystic Art: {art}', { art: art.name }));
    }
    S.wheelHoldTime = 0;
  }

  // Handle MysticArt cast/aim action
  const aimBlocked = !!(hardBlocked || o.cursorActive || isMysticWheelOpen());
  const castDown = !aimBlocked && (S.touchCastDown || !!o.actionDown?.(MYSTIC_ART_ACTION) || touchHeld(MYSTIC_ART_ACTION));
  const castJustPressed = castDown && !S.castWasDown;
  const castJustReleased = !castDown && S.castWasDown;
  S.castWasDown = castDown;

  if (S.aiming && (aimBlocked || S.pendingCancel)) {
    S.aiming = false;
    S.aimCancelled = castDown;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    unbindMysticAimListeners();
    hideMysticOverlay();
    return;
  }

  if (S.aimCancelled) {
    if (!castDown) S.aimCancelled = false;
    drawMysticOverlay({
      canvas: typeof o.canvas === 'function' ? o.canvas() : o.canvas,
      renderer: o.renderer,
      aiming: false,
      artId: S.activeArt,
      acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
      target: null,
      profile: null,
    });
    return;
  }

  const cv = typeof o.canvas === 'function' ? o.canvas() : o.canvas;
  const cam = typeof o.camera === 'function' ? o.camera() : o.camera;
  const col = typeof o.collider === 'function' ? o.collider() : o.collider;

  const previewGrappleTarget = () => {
    if (!cam?.pos || !col) return null;
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : 0;
    const pitch = Number.isFinite(cam.pitch) ? cam.pitch : 0;
    const cp = Math.cos(pitch);
    const dir = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
    const hit = castHook(col, cam.pos, dir, GRAPPLE_RANGE);
    if (!hit) return null;
    const hitPos = [cam.pos[0] + dir[0] * hit.dist, cam.pos[1] + dir[1] * hit.dist, cam.pos[2] + dir[2] * hit.dist];
    const feet = cam.feet ?? [cam.pos[0], cam.pos[1] - 1.5, cam.pos[2]];
    const height = Math.max(1.2, (cam.pos[1] - feet[1]) + 0.25);
    const plan = pullPlan(col, feet, height, hitPos, hit.normal, dir, hit.body ?? null);
    return {
      kind: 'grapple',
      name: plan ? t('mystic.grapple.catch', 'Grapple Anchor') : t('mystic.grapple.noHold', 'No Footing'),
      pos: hitPos,
      distance: hit.dist,
      canCatch: !!plan,
    };
  };

  if (castJustPressed) {
    const activeAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const grappleMode = S.activeArt === 'meridian-touch' && activeAcuId === 'grapple';
    const cd = grappleMode ? grappleCooldownLeft() : (S.cooldowns[S.activeArt] ?? 0);
    if (cd > 0.05) {
      const label = grappleMode ? acupointById('grapple').name : mysticArtById(S.activeArt).name;
      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: label, s: Math.ceil(cd) }));
      S.aimCancelled = true;
      return;
    }
    S.aiming = true;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    bindMysticAimListeners({
      onCycle: (d) => { S.pendingCycle += d; },
      onSwitchArt: () => { S.pendingSwitchArt = true; },
      onCancel: () => { S.pendingCancel = true; },
    });
  }

  const lootPool = activeLootForRenderer(o.renderer);

  if (S.aiming && castDown) {
    if (S.pendingSwitchArt) {
      S.activeArt = S.activeArt === 'meridian-touch' ? 'celestial-seize' : 'meridian-touch';
      S.pendingSwitchArt = false;
      audio.playOneShot(SOUND.ButtonClick, 0.55);
    }
    if (S.pendingCycle !== 0) {
      if (S.activeArt === 'meridian-touch') {
        const len = MERIDIAN_ACUPOINTS.length;
        S.acupointIndex = ((S.acupointIndex + S.pendingCycle) % len + len) % len;
      } else {
        S.activeArt = 'meridian-touch';
      }
      S.pendingCycle = 0;
    }

    const acuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const grappleMode = S.activeArt === 'meridian-touch' && acuId === 'grapple';
    const foes = grappleMode ? [] : collectFoes(o.torches);
    const piles = grappleMode ? [] : (lootPool?.activePiles?.() ?? []);
    const target = grappleMode
      ? previewGrappleTarget()
      : pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });
    const profile = target
      ? S.activeArt === 'meridian-touch'
        ? computeMeridianProfile(o.entity, acuId, target.foe ?? null)
        : computeSeizeProfile(o.entity, target, { witnessed: false })
      : null;

    drawMysticOverlay({
      canvas: cv,
      renderer: o.renderer,
      aiming: true,
      artId: S.activeArt,
      acupointId: acuId,
      target,
      profile,
    });
    return;
  }

  if (S.aiming && castJustReleased) {
    S.aiming = false;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    unbindMysticAimListeners();

    const acuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    if (S.activeArt === 'meridian-touch' && acuId === 'grapple') {
      const gTarget = previewGrappleTarget();
      if (triggerMysticGrapple(o.say)) {
        audio.playOneShot(SOUND.SwingLowPitch, 0.65);
        if (gTarget?.pos) triggerMysticCastFx('meridian-touch', gTarget.pos);
      }
      drawMysticOverlay({
        canvas: cv,
        renderer: o.renderer,
        aiming: false,
        artId: S.activeArt,
        acupointId: acuId,
        target: null,
        profile: null,
      });
      return;
    }

    const foes = collectFoes(o.torches);
    const piles = lootPool?.activePiles?.() ?? [];
    const target = pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });
    const door = playerDoor();
    const playerFeet = cam?.feet ?? door?.feet?.() ?? null;

    if (!target) {
      o.say?.(t('mystic.msg.noTarget', 'No valid target in sight.'));
      hideMysticOverlay();
      return;
    }

    const res = S.activeArt === 'meridian-touch'
      ? executeMeridianTouch({
        entity: o.entity,
        target,
        acupointId: acuId,
        door,
        playerFeet,
        drainFatigue: o.drainFatigue ?? null,
      })
      : executeCelestialSeize({
        entity: o.entity,
        target,
        door,
        lootPool,
        playerFeet,
        drainFatigue: o.drainFatigue ?? null,
        witnessOpts: { mode: 'exterior', foes, collider: col },
      });

    if (res.message) o.say?.(res.message);

    if (res.ok) {
      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {
        S.cooldowns[S.activeArt] = res.cooldown;
      }
      triggerMysticCastFx(S.activeArt, target.pos);
      if (S.activeArt === 'meridian-touch') {
        audio.playOneShot(SOUND.CastSpell5, 0.85);
      } else {
        audio.playOneShot(SOUND.CastSpell3, 0.85);
      }
      if (res.damage > 0 && target.foe?.entity) {
        const tag = S.activeArt === 'meridian-touch'
          ? acupointById(acuId).name
          : mysticArtById('celestial-seize').shortName;
        showFollowUp(res.damage, tag, target.foe.entity);
      }
    }

    drawMysticOverlay({
      canvas: cv,
      renderer: o.renderer,
      aiming: false,
      artId: S.activeArt,
      acupointId: acuId,
      target: null,
      profile: null,
    });
    return;
  }

  // Keep brief post-cast Qi shockwave animating when not aiming
  drawMysticOverlay({
    canvas: cv,
    renderer: o.renderer,
    aiming: false,
    artId: S.activeArt,
    acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    target: null,
    profile: null,
  });
}
