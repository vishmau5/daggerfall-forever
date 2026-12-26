// @ts-check
// THE TWO LANDS (Daggerfall Ultimate): the map is High Rock and Hammerfell, and nothing else. Alone and among friends the picture's other seven
// provinces are taken off the land the world stands on - open sea, with no cities, roads, rivers or lairs - and the held map's sheet is no wider
// than the two. A public server's Tamriel is never touched. PURE but for one flag, set as the world mounts.
import { BAY_H, BAY_W, pictureToBay, tamrielFrameInBay } from './tamrielFrame.js';
import { PROVINCE_OF_ID, provinceKeyAt, tamrielLandVersion, tamrielTrace } from './tamrielLand.js';

export const TWO_LANDS = Object.freeze(['HighRock', 'Hammerfell']);
/** The sheet's margin round them, picture pixels. */
export const TWO_MARGIN = 3;
let _on = false;
export function setTwoLands(/** @type {boolean} */ on) { _on = !!on; _box = null; }
export const twoLands = () => _on;
/** Does a province stand? */
export const keepsProvince = (/** @type {any} */ key) => !_on || TWO_LANDS.includes(key);
const keepsId = (/** @type {number} */ id) => TWO_LANDS.includes(/** @type {any} */ (PROVINCE_OF_ID)[id]);

/** A trace with only the two lands on it: a copy, with a key of its own (what is kept for the whole continent is never read for it). */
export function keepTwoLands(/** @type {any} */ trace) {
  if (!_on || !trace) return trace;
  const land = Uint8Array.from(trace.land), province = Uint8Array.from(trace.province);
  for (let i = 0; i < land.length; i++) if (!keepsId(province[i])) { land[i] = 0; province[i] = 0; }
  // the lore land's fine cells: their provinces and their heights (loreTrace.js)
  const fine = /** @type {Record<string, Uint8Array>} */ ({});
  if (trace.labels) {
    fine.labels = Uint8Array.from(trace.labels);
    if (trace.relief) fine.relief = Uint8Array.from(trace.relief);
    for (let i = 0; i < fine.labels.length; i++) if (!keepsId(fine.labels[i])) { fine.labels[i] = 0; if (fine.relief) fine.relief[i] = 0; }
  }
  const { dist: _dist, ...rest } = trace;
  return { ...rest, ...fine, land, province, ...(trace.cacheKey ? { cacheKey: `${trace.cacheKey}:two` } : {}) };
}

/** Is a spot on the picture on the two lands, or within a few squares of them - a lake's own middle, a river's course? */
export function byTheTwoLands(/** @type {number} */ px, /** @type {number} */ py, reach = 3) {
  if (!_on) return true;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (TWO_LANDS.includes(/** @type {any} */ (provinceKeyAt(px + dx * reach, py + dy * reach)))) return true;
  return false;
}

/** @type {{ key: string, box: { x0: number, y0: number, w: number, h: number } }|null} */
let _box = null;
/** The box the held map pans over: the two lands and the Bay, else the whole continent's frame. */
export function tamrielSheetFrame() {
  const all = tamrielFrameInBay(), trace = _on ? tamrielTrace() : null;
  if (!trace) return all;
  const key = `${tamrielLandVersion()}|${all.x0}|${all.y0}|${all.w}`;
  if (_box?.key === key) return _box.box;
  let x0 = trace.w, y0 = trace.h, x1 = -1, y1 = -1;
  for (let y = 0; y < trace.h; y++) for (let x = 0; x < trace.w; x++) if (trace.land[y * trace.w + x] && keepsId(trace.province[y * trace.w + x])) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return all;
  const [ax, ay] = pictureToBay(x0 - TWO_MARGIN, y0 - TWO_MARGIN), [bx, by] = pictureToBay(x1 + 1 + TWO_MARGIN, y1 + 1 + TWO_MARGIN);
  const left = Math.max(all.x0, Math.min(0, ax)), top = Math.max(all.y0, Math.min(0, ay)), right = Math.min(all.x0 + all.w, Math.max(BAY_W, bx)), foot = Math.min(all.y0 + all.h, Math.max(BAY_H, by));
  _box = { key, box: { x0: left, y0: top, w: right - left, h: foot - top } };
  return _box.box;
}
export const onSheet = (/** @type {number} */ x, /** @type {number} */ y) => { if (!_on) return true; const f = tamrielSheetFrame(); return x >= f.x0 && y >= f.y0 && x < f.x0 + f.w && y < f.y0 + f.h; };
