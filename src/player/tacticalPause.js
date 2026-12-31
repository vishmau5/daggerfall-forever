// @ts-check
// TACTICAL-PAUSE: Pauses world simulation, freezes camera, frees cursor for HUD tooltips & 3D unit picking/inspect.
// Uses inputActions registry exclusively (eventMeans) to satisfy KB1 law 5.

import { holdCursor, requestLook } from './pointerLock.js';
import { coopGame, coopOn } from '../systems/online/coopBus.js';   // CO-OP
import { overlayOpen } from '../ui/enhanced/enhancedOverlays.js';
import { eventMeans, isTextEntryTarget } from '../ui/input.js';
import { rayDirFromScreen } from './tapRay.js';
import { liveFoeTargets, liveFoeFor, pickActivatableHit } from './activate.js';
import { getInteractionMode, setInteractionMode, onInteractionModeChange } from './interactionMode.js';
import { menusRunning } from '../systems/menusRun.js';   // MENUS RUN

let _active = false;
let _inspectOpen = false;
let _releaseCursor = null;
let _modeBeforeTactical = 'grab';
let _boundCanvas = null;
let _boundIsOnline = () => false;
let _syncingMode = false;
const _listeners = new Set();
const NO_WALL_COLLIDER = Object.freeze({ raycast: () => Infinity });

export const isTacticalPaused = () => _active;
export function setInspectPauseHold(open) { _inspectOpen = !!open; }
// CO-OP: on a private server one player's pause - this one, or the pause menu - holds the game still for everyone
let _remoteHold = false, _resumeWish = false;
/** @type {any} */ let _menu = null;
let _win = false, _winOver = false;   // a window of mine is up; a friend pressed on under it
export function setWindowHold(up) { _win = !!up; if (!_win) _winOver = false; }
const menuHeld = () => coopGame() && !_winOver && (_win || (!!_menu && !_menu.done && !menusRunning()));
export function setRemotePauseHold(on) { _remoteHold = !!on; }
export function noteMenuPause(win) { _menu = win; }
/** My tactical pause is a friend's, shown here too: theirs to hold, either's to end. */
let _mirror = false;
export const isPauseMirror = () => _active && _mirror;
export function endPauseMirror() { if (_mirror) { _mirror = false; exitTacticalPause({ relock: true, canvas: _boundCanvas }); } }
export const isInspectHeld = () => _inspectOpen;
export const isTacticalHeldHere = () => (_active && !_mirror) || _inspectOpen;
export const localPauseHeld = () => (_active && !_mirror) || menuHeld() || (coopGame() && _inspectOpen);
export function releaseTactical() { _mirror = false; if (_active) exitTacticalPause({ relock: true, canvas: _boundCanvas }); else _inspectOpen = false; }
export function releaseLocalPause() { _winOver = true; _menu = null; _mirror = false; _inspectOpen = false; exitTacticalPause({ relock: true, canvas: _boundCanvas }); }
export function takeResumeWish() { const w = _resumeWish; _resumeWish = false; return w; }
export const isTacticalSimPaused = () => _active || _inspectOpen || _remoteHold || menuHeld();
export const coopFrozen = () => coopGame() && isTacticalSimPaused();

export function onTacticalPauseChange(fn) {
  if (typeof fn !== 'function') return () => {};
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

function notify() {
  for (const fn of _listeners) {
    try { fn(_active); } catch { /* listener error isolated */ }
  }
}

export function enterTacticalPause({ online = false, mirror = false } = {}) {
  if (_remoteHold && online) { _resumeWish = true; return false; }   // CO-OP: pressed on a friend's pause, it ends it
  if ((online && !coopGame()) || _active) return false;
  _mirror = mirror || (coopOn() && _remoteHold);   // back from a look at an enemy, into the friend's pause
  _active = true;
  if (!_releaseCursor) _releaseCursor = holdCursor();
  notify();
  return true;
}

export function exitTacticalPause({ relock = false, canvas = null } = {}) {
  if (!_active) return false;
  if (_mirror && !_inspectOpen) _resumeWish = true;   // CO-OP: I ended a friend's
  _mirror = false;
  _active = false;
  const rel = _releaseCursor;
  _releaseCursor = null;
  if (rel) {
    try { rel(); } catch { /* ignore */ }
  }
  if (relock && canvas && !overlayOpen()) {
    requestLook(canvas);
  }
  notify();
  if (getInteractionMode() === 'tactical' && !_syncingMode) {
    _syncingMode = true;
    try { setInteractionMode(_modeBeforeTactical || 'grab', { source: 'tactical-exit' }); } finally { _syncingMode = false; }
  }
  return true;
}

export function toggleTacticalPause({ online = false, relock = true, canvas = null } = {}) {
  return _active ? exitTacticalPause({ relock, canvas }) : enterTacticalPause({ online });
}

onInteractionModeChange(({ mode, prev }) => {
  if (_syncingMode) return;
  if (mode === 'tactical') {
    _modeBeforeTactical = prev && prev !== 'tactical' ? prev : 'grab';
    if (!_active) enterTacticalPause({ online: _boundIsOnline() });
  } else if (_active) {
    _syncingMode = true;
    try { exitTacticalPause({ relock: true, canvas: _boundCanvas }); } finally { _syncingMode = false; }
  }
});

/**
 * Bind TacticalPause, InspectTarget, and Escape-to-exit-tactical-pause on capture phase.
 */
export function bindTacticalPauseKeys({
  canvas = null,
  isBlocked = () => false,
  isOnline = () => false,
  onInspect = () => {},
} = {}) {
  if (typeof addEventListener !== 'function') return () => {};
  _boundCanvas = canvas;
  _boundIsOnline = () => !!isOnline();
  const onKey = (e) => {
    if (e.repeat || isTextEntryTarget(e.target)) return;
    if (_remoteHold && !_inspectOpen && !_win && eventMeans(e, 'Escape')) _resumeWish = true;   // CO-OP: the menu button ends a friend's pause - every other key door is shut while it stands
    if (eventMeans(e, 'TacticalPause')) {
      if ((overlayOpen() || isBlocked()) && !_active) return;
      e.preventDefault();
      e.stopPropagation();
      toggleTacticalPause({ online: !!isOnline(), relock: true, canvas });
      return;
    }
    if (eventMeans(e, 'InspectTarget')) {
      if (overlayOpen() || (isBlocked() && !_active)) return;
      e.preventDefault();
      e.stopPropagation();
      onInspect();
      return;
    }
    if (_active && !_inspectOpen && eventMeans(e, 'Escape')) {
      e.preventDefault();
      e.stopPropagation();
      exitTacticalPause({ relock: true, canvas });
    }
  };
  addEventListener('keydown', onKey, true);
  return () => {
    removeEventListener('keydown', onKey, true);
    if (_boundCanvas === canvas) { _boundCanvas = null; _boundIsOnline = () => false; }
    if (_active) exitTacticalPause({ relock: false });
  };
}

/**
 * Pick a live foe (or corpse fallback) along a ray from (clientX, clientY) or screen center.
 */
export function pickFoeAlongRay({
  eye = null,
  dir = null,
  foes = [],
  collider = null,
  maxDistance = 45,
} = {}) {
  if (!eye || !dir || !foes?.length) return null;
  const keyedFoes = foes.filter((f) => f && !f.dead);
  const resolvedTargets = [];
  for (let i = 0; i < keyedFoes.length; i++) {
    const f = keyedFoes[i];
    const t = liveFoeTargets([f], `tp_foe_${i}`)[0];
    if (t) resolvedTargets.push({ ...t, distance: maxDistance, reach: maxDistance, _foe: f });
  }
  if (!resolvedTargets.length) return null;
  const hit = pickActivatableHit(eye, dir, resolvedTargets, collider?.raycast ? collider : NO_WALL_COLLIDER);
  if (!hit) return null;
  const match = resolvedTargets.find((t) => t.key === hit.key);
  const foe = match?._foe ?? liveFoeFor(foes, hit.key, 'tp_foe');
  return foe ? { foe, distance: hit.distance } : null;
}

/** The way a point on the screen looks into the world, or null. */
export function rayAtScreenPoint(clientX, clientY, { canvas = null, proj = null, view = null, viewportRect = null, eye = null } = {}) {
  if (!canvas || !proj || !view || !eye) return null;
  const cr = canvas.getBoundingClientRect();
  return rayDirFromScreen(clientX - cr.left, clientY - cr.top, cr.width || canvas.clientWidth, cr.height || canvas.clientHeight, proj, view, eye, viewportRect ?? null);
}

export function pickFoeAtScreenPoint(clientX, clientY, {
  canvas = null,
  proj = null,
  view = null,
  viewportRect = null,
  eye = null,
  foes = [],
  collider = null,
  maxDistance = 45,
} = {}) {
  if (!canvas || !proj || !view || !eye) return null;
  const cr = typeof canvas.getBoundingClientRect === 'function'
    ? canvas.getBoundingClientRect()
    : { left: 0, top: 0, width: canvas.clientWidth || canvas.width, height: canvas.clientHeight || canvas.height };
  const w = cr.width || canvas.clientWidth || canvas.width;
  const h = cr.height || canvas.clientHeight || canvas.height;
  const sx = clientX - cr.left;
  const sy = clientY - cr.top;
  const dir = rayDirFromScreen(sx, sy, w, h, proj, view, eye, viewportRect ?? null);
  if (!dir) return null;
  return pickFoeAlongRay({ eye, dir, foes, collider, maxDistance });
}
