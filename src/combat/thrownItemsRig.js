// @ts-check
// THROW-ITEMS: Hold-X (or custom ThrowItem keybind) aiming controller for weaponRig.js.
// Runs across all four scene hosts via weaponRig.frame():
// - Hold X: opens the PUBG Mobile–style 3D trajectory arc & item/weight/damage HUD
// - Scroll wheel / Q / E / [ / ] while holding X: switch between any droppable pack item
// - RMB / Escape while holding X: cancel throw cleanly
// - Release X: launches the selected item along the previewed arc with weight-based damage!

import {
  throwItemsEnabled,
  listThrowableItems,
  canThrowItem,
  computeThrowProfile,
  computeThrowLaunch,
  predictThrowArc,
  extractOneForThrow,
  THROW_CHARGE_MIN,
  THROW_CHARGE_MAX,
  THROW_CHARGE_SECONDS,
} from './thrownItems.js';
import { drawThrowOverlay, hideThrowOverlay } from '../ui/throwOverlay.js';
import { setSuppressTorchThrow } from '../systems/handheldTorches.js';
import { itemLongName } from '../systems/item/itemInfo.js';
import { t } from '../systems/textManager.js';
import { restoresSoFar } from '../systems/save/save.js';
import { getBinding, actionLive } from '../systems/inputActions.js';
import { bindings } from '../ui/input.js';
import { FATIGUE_MULTIPLIER } from '../systems/statMods.js';
import { EQUIP_SLOTS, equipTableOf } from '../systems/equip.js';
import { TEMPLATES } from '../systems/item/itemKinds.js';
import { isToxicPoisonFlask } from '../systems/alchemy/alchemyEngine.js';
import { touchHeld } from '../ui/touch/touchHeld.js';
import { takeReadyThrow } from './throwReady.js';

const S = {
  aiming: false,
  cancelled: false,
  holdTime: 0,
  wasDown: false,
  /** @type {any} */
  selectedItem: null,
  lastRestoreGen: -1,
  keyXDown: false,
  touchBtnDown: false,
  listenersBound: false,
  keyXListenerBound: false,
  pendingCycle: 0,
  pendingCancel: false,
};

// Dedicated touch/Android Throw button bridge: allows a dedicated on-screen Throw button
// (and mobile aim bar Prev / Next / Cancel buttons) to hold-to-aim, cycle items, cancel,
// and release-to-throw cleanly even without a separate keyboard binding.
if (typeof globalThis !== 'undefined') {
  globalThis.__dffThrowTouch = {
    isAiming: () => S.aiming,
    enabled: () => throwItemsEnabled(),
    setHeld: (down) => {
      S.touchBtnDown = !!down;
    },
    cycle: (delta) => {
      if (S.aiming) S.pendingCycle += delta > 0 ? 1 : -1;
    },
    cancel: () => {
      if (S.aiming) S.pendingCancel = true;
    },
  };
}

function isTypingTarget(el) {
  const tag = el?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el?.isContentEditable;
}

function onKeyXDown(e) {
  if (e?.code !== 'KeyX') return;
  if (isTypingTarget(e.target)) return;
  S.keyXDown = true;
}
function onKeyXUp(e) {
  if (e?.code === 'KeyX') S.keyXDown = false;
}
function onBlur() {
  S.keyXDown = false;
  S.touchBtnDown = false;
  if (S.aiming) S.pendingCancel = true;
}

function ensureKeyXFallbackListener() {
  if (S.keyXListenerBound || typeof window === 'undefined' || !window.addEventListener) return;
  S.keyXListenerBound = true;
  window.addEventListener('keydown', onKeyXDown, true);
  window.addEventListener('keyup', onKeyXUp, true);
  window.addEventListener('blur', onBlur);
}

function onAimWheel(e) {
  if (!S.aiming) return;
  if (Math.abs(e.deltaY) < 0.01) return;
  e.preventDefault?.();
  e.stopImmediatePropagation?.();
  S.pendingCycle += e.deltaY > 0 ? 1 : -1;
}

function onAimKeyDown(e) {
  if (!S.aiming) return;
  if (e.code === 'Escape') {
    e.preventDefault?.();
    e.stopImmediatePropagation?.();
    S.pendingCancel = true;
  } else if (e.code === 'KeyQ' || e.code === 'BracketLeft') {
    e.preventDefault?.();
    e.stopImmediatePropagation?.();
    S.pendingCycle -= 1;
  } else if (e.code === 'KeyE' || e.code === 'BracketRight') {
    e.preventDefault?.();
    e.stopImmediatePropagation?.();
    S.pendingCycle += 1;
  }
}

function onAimMouseDown(e) {
  if (!S.aiming) return;
  if (e.button === 2) {
    e.preventDefault?.();
    e.stopImmediatePropagation?.();
    S.pendingCancel = true;
  }
}

function bindAimListeners() {
  if (S.listenersBound || typeof window === 'undefined' || !window.addEventListener) return;
  S.listenersBound = true;
  window.addEventListener('wheel', onAimWheel, { capture: true, passive: false });
  window.addEventListener('keydown', onAimKeyDown, true);
  window.addEventListener('mousedown', onAimMouseDown, true);
}

function unbindAimListeners() {
  if (!S.listenersBound || typeof window === 'undefined' || !window.removeEventListener) return;
  S.listenersBound = false;
  window.removeEventListener('wheel', onAimWheel, true);
  window.removeEventListener('keydown', onAimKeyDown, true);
  window.removeEventListener('mousedown', onAimMouseDown, true);
}

function resolveDefaultSelection(entity, list) {
  if (!list.length) return null;
  // ALCHEMY ARMS: a flask or bomb used from the pack is the one the next throw takes
  const ready = takeReadyThrow();
  if (ready && list.includes(ready)) return ready;
  if (S.selectedItem && list.includes(S.selectedItem)) return S.selectedItem;
  // 1) Prefer lit torch if the player is currently holding one
  if (entity?.lightSource && entity.lightSource.templateIndex === TEMPLATES.Torch && list.includes(entity.lightSource)) {
    return entity.lightSource;
  }
  // 2) Prefer a dedicated throwable Toxic Poison Flask, then any brewed poison bottle
  const arms = list.find((it) => it?.alch?.form);
  if (arms) return arms;
  const toxic = list.find((it) => isToxicPoisonFlask(it));
  if (toxic) return toxic;
  const poison = list.find((it) => it?.alch?.kind === 'poison');
  if (poison) return poison;
  // 3) Prefer currently equipped right-hand weapon if throwable
  const slots = entity ? equipTableOf(entity) : null;
  const rh = slots?.[EQUIP_SLOTS.RightHand] ?? null;
  if (rh && list.includes(rh)) return rh;
  // 4) Otherwise first throwable item in pack
  return list[0];
}

function hasCustomThrowItemBinding() {
  try {
    const store = bindings();
    return getBinding(store, 'ThrowItem', true) != null || getBinding(store, 'ThrowItem', false) != null;
  } catch {
    return false;
  }
}

/** Whether the player is currently holding X to aim a thrown item. */
export const isThrowItemAiming = () => S.aiming;

/** Reset all throw aiming state cleanly (on dispose, scene unload, or save load). */
export function resetThrownItemRig() {
  S.aiming = false;
  S.cancelled = false;
  S.holdTime = 0;
  S.wasDown = false;
  S.touchBtnDown = false;
  S.selectedItem = null;
  S.pendingCycle = 0;
  S.pendingCancel = false;
  unbindAimListeners();
  setSuppressTorchThrow(false);
  hideThrowOverlay();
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
 *   dropRefusal?: (() => string | null) | null,
 *   drainFatigue?: ((n: number) => void) | null,
 *   say?: ((msg: string) => void) | null,
 *   paralyzed?: boolean,
 *   blocked?: boolean,
 *   climbing?: boolean,
 *   cursorActive?: boolean,
 * }} o
 */
export function stepThrownItemRig(o) {
  const gen = restoresSoFar();
  if (gen !== S.lastRestoreGen) {
    S.lastRestoreGen = gen;
    S.selectedItem = null;
    if (S.aiming) {
      S.aiming = false;
      S.holdTime = 0;
      unbindAimListeners();
      hideThrowOverlay();
    }
  }

  const enabled = throwItemsEnabled();
  if (!enabled) {
    setSuppressTorchThrow(false);
    if (S.aiming || S.wasDown) {
      S.aiming = false;
      S.wasDown = false;
      S.cancelled = false;
      S.holdTime = 0;
      unbindAimListeners();
      hideThrowOverlay();
    }
    return;
  }

  const customBound = hasCustomThrowItemBinding();
  // When ThrowItem shares KeyX (default), suppress Handheld Torches' raw TorchThrow so both never fire at once.
  setSuppressTorchThrow(!customBound);
  if (!customBound) ensureKeyXFallbackListener();

  const blocked = !!(o.blocked || o.paralyzed || o.climbing || o.cursorActive);
  let rawDown = false;
  if (!blocked) {
    if (S.touchBtnDown || touchHeld('ThrowItem')) {
      rawDown = true;
    } else if (customBound) {
      rawDown = !!o.actionDown?.('ThrowItem');
    } else {
      rawDown = !!o.actionDown?.('TorchThrow') || (!actionLive('TorchThrow') && S.keyXDown);
    }
  }

  const justPressed = rawDown && !S.wasDown;
  const justReleased = !rawDown && S.wasDown;
  S.wasDown = rawDown;

  // Interrupt active aim cleanly if UI opened, player was paralyzed, or cancel pressed
  if (S.aiming && (blocked || S.pendingCancel)) {
    S.aiming = false;
    S.cancelled = rawDown; // wait for release before re-aiming
    S.holdTime = 0;
    S.pendingCycle = 0;
    S.pendingCancel = false;
    unbindAimListeners();
    hideThrowOverlay();
    return;
  }

  if (S.cancelled) {
    if (!rawDown) S.cancelled = false;
    hideThrowOverlay();
    return;
  }

  const refusal = o.dropRefusal?.() ?? null;

  if (justPressed) {
    if (refusal) {
      o.say?.(refusal);
      S.cancelled = true;
      return;
    }
    const list = listThrowableItems(o.entity, { dropRefusal: refusal });
    if (!list.length) {
      o.say?.(t('throw.msg.nothing', 'You have nothing you can throw.'));
      S.cancelled = true;
      return;
    }
    S.selectedItem = resolveDefaultSelection(o.entity, list);
    S.aiming = true;
    S.holdTime = 0;
    S.pendingCycle = 0;
    S.pendingCancel = false;
    bindAimListeners();
  }

  if (S.aiming && rawDown) {
    const list = listThrowableItems(o.entity, { dropRefusal: refusal });
    if (!list.length) {
      S.aiming = false;
      S.holdTime = 0;
      unbindAimListeners();
      hideThrowOverlay();
      return;
    }

    let idx = list.indexOf(S.selectedItem);
    if (idx < 0) {
      S.selectedItem = resolveDefaultSelection(o.entity, list);
      idx = Math.max(0, list.indexOf(S.selectedItem));
    }
    if (S.pendingCycle !== 0) {
      idx = ((idx + S.pendingCycle) % list.length + list.length) % list.length;
      S.selectedItem = list[idx];
      S.pendingCycle = 0;
    }

    const item = list[idx];
    S.holdTime += Math.max(0, Math.min(0.1, o.dt || 0));
    const charge01 = Math.min(
      THROW_CHARGE_MAX,
      THROW_CHARGE_MIN + (S.holdTime / THROW_CHARGE_SECONDS) * (THROW_CHARGE_MAX - THROW_CHARGE_MIN),
    );
    const profile = computeThrowProfile(item, o.entity, charge01);
    const cam = typeof o.camera === 'function' ? o.camera() : o.camera;
    const launch = computeThrowLaunch(cam, profile);
    const col = typeof o.collider === 'function' ? o.collider() : o.collider;
    const pool = typeof o.torches === 'function' ? o.torches() : o.torches;
    const includeAllies = profile.bottleKind === 'beneficial';
    const foes = includeAllies ? (pool?.allFoesNow?.() ?? pool?.foesNow?.() ?? null) : (pool?.foesNow?.() ?? null);
    const arc = launch
      ? predictThrowArc({ origin: launch.origin, vel: launch.vel, gravity: profile.gravity, collider: col, foes, includeAllies })
      : null;

    const prevItem = list.length > 1 ? list[(idx - 1 + list.length) % list.length] : null;
    const nextItem = list.length > 1 ? list[(idx + 1) % list.length] : null;
    const cv = typeof o.canvas === 'function' ? o.canvas() : o.canvas;

    drawThrowOverlay({
      canvas: cv,
      renderer: o.renderer,
      arc,
      itemName: itemLongName(item),
      stackCount: item.stackCount ?? 1,
      prevName: prevItem ? itemLongName(prevItem) : null,
      nextName: nextItem ? itemLongName(nextItem) : null,
      itemIndex: idx,
      itemTotal: list.length,
      profile,
    });
    return;
  }

  if (S.aiming && justReleased) {
    const item = S.selectedItem;
    const hold = S.holdTime;
    S.aiming = false;
    S.holdTime = 0;
    S.pendingCycle = 0;
    S.pendingCancel = false;
    unbindAimListeners();
    hideThrowOverlay();

    if (!item || !canThrowItem(item, o.entity, { dropRefusal: refusal })) return;

    const charge01 = Math.min(
      THROW_CHARGE_MAX,
      THROW_CHARGE_MIN + (hold / THROW_CHARGE_SECONDS) * (THROW_CHARGE_MAX - THROW_CHARGE_MIN),
    );
    const profile = computeThrowProfile(item, o.entity, charge01);
    const cam = typeof o.camera === 'function' ? o.camera() : o.camera;
    const launch = computeThrowLaunch(cam, profile);
    const pool = typeof o.torches === 'function' ? o.torches() : o.torches;
    if (!launch || !pool?.throwItem) return;

    // Drain fatigue proportional to thrown item weight & charge
    if (typeof o.drainFatigue === 'function') {
      o.drainFatigue(profile.fatigueCost * FATIGUE_MULTIPLIER);
    } else if (o.entity && Number.isFinite(o.entity.fatigue)) {
      o.entity.fatigue = Math.max(0, o.entity.fatigue - profile.fatigueCost * FATIGUE_MULTIPLIER);
    }

    const extracted = extractOneForThrow(o.entity, item);
    if (!extracted) return;

    pool.throwItem(extracted.thrownItem, {
      origin: launch.origin,
      vel: launch.vel,
      profile,
      wasLitTorch: extracted.wasLitTorch,
    });
    return;
  }

  if (!S.aiming) hideThrowOverlay();
}
