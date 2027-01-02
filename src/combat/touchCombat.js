// @ts-check
// ANDROID TOUCH COMBAT CORE (Daggerfall Ultimate):
// Pure headless state machines & math for Android touchscreen combat upgrades:
//   #1 Tap-to-Swing + Hold-to-Power-Attack (auto-alternating light swings, charged heavy blow + stagger)
//   #3 Generous Timed Parry Window (250ms on touch + haptic feedback)
//   #4 Directional Swipe / Button Dodge Roll (280ms i-frames + stamina cost + cooldown)
//   #6 Smart Melee Reach & 18-degree Cone Magnetism (touch aim assist + step-in lunge)
//   #8 Bow Auto-Aim & Release-to-Fire (hold draw + zoom + torso/head assist + drag-to-cancel)
// Zero DOM dependencies — 100% unit-testable in Node and seamlessly wired into activeBlock, meleeSight, and android.js.

export const TOUCH_PARRY_WINDOW_S = 0.25; // 250ms generous timed parry on touch
export const POWER_ATTACK_HOLD_MS = 320;
export const POWER_ATTACK_FULL_MS = 650;
export const DODGE_IFRAMES_MS = 280;
export const DODGE_COOLDOWN_MS = 650;
export const DODGE_STAMINA_COST = 15;
export const TOUCH_MELEE_CONE_DEG = 18;
export const TOUCH_MELEE_LUNGE_M = 0.45;
export const BOW_DRAW_FULL_MS = 700;
export const BOW_CANCEL_DRAG_PX = 64;
export const BOW_AIM_ASSIST_DEG = 12;

const SWING_SEQUENCE = Object.freeze(['left', 'right', 'thrust', 'down']);

let _forceTouchOverride = /** @type {boolean|null} */ (null);

/** True when running inside the Android APK or a touch-primary mobile viewport. */
export function isTouchCombatActive() {
  if (_forceTouchOverride !== null) return _forceTouchOverride;
  if (/** @type {any} */ (globalThis).DffAndroid) return true;
  try {
    const ua = globalThis.navigator?.userAgent ?? '';
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  } catch {
    return false;
  }
}

/** Tests only: explicitly enable/disable touch combat mode. */
export function setTouchCombatOverride(/** @type {boolean|null} */ v) {
  _forceTouchOverride = v;
}

/** #3 Generous Timed Parry Window: widens parry window to 250ms on touch, untouched on PC. */
export function effectiveParryWindow(/** @type {number} */ baseWindowS, touch = isTouchCombatActive()) {
  const base = Number.isFinite(baseWindowS) && baseWindowS > 0 ? baseWindowS : 0.22;
  return touch ? Math.max(base, TOUCH_PARRY_WINDOW_S) : base;
}

/** Fires a subtle Android haptic pulse (safe no-op if unsupported). */
export function combatHaptic(/** @type {number|number[]} */ pattern) {
  try {
    const nav = globalThis.navigator;
    if (nav && typeof nav.vibrate === 'function') return !!nav.vibrate(pattern);
  } catch { /* ignore */ }
  return false;
}

/**
 * #1 Tap-to-Swing + Hold-to-Power-Attack controller for a single Attack thumb button.
 * Tap (<320ms) = fast light swing (auto-alternating slash/thrust).
 * Hold (>=320ms) = charged heavy blow with radial progress (0..1) and guaranteed stagger.
 */
export function createTapHoldAttackController() {
  let downAt = -1;
  let seqIndex = 0;

  function press(/** @type {number} */ nowMs) {
    downAt = nowMs;
  }

  /** Returns normalized charge progress 0..1 while holding (0 before POWER_ATTACK_HOLD_MS). */
  function chargeProgress(/** @type {number} */ nowMs) {
    if (downAt < 0) return 0;
    const held = nowMs - downAt;
    if (held < POWER_ATTACK_HOLD_MS) return 0;
    return Math.max(0, Math.min(1, (held - POWER_ATTACK_HOLD_MS) / (POWER_ATTACK_FULL_MS - POWER_ATTACK_HOLD_MS)));
  }

  function release(/** @type {number} */ nowMs) {
    if (downAt < 0) return null;
    const held = Math.max(0, nowMs - downAt);
    downAt = -1;
    const direction = SWING_SEQUENCE[seqIndex % SWING_SEQUENCE.length];
    seqIndex++;
    if (held >= POWER_ATTACK_HOLD_MS) {
      const charge = Math.max(0, Math.min(1, (held - POWER_ATTACK_HOLD_MS) / (POWER_ATTACK_FULL_MS - POWER_ATTACK_HOLD_MS)));
      const damageMult = Math.round((1.35 + charge * 0.4) * 100) / 100;
      combatHaptic([18, 25, 35]);
      return { kind: /** @type {const} */ ('power'), direction, charge, damageMult, guaranteedStagger: true, staminaCost: 18 };
    }
    combatHaptic(10);
    return { kind: /** @type {const} */ ('light'), direction, charge: 0, damageMult: 1.0, guaranteedStagger: false, staminaCost: 6 };
  }

  function cancel() { downAt = -1; }
  return { press, release, cancel, chargeProgress, get holding() { return downAt >= 0; } };
}

/**
 * #4 Directional Swipe / Button Dodge Roll controller with brief i-frames and stamina cost.
 */
export function createTouchDodgeController() {
  let iframeUntil = -1;
  let cooldownUntil = -1;

  function tryDodge(/** @type {number} */ nowMs, { dx = 0, dz = -1, stamina = 100 } = {}) {
    if (nowMs < cooldownUntil) return { ok: false, reason: 'cooldown' };
    if (stamina < DODGE_STAMINA_COST) return { ok: false, reason: 'stamina' };
    const len = Math.hypot(dx, dz) || 1;
    iframeUntil = nowMs + DODGE_IFRAMES_MS;
    cooldownUntil = nowMs + DODGE_COOLDOWN_MS;
    combatHaptic([14, 18]);
    return {
      ok: true,
      dirX: dx / len,
      dirZ: dz / len,
      staminaCost: DODGE_STAMINA_COST,
      iframeUntil,
      cooldownUntil,
    };
  }

  /** Detects a directional flick on the movement stick (>=42px within 220ms). */
  function checkStickFlick(/** @type {number} */ startX, /** @type {number} */ startY, /** @type {number} */ endX, /** @type {number} */ endY, /** @type {number} */ elapsedMs, /** @type {number} */ nowMs, stamina = 100) {
    if (elapsedMs > 220) return { ok: false, reason: 'too_slow' };
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.hypot(dx, dy) < 42) return { ok: false, reason: 'too_short' };
    return tryDodge(nowMs, { dx, dz: dy, stamina });
  }

  const isInvulnerable = (/** @type {number} */ nowMs) => nowMs < iframeUntil;
  return { tryDodge, checkStickFlick, isInvulnerable };
}

/**
 * #6 Smart Melee Reach & 18-degree Cone Magnetism (Touch Aim Assist).
 * Evaluates whether a target lies within the forgiving horizontal cone & lunge reach on touch.
 */
export function evaluateTouchMeleeCone(
  /** @type {ArrayLike<number>} */ eye,
  /** @type {ArrayLike<number>} */ forward,
  /** @type {ArrayLike<number>} */ target,
  { maxReach = 2.25, coneDeg = TOUCH_MELEE_CONE_DEG, lungeM = TOUCH_MELEE_LUNGE_M } = {},
) {
  const dx = target[0] - eye[0];
  const dz = target[2] - eye[2];
  const distXZ = Math.hypot(dx, dz);
  const effReach = maxReach + lungeM;
  if (!(distXZ <= effReach)) return { inCone: false, distXZ, angleDeg: 180, lungeStep: 0 };
  if (distXZ < 1e-4) return { inCone: true, distXZ: 0, angleDeg: 0, lungeStep: 0 };

  const fLen = Math.hypot(forward[0], forward[2]) || 1;
  const dot = Math.max(-1, Math.min(1, ((dx / distXZ) * (forward[0] / fLen)) + ((dz / distXZ) * (forward[2] / fLen))));
  const angleDeg = (Math.acos(dot) * 180) / Math.PI;
  const inCone = angleDeg <= coneDeg;
  const lungeStep = inCone && distXZ > maxReach * 0.7 ? Math.min(lungeM, distXZ - maxReach * 0.65) : 0;
  return { inCone, distXZ, angleDeg: Math.round(angleDeg * 10) / 10, lungeStep: Math.round(lungeStep * 100) / 100 };
}

/**
 * #8 Bow Auto-Aim & Release-to-Fire controller:
 * Hold Attack to draw + subtle zoom; drag >=64px away to cancel; release to loose with gentle aim-assist.
 */
export function createTouchBowController() {
  let downAt = -1;
  let startX = 0;
  let startY = 0;
  let cancelled = false;

  function beginDraw(/** @type {number} */ nowMs, x = 0, y = 0) {
    downAt = nowMs;
    startX = x;
    startY = y;
    cancelled = false;
  }

  function moveThumb(/** @type {number} */ x, /** @type {number} */ y) {
    if (downAt < 0) return false;
    if (Math.hypot(x - startX, y - startY) >= BOW_CANCEL_DRAG_PX) {
      cancelled = true;
    }
    return cancelled;
  }

  function drawState(/** @type {number} */ nowMs) {
    if (downAt < 0) return { drawing: false, draw: 0, zoomDeltaDeg: 0, cancelled: false };
    const draw = Math.max(0, Math.min(1, (nowMs - downAt) / BOW_DRAW_FULL_MS));
    return { drawing: true, draw, zoomDeltaDeg: cancelled ? 0 : Math.round(-10 * draw * 10) / 10, cancelled };
  }

  /** Computes gentle aim-assist yaw/pitch nudge (radians) toward the nearest enemy torso/head within 12 deg. */
  function computeAimAssist(/** @type {number} */ camYaw, /** @type {number} */ camPitch, /** @type {ArrayLike<number>} */ eye, /** @type {{ pos: ArrayLike<number>, height?: number }[]} */ foes) {
    let best = null;
    let bestAngle = BOW_AIM_ASSIST_DEG;
    for (const f of foes ?? []) {
      if (!f?.pos || f.pos.length < 3) continue;
      const dx = f.pos[0] - eye[0];
      const dy = (f.pos[1] + (f.height ?? 1.8) * 0.72) - eye[1]; // torso/upper-chest aim point
      const dz = f.pos[2] - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.5 || dist > 48) continue;
      const targetYaw = Math.atan2(dx, dz);
      const targetPitch = Math.atan2(dy, Math.hypot(dx, dz));
      let dYaw = targetYaw - camYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = targetPitch - camPitch;
      const angleDeg = (Math.hypot(dYaw, dPitch) * 180) / Math.PI;
      if (angleDeg < bestAngle) {
        bestAngle = angleDeg;
        best = { dYaw: dYaw * 0.65, dPitch: dPitch * 0.65, angleDeg: Math.round(angleDeg * 10) / 10 };
      }
    }
    return best;
  }

  function release(/** @type {number} */ nowMs) {
    if (downAt < 0) return { fired: false, cancelled: false, draw: 0 };
    const st = drawState(nowMs);
    downAt = -1;
    const wasCancelled = cancelled;
    cancelled = false;
    if (wasCancelled || st.draw < 0.12) return { fired: false, cancelled: wasCancelled, draw: st.draw };
    combatHaptic(12);
    return { fired: true, cancelled: false, draw: st.draw };
  }

  return { beginDraw, moveThumb, drawState, computeAimAssist, release, get drawing() { return downAt >= 0; } };
}

/**
 * MULTITOUCH ROUTER: tracks concurrent finger pointerIds independently across zones
 * ('move', 'look', 'attack', 'block', 'jump', 'crouch', 'dodge') so simultaneous
 * move + jump + attack + camera-look chords never cancel or clobber each other.
 */
export function createMultitouchRouter() {
  /** @type {Map<number, { zone: string, x: number, y: number, startX: number, startY: number, downAt: number }>} */
  const active = new Map();

  function down(/** @type {number} */ pointerId, /** @type {string} */ zone, x = 0, y = 0, nowMs = 0) {
    active.set(pointerId, { zone, x, y, startX: x, startY: y, downAt: nowMs });
    return active.size;
  }

  function move(/** @type {number} */ pointerId, x = 0, y = 0) {
    const p = active.get(pointerId);
    if (!p) return null;
    const dx = x - p.x;
    const dy = y - p.y;
    p.x = x;
    p.y = y;
    return { zone: p.zone, dx, dy, totalX: x - p.startX, totalY: y - p.startY };
  }

  function up(/** @type {number} */ pointerId) {
    const p = active.get(pointerId) ?? null;
    active.delete(pointerId);
    return p;
  }

  /** Drops any stuck pointers older than `maxAgeMs` (e.g. lost Android system-gesture pointerup). */
  function pruneStale(/** @type {number} */ nowMs, maxAgeMs = 8000) {
    let pruned = 0;
    for (const [pid, p] of active) {
      if (nowMs - p.downAt > maxAgeMs) {
        active.delete(pid);
        pruned++;
      }
    }
    return pruned;
  }

  const isZoneHeld = (/** @type {string} */ zone) => {
    for (const p of active.values()) if (p.zone === zone) return true;
    return false;
  };

  return { down, move, up, pruneStale, isZoneHeld, get count() { return active.size; }, clear: () => active.clear() };
}

/**
 * SKYRIM-STYLE CROUCH / STEALTH MODE + JUMP ATTACK & SNEAK ATTACK MODIFIERS:
 * - Crouch toggles Stealth Mode (stays crouched during attacks; tracks hidden/caution/detected).
 * - Airborne attacks perform a Jump/Plunge Attack (1.35x damage + guaranteed stagger).
 * - Undetected crouched attacks perform a Sneak Attack Critical (2.0x melee, 3.0x dagger/bow).
 */
export function createStealthModeController() {
  let crouched = false;
  let awareness = 0; // 0 = completely hidden, 50 = caution, 100 = detected

  function toggleCrouch() {
    crouched = !crouched;
    if (!crouched) awareness = 0;
    combatHaptic(crouched ? 12 : 8);
    return crouched;
  }

  function setCrouched(/** @type {boolean} */ on) {
    crouched = !!on;
    if (!crouched) awareness = 0;
    return crouched;
  }

  function updateAwareness(/** @type {number} */ enemyAlertLevel01, dtS = 0.033) {
    if (!crouched) { awareness = 0; return status(); }
    const target = Math.max(0, Math.min(100, enemyAlertLevel01 * 100));
    const rate = target > awareness ? 90 : 45;
    if (target > awareness) awareness = Math.min(target, awareness + rate * dtS);
    else awareness = Math.max(target, awareness - rate * dtS);
    return status();
  }

  function status() {
    const state = !crouched ? 'standing' : awareness >= 85 ? 'detected' : awareness >= 35 ? 'caution' : 'hidden';
    return { crouched, awareness: Math.round(awareness), state };
  }

  /**
   * Computes attack bonus when swinging while airborne (Jump Attack) or crouched (Stealth / Sneak Attack).
   * Never forces the player out of crouch on swing.
   */
  function resolveAttackContext({ grounded = true, weaponKind = 'melee', baseDamageMult = 1.0 } = {}) {
    if (!grounded) {
      combatHaptic([16, 20, 30]);
      return {
        attackStyle: /** @type {const} */ ('jump_attack'),
        damageMult: Math.round(baseDamageMult * 1.35 * 100) / 100,
        guaranteedStagger: true,
        isSneakCrit: false,
        stayCrouched: crouched,
        label: 'JUMP ATTACK!',
      };
    }
    if (crouched) {
      const st = status();
      if (st.state !== 'detected') {
        const sneakMult = (weaponKind === 'dagger' || weaponKind === 'bow') ? 3.0 : 2.0;
        combatHaptic([14, 24, 38]);
        return {
          attackStyle: /** @type {const} */ ('sneak_attack'),
          damageMult: Math.round(baseDamageMult * sneakMult * 100) / 100,
          guaranteedStagger: true,
          isSneakCrit: true,
          stayCrouched: true,
          label: `SNEAK ${sneakMult}x!`,
        };
      }
      return {
        attackStyle: /** @type {const} */ ('crouch_attack'),
        damageMult: baseDamageMult,
        guaranteedStagger: false,
        isSneakCrit: false,
        stayCrouched: true,
        label: '',
      };
    }
    return {
      attackStyle: /** @type {const} */ ('normal'),
      damageMult: baseDamageMult,
      guaranteedStagger: false,
      isSneakCrit: false,
      stayCrouched: false,
      label: '',
    };
  }

  return { toggleCrouch, setCrouched, updateAwareness, status, resolveAttackContext, get crouched() { return crouched; } };
}

