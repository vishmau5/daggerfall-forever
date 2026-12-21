// @ts-check
// PROP-BODIES (2026-10-19, the owner: "Implement collision for all props", after "walking through trees and objects is
// very immersion breaking"). DFU's flats are billboards with no collider (DaggerfallBillboard: a quad and a material),
// so a player walked through every tree, rock, barrel and statue. Here a SOLID flat stands a BODY - an upright cylinder
// at its foot - and the player, on foot or mounted, is kept out of it (player/bodyClamp.js, after the collider's move).
//
// A body rides the cover index (ai/cover.js, a proxy marked `body`): a flat's cover's sets, frames and lifecycle, so a
// pixel, a building or a dungeon that leaves takes its bodies with it, a recentre moves them, and a felled tree's body
// goes with its tree (FELLED). Never the collider: it is shared, and a column there would stop arrows, foes, the camera
// and every activation ray - and a 0.3 m trunk in its triangle soup is walked through anyway. TRUNK-FOES: a `nature`
// body keeps the foes out too (characters/foeSpacing.js); a made thing's does not. Peers and the navmesh are as they were.
//
// WHICH FLATS (the owner's "all props" - the solid ones; the flora a body walks through, as one walks through ferns):
//   - a TREE its trunk, never its crown: a Tree record of its climate (terrainNature.js TREE_RECORDS) or a record
//     Windfall sways Full (systems/windfall.js RESPONSE.full - the mod's own tier for the trees and the tall, stemmed
//     plants: the rainforest's twisted 500.3, the temperate 504.11 the tree table does not name) the trunk a tree's cover
//     stands (COVER_TRUNK_R, to where its crown begins); a jungle tree its own measured girth (JUNGLE_MEASURES);
//   - a STILL nature record - a rock, a stump, a fallen log, a bare tree: Windfall's table's 0, the records it never
//     sways - and every flat that is not nature - a barrel, a crate, a statue, a well, a cart, a signpost - its FOOT
//     MEASURED off its own picture (footShare): a flat's drawn width is its widest reach - a bare tree's roots and
//     branches, a signpost's board - never what a body walks into;
//   - at least a step tall (the motor's STEP_OFFSET: what the feet step over is no wall), and never a person, a town
//     animal, a light, the editor's markers or treasure (cover's own NOT_COVER_ARCHIVES), nor the flora Windfall sways
//     Low or Medium (grass, flowers, ferns, bushes - a jungle of solid ferns could not be walked).
// bible/03-World/Player-Arc.md (PROP-BODIES), bible/12-Enhanced-AI/Tactics-Arc.md (the index it rides).
import {
  NOT_COVER_ARCHIVES,
  COVER_RADIUS_FRAC,
  COVER_HEIGHT_FRAC,
  COVER_TRUNK_R,
  COVER_CROWN_FROM,
} from '../ai/cover.js';
import { responseByte, RESPONSE } from '../systems/windfall.js';
import { JUNGLE_MEASURES } from './jungle/jungleModels.js';
import { LPT_TRUNKS, LPT_CROWNS } from './lptCrowns.js';
import { isNatureArchive } from './rmbFlats.js';
import { STEP_OFFSET, CAPSULE_HEIGHT } from '../player/motor.js';

/** Minimum solid cylinder radius (m) so thin posts/trunks still register cleanly. */
const MIN_BODY_R = 0.14;
/** Maximum measured classic 2D tree trunk radius (m). */
const MAX_TREE_TRUNK_R = 1.35;
/** Band merge tolerance: adjacent vertical tiers within this relative or absolute radius difference collapse into one. */
const TIER_MERGE_REL = 0.16;
const TIER_MERGE_ABS = 0.08;

/** @type {WeakMap<object, Map<string, any>>} */
const _profiles = new WeakMap();

/**
 * Sample opaque pixel spans of a texture record once per (TextureFile, record, height) and return its trimmed visual
 * vertical bounds + normalized opaque row widths (`spans[0..rowCount-1]` from bottom opaque row to top opaque row).
 * Returns null if the texture has no readable bitmap or no opaque pixels.
 * @param {any} t @param {number} record @param {{ w: number, h: number }} size
 */
function spriteProfile(t, record, size) {
  if (!t?.getDFBitmap || !(size?.h > 0) || !(size?.w > 0)) return null;
  let known = _profiles.get(t);
  if (!known) _profiles.set(t, (known = new Map()));
  const key = `${record}:${size.w.toFixed(3)}:${size.h.toFixed(3)}`;
  if (known.has(key)) return known.get(key);

  const bmp = t.getDFBitmap(record, 0);
  const solid = bmp?.data
    ? (/** @type {number} */ i) => bmp.data[i] !== 0
    : bmp?.rgba?.length >= bmp?.width * bmp?.height * 4
      ? (/** @type {number} */ i) => bmp.rgba[i * 4 + 3] !== 0
      : null;
  if (!solid || !(bmp.width > 0) || !(bmp.height > 0)) {
    known.set(key, null);
    return null;
  }

  const W = bmp.width,
    H = bmp.height;
  const rowFrac = new Float32Array(H);
  let topRow = H,
    botRow = -1,
    maxFrac = 0;
  for (let y = 0; y < H; y++) {
    let n = 0;
    const rowOff = y * W;
    for (let x = 0; x < W; x++) if (solid(rowOff + x)) n++;
    if (n > 0) {
      const f = n / W;
      rowFrac[y] = f;
      if (y < topRow) topRow = y;
      if (y > botRow) botRow = y;
      if (f > maxFrac) maxFrac = f;
    }
  }
  if (botRow < topRow || maxFrac <= 0) {
    known.set(key, null);
    return null;
  }

  let visBase = ((H - 1 - botRow) / H) * size.h;
  if (visBase < 0.15) visBase = 0;
  const visTop = ((H - topRow) / H) * size.h;
  const visH = Math.max(0, visTop - visBase);
  const res = { rowFrac, H, topRow, botRow, visBase, visTop, visH, maxFrac };
  known.set(key, res);
  return res;
}

/** Quantile (0..1) of opaque row fractions across bitmap rows [yLo..yHi] (inclusive, top-down). */
function bandQuantile(prof, yLo, yHi, q = 0.5) {
  const vals = [];
  const a = Math.max(prof.topRow, Math.min(prof.botRow, yLo));
  const b = Math.max(prof.topRow, Math.min(prof.botRow, yHi));
  for (let y = a; y <= b; y++) {
    const f = prof.rowFrac[y];
    if (f > 0) vals.push(f);
  }
  if (!vals.length) return 0;
  vals.sort((p, q2) => p - q2);
  return vals[Math.min(vals.length - 1, Math.floor(vals.length * q))];
}

/**
 * Graphic-fitted stacked cylinder tiers for one flat: trims transparent top/bottom padding and measures opaque width
 * across height bands so tapered boulders, wide-base rocks, statues, barrels, and classic trees closely match their
 * drawn silhouette while staying zero-mesh in `collider.cover`.
 * @param {any} c @param {any} t @param {number} archive @param {number} record @param {{ w: number, h: number }} size
 * @param {{ tree?: boolean }} [opts]
 */
export function flatBodyTiers(c, t, archive, record, size, { tree = false } = {}) {
  if (NOT_COVER_ARCHIVES.has(archive) || c?.noCover) return [];
  const w = size?.w ?? 0,
    h = size?.h ?? 0;
  if (!(w > 0) || !(h > 0)) return [];
  const isNature = isNatureArchive(archive);
  const sway = isNature ? responseByte(archive, record) : 0;
  const isTree = tree || sway === RESPONSE.full;
  if (!isTree && sway !== 0) return []; // soft flora (Low / Medium): walkable

  const prof = spriteProfile(t, record, size);
  if (isTree) {
    if (!prof) {
      const fb = body(c, Math.min(w * COVER_RADIUS_FRAC, COVER_TRUNK_R), h * COVER_CROWN_FROM, true, 0);
      return fb ? [fb] : [];
    }
    const spanRows = Math.max(1, prof.botRow - prof.topRow + 1);
    // Measure trunk girth in lower 5%..38% of visible sprite (avoids ground-level root sprawl and upper foliage)
    const trunkTopRow = prof.botRow - Math.round(spanRows * 0.38);
    const trunkBotRow = prof.botRow - Math.round(spanRows * 0.04);
    const trunkFrac = bandQuantile(prof, trunkTopRow, trunkBotRow, 0.35);
    const trunkR = Math.max(
      MIN_BODY_R,
      Math.min(w * COVER_RADIUS_FRAC, MAX_TREE_TRUNK_R, trunkFrac > 0 ? (trunkFrac * w) / 2 : COVER_TRUNK_R),
    );
    // Find where canopy flares out above trunk
    const crownThresh = Math.max(trunkFrac * 1.65, prof.maxFrac * 0.52);
    let crownRow = prof.botRow - Math.round(spanRows * COVER_CROWN_FROM);
    for (let y = prof.botRow - Math.round(spanRows * 0.22); y >= prof.topRow; y--) {
      if (prof.rowFrac[y] >= crownThresh) {
        crownRow = y;
        break;
      }
    }
    const crownLift = Math.max(
      prof.visH * 0.28,
      Math.min(prof.visH * 0.72, ((prof.botRow - crownRow) / prof.H) * h),
    );
    const out = [];
    const trunk = body(c, trunkR, crownLift, true, prof.visBase);
    if (trunk) out.push(trunk);
    // Upper climbable/hookable stem & inner boughs (kept narrow below player head height so you walk cleanly under canopy)
    const upperLift = prof.visBase + crownLift;
    const upperH = prof.visTop - upperLift;
    if (upperH >= 0.6) {
      const crownFrac = bandQuantile(prof, prof.topRow, crownRow, 0.5);
      const upperR =
        upperLift >= CAPSULE_HEIGHT + 0.15
          ? Math.max(trunkR * 0.9, Math.min(w * COVER_RADIUS_FRAC * 0.72, (crownFrac * w) / 2 * 0.62))
          : Math.max(MIN_BODY_R, trunkR * 0.85);
      const upper = body(c, upperR, upperH, true, upperLift);
      if (upper) out.push(upper);
    }
    return out;
  }

  // Non-tree solid objects: rocks, boulders, stumps, logs, barrels, crates, statues, wells, carts, signposts
  if (!prof) {
    const fb = body(c, (footShare(t, record, size) * w) / 2, h * COVER_HEIGHT_FRAC, isNature, 0);
    return fb ? [fb] : [];
  }
  if (prof.visH < STEP_OFFSET) return [];

  // Sample 2 bands for compact props (< 1.1 m) or 3 bands for taller rocks/boulders/statues
  const bandFracs = prof.visH < 1.1 ? [0, 0.5, 1] : [0, 0.36, 0.72, 1];
  const raw = [];
  for (let b = 0; b < bandFracs.length - 1; b++) {
    const f0 = bandFracs[b],
      f1 = bandFracs[b + 1];
    const lift = prof.visBase + prof.visH * f0;
    const bh = prof.visH * (f1 - f0);
    const yHi = prof.botRow - Math.round((prof.botRow - prof.topRow) * f0);
    const yLo = prof.botRow - Math.round((prof.botRow - prof.topRow) * f1);
    const frac = bandQuantile(prof, yLo, yHi, 0.5);
    const r = Math.max(MIN_BODY_R, (frac * w) / 2);
    raw.push({ r, h: bh, lift });
  }
  // Collapse consecutive bands with nearly identical widths into a single cylinder (boxes/barrels stay 1 tier)
  const merged = [];
  for (const seg of raw) {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(prev.r - seg.r) <= Math.max(TIER_MERGE_ABS, Math.max(prev.r, seg.r) * TIER_MERGE_REL)) {
      const totalH = prev.h + seg.h;
      prev.r = (prev.r * prev.h + seg.r * seg.h) / totalH;
      prev.h = totalH;
    } else {
      merged.push({ ...seg });
    }
  }
  const out = [];
  for (let i = 0; i < merged.length; i++) {
    const seg = merged[i];
    if (seg.r > 0 && seg.h >= (i === 0 && merged.length === 1 ? STEP_OFFSET : 0.2)) {
      out.push({ c, r: seg.r, h: seg.h, lift: seg.lift, body: true, nature: isNature, _mark: 0 });
    }
  }
  return out;
}

/** A flat's primary body - or none: `t` its texture file, `size` its drawn { w, h }; `tree` a Tree record of its
 *  climate. Kept for single-body callers; hosts use `flatBodies` for full multi-tier silhouette fitting. */
export function flatBody(c, t, archive, record, size, opts = {}) {
  return flatBodyTiers(c, t, archive, record, size, opts)[0] ?? null;
}

const body = (c, r, h, nature, lift = 0) =>
  r > 0 && h >= STEP_OFFSET ? { c, r, h, lift, body: true, nature, _mark: 0 } : null; // MEM-AUDIT: born with the index's mark (cover.js fileIn)

/** A group's graphic-fitted bodies (flatBodyTiers for each foot), for a host's cover list. */
export function flatBodies(t, archive, record, size, centers, opts = {}) {
  const out = [];
  for (const c of centers) {
    const tiers = flatBodyTiers(c, t, archive, record, size, opts);
    for (let i = 0; i < tiers.length; i++) out.push(tiers[i]);
  }
  return out;
}

/**
 * 3D Low Poly Tree graphic-fitted bodies for one placed tree (`lptKey`, e.g. `"504_12"`), scaled by its exact runtime
 * `scale` (`lptVariety` / `fit`). Uses baked `LPT_TRUNKS` & `LPT_CROWNS` when available, falling back to scaled sprite
 * tiers for card-only prototypes.
 * @param {any} c @param {string} lptKey @param {{ w: number, h: number }|null} lptSize @param {number} scale
 * @param {any} t @param {number} archive @param {number} record @param {{ w: number, h: number }} plainSize
 * @param {{ tree?: boolean }} [opts]
 */
export function lptBodyTiers(c, lptKey, lptSize, scale, t, archive, record, plainSize, { tree = false } = {}) {
  if (NOT_COVER_ARCHIVES.has(archive) || c?.noCover) return [];
  const sc = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const trunkFlare = LPT_TRUNKS[lptKey] ?? 0;
  const crownReach = LPT_CROWNS[lptKey] ?? 0;
  const treeH = Math.max(plainSize?.h ?? 0, lptSize?.h ?? 0) * sc;
  if (!(trunkFlare > 0) || !(treeH >= STEP_OFFSET)) {
    const scaled = { w: (plainSize?.w ?? 1) * sc, h: treeH || (plainSize?.h ?? 1) * sc };
    return flatBodyTiers(c, t, archive, record, scaled, { tree });
  }
  const out = [];
  const crownFrom = Math.max(STEP_OFFSET, treeH * COVER_CROWN_FROM);
  const shaftR = Math.max(0.22, trunkFlare * 0.58) * sc;
  const rootR = trunkFlare * 0.82 * sc;
  let trunkStart = 0;
  // Wide flared roots get a dedicated low tapered root tier so the base matches the 3D mesh without fattening the shaft
  if (rootR - shaftR > 0.16 && crownFrom > 1.2) {
    const rootH = Math.min(0.85 * sc, crownFrom * 0.25);
    if (rootH >= 0.25) {
      out.push({ c, r: rootR, h: rootH, lift: 0, body: true, nature: true, _mark: 0 });
      trunkStart = rootH;
    }
  }
  const shaftH = crownFrom - trunkStart;
  if (shaftH >= 0.25) {
    out.push({ c, r: shaftR, h: shaftH, lift: trunkStart, body: true, nature: true, _mark: 0 });
  }
  // Upper branch core for climbing & grappling into the upper tree without blocking walking beneath the canopy
  const upperH = treeH * 0.88 - crownFrom;
  if (upperH >= 0.6) {
    const upperR =
      crownFrom >= CAPSULE_HEIGHT + 0.15
        ? Math.max(shaftR * 0.9, Math.min(crownReach * 0.42 * sc, shaftR * 2.1))
        : shaftR * 0.85;
    out.push({ c, r: Math.max(MIN_BODY_R, upperR), h: upperH, lift: crownFrom, body: true, nature: true, _mark: 0 });
  }
  return out;
}

const _feet = new WeakMap();
/**
 * THE FOOT, MEASURED: how wide a record's classic picture stands - a share of its drawn width - where a body meets it:
 * the median over its rows between a step over its base and a capsule's height (or its top) of how much of each row is
 * picture, not air (its own cutout, index 0 - DaggerfallBillboard's). A bare tree its trunk, not its roots' reach; a
 * rock its own girth; a signpost its post. Read once a texture file and record (and height, for a flat a site scales); a record with no
 * picture to read keeps cover's share of its drawn width (COVER_RADIUS_FRAC, a side).
 * @param {any} t the record's TextureFile @param {number} record @param {{ w: number, h: number }} size
 */
export function footShare(t, record, size) {
  if (!t?.getDFBitmap || !(size?.h > 0)) return 2 * COVER_RADIUS_FRAC;
  let known = _feet.get(t);
  if (!known) _feet.set(t, (known = new Map()));
  const key = `${record}:${size.h.toFixed(3)}`;
  if (known.has(key)) return known.get(key);
  const bmp = t.getDFBitmap(record, 0);
  let share = 2 * COVER_RADIUS_FRAC;
  // a classic record's own cutout (index 0), or - a painted stand-in's, which has no index (systems/textureReplacement.js
  // vendorTextureFile: `data` null beside its `rgba`, top-down as `data` is) - its own alpha (AUDIT WITCH1 D7: a festival
  // ward-staff, a 2 px post, stood a body as wide as its whole picture's cover)
  const solid = bmp?.data
    ? (/** @type {number} */ i) => bmp.data[i] !== 0
    : bmp?.rgba?.length >= bmp?.width * bmp?.height * 4
      ? (/** @type {number} */ i) => bmp.rgba[i * 4 + 3] !== 0
      : null;
  if (solid && bmp.width > 0 && bmp.height > 0) {
    const perRow = size.h / bmp.height,
      spans = [];
    const lo = Math.max(0, bmp.height - Math.round(Math.min(size.h, CAPSULE_HEIGHT) / perRow)),
      hi = bmp.height - 1 - Math.round(STEP_OFFSET / perRow);
    for (let y = lo; y <= hi; y++) {
      let n = 0;
      for (let x = 0; x < bmp.width; x++) if (solid(y * bmp.width + x)) n++;
      spans.push(n / bmp.width);
    }
    if (spans.length) {
      spans.sort((p, q) => p - q);
      share = spans[spans.length >> 1];
    }
  }
  known.set(key, share);
  return share;
}

/** A jungle tree's body: its trunk's measured girth to where its crown begins, at its own scale (jungleModels.js
 *  jungleCover's trunk - the measures a table, so a client whose files did not load stands the same bodies). */
export function jungleBody(c, species, scale) {
  const m = JUNGLE_MEASURES[species];
  return { c, r: m.trunk * scale, h: m.crownFrom * scale, lift: 0, body: true, nature: true, _mark: 0 }; // MEM-AUDIT: born with the index's mark
}

/** Multi-tier bodies for a jungle 3D tree: measured trunk + upper branch core so players can climb/grapple up into the canopy. */
export function jungleBodyTiers(c, species, scale) {
  const m = JUNGLE_MEASURES[species];
  const trunk = jungleBody(c, species, scale);
  const upperLift = m.crownFrom * scale;
  const upperH = Math.max(0, (m.height * 0.88 - m.crownFrom) * scale);
  if (upperH < 0.8) return [trunk];
  const upperR =
    upperLift >= CAPSULE_HEIGHT + 0.15
      ? Math.max(m.trunk * 0.9, Math.min(m.crown * 0.45, m.trunk * 2.0)) * scale
      : m.trunk * 0.85 * scale;
  return [trunk, { c, r: upperR, h: upperH, lift: upperLift, body: true, nature: true, _mark: 0 }];
}
