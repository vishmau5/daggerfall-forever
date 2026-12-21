// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/abilities/strikeMotion.js):
// Procedural screen-space wind-up / follow-through motion for first-person melee swings and heavy charge pullbacks.

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Keyframes for each motion family: [t, x, y, scale] where x and y are fractions of canvas height
 * (x positive right, y positive UP in pose coordinates; converted to screen-down in poseStrikeRect).
 */
const SHAPES = Object.freeze({
  // Vertical overhead chop (StrikeDown / heavy default)
  chop: Object.freeze([
    [0.0,  0.02,  0.04, 1.0],
    [0.24, 0.05,  0.14, 1.07],
    [0.52, -0.04, -0.15, 1.12],
    [0.76, -0.02, -0.07, 1.04],
    [1.0,  0.0,   0.0,  1.0],
  ]),
  // Forward thrust / upward stab (StrikeUp)
  thrust: Object.freeze([
    [0.0,  0.0,   -0.02, 1.0],
    [0.25, 0.02,  -0.08, 0.94],
    [0.50, -0.02,  0.13, 1.16],
    [0.75, -0.01,  0.04, 1.05],
    [1.0,  0.0,    0.0,  1.0],
  ]),
  // Horizontal slash right-to-left (StrikeLeft / StrikeDownLeft)
  slashL: Object.freeze([
    [0.0,   0.02,  0.01, 1.0],
    [0.24,  0.11,  0.05, 1.05],
    [0.52, -0.13, -0.06, 1.1],
    [0.78, -0.05, -0.02, 1.03],
    [1.0,   0.0,   0.0,  1.0],
  ]),
  // Horizontal slash left-to-right (StrikeRight / StrikeDownRight)
  slashR: Object.freeze([
    [0.0,  -0.02,  0.01, 1.0],
    [0.24, -0.10,  0.05, 1.05],
    [0.52,  0.12, -0.06, 1.1],
    [0.78,  0.04, -0.02, 1.03],
    [1.0,   0.0,   0.0,  1.0],
  ]),
});

/** Map a Daggerfall strike state to a procedural motion shape. @param {string} state */
export function strikeMotionKind(state) {
  if (state === 'StrikeUp') return 'thrust';
  if (state === 'StrikeLeft' || state === 'StrikeDownLeft') return 'slashL';
  if (state === 'StrikeRight' || state === 'StrikeDownRight') return 'slashR';
  return 'chop';
}

const ZERO_POSE = Object.freeze({ x: 0, y: 0, scale: 1 });

/**
 * Sample procedural strike pose at normalized progress `t` in [0, 1] scaled by `strength`.
 * Writes into `out` when provided to stay zero-GC on hot draw paths.
 * @param {string} kind
 * @param {number} t
 * @param {number} [strength]
 * @param {{ x: number, y: number, scale: number }} [out]
 * @returns {{ x: number, y: number, scale: number }}
 */
export function strikePose(kind, t, strength = 1, out = null) {
  const s = Number.isFinite(strength) ? Math.max(0, strength) : 0;
  if (!(s > 0) || !Number.isFinite(t)) {
    if (out) { out.x = 0; out.y = 0; out.scale = 1; return out; }
    return ZERO_POSE;
  }
  const keys = /** @type {Record<string, readonly (readonly number[])[]>} */ (SHAPES)[kind] ?? SHAPES.chop;
  const u = clamp01(t);
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const span = Math.max(1e-6, b[0] - a[0]);
  const f = clamp01((u - a[0]) / span);
  const k = f * f * (3 - 2 * f);
  const x = (a[1] + (b[1] - a[1]) * k) * s;
  const y = (a[2] + (b[2] - a[2]) * k) * s;
  const scale = 1 + ((a[3] + (b[3] - a[3]) * k) - 1) * s;
  if (out) { out.x = x; out.y = y; out.scale = scale; return out; }
  return { x, y, scale };
}

/**
 * Apply a strike/charge pose `{ x, y, scale }` to a screen-space rect `{ x, y, w, h }`,
 * anchored around the rect's centre so scaling expands smoothly without jumping.
 * @param {{ x: number, y: number, w: number, h: number, rotate?: any }} rect
 * @param {{ x: number, y: number, scale: number } | null | undefined} pose
 * @param {number} canvasHeight
 * @param {boolean} [mirrored]
 */
export function poseStrikeRect(rect, pose, canvasHeight, mirrored = false) {
  if (!rect || !pose) return rect;
  const px = Number.isFinite(pose.x) ? pose.x : 0;
  const py = Number.isFinite(pose.y) ? pose.y : 0;
  const ps = Number.isFinite(pose.scale) && pose.scale > 0.1 ? pose.scale : 1;
  if (Math.abs(px) < 1e-6 && Math.abs(py) < 1e-6 && Math.abs(ps - 1) < 1e-6) return rect;
  const h = Number.isFinite(canvasHeight) && canvasHeight > 0 ? canvasHeight : rect.h;
  const sign = mirrored ? -1 : 1;
  const dx = px * h * sign;
  const dy = -py * h; // pose y+ is up; screen y+ is down
  const nw = rect.w * ps;
  const nh = rect.h * ps;
  const cx = rect.x + rect.w * 0.5 + dx;
  const cy = rect.y + rect.h * 0.5 + dy;
  const out = { ...rect, x: cx - nw * 0.5, y: cy - nh * 0.5, w: nw, h: nh };
  if (rect.rotate) {
    out.rotate = { ...rect.rotate, px: rect.rotate.px + dx, py: rect.rotate.py + dy };
  }
  return out;
}
