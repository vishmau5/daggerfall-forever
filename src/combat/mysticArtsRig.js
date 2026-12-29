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
  mysticCrowd,
  isMysticBossOrSpecial,
} from './mysticArts.js';
import { stepWhirl, MIST } from './mysticForms.js';   // MYSTIC-FORMS
import { isMysticPower, powerIsSelf, stepPowers, resetPowers, wingsLive } from './mysticPowers.js';   // MYSTIC-POWERS
import { foeUnaware } from './playerWeapon.js';
import {
  MYSTIC_CATEGORIES,
  TOOL_ARTS,
  mysticItemId,
  categoryOfItem,
  categoryById,
  mysticEntryById,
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
  triggerMysticMist,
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
import { castHook, pullPlan, grappleCooldownTotal, grappleCooldownLeft, triggerMysticGrapple } from './bunnyfall/heavyGear/grapple.js';
import { GRAPPLE_RANGE } from './bunnyfall/heavyGear/heavyGearIds.js';

const WHEEL_HOLD_S = 0.22;

const S = {
  /** @type {'meridian-touch' | 'celestial-seize'} */
  activeArt: 'meridian-touch',
  acupointIndex: 0,
  /** Last selected art per 3-part category (`foe` | `self` | `world`). */
  lastByCat: { foe: 'immobilize', self: 'serene-breeze', world: 'grapple' },
  /** SHOUT-RECHARGE: as a shout's - every Akaviri Art waits on one recharge, as long as the art last used asks; the seize has its own. */
  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0 },
  /** @type {any} Tai Chi's foe, on its way in or out */
  whirl: null,
  /** SHOUT-RECHARGE: how long the wait running now was in whole, for the widget's fill. */
  totals: { 'meridian-touch': 14, 'celestial-seize': 6 },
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
  /** @type {'foe' | 'self' | 'world' | null} */
  pendingClickCat: null,
  pendingClickWheel: false,
  /** @type {string | null} the tool row's art asked for */
  tool: null,
  quick: false,
};

function selectEntry(entry) {
  if (!entry) return;
  S.activeArt = entry.artId;
  if (entry.acuId) {
    const idx = MERIDIAN_ACUPOINTS.findIndex((a) => a.id === entry.acuId);
    if (idx >= 0) S.acupointIndex = idx;
  }
  const cat = categoryOfItem(entry.id);
  S.lastByCat[cat] = entry.id;
}

const currentEntryId = () => mysticItemId(S.activeArt, MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize');

function entryCooldown(entryId) {
  const entry = mysticEntryById(entryId);
  if (entry.id === 'grapple') {
    return { cd: grappleCooldownLeft(), total: grappleCooldownTotal() || 6, waitKey: 'grapple' };
  }
  const wk = waitKey(entry.artId, entry.acuId);
  return { cd: S.cooldowns[wk] ?? 0, total: S.totals[wk] ?? 1, waitKey: wk };
}

if (typeof globalThis !== 'undefined') {
  globalThis.__dffMysticArts = {
    enabled: () => mysticArtsEnabled(),
    isAiming: () => S.aiming,
    isWheelOpen: () => isMysticWheelOpen(),
    activeArt: () => S.activeArt,
    acupoint: () => MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    activeCategory: () => categoryOfItem(currentEntryId()),
    cooldowns: () => ({ ...S.cooldowns }),
    cooldownFor: (id) => entryCooldown(id).cd,
    categories: () => MYSTIC_CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      items: c.items.map((it) => {
        const isSeize = it.artId === 'celestial-seize';
        const art = isSeize ? mysticArtById('celestial-seize') : acupointById(it.acuId);
        return {
          id: it.id,
          artId: it.artId,
          acuId: it.acuId,
          name: art.name,
          tag: isSeize ? t('mystic.wheel.seizeTag', 'PULL · DISARM · SEIZE') : art.tag,
          desc: isSeize ? art.summary : art.desc,
          cd: entryCooldown(it.id).cd,
        };
      }),
    })),
    setCastHeld: (down) => { S.touchCastDown = !!down; },
    setWheelHeld: (down) => { S.touchWheelDown = !!down; },
    openWheel: () => { S.pendingClickWheel = true; },
    selectArt: (artId, acuId = null) => {
      const id = mysticItemId(artId, acuId);
      selectEntry(mysticEntryById(id));
    },
    selectCategory: (catId) => {
      if (catId === 'foe' || catId === 'self' || catId === 'world') S.pendingClickCat = catId;
    },
    cycleAcupoint: (delta = 1) => { S.pendingCycle += delta > 0 ? 1 : -1; },
    cancel: () => { S.pendingCancel = true; },
  };
}

/** True while aiming a Mystic Art or choosing from the Mystic Wheel (suppresses weapon swings). */
export const isMysticArtsActive = () => S.aiming || isMysticWheelOpen();

const clearWaits = () => { for (const k of Object.keys(S.cooldowns)) S.cooldowns[k] = 0; S.whirl = null; resetPowers(); };
/** Whose recharge an art waits on: the touches and the forms share one, the seize has its own, and so has each of the powers. */
const waitKey = (art, acu) => (art === 'meridian-touch' && isMysticPower(acu) ? acu : art);

/** Reset all Mystic Arts runtime state cleanly (on dispose, scene unload, or save/QuickLoad). */
export function resetMysticArtsRig() {
  clearWaits();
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
  S.pendingClickCat = null;
  S.pendingClickWheel = false;
  S.tool = null;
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
    cooldownOf: (id) => entryCooldown(id).cd,
    onSelect: ({ artId, acupointId }) => {
      selectEntry(mysticEntryById(mysticItemId(artId, acupointId)));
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
  const tool = S.tool;
  if (!tool) { stepArts(o); return; }
  S.tool = null;
  if (S.aiming || isMysticWheelOpen()) { stepArts(o); return; }
  // THE TOOL ROW: the art let go at once where the player looks, as a cast aimed and released; the art in hand stays in hand
  const art = S.activeArt, at = S.acupointIndex, last = { ...S.lastByCat }, held = S.touchCastDown;
  selectEntry(mysticEntryById(tool));
  S.quick = true; S.aiming = true; S.aimCancelled = false; S.castWasDown = true; S.touchCastDown = false;
  try { stepArts({ ...o, actionDown: null }); } finally {
    S.quick = false; S.activeArt = art; S.acupointIndex = at; S.lastByCat = last; S.touchCastDown = held; S.castWasDown = false;
  }
}
/** One of the tool row's arts (ui/mysticArtsUi.js TOOL_ARTS) used on the next frame; false for any other, or with the arts off. */
export function useToolArt(id) {
  if (!mysticArtsEnabled() || !TOOL_ARTS.some((x) => x.id === id)) return false;
  S.tool = id;
  return true;
}
/** Seconds until it may be used again. */
export const toolArtWait = (id) => (id === 'crow-wings' && wingsLive() ? 0 : entryCooldown(id).cd);

function stepArts(o) {
  // Pitfall 13: Reset cooldowns & transient UI cleanly across Save Load / QuickLoad
  const gen = restoresSoFar();
  if (gen !== S.lastRestoreGen) {
    S.lastRestoreGen = gen;
    clearWaits();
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
    for (const k of Object.keys(S.cooldowns)) if (S.cooldowns[k] > 0) S.cooldowns[k] = Math.max(0, S.cooldowns[k] - dt);
    if (S.whirl) {   // MYSTIC-FORMS: Tai Chi's pull and throw
      const door = playerDoor();
      const on = stepWhirl(S.whirl, dt, { me: door?.feet?.() ?? null, foes: mysticCrowd(collectFoes(o.torches), S.whirl.foe), boss: isMysticBossOrSpecial,
        hurt: (f, n) => { if (door?.hurtFoe) door.hurtFoe(f, n); },
        struck: (f, n) => showFollowUp(n, acupointById('tai-chi').name, f.entity) });
      if (!on) S.whirl = null;
    }
    const door = playerDoor(), cam = typeof o.camera === 'function' ? o.camera() : o.camera, pool = collectFoes(o.torches);
    stepPowers(dt, { me: door?.feet?.() ?? cam?.feet ?? null, motor: o.motor?.() ?? null, yaw: cam?.yaw ?? 0, foes: mysticCrowd(pool, null), boss: isMysticBossOrSpecial,
      hurt: (f, n) => { if (door?.hurtFoe) door.hurtFoe(f, n); }, struck: (f, n, id) => showFollowUp(n, acupointById(id).name, f.entity) });
  }

  const curAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
  const breezeHeld = S.activeArt === 'meridian-touch' && curAcuId === 'serene-breeze';   // MYSTIC-FORMS: the one art a held body can still do
  const hardBlocked = !!(o.blocked || (o.paralyzed && !breezeHeld) || o.climbing);

  const curId = currentEntryId();
  const activeCat = categoryOfItem(curId);
  S.lastByCat[activeCat] = curId;
  const slots = {
    foe: { itemId: S.lastByCat.foe, ...entryCooldown(S.lastByCat.foe) },
    self: { itemId: S.lastByCat.self, ...entryCooldown(S.lastByCat.self) },
    world: { itemId: S.lastByCat.world, ...entryCooldown(S.lastByCat.world) },
  };

  // Sync bottom-right Mystic Skill HUD cluster (dirty-checked); it never shows the tool row's art
  if (!S.quick) updateMysticHud(
    {
      enabled: true,
      hidden: paused,
      activeCat,
      activeArt: S.activeArt,
      acupointId: curAcuId,
      slots,
      aiming: S.aiming,
    },
    {
      onCatClick: (catId) => { S.pendingClickCat = catId; },
      onWheelClick: () => { S.pendingClickWheel = true; },
      onReady: () => audio.playOneShot(SOUND.MakeItem, 0.3),
    },
  );

  // Handle clicks from bottom-right 3-part HUD medallions (free mouse / Tactical Pause / touch)
  if (S.pendingClickCat) {
    const clicked = S.pendingClickCat;
    S.pendingClickCat = null;
    const cat = categoryById(clicked);
    if (activeCat === clicked) {
      const idx = Math.max(0, cat.items.findIndex((x) => x.id === curId));
      selectEntry(cat.items[(idx + 1) % cat.items.length]);
    } else {
      selectEntry(mysticEntryById(S.lastByCat[clicked] || cat.defaultId));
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
      // Quick tap cycles through the 3 parts: Foe -> Self -> World & Traversal
      const ci = MYSTIC_CATEGORIES.findIndex((c) => c.id === activeCat);
      const nextCat = MYSTIC_CATEGORIES[(Math.max(0, ci) + 1) % MYSTIC_CATEGORIES.length];
      selectEntry(mysticEntryById(S.lastByCat[nextCat.id] || nextCat.defaultId));
      audio.playOneShot(SOUND.ButtonClick, 0.65);
      const nextEntry = mysticEntryById(currentEntryId());
      const label = nextEntry.artId === 'celestial-seize'
        ? mysticArtById('celestial-seize').name
        : acupointById(nextEntry.acuId).name;
      o.say?.(`${nextCat.shortName}: ${label}`);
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

  /** Serene Breeze aims at no one: its card stands ahead of the player. */
  const selfTarget = () => {
    if (!cam?.pos) return null;
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : 0;
    const p = Number.isFinite(cam.pitch) ? cam.pitch : 0;
    return { kind: 'self', name: t('mystic.target.self', 'You'), foe: null, distance: 0,
      pos: [cam.pos[0] + Math.sin(yaw) * Math.cos(p) * 3, cam.pos[1] + Math.sin(p) * 3, cam.pos[2] + Math.cos(yaw) * Math.cos(p) * 3] };
  };

  /** MYSTIC-POWERS: aimed at nobody - always, or as Force Palm is when it is to lift the player. */
  const powerSelf = (id) => isMysticPower(id) && powerIsSelf(id, { pitch: cam?.pitch ?? 0, motor: o.motor?.() ?? null });

  const artCooldownRemaining = (artId, acuId) => {
    if (artId === 'meridian-touch' && acuId === 'crow-wings' && wingsLive()) return 0;   // folding active Crow Wings is always immediate
    if (artId === 'meridian-touch' && acuId === 'grapple') return grappleCooldownLeft();
    return S.cooldowns[waitKey(artId, acuId)] ?? 0;
  };
  const artLabelFor = (artId, acuId) => (
    artId === 'meridian-touch' ? acupointById(acuId).name : mysticArtById(artId).name
  );

  if (castJustPressed) {
    const activeAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const cd = artCooldownRemaining(S.activeArt, activeAcuId);
    if (cd > 0.05) {
      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: artLabelFor(S.activeArt, activeAcuId), s: Math.ceil(cd) }));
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
      const ci = MYSTIC_CATEGORIES.findIndex((c) => c.id === categoryOfItem(currentEntryId()));
      const nextCat = MYSTIC_CATEGORIES[(Math.max(0, ci) + 1) % MYSTIC_CATEGORIES.length];
      selectEntry(mysticEntryById(S.lastByCat[nextCat.id] || nextCat.defaultId));
      S.pendingSwitchArt = false;
      audio.playOneShot(SOUND.ButtonClick, 0.55);
    }
    if (S.pendingCycle !== 0) {
      const cur = currentEntryId();
      const cat = categoryById(categoryOfItem(cur));
      const len = cat.items.length;
      const idx = Math.max(0, cat.items.findIndex((x) => x.id === cur));
      selectEntry(cat.items[((idx + S.pendingCycle) % len + len) % len]);
      S.pendingCycle = 0;
    }

    const acuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const grappleMode = S.activeArt === 'meridian-touch' && acuId === 'grapple';
    const foes = grappleMode ? [] : collectFoes(o.torches);
    const piles = grappleMode ? [] : (lootPool?.activePiles?.() ?? []);
    const target = grappleMode
      ? previewGrappleTarget()
      : S.activeArt === 'meridian-touch' && (acuId === 'serene-breeze' || powerSelf(acuId))
      ? selfTarget()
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
    const releaseCd = artCooldownRemaining(S.activeArt, acuId);
    if (releaseCd > 0.05) {
      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: artLabelFor(S.activeArt, acuId), s: Math.ceil(releaseCd) }));
      hideMysticOverlay();
      return;
    }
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
    const target = S.activeArt === 'meridian-touch' && (acuId === 'serene-breeze' || powerSelf(acuId)) ? selfTarget()
      : pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });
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
        foes,
        motor: o.motor?.() ?? null, yaw: cam?.yaw ?? 0, pitch: cam?.pitch ?? 0, unaware: (f) => foeUnaware(f),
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
        const k = waitKey(S.activeArt, acuId);
        S.cooldowns[k] = res.cooldown;
        S.totals[k] = res.cooldown;
      }
      if (res.whirl) S.whirl = res.whirl;
      if (res.outcome === 'mist') triggerMysticMist(target.feet, MIST.radius, MIST.seconds);
      if (S.activeArt === 'meridian-touch' && acuId === 'tai-chi') {
        audio.playOneShot(SOUND.SwingLowPitch, 0.7);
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
