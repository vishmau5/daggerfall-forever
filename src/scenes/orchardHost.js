// @ts-check
// FRUIT TREES (Daggerfall Ultimate), IN THE WORLD: the fruit seen on the bearing trees round the player, and picked with a press
// (systems/orchard/fruitLaw.js the rules). The trees are the forest's own flats (a built pixel's `forest.groups`, as scenes/treeHost.js reads them);
// the fruit is a small flat batch of a pixel's own, made again only as the player has walked on or a tree was picked.
import { t } from '../systems/textManager.js';
import { FELLED } from '../ai/cover.js';
import { isTreeRecord } from '../world/terrain/terrainNature.js';
import { drawnCentre } from './floraSeat.js';
import { FRUITS, FRUIT_ARCHIVE, createFruit, fruitOfTree, treeKey, trees, yieldOf } from '../systems/orchard/fruitLaw.js';

export const ORCHARD = Object.freeze({ see: 58, most: 20, step: 7, reach: 3.8, wide: 1.1, size: 0.45 });
/** Where a tree's fruit hangs about its foot [x, y, z], and the three that fell: in its crown's round, never over a man's sight of it. */
export function hangs(/** @type {{ w: number, h: number }} */ size, scale = 1) {
  const w = size.w * scale, h = size.h * scale, r = Math.min(3.6, Math.max(0.5, w * 0.24)), low = Math.max(Math.min(1.6, h * 0.45), Math.min(5.6, h * 0.3)), top = Math.max(low + 0.3, Math.min(10, h * 0.6)), out = [];
  for (let i = 0; i < 12; i++) { const a = i * 2.4, k = (i + 0.5) / 12; out.push([Math.sin(a) * r * (0.75 + 0.3 * (i % 2)), low + (top - low) * k, Math.cos(a) * r * (0.75 + 0.3 * (i % 2))]); }
  for (let i = 0; i < 3; i++) { const a = 1 + i * 2.1; out.push([Math.sin(a) * (0.8 + i * 0.25), 0.02, Math.cos(a) * (0.8 + i * 0.25)]); }
  return out;
}

/** @param {{ built: Map<string, any>, state: any, renderer: any, getTexture: (a: number) => Promise<any>, uploadRecord: (a: number, r: number) => void, on: () => boolean, me: () => { feet: number[], eye: number[], dir: number[] }, day: () => number, agility: () => number,
 *  rival: (dir: number[], within: number) => boolean, give: (item: any) => void, say: (s: string) => void, sound?: () => void, rnd?: () => number }} d */
export function createOrchard(d) {
  const bearing = new WeakMap();   // a pixel's forest -> its bearing trees
  const drawn = /** @type {{ p: any, batch: any }[]} */ ([]);
  let at = /** @type {number[] | null} */ (null), stamp = -1, wait = 0, ready = false, asked = false, builtN = -1;
  const told = new Set();

  function treesOf(/** @type {any} */ p) {
    const f = p.forest;
    if (!f?.groups?.size) return [];
    let l = bearing.get(f);
    if (l) return l;
    l = [];
    for (const [k, g] of f.groups) {
      if (!isTreeRecord(f.base, Number(String(k).split('_')[1] ?? NaN))) continue;
      g.centers.forEach((/** @type {number[]} */ c, /** @type {number} */ i) => { const kind = fruitOfTree(f.base, p.px, p.py, c[0], c[2], f.archive !== f.base); if (kind) l.push({ kind, c, g, i, key: treeKey(p.px, p.py, c[0], c[2]) }); });
    }
    bearing.set(f, l);
    return l;
  }
  /** The bearing trees within `r` metres: { tree, p, x, z, off }, nearest first. */
  function near(/** @type {number[]} */ from, /** @type {number} */ r) {
    const out = [], day = d.day();
    for (const p of d.built.values()) {
      if (!p.forest) continue;
      const tr = d.state.pixelTranslation(p.px, p.py);
      if (from[0] < tr[0] - r || from[0] > tr[0] + 819.2 + r || from[2] < tr[2] - r || from[2] > tr[2] + 819.2 + r) continue;
      const tx = tr[0], ty = tr[1] ?? 0, tz = tr[2];
      for (const tree of treesOf(p)) { const x = tree.c[0] + tx, z = tree.c[2] + tz, off = Math.hypot(x - from[0], z - from[2]); if (off <= r && !FELLED.has(tree.c) && trees.bears(tree.key, day)) out.push({ tree, p, x, y: tree.c[1] + ty, z, off }); }
    }
    return out.sort((a, b) => a.off - b.off);
  }
  function clear() { for (const { p, batch } of drawn.splice(0)) { const i = p.batches?.indexOf(batch) ?? -1; if (i >= 0) { p.batches.splice(i, 1); d.renderer.destroyBatch(batch); } } }   // a pixel torn down took its own with it
  function draw(/** @type {number[]} */ feet) {
    clear();
    const by = new Map();
    for (const n of near(feet, ORCHARD.see).slice(0, ORCHARD.most)) {
      const { tree, p } = n, c = drawnCentre(tree.g, tree.c, tree.i, false), k = `${p.px},${p.py}#${tree.kind}`;
      let e = by.get(k); if (!e) by.set(k, (e = { p, kind: tree.kind, at: [] }));
      for (const h of hangs(tree.g.size, tree.g.scales?.[tree.i] ?? 1)) e.at.push([c[0] + h[0], c[1] + h[1], c[2] + h[2]]);
    }
    for (const { p, kind, at: l } of by.values()) {
      if (!Array.isArray(p.batches)) continue;
      const b = d.renderer.createBillboardBatch(FRUIT_ARCHIVE, FRUITS.findIndex((f) => f.key === kind), { w: ORCHARD.size, h: ORCHARD.size }, l), s = ORCHARD.size;
      b._box = [Math.min(...l.map((v) => v[0])) - s, Math.min(...l.map((v) => v[1])) - s, Math.min(...l.map((v) => v[2])) - s, Math.max(...l.map((v) => v[0])) + s, Math.max(...l.map((v) => v[1])) + s, Math.max(...l.map((v) => v[2])) + s];
      b.noShadow = true;
      p.batches.push(b); drawn.push({ p, batch: b });
    }
  }
  function frame(/** @type {number} */ dt) {
    if ((wait -= dt) > 0) return;
    wait = 0.5;
    if (!d.on()) { if (drawn.length) clear(); at = null; return; }
    if (!ready) { if (!asked) { asked = true; d.getTexture(FRUIT_ARCHIVE).then((tex) => { if (!tex) return; FRUITS.forEach((_, r) => d.uploadRecord(FRUIT_ARCHIVE, r)); ready = true; }).catch((e) => console.warn('[fruit] art', e?.message ?? e)); } return; }
    const feet = d.me().feet, gone = drawn.some((x) => !x.p.batches?.includes(x.batch)), n = [...d.built.values()].reduce((a, p) => a + (p.forest ? 1 : 0), 0);
    if (!at || gone || n !== builtN || stamp !== trees.stamp || Math.hypot(feet[0] - at[0], feet[2] - at[2]) > ORCHARD.step) { at = [...feet]; stamp = trees.stamp; builtN = n; draw(feet); }
    if (told.size < FRUITS.length) {
      const by = near(feet, ORCHARD.reach)[0];
      if (by && !told.has(by.tree.kind)) { told.add(by.tree.kind); d.say(t('dff.fruit.hint', '{tree}: look at it and press Interact to pick its fruit.', { tree: nameOf(by.tree.kind) })); }
    }
  }
  const nameOf = (/** @type {string} */ k) => { const f = /** @type {any} */ (FRUITS.find((x) => x.key === k)); return t(`dff.fruit.tree.${k}`, f.tree); };
  /** The bearing tree the look meets in reach. */
  function aimed() {
    const { feet, dir } = d.me(), l = Math.hypot(dir[0], dir[2]);
    if (l < 0.15) return null;
    return near(feet, ORCHARD.reach).find((n) => { const x = n.x - feet[0], z = n.z - feet[2], along = (x * dir[0] + z * dir[2]) / l; return n.off < 0.9 || (along > 0 && Math.abs(x * dir[2] - z * dir[0]) / l < ORCHARD.wide); }) ?? null;
  }
  /** A press: true when a tree was picked. */
  function press() {
    if (!d.on()) return false;
    const n = aimed();
    if (!n || d.rival(d.me().dir, n.off)) return false;
    const day = d.day(), count = yieldOf(day, d.agility(), d.rnd ?? Math.random), item = createFruit(n.tree.kind, count);
    if (!item) return false;
    trees.pick(n.tree.key, day);
    d.give(item); d.sound?.(); wait = 0;
    d.say(t('dff.fruit.picked', 'You pick {n} {fruit}. The tree will bear again in a few days.', { n: count, fruit: item.name ?? n.tree.kind }));
    return true;
  }
  return { frame, press, near, aimed };
}
