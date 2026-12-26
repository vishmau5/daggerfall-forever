// @ts-check
// TOWN POLITICS, THE LAND'S LAW (Daggerfall Ultimate): which ground belongs to which settlement, what stands in the wild lands and
// who holds them, and the picture of it all. Pure: the maps lend the places and the regions; townPolitics.js says who owns what.
import { mix } from '../cityEvents/cityEventLaw.js';

// ---- the wild lands: farms, homes, ruins and graveyards that bandits and worse have taken
/** `men` its band [least, span], `power` how one of them fights beside a soldier, `kinds` who they are (MOBILE_TYPES names). */
export const WILD = Object.freeze({
  bandits: Object.freeze({ men: [10, 12], power: 1, kinds: ['Rogue', 'Barbarian', 'Thief', 'Archer', 'Burglar'] }),
  orcs: Object.freeze({ men: [9, 10], power: 1.25, kinds: ['Orc', 'Orc', 'OrcSergeant', 'Orc', 'OrcShaman'] }),
  undead: Object.freeze({ men: [10, 12], power: 1.1, kinds: ['SkeletalWarrior', 'Zombie', 'SkeletalWarrior', 'Zombie', 'Mummy'] }),
  beasts: Object.freeze({ men: [8, 8], power: 0.9, kinds: ['GrizzlyBear', 'SabertoothTiger', 'Spider', 'GiantScorpion'] }),
  giants: Object.freeze({ men: [6, 5], power: 1.5, kinds: ['Giant', 'Centaur', 'Giant', 'Gargoyle'] }),
  daedra: Object.freeze({ men: [5, 5], power: 1.8, kinds: ['Imp', 'FrostDaedra', 'Imp', 'FireDaedra', 'Daedroth'] }),
});
/** By LOCATION_TYPES: of 100, how many are held, and by whom. */
const HELD = Object.freeze({ 3: [16, ['bandits', 'orcs', 'bandits', 'beasts']], 8: [8, ['bandits']], 11: [16, ['bandits', 'beasts', 'bandits', 'orcs']],
  4: [30, ['orcs', 'undead', 'giants', 'daedra']], 7: [40, ['bandits', 'orcs', 'bandits', 'giants']], 10: [40, ['orcs', 'bandits', 'beasts', 'undead']], 12: [25, ['undead']], 13: [30, ['daedra', 'undead']] });
/** Who holds a place that is no settlement, or null. */
export function wildKind(/** @type {{ type: number, px: number, py: number }} */ p) {
  const h = /** @type {any} */ (HELD)[p.type];
  if (!h) return null;
  const s = mix(p.px * 1000 + p.py, 0x311d);
  return s % 100 < h[0] ? h[1][mix(s, 1) % h[1].length] : null;
}
export const wildMen = (/** @type {{ px: number, py: number, wild?: string }} */ p) => { const w = /** @type {any} */ (WILD)[p.wild ?? 'bandits'] ?? WILD.bandits; return w.men[0] + (mix(p.px * 1000 + p.py, 0x311e) % (w.men[1] + 1)); };

// ---- whose the ground is
export const NO_LAND = -1;
const REACH = 6, LEAN = Object.freeze([2, 1, 0, -1]);   // a city's fields run further than a village's
/**
 * The cells of the ground `holds` ([{ px, py, type }]) claim: each map pixel its nearest holding's, within REACH, where `land(px, py)`
 * says it is theirs (its region, and no sea). `own[y * w + x]` an index into `holds`, or NO_LAND.
 */
export function claimCells(/** @type {{ px: number, py: number, type: number }[]} */ holds, /** @type {(px: number, py: number) => boolean} */ land) {
  if (!holds.length) return { x0: 0, y0: 0, w: 0, h: 0, own: new Int16Array(0) };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of holds) { x0 = Math.min(x0, p.px); y0 = Math.min(y0, p.py); x1 = Math.max(x1, p.px); y1 = Math.max(y1, p.py); }
  x0 -= REACH; y0 -= REACH; x1 += REACH; y1 += REACH;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, own = new Int16Array(w * h).fill(NO_LAND), far = new Float32Array(w * h).fill(Infinity);
  holds.forEach((p, i) => {
    for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > REACH) continue;
      const at = (p.py + dy - y0) * w + (p.px + dx - x0), k = d === 0 ? -9 : d - (LEAN[p.type] ?? 0);
      if (k < far[at]) { far[at] = k; own[at] = i; }
    }
  });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (own[y * w + x] >= 0 && !land(x0 + x, y0 + y)) own[y * w + x] = NO_LAND;
  return { x0, y0, w, h, own };
}
/** What each holding's neighbours are, by the ground they share: a Set of indices each. */
export function borders(/** @type {ReturnType<typeof claimCells>} */ c, /** @type {number} */ n) {
  const out = Array.from({ length: n }, () => /** @type {Set<number>} */ (new Set()));
  const meet = (/** @type {number} */ a, /** @type {number} */ b) => { if (a >= 0 && b >= 0 && a !== b) { out[a].add(b); out[b].add(a); } };
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const a = c.own[y * c.w + x]; if (x + 1 < c.w) meet(a, c.own[y * c.w + x + 1]); if (y + 1 < c.h) meet(a, c.own[(y + 1) * c.w + x]); }
  return out;
}

/** The colours of the land by what it is to the player; the rest take one of HUES by whose they are. */
export const LAND_INK = Object.freeze({ mine: [230, 180, 52], vassal: [240, 212, 130], ally: [66, 176, 92], enemy: [212, 52, 46], wild: [74, 52, 36] });
export const HUES = Object.freeze([[86, 124, 178], [136, 96, 168], [70, 150, 158], [176, 118, 140], [112, 132, 96], [98, 98, 176], [168, 134, 104], [84, 158, 196], [150, 84, 120], [120, 140, 160], [146, 126, 186], [88, 118, 128]]);
export const hueOf = (/** @type {string} */ id) => { let s = 5; for (const ch of id) s = mix(s, ch.charCodeAt(0)); return HUES[s % HUES.length]; };
/** A hue for every realm, none the same as a realm it borders. @returns {Map<string, number[]>} */
export function hues(/** @type {ReturnType<typeof claimCells>} */ c, /** @type {string[]} */ realmOf) {
  const near = /** @type {Map<string, Set<string>>} */ (new Map(realmOf.map((r) => [r, new Set()]))), out = /** @type {Map<string, number[]>} */ (new Map());
  borders(c, realmOf.length).forEach((set, i) => { for (const j of set) if (realmOf[i] !== realmOf[j]) near.get(realmOf[i])?.add(realmOf[j]); });
  for (const id of [...near.keys()].sort()) {
    const taken = new Set([...(near.get(id) ?? [])].map((x) => out.get(x))), at = HUES.indexOf(/** @type {any} */ (hueOf(id)));
    let hue = HUES[at];
    for (let i = 0; i < HUES.length; i++) if (!taken.has(/** @type {any} */ (HUES[(at + i * 5) % HUES.length]))) { hue = HUES[(at + i * 5) % HUES.length]; break; }
    out.set(id, /** @type {any} */ (hue));
  }
  return out;
}
/** `n` from -100 to 100 as red to green, and `n` from 0 to 1 as pale to dark. */
export const likeInk = (/** @type {number} */ n) => { const k = Math.max(-1, Math.min(1, n / 60)), a = [150, 150, 140], b = k < 0 ? [206, 48, 42] : [52, 168, 78], m = Math.abs(k); return a.map((v, i) => Math.round(v + (b[i] - v) * m)); };
export const mightInk = (/** @type {number} */ k) => [[226, 214, 180], [120, 34, 30]].reduce((a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, k)))));

/**
 * The picture of the land, `size` points to a cell, as RGBA. `look(i)` a holding's { ink: [r, g, b], realm: string, hatch? }. The line
 * between two realms is strong, between two holdings of one realm thin; `hatch` marks the lawless.
 */
export function drawLand(/** @type {ReturnType<typeof claimCells>} */ c, /** @type {(i: number) => { ink: number[], realm: string, hatch?: boolean }} */ look, size = 6, alpha = 200) {
  const W = c.w * size, H = c.h * size, px = new Uint8ClampedArray(W * H * 4), seen = /** @type {any[]} */ ([]);
  const of = (/** @type {number} */ i) => (seen[i] ??= look(i));
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const i = c.own[y * c.w + x];
    if (i < 0) continue;
    const a = of(i), line = (/** @type {number} */ nx, /** @type {number} */ ny) => { const j = nx < 0 || ny < 0 || nx >= c.w || ny >= c.h ? -1 : c.own[ny * c.w + nx]; return j === i ? 0 : j < 0 || of(j).realm !== a.realm ? 2 : 1; };
    const l = line(x - 1, y), r = line(x + 1, y), u = line(x, y - 1), d = line(x, y + 1);
    for (let v = 0; v < size; v++) for (let q = 0; q < size; q++) {
      const edge = Math.max(q === 0 ? l : 0, q === size - 1 ? r : 0, v === 0 ? u : 0, v === size - 1 ? d : 0);
      const at = ((y * size + v) * W + x * size + q) * 4, dark = edge === 2 ? 0.45 : edge === 1 ? 0.82 : a.hatch && (x * size + q + y * size + v) % 6 < 2 ? 0.7 : 1;
      px[at] = a.ink[0] * dark; px[at + 1] = a.ink[1] * dark; px[at + 2] = a.ink[2] * dark; px[at + 3] = edge === 2 ? Math.min(255, alpha + 55) : alpha;
    }
  }
  return { width: W, height: H, data: px };
}
/** Where each realm's name goes: the middle of its ground, on its own ground, the greatest first. [{ realm, x, y, n }] in map pixels. */
export function realmNames(/** @type {ReturnType<typeof claimCells>} */ c, /** @type {(i: number) => { realm: string }} */ look) {
  const all = /** @type {Map<string, { x: number, y: number, n: number, cells: number[] }>} */ (new Map());
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const i = c.own[y * c.w + x];
    if (i < 0) continue;
    const id = look(i).realm, r = all.get(id) ?? { x: 0, y: 0, n: 0, cells: [] };
    r.x += x; r.y += y; r.n++; r.cells.push(x, y); all.set(id, r);
  }
  return [...all].map(([realm, r]) => {
    const mx = r.x / r.n, my = r.y / r.n; let best = [mx, my], far = Infinity;
    for (let i = 0; i < r.cells.length; i += 2) { const d = Math.hypot(r.cells[i] - mx, r.cells[i + 1] - my); if (d < far) { far = d; best = [r.cells[i], r.cells[i + 1]]; } }
    return { realm, x: c.x0 + best[0] + 0.5, y: c.y0 + best[1] + 0.5, n: r.n };
  }).sort((a, b) => b.n - a.n);
}
