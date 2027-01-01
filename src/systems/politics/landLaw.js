// @ts-check
// THE LAND BEFORE ITS PEOPLE (Daggerfall Ultimate): worked out once from the maps' own heights and climates - the wind carries the sea's wet over the hills and
// rains it out, the rain runs down and wears the hills away, and under it lie the beds of rock and the water in them. Pure. What a mine finds, what a
// field grows and how fast a wall is dug under are read from here.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';

export const CELL = 4, MM = 820;
/** By climate of the maps: how wet its air is beside the sum of the winds, and the heat that dries it. */
const AIR = /** @type {Record<number, [number, number]>} */ ({ 224: [0.25, 1], 225: [0.2, 1], 226: [0.9, 0.3], 227: [1.7, 0.8], 228: [1.6, 0.6], 229: [0.7, 0.9], 230: [1.1, 0.4], 231: [1, 0.5], 232: [1.1, 0.5] });
/** The rocks: how hard they are to dig (1 is plain earth), whether water stands in them, what a mine gets from them. */
export const ROCKS = Object.freeze({
  loam: { dig: 0.8, holds: 0.6, ore: 0, ink: '#5b4126' }, sand: { dig: 0.7, holds: 0.9, ore: 0, ink: '#c9ad74' }, peat: { dig: 0.7, holds: 1, ore: 0, ink: '#33291d' }, clay: { dig: 1, holds: 0.1, ore: 0.1, ink: '#9a5f3c' }, gravel: { dig: 1.2, holds: 1, ore: 0.3, ink: '#8b8475' },
  sandstone: { dig: 1.6, holds: 0.8, ore: 0.4, ink: '#b98a57' }, shale: { dig: 1.4, holds: 0.1, ore: 0.5, ink: '#565a63' }, limestone: { dig: 1.7, holds: 0.7, ore: 0.8, ink: '#b8b7a6' }, chalk: { dig: 1.2, holds: 0.6, ore: 0.2, ink: '#dcdccf' },
  slate: { dig: 1.9, holds: 0.1, ore: 0.9, ink: '#43505c' }, marble: { dig: 2.3, holds: 0.1, ore: 1, ink: '#cfc8d2' }, basalt: { dig: 2.8, holds: 0.2, ore: 1.2, ink: '#2f3036' }, granite: { dig: 3, holds: 0.05, ore: 1.6, ink: '#8d7b80' } });
export const rockWord = (/** @type {string} */ r) => /** @type {any} */ ({ loam: t('dff.ld.loam', 'loam'), sand: t('dff.ld.sand', 'sand'), peat: t('dff.ld.peat', 'peat'), clay: t('dff.ld.clay', 'clay'), gravel: t('dff.ld.gravel', 'gravel'), sandstone: t('dff.ld.sandstone', 'sandstone'), shale: t('dff.ld.shale', 'shale'), limestone: t('dff.ld.limestone', 'limestone'), chalk: t('dff.ld.chalk', 'chalk'), slate: t('dff.ld.slate', 'slate'), marble: t('dff.ld.marble', 'marble'), basalt: t('dff.ld.basalt', 'basalt'), granite: t('dff.ld.granite', 'granite') })[r] ?? r;
const BEDS = Object.freeze({ low: [['sandstone', 'shale', 'limestone'], ['clay', 'chalk', 'limestone'], ['gravel', 'sandstone', 'slate']], high: [['shale', 'slate', 'granite'], ['limestone', 'marble', 'granite'], ['basalt', 'granite']] });
/** Smooth noise in 0..1, of a number and a place. */
function noise(/** @type {number} */ seed, /** @type {number} */ x, /** @type {number} */ y) {
  const at = (/** @type {number} */ i, /** @type {number} */ j) => (mix(mix(seed, i + 5000), j + 9000) % 1000) / 1000, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), w = v * v * (3 - 2 * v);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - w) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * w;
}
/** `height(px, py)` 0..255, `climate(px, py)` the maps' own; `w`, `h` the map in pixels. @param {{ seed: number, w: number, h: number, height: (x: number, y: number) => number, climate: (x: number, y: number) => number }} o */
export function makeLand(o) {
  const W = Math.ceil(o.w / CELL), H = Math.ceil(o.h / CELL), n = W * H, high = new Float32Array(n), wet = new Float32Array(n), dry = new Float32Array(n), rain = new Float32Array(n), sea = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let a = 0, k = 0, s = 0, c = 231;
    for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { const px = Math.min(o.w - 1, x * CELL + dx), py = Math.min(o.h - 1, y * CELL + dy), cl = o.climate(px, py); a += o.height(px, py) || 0; k++; if (cl === 223) s++; else c = cl; }
    high[i] = a / k; sea[i] = s >= 3 ? 1 : 0; const air = AIR[c] ?? [1, 0.5]; wet[i] = air[0]; dry[i] = air[1];
  }
  // THE WINDS: from the west and the south-west, wet over the sea, rained out where the land rises, dry behind the hills
  for (const slant of [0, -0.4, 0.3]) for (let row = 0; row < H; row++) {
    let m = 1;
    for (let x = 0; x < W; x++) {
      const y = Math.round(row + slant * x); if (y < 0 || y >= H) { m = 1; continue; }
      const i = y * W + x; if (sea[i]) { m = Math.min(1.25, m + 0.09); continue; }
      const up = x ? Math.max(0, high[i] - high[i - 1]) : 0, falls = m * Math.min(0.5, 0.018 + up * 0.012); m = Math.max(0.06, m - falls + 0.004 * wet[i]); rain[i] += falls * 1500 + m * 170;
    }
  }
  let sum = 0, land = 0; for (let i = 0; i < n; i++) if (!sea[i]) { sum += rain[i]; land++; }
  for (let i = 0; i < n; i++) if (!sea[i]) rain[i] = MM * wet[i] * wet[i] ** 0.4 * Math.max(0.45, Math.min(2.1, 0.35 + 0.65 * rain[i] / (sum / Math.max(1, land))));   // the winds say where of a land it falls, the climate how much
  // THE RIVERS: every cell's rain runs to its lowest neighbour, highest first; where much runs steeply the land is worn away
  const flow = new Float32Array(rain), worn = new Float32Array(n), to = new Int32Array(n).fill(-1), order = Array.from({ length: n }, (_, i) => i).filter((i) => !sea[i]);
  for (const i of order) { const x = i % W, y = (i / W) | 0; let low = high[i] + 0.5, at = -1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, h = sea[j] ? -1 : high[j] + (mix(o.seed, j) % 100) / 400; if (h < low) { low = h; at = j; } } to[i] = at; }
  order.sort((a, b) => high[b] - high[a]);
  for (const i of order) { const j = to[i]; if (j < 0) continue; if (!sea[j]) flow[j] += flow[i]; worn[i] = Math.min(420, Math.sqrt(flow[i]) * 0.55 * (0.4 + Math.max(0, high[i] - (sea[j] ? 0 : high[j])) * 0.22)); }
  const cell = (/** @type {number} */ px, /** @type {number} */ py) => Math.max(0, Math.min(H - 1, (py / CELL) | 0)) * W + Math.max(0, Math.min(W - 1, (px / CELL) | 0));
  /** The ground at a place of the maps. */
  function at(/** @type {number} */ px, /** @type {number} */ py) {
    const i = cell(px, py), r = rain[i], river = flow[i] > 26000 ? 2 : flow[i] > 9000 ? 1 : 0, up = high[i] > 95 + 40 * noise(o.seed, px / 37, py / 37), kinds = up ? BEDS.high : BEDS.low, beds = kinds[Math.floor(noise(o.seed + 7, px / 46, py / 46) * 0.999 * kinds.length)];
    const top = dry[i] >= 1 ? 'sand' : wet[i] >= 1.6 ? 'peat' : river ? 'gravel' : r > 500 ? 'loam' : noise(o.seed + 3, px / 21, py / 21) > 0.5 ? 'clay' : 'loam', out = /** @type {{ id: string, from: number, to: number }[]} */ ([]);
    let d = 0; const put = (/** @type {string} */ id, /** @type {number} */ thick) => { const last = out[out.length - 1]; if (last?.id === id) last.to += thick; else out.push({ id, from: d, to: d + thick }); d = Math.round((d + thick) * 10) / 10; };
    put(top, Math.max(0.6, Math.round((1 + 5 * noise(o.seed + 11, px / 13, py / 13) - worn[i] / 200) * 10) / 10)); if (top !== 'clay' && noise(o.seed + 13, px / 17, py / 17) > 0.45) put('clay', 2 + Math.round(noise(o.seed + 17, px / 11, py / 11) * 6));
    beds.forEach((b, q) => put(b, Math.round(14 + 70 * noise(o.seed + 19 + q, px / 25, py / 25)) * (q + 1)));
    const table = Math.max(0.5, Math.min(120, 46 - r / 24 - river * 12 + high[i] / 9 + (dry[i] >= 1 ? 45 : 0))), bed = out.find((b) => b.to > table && /** @type {any} */ (ROCKS)[b.id].holds >= 0.5), water = bed ? Math.max(bed.from, table) : null;
    const ore = out.reduce((a, b) => a + /** @type {any} */ (ROCKS)[b.id].ore * Math.min(60, b.to - b.from), 0) / out.reduce((a, b) => a + Math.min(60, b.to - b.from), 0);
    return { rain: Math.round(r), river, worn: Math.round(worn[i]), beds: out, water: water == null ? null : Math.round(water * 10) / 10, high: high[i], sea: !!sea[i], dry: dry[i],
      /** What mines and fields do here beside plain land. */
      mine: Math.max(0.75, Math.min(1.35, 0.7 + ore * 0.55)), field: Math.max(0.7, Math.min(1.25, 0.7 + Math.min(r, 1100) / 1900 + river * 0.06)) };
  }
  return { W, H, high, rain, worn, sea, flow, at, cell };
}
/** The ground as a man with a shovel finds it: { dig, wet, says } - three metres of it. */
export function shovel(/** @type {ReturnType<ReturnType<typeof makeLand>['at']>} */ g) {
  let sum = 0; for (const b of g.beds) { const n = Math.max(0, Math.min(3, b.to) - b.from); sum += n * /** @type {any} */ (ROCKS)[b.id].dig; }
  const dig = Math.round(sum / 3 * 100) / 100, wet = g.water != null && g.water < 3, top = g.beds.filter((b) => b.from < 3).map((b) => rockWord(b.id)).join(', ');
  return { dig, wet, says: [t('dff.ld.top', 'Under your feet: {beds}.', { beds: top }), wet ? t('dff.ld.wet', 'Water stands {m} metres down. A tunnel here would drown, so nobody can dig under your walls.', { m: g.water }) : dig <= 1 ? t('dff.ld.soft', 'It is soft. Walls are quickly dug under here: use stone, or set traps by them.') : dig < 1.7 ? t('dff.ld.mid', 'It can be dug, with some sweat.') : t('dff.ld.hard', 'It is hard rock. Digging under a wall takes them a long time.')] };
}
/** The whole of it told: rain, rivers, wear, water, and what it gives. */
export function landLines(/** @type {any} */ g) {
  const RAIN = g.rain < 250 ? t('dff.ld.rDry', 'It hardly ever rains') : g.rain < 600 ? t('dff.ld.rSome', 'It rains now and then') : g.rain < 1100 ? t('dff.ld.rGood', 'It rains often') : t('dff.ld.rMuch', 'It rains most days'), pc = (/** @type {number} */ x) => `${x >= 1 ? '+' : ''}${Math.round((x - 1) * 100)}%`;
  return [t('dff.ld.rain', '{word}: about {n} mm a year.', { word: RAIN, n: g.rain }), g.river === 2 ? t('dff.ld.river', 'A great river of the old days ran here.') : g.river ? t('dff.ld.stream', 'Streams come together here.') : '', g.worn > 12 ? t('dff.ld.worn', 'Water has worn {n} metres off this land since it rose.', { n: g.worn }) : '',
    g.water != null ? t('dff.ld.aquifer', 'Ground water lies {m} metres down, in the {rock}.', { m: g.water, rock: rockWord(g.beds.find((/** @type {any} */ b) => b.to > g.water)?.id ?? '') }) : t('dff.ld.noWater', 'No ground water that a well could reach.'), t('dff.ld.gives', 'Mines here give {a}, fields give {b}, beside plain land.', { a: pc(g.mine), b: pc(g.field) })].filter(Boolean);
}
