// @ts-check
// dff-bunnyfall kit: Bunnyfall's DEATH FALL (Killbow/bunnyfall src/combat/deathFall.js, AGPL-3.0) - a slain enemy tips
// over and lands before its corpse shows, through Daggerfall Forever's billboard uTip (the felled tree's lean, PROF4).
// Without Bunnyfall's dust puff (its sprite effects pass is not in Daggerfall Forever). Off with the Controls switch
// "Enemies fall when slain", or with Combat feel off.
import { getPref } from '../../systems/uiPrefs.js';
import { combatFeelTier } from '../combatFeel.js';
import { fatalBlow } from '../bodyWeight.js';   // BODY-WEIGHT (Daggerfall Ultimate)

const combatFeelOn = () => getPref('bfDeathFall') !== false && combatFeelTier() !== 'off';
/** The camera's right (flattened), set by the host each frame; the fall leans mostly to the screen's side. */
let _rx = 1, _rz = 0;
export function setDeathFallCamera(/** @type {ArrayLike<number>} */ fwd) {
  if (!fwd) return;
  const x = -fwd[2], z = fwd[0], l = Math.hypot(x, z);
  if (l > 1e-6) { _rx = x / l; _rz = z / l; }
}
export const DEATH_FALL = Object.freeze({
  /** The beat the body stands before it goes, the fall itself, and how long it lies before the corpse takes over. */
  HOLD_S: 0.05, FALL_S: 0.4, LIE_S: 0.07,
  /** How far it tips (radians): nearly flat. */
  ANGLE: 84 * Math.PI / 180,
  /** The fall's way: this much to the screen's side, this much away from the killer. */
  SIDE: 0.75, AWAY: 0.65,
  /** The hit flash the body carries into the fall fades over this. */
  FLASH_S: 0.25,
  /** Dust: the puff's width in metres per sheet pixel, and at most this many falls at once (a sweep through a pack). */
  DUST_M: 0.035, MAX_LIVE: 12,
});

const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;

/** The tip angle `t` seconds after the kill: a beat, then a fall under gravity, then lying flat. @param {number} t */
export function fallAngle(t, hold = DEATH_FALL.HOLD_S, fall = DEATH_FALL.FALL_S) {
  if (!(t > hold)) return 0;
  const u = Math.min(1, (t - hold) / fall);
  return DEATH_FALL.ANGLE * u * u;
}

/** BODY-WEIGHT: how each death goes. `drop` is the fall as it was; `kneel` - the knees go, it kneels a moment, it slumps
 *  over; `lying` - it was down already and only goes still. */
export const DEATHS = Object.freeze({ drop: DEATH_FALL.HOLD_S + DEATH_FALL.FALL_S + DEATH_FALL.LIE_S, kneel: 1.05, lying: 0.2 });
const KNEEL = Object.freeze({ BUCKLE_S: 0.22, REST_S: 0.33, SLUMP_S: 0.42, SINK: 0.27, LEAN: 0.16 });
/** The lean and the share of its height a dying body has sunk, `t` seconds after the kill. */
export function deathPose(style, t) {
  if (style === 'lying') return { lean: DEATH_FALL.ANGLE, sink: 0 };
  if (style !== 'kneel') return { lean: fallAngle(t), sink: 0 };
  if (t < KNEEL.BUCKLE_S) { const u = Math.max(0, t / KNEEL.BUCKLE_S); return { lean: KNEEL.LEAN * u, sink: KNEEL.SINK * u * u }; }
  if (t < KNEEL.BUCKLE_S + KNEEL.REST_S) return { lean: KNEEL.LEAN + 0.05 * Math.sin(((t - KNEEL.BUCKLE_S) / KNEEL.REST_S) * Math.PI), sink: KNEEL.SINK };
  const u = Math.min(1, (t - KNEEL.BUCKLE_S - KNEEL.REST_S) / KNEEL.SLUMP_S);
  return { lean: KNEEL.LEAN + (DEATH_FALL.ANGLE - KNEEL.LEAN) * u * u, sink: KNEEL.SINK * (1 - u) };
}

/** The way a body falls (unit xz): mostly to the screen's side, partly away from the killer. */
export function fallWay(away, camRight, side) {
  let x = camRight[0] * side * DEATH_FALL.SIDE + away[0] * DEATH_FALL.AWAY;
  let z = camRight[2] * side * DEATH_FALL.SIDE + away[1] * DEATH_FALL.AWAY;
  const l = Math.hypot(x, z);
  if (!(l > 1e-6)) { x = camRight[0]; z = camRight[2]; } else { x /= l; z /= l; }
  return [x, z];
}

/** @type {{ renderer: any, batch: any, t0: number, end: number, away: number[], side: number, flash: number, at: number[], k: number, style: string, way: number[] | null }[]} */
const live = [];
let _side = 1;

/**
 * Start a body's fall from its living batch. Returns the time (performance seconds) its corpse may show, or 0 when no
 * fall started (combat impact off, no picture, a body the Morrowind lane stands in 3D).
 * @param {any} renderer @param {any} src the living batch @param {ArrayLike<number> | null} [from] the killer's feet
 * @param {{ dur?: number, ground?: ((at: number[]) => ArrayLike<number> | null) | null }} [o] dur stretches the whole fall
 * (a probe's slow look); ground finds the floor under the body, so one slain mid-leap or a flyer falls from the floor
 */
export function startDeathFall(renderer, src, from = null, o = {}) {
  if (!src?.record || !src.size || src.castOnly || !renderer?.createBillboardBatch || !combatFeelOn()) return 0;
  const at = src.origin ? [src.origin[0], src.origin[1], src.origin[2]] : null;
  if (!at) return 0;
  const g = o.ground?.(at);
  if (g && g[1] < at[1]) at[1] = g[1];   // only ever down, as the corpse lands (corpseMarker floorLanding)
  if (live.length >= DEATH_FALL.MAX_LIVE) finish(live.shift(), false);
  const style = fatalBlow(src) ?? 'drop', whole = DEATHS[style];
  const k = o.dur > 0 ? o.dur / whole : 1;
  const b = renderer.createBillboardBatch(src.archive, src.record, { w: src.size.w, h: src.size.h }, [[0, 0, 0]]);
  b.record = src.record; b.frame = src.frame;
  b.origin = at; b.noShadow = true;
  b.conceal = src.conceal ?? undefined; b.tint = src.tint; b.dye = src.dye;
  const killer = from ?? null;
  let ax = killer ? at[0] - killer[0] : 0, az = killer ? at[2] - killer[2] : 0;
  const al = Math.hypot(ax, az);
  if (al > 1e-6) { ax /= al; az /= al; } else { ax = 0; az = 0; }
  _side = -_side;
  const t0 = nowS();
  const end = t0 + whole * k;
  live.push({ renderer, batch: b, t0, end, away: [ax, az], side: _side, flash: src.hitFlash || 0.85, at, k, style, way: style === 'lying' && src.tip ? [src.tip[0], src.tip[1]] : null });
  return end;
}

/** Keep a freshly minted corpse unseen until its body has landed. @param {any} batch @param {number | null | undefined} until */
export function holdCorpse(batch, until) {
  const wait = (Number(until) || 0) - nowS();
  if (!batch?.size || !(wait > 0)) return;
  const size = batch.size;
  batch.size = { w: 0, h: 0 };
  setTimeout(() => { if (batch.size?.w === 0 && batch.size?.h === 0) batch.size = size; }, Math.ceil(wait * 1000));
}

function finish(f, landed = true) {
  try { f.renderer.destroyBillboardBatch(f.batch); } catch { }

}

/**
 * The falling bodies to draw this frame with the host's own flats (exteriorFoes batches(), the dungeon's mobile list):
 * steps each fall and retires the landed ones. Only one list a mode asks, so a body draws once.
 * @param {any} renderer
 */
export function deathFallBatches(renderer) {
  if (!live.length) return [];
  const now = nowS(), out = [];
  for (let i = live.length - 1; i >= 0; i--) {
    const f = live[i];
    if (f.renderer !== renderer) continue;
    if (now >= f.end) { live.splice(i, 1); finish(f); continue; }
    const t = (now - f.t0) / f.k;
    const [wx, wz] = f.way ?? fallWay(f.away, [_rx, 0, _rz], f.side), p = deathPose(f.style, t);
    f.batch.tip = [wx, wz, Math.max(1e-4, p.lean)];
    f.batch.origin = p.sink > 0 ? [f.at[0], f.at[1] - p.sink * Math.abs(f.batch.size?.h ?? 0), f.at[2]] : f.at;
    f.batch.hitFlash = f.flash * Math.max(0, 1 - t / DEATH_FALL.FLASH_S);
    out.push(f.batch);
  }
  return out;
}
