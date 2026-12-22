// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/swingIntent.js): directional click attacks.
// Holding a movement key while clicking chooses the cut (W+A down-left, W+D down-right, A left, D right,
// W overhead chop, S upward thrust). A plain click with no movement key held alternates horizontal swings
// with `chosen: false` so it carries neutral swing modifiers instead of a random bonus or penalty.

// SWIPE-ATTACK: on a touch screen a slide on the Attack button names the cut (android/web/android.js) and wins over the
// movement keys, until the button has been let go and the swing it released has read it.
const STRIKES = new Set(['StrikeUp', 'StrikeDown', 'StrikeLeft', 'StrikeRight', 'StrikeDownLeft', 'StrikeDownRight']);
export function touchSwing(now = Date.now()) {
  const d = /** @type {any} */ (globalThis).__dffSwingDir;
  return d && STRIKES.has(d.strike) && now <= d.until ? d.strike : null;
}

/** @typedef {{ forwards?: boolean, backwards?: boolean, left?: boolean, right?: boolean }} MoveKeys */

/**
 * Resolve a melee strike direction from currently held movement keys.
 * @param {MoveKeys | null | undefined} keys
 * @param {string | null} [last] previous strike when alternating plain clicks
 * @returns {{ strike: string, chosen: boolean }}
 */
export function intentStrike(keys, last = null) {
  const swipe = touchSwing();
  if (swipe) return { strike: swipe, chosen: true };
  const f = !!keys?.forwards;
  const b = !!keys?.backwards;
  const l = !!keys?.left;
  const r = !!keys?.right;
  if (f && l && !r) return { strike: 'StrikeDownLeft', chosen: true };
  if (f && r && !l) return { strike: 'StrikeDownRight', chosen: true };
  if (l && !r) return { strike: 'StrikeLeft', chosen: true };
  if (r && !l) return { strike: 'StrikeRight', chosen: true };
  if (f && !b) return { strike: 'StrikeDown', chosen: true };
  if (b && !f) return { strike: 'StrikeUp', chosen: true };
  return { strike: last === 'StrikeRight' ? 'StrikeLeft' : 'StrikeRight', chosen: false };
}

/**
 * Resolve a charged heavy strike direction from held movement keys, defaulting to an overhead chop.
 * @param {MoveKeys | null | undefined} keys
 * @returns {string}
 */
export function heavyStrike(keys) {
  const pick = intentStrike(keys, null);
  return pick.chosen ? pick.strike : 'StrikeDown';
}
