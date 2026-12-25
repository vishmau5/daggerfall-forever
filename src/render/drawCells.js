// @ts-check
// TOWN-CELLS (Daggerfall Ultimate): A TOWN DRAWN BY ITS PARTS. PERF4 made a map square's houses one mesh, a draw a texture - and so every
// house of a town was turned and thrown away each frame, those behind the camera and behind the next street with the rest. The same mesh,
// each texture's triangles in the order of the CELL_M squares they stand in: a draw takes the squares it can see, side by side ones as one run.

/** A cell's side: half an RMB block. */
export const CELL_M = 51.2;
/** Fewer triangles than this are drawn with their neighbours sooner than skipped: a draw call costs more than they do. */
export const GAP_TRIS = 200;
/** The most draws one texture is parted into: past it the smallest gaps are drawn over. */
export const MOST_RUNS = 4;
/** The same two where the chip takes many ranges in one call (WEBGL_multi_draw): a range costs next to nothing. */
export const GAP_TRIS_MULTI = 24;
export const MOST_RUNS_MULTI = 64;
/** A mesh of fewer is one draw a texture, as it was. */
export const LEAST_TRIS = 6000;

/** Two numbers' bits, turn about: a square's neighbours near it in the count. */
const zOrder = (x, z) => { let k = 0; for (let b = 0; b < 10; b++) k |= (((x >> b) & 1) << (2 * b)) | (((z >> b) & 1) << (2 * b + 1)); return k; };

/**
 * The mesh's cells: `{ boxes, cellOf }` - six numbers a cell (its triangles' own box) and each triangle's cell. Null: too small to part.
 * @param {Float32Array} positions @param {Uint32Array} indices
 */
export function cellsOf(positions, indices, size = CELL_M) {
  const tris = indices.length / 3;
  if (tris < LEAST_TRIS) return null;
  const at = new Map(), list = [], cellOf = new Uint32Array(tris);
  for (let t = 0; t < tris; t++) {
    const a = indices[t * 3] * 3, b = indices[t * 3 + 1] * 3, c = indices[t * 3 + 2] * 3;
    const cx = Math.floor((positions[a] + positions[b] + positions[c]) / (3 * size)), cz = Math.floor((positions[a + 2] + positions[b + 2] + positions[c + 2]) / (3 * size));
    const key = zOrder(cx + 512, cz + 512);
    let i = at.get(key);
    if (i === undefined) { i = list.length; at.set(key, i); list.push([key, Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); }
    cellOf[t] = i;
    const q = list[i];
    for (const p of [a, b, c]) for (let k = 0; k < 3; k++) { const v = positions[p + k]; if (v < q[1 + k]) q[1 + k] = v; if (v > q[4 + k]) q[4 + k] = v; }
  }
  if (list.length < 2) return null;
  // near one another in the list as on the ground, so what a view takes in is a few runs
  const order = list.map((_, i) => i).sort((i, j) => list[i][0] - list[j][0]), rank = new Uint32Array(list.length), boxes = new Float32Array(list.length * 6);
  order.forEach((i, r) => { rank[i] = r; boxes.set(list[i].slice(1), r * 6); });
  for (let t = 0; t < tris; t++) cellOf[t] = rank[cellOf[t]];
  return { boxes, cellOf };
}

/** One texture's triangles put in their cells' order, where they stand in `indices`; answers `[cell, triangles, ...]`. */
export function sortByCell(indices, start, count, cellOf, cells) {
  const first = start / 3, n = count / 3, sum = new Uint32Array(cells + 1);
  for (let t = 0; t < n; t++) sum[cellOf[first + t] + 1]++;
  const runs = [];
  for (let c = 0; c < cells; c++) { if (sum[c + 1]) runs.push(c, sum[c + 1]); sum[c + 1] += sum[c]; }
  const src = indices.slice(start, start + count);
  for (let t = 0; t < n; t++) {
    const to = start + sum[cellOf[first + t]]++ * 3;
    indices[to] = src[t * 3]; indices[to + 1] = src[t * 3 + 1]; indices[to + 2] = src[t * 3 + 2];
  }
  return Uint32Array.from(runs);
}

/** The draws of one texture under a mask (a byte a cell, 0: not drawn): `[first triangle, triangles, ...]`, from the texture's first. */
export function runsUnder(cellRuns, mask, out = [], many = false) {
  const near = many ? GAP_TRIS_MULTI : GAP_TRIS, most = many ? MOST_RUNS_MULTI : MOST_RUNS;
  out.length = 0;
  let at = 0, gap = 0;
  for (let i = 0; i < cellRuns.length; i += 2) {
    const n = cellRuns[i + 1];
    if (mask[cellRuns[i]]) {
      if (out.length && gap <= near) out[out.length - 1] += gap + n;
      else out.push(at, n);
      gap = 0;
    } else gap += n;
    at += n;
  }
  while (out.length > most * 2) {
    let k = 2, least = Infinity;
    for (let i = 2; i < out.length; i += 2) { const g = out[i] - out[i - 2] - out[i - 1]; if (g < least) { least = g; k = i; } }
    out[k - 1] = out[k] + out[k + 1] - out[k - 2];
    out.splice(k, 2);
  }
  return out;
}
