// TAMRIEL3 (2026-10-08, bible/03-World/Tamriel.md) - THE MAP FROM A TRACE OF THE LAND, pinned.
//
// PIN MOVED (LORE-LAND, DFF_Changes.md section 9 "Tamriel World Map 2.0"): the continent was traced from the player's own
// TMAP00I0.IMG and TAMRIEL2.IMG (ui/tamrielTrace.js) and the Bay's place on it searched for (fitBayToPicture). Both are
// gone: the trace is built from the shipped lore land seamed to the player's Bay (world/tamriel/loreTrace.js), and its fit
// is the lore land's own. What a trace DOES is as it was - every conversion, the ink, the ground and the raster follow
// the trace and the fit through two live homes (world/tamriel/tamrielLand.js, world/tamriel/tamrielFrame.js) - so those
// pins stand, on a synthetic trace; the tracer's own are the lore trace's now.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { bayOfReads, buildLoreTrace, loreFit, loreTraceAlone, preloadLoreTrace } from '../../src/world/tamriel/loreTrace.js';
import { LORE_LAND } from '../../src/world/tamriel/loreLandData.js';
import {
  PROVINCE_OF_ID, IMPERIAL_ID, seaDistanceField, setTamrielTrace, tamrielTrace, tamrielLandVersion,
  provinceKeyAt, coastDistanceAt,
} from '../../src/world/tamriel/tamrielLand.js';
import {
  BAY_ORIGIN, PIXELS_PER_PICTURE_UNIT, PICTURE_W, PICTURE_H, BAY_W, BAY_H, setTamrielFit, tamrielFit, tamrielSize,
  bayToTamriel, tamrielToBay, pictureToBay, bayToPicture, tamrielFrameInBay, bayPictureRect,
} from '../../src/world/tamriel/tamrielFrame.js';
import { provinceAt, coastDistance, PROVINCES, CITIES, provinceByKey } from '../../src/world/tamriel/tamrielGeography.js';
import { authoredHeightByte, tamrielHeightByte, tamrielClimateAt, dropGroundCache, groundCacheSize, SHORE_BYTE } from '../../src/world/tamriel/tamrielGround.js';
import { tamrielBiomeAt } from '../../src/world/tamriel/tamrielBiomes.js';   // TESA-BIOME: the zones the climate reads
import { rasterizeTamriel, PROVINCE_NONE } from '../../src/world/tamriel/tamrielRaster.js';
import { tracedChains, placeCity, buildTamrielInk, tamrielInkFor, CITY_SNAP_PX } from '../../src/ui/tamrielInk.js';
import { zoneLineOf } from '../../src/systems/wild/cyrodiilZone.js';   // ZONE-LINE: the Imperial Province's line
import { RACE_TEMPLATES } from '../../src/systems/races.js';
import { TerrainGenClient } from '../../src/world/terrain/terrainGenClient.js';
import { tamrielTraceOn } from '../../src/scenes/shared.js';
import { CLIMATES } from '../../src/formats/mapsFile.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

// ── FIXTURES: a trace, a cell a map square, its lands rectangles ───────────────────────────────────────
const W = PICTURE_W, H = PICTURE_H;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && y >= y0 && x < x1 && y < y1;
/** Breton 1 west, Redguard 2 under it, Nord 3 east; between Breton and Nord the Imperial Province, 9. */
const LANDS = { 1: rect(40, 30, 140, 90), 2: rect(40, 90, 140, 150), 3: rect(180, 30, 280, 90), 9: rect(140, 30, 180, 90) };
/** Water inside the lands: two lakes in Breton's, a pond in Redguard's. */
const WATER = [rect(50, 36, 56, 42), rect(70, 40, 74, 44), rect(60, 100, 66, 106)];
function fixture() {
  const land = new Uint8Array(W * H), province = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (WATER.some((w) => w(x, y))) continue;
    for (const id in LANDS) if (LANDS[id](x, y)) { land[y * W + x] = 1; province[y * W + x] = Number(id); }
  }
  return { w: W, h: H, land, province };
}
const count = (arr, v) => { let n = 0; for (const a of arr) if (a === v) n++; return n; };

afterEach(() => { setTamrielTrace(null); setTamrielFit(null); dropGroundCache(); });

// ── THE TRACE ────────────────────────────────────────────────────

/** A Bay of our own: High Rock's land (region 17, Daggerfall) to y 200, a channel of sea, Hammerfell's (20, Sentinel) from y 300. */
const BAY = bayOfReads({ landAt: (x, y) => y < 200 || y >= 300, heightAt: () => 40, regionAt: (x, y) => (y < 250 ? 17 : 20) });

test('TAMRIEL3 trace: the lore land is the frame\'s own grid, a trace numbers its provinces by the race ids with the Imperial Province their ninth, and every one of the nine has land', () => {
  assert.deepEqual(RACE_TEMPLATES.slice(0, 8).map((r) => r.id), [1, 2, 3, 4, 5, 6, 7, 8], 'the picker\'s indices');   // PIN MOVED (DFF, the playable Imperial and Orc): the classic eight first
  for (const r of RACE_TEMPLATES.slice(0, 8)) assert.equal(provinceByKey(PROVINCE_OF_ID[r.id])?.race, r.key, `${r.key} names ${PROVINCE_OF_ID[r.id]}`);
  assert.equal(IMPERIAL_ID, 9); assert.equal(PROVINCE_OF_ID[9], 'Imperial');
  assert.equal(LORE_LAND.pictureWidth, PICTURE_W); assert.equal(LORE_LAND.pictureHeight, PICTURE_H);
  assert.deepEqual(loreFit(LORE_LAND), { ox: BAY_ORIGIN.x, oy: BAY_ORIGIN.y, ppu: PIXELS_PER_PICTURE_UNIT }, 'the fit is the frame\'s own, to the bit: no search');
  const t = loreTraceAlone(LORE_LAND);
  assert.equal(t.w, W); assert.equal(t.h, H); assert.equal(t.labels.length, W * H * t.cellsPerUnit ** 2);
  for (let id = 1; id <= 9; id++) assert.ok(count(t.province, id) > 500, `${PROVINCE_OF_ID[id]} has ${count(t.province, id)} squares`);
  let split = 0, dry = 0;
  for (let i = 0; i < t.land.length; i++) if (!t.land[i] !== !t.province[i]) split++;
  for (let i = 0; i < t.labels.length; i++) if (!t.labels[i] && t.relief[i]) dry++;
  assert.equal(split, 0, 'a square is land where it is a province\'s, and sea where it is none\'s');
  assert.equal(dry, 0, 'no fine cell stands over the sea without a province');
});

test('TAMRIEL3 trace: the player\'s own Bay is seamed in - inside its rectangle the land, the sea and the provinces are the Bay\'s, by its regions\' people - and the preload with no store answers that trace and the lore land\'s fit', async () => {
  const t = buildLoreTrace(LORE_LAND, BAY);
  const at = (x, y) => { const [px, py] = bayToPicture(x, y), i = Math.floor(py) * t.w + Math.floor(px); return [t.land[i], t.province[i]]; };
  for (const x of [100, 500, 900]) {
    assert.deepEqual(at(x, 100), [1, 1], `High Rock at ${x}`);
    assert.deepEqual(at(x, 250), [0, 0], `the channel at ${x}`);
    assert.deepEqual(at(x, 400), [1, 2], `Hammerfell at ${x}`);
  }
  const { trace, fit } = await preloadLoreTrace(BAY, { store: null });
  assert.deepEqual(fit, loreFit(LORE_LAND));
  assert.ok(Buffer.from(trace.land.buffer).equals(Buffer.from(t.land.buffer)) && Buffer.from(trace.labels.buffer).equals(Buffer.from(t.labels.buffer)), 'the same Bay, the same trace');
});

// ── THE LAND MODULE ──────────────────────────────────────────────

test('TAMRIEL3 land: the distance field is the chamfer 3-4 over 3 - zero at sea, one a step inland, the diagonal 4/3 - and the install keeps its own; null is the authored shape; the version moves on every install', () => {
  const w = 5, h = 5;
  const land = new Uint8Array(w * h).fill(1);
  for (let x = 0; x < w; x++) { land[x] = 0; land[(h - 1) * w + x] = 0; }
  for (let y = 0; y < h; y++) { land[y * w] = 0; land[y * w + w - 1] = 0; }
  const d = seaDistanceField(land, w, h);
  assert.equal(d[0], 0); assert.equal(d[1 * w + 1], 1); assert.equal(d[2 * w + 2], 2); assert.equal(d[1 * w + 2], 1);
  const one = new Uint8Array([0, 0, 0, 0, 1, 0, 0, 0, 0]);
  assert.equal(seaDistanceField(one, 3, 3)[4], 1);
  const corner = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 1, 0]);   // the only sea south-east: the backward pass's diagonal
  assert.ok(Math.abs(seaDistanceField(corner, 3, 3)[4] - 4 / 3) < 1e-6, 'the diagonal is 4/3, not two steps');
  assert.ok(Math.abs(seaDistanceField(corner, 3, 3)[0] - (4 + 4) / 3) < 1e-6);
  const v0 = tamrielLandVersion();
  assert.equal(tamrielTrace(), null);
  setTamrielTrace({ w, h, land, province: new Uint8Array(w * h).fill(3) });
  assert.equal(tamrielLandVersion(), v0 + 1);
  assert.ok(tamrielTrace().dist instanceof Float32Array, 'the field made at install');
  assert.equal(tamrielTrace().dist[2 * w + 2], 2);
  assert.equal(provinceKeyAt(0.5, 0.5), null, 'the land mask decides: a province byte under sea is no province');
  assert.equal(provinceKeyAt(2.5, 2.5), 'Skyrim');
  setTamrielTrace({ w: 2, h: 2, land: new Uint8Array(3), province: new Uint8Array(3) });
  assert.equal(tamrielTrace(), null, 'a malformed trace is none');
  assert.equal(tamrielLandVersion(), v0 + 2);
  setTamrielTrace(null);
  assert.equal(tamrielLandVersion(), v0 + 3);
});

test('TAMRIEL3 land: provinceKeyAt and coastDistanceAt answer the trace where one is set - the key by id, null at sea and off the grid, the distance bilinear - and the authored rings and edges else', () => {
  assert.equal(provinceKeyAt(105, 74), provinceAt(105, 74)?.key, 'authored: the rings');
  assert.equal(provinceKeyAt(105, 74), 'HighRock');
  assert.equal(coastDistanceAt(105, 74), coastDistance(105, 74));
  setTamrielTrace(fixture());
  assert.equal(provinceKeyAt(90.4, 60.9), 'HighRock');
  assert.equal(provinceKeyAt(90, 120), 'Hammerfell');
  assert.equal(provinceKeyAt(230, 60), 'Skyrim');
  assert.equal(provinceKeyAt(160, 60), 'Imperial');
  assert.equal(provinceKeyAt(20, 100), null, 'sea');
  assert.equal(provinceKeyAt(-1, 5), null); assert.equal(provinceKeyAt(W, 5), null); assert.equal(provinceKeyAt(5, H), null);
  assert.equal(provinceKeyAt(W + 90, 59), null, 'past the east edge is not the next row\'s land');
  assert.equal(coastDistanceAt(20, 100), 0);
  assert.equal(coastDistanceAt(40.5, 60.5), 1, 'the first pixel in');
  assert.ok(Math.abs(coastDistanceAt(41, 60.5) - 1.5) < 1e-6, 'halfway between the first and second pixel');
  assert.ok(coastDistanceAt(90, 60) > 20, 'deep inland');
  assert.equal(coastDistanceAt(-3, -3), coastDistanceAt(0.5, 0.5), 'clamped to the grid');
});

// ── THE LIVE FRAME ───────────────────────────────────────────────

test('TAMRIEL3 frame: every conversion reads the live fit - the defaults until one is set, the pair after, the defaults again on null or a bad pair - and the inverses hold at any fit', () => {
  assert.deepEqual(tamrielFit(), { ox: BAY_ORIGIN.x, oy: BAY_ORIGIN.y, ppu: PIXELS_PER_PICTURE_UNIT });
  assert.deepEqual(tamrielSize(), { w: PICTURE_W * PIXELS_PER_PICTURE_UNIT, h: PICTURE_H * PIXELS_PER_PICTURE_UNIT });
  setTamrielFit({ ox: 900, oy: 720, ppu: 18 });
  assert.deepEqual(tamrielFit(), { ox: 900, oy: 720, ppu: 18 });
  assert.deepEqual(tamrielSize(), { w: 320 * 18, h: 256 * 18 });
  assert.deepEqual(bayToTamriel(0, 0), [900, 720]);
  assert.deepEqual(tamrielToBay(900, 720), [0, 0]);
  assert.deepEqual(pictureToBay(50, 40), [0, 0]);
  assert.deepEqual(bayToPicture(0, 0), [50, 40]);
  assert.deepEqual(bayToPicture(BAY_W, BAY_H), [50 + 1000 / 18, 40 + 500 / 18]);
  assert.deepEqual(tamrielFrameInBay(), { x0: -900, y0: -720, w: 5760, h: 4608 });
  assert.deepEqual(bayPictureRect(), { x0: 50, y0: 40, x1: 50 + 1000 / 18, y1: 40 + 500 / 18 });
  for (const [x, y] of [[0, 0], [999, 499], [-1200, 2000]]) {
    const [px, py] = bayToPicture(x, y); const [bx, by] = pictureToBay(px, py);
    assert.ok(Math.abs(bx - x) < 1e-9 && Math.abs(by - y) < 1e-9);
  }
  setTamrielFit({ ox: NaN, oy: 1, ppu: 18 });
  assert.deepEqual(tamrielFit(), { ox: BAY_ORIGIN.x, oy: BAY_ORIGIN.y, ppu: PIXELS_PER_PICTURE_UNIT }, 'a bad pair is the defaults');
  setTamrielFit({ ox: 1, oy: 1, ppu: 0 });
  assert.equal(tamrielFit().ppu, PIXELS_PER_PICTURE_UNIT, 'a zero scale is the defaults');
  setTamrielFit({ ox: 900, oy: 720, ppu: 18 });
  setTamrielFit(null);
  assert.deepEqual(tamrielFit(), { ox: BAY_ORIGIN.x, oy: BAY_ORIGIN.y, ppu: PIXELS_PER_PICTURE_UNIT });
  assert.equal(PICTURE_W, 320); assert.equal(PICTURE_H, 256);
});

// ── THE GROUND AND THE RASTER ON THE TRACE ───────────────────────

test('TAMRIEL3 ground: with a trace set the height law and the climate read the picture\'s land - sea 0 where the picker claimed sea, the province\'s climate on its land, the Imperial Province Woodlands - and the raster follows at the live scale', () => {
  setTamrielTrace(fixture());
  setTamrielFit({ ox: 50 * 18, oy: 40 * 18, ppu: 18 });
  assert.equal(authoredHeightByte(20, 100), 0, 'sea');
  assert.ok(authoredHeightByte(90, 60) >= SHORE_BYTE, 'Breton land');
  assert.ok(authoredHeightByte(40.5, 60.5) < authoredHeightByte(90, 60), 'rising inland from the picture\'s own coast');
  // a Bay pixel just west of the Bay: picture (50 - 1/18, ...) = sea in the fixture? x=49.9 -> land of Breton (40..140)
  const [px, py] = bayToPicture(-2 + 0.5, 100 + 0.5);
  assert.ok(px < 50 && px > 40, 'west of the Bay, on Breton land');
  assert.ok(tamrielHeightByte(-2, 100) >= SHORE_BYTE);
  // PIN MOVED (TESA-BIOME, bible/03-World/Tamriel-Biomes.md): the climate is the picture's province's ZONE's - its land the
  // trace's, its zone the nearest seed of that province (world/tamriel/tamrielBiomes.js)
  // AUDIT TESA-BIOME P6: named - the fixture's west of the Bay is Northpoint's coast, its south Hammerfell's Alik'r,
  // its Imperial remainder the Jerall's highlands (the seeds stood on the fixture's land)
  assert.equal(tamrielBiomeAt(-2, 100)?.key, 'highRockNorthpoint');
  assert.equal(tamrielClimateAt(-2, 100), CLIMATES.Woodlands, 'one of High Rock\'s zones');
  assert.equal(tamrielBiomeAt(720, 1440)?.key, 'hammerfellAlikr');   // PIN MOVED (LORE-LAND): the zones' seeds stand on the lore land's ground, and the Alik'r's is the nearest here
  assert.equal(tamrielClimateAt(720, 1440), CLIMATES.Desert, 'the picture\'s Hammerfell is a zone of Hammerfell\'s');
  assert.notEqual(provinceByKey('Hammerfell').climate, CLIMATES.Woodlands);
  assert.equal(tamrielClimateAt(Math.round((20 - 50) * 18), Math.round((100 - 40) * 18)), CLIMATES.Ocean, 'the fixture\'s sea');
  assert.equal(tamrielBiomeAt(Math.round((160 - 50) * 18), Math.round((60 - 40) * 18))?.key, 'cyrodiilJerall');
  assert.equal(tamrielClimateAt(Math.round((160 - 50) * 18), Math.round((60 - 40) * 18)), CLIMATES.MountainWoods, 'the Imperial remainder: a zone of Cyrodiil\'s');
  const r = rasterizeTamriel({ cell: 18 });
  assert.equal(r.width, 320); assert.equal(r.height, 256, 'one cell a picture pixel at the live scale');
  assert.equal(r.province[100 * 320 + 20], PROVINCE_NONE);
  assert.equal(r.heightBytes[100 * 320 + 20], 0);
  assert.equal(r.climate[100 * 320 + 20], CLIMATES.Ocean);
  assert.equal(r.province[60 * 320 + 90], PROVINCES.findIndex((p) => p.key === 'HighRock'));
  assert.equal(r.climate[60 * 320 + 160], CLIMATES.Woodlands);
  assert.ok(r.heightBytes[60 * 320 + 90] >= SHORE_BYTE);
  assert.equal(r.province[60 * 320 + 40], PROVINCES.findIndex((p) => p.key === 'HighRock'), 'the first land cell at the live scale');
  assert.equal(r.province[60 * 320 + 39], PROVINCE_NONE);
  assert.equal(r.province[60 * 320 + 139], PROVINCES.findIndex((p) => p.key === 'HighRock'));
  assert.equal(r.province[60 * 320 + 140], PROVINCES.findIndex((p) => p.key === 'Imperial'), 'the border, to the cell');
  assert.equal(r.province[120 * 320 + 139], PROVINCES.findIndex((p) => p.key === 'Hammerfell'));
  assert.equal(r.province[120 * 320 + 140], PROVINCE_NONE, 'the last land cell at the live scale');
  assert.ok(py > 0);
});

// ── THE INK ON THE TRACE ─────────────────────────────────────────

test('TAMRIEL3 ink: tracedChains links the land mask\'s pixel edges into coast chains and the province changes into border chains, in Bay coordinates at the live fit, softened; a label a province at its clearest point', () => {
  const trace = fixture();
  setTamrielTrace(trace);
  setTamrielFit({ ox: 50 * 18, oy: 40 * 18, ppu: 18 });
  const ch = tracedChains(trace);
  // PIN MOVED (ZONE-LINE, bible/11-Multiplayer/Wild-Zone.md section 27): the Imperial Province's own coast is the open zone's
  // line - the continent's coast (Breton, the Imperial Province, Nord and Redguard joined) in two pieces ending on the
  // province's corners, the line's two coast runs (its north and south shores), two lakes, the pond
  assert.equal(ch.coast.length, 7, `${ch.coast.length} coast chains: the continent's two pieces, the Imperial Province's two shores, two lakes, the pond`);
  const zone = zoneLineOf(trace);
  assert.equal(zone.coast.length, 2);
  for (const run of zone.coast) assert.ok(ch.coast.includes(run), 'the zone\'s shore the ink\'s');
  for (const c of ch.coast) for (const p of c) {
    const [px, py] = bayToPicture(p.x, p.y);
    assert.ok(px >= 39 && px <= 281 && py >= 29 && py <= 151, 'every coast point on the lands\' outline');
  }
  assert.ok(ch.borders.length >= 1 && ch.borders.length <= 3, `${ch.borders.length} border chains: Breton|Redguard, Breton|Imperial, Imperial|Nord, meeting at one point`);
  const online = (p) => { const [px, py] = bayToPicture(p.x, p.y); return Math.abs(py - 90) < 1.5 || Math.abs(px - 140) < 1.5 || Math.abs(px - 180) < 1.5; };
  for (const c of ch.borders) for (const p of c) assert.ok(online(p), 'every border point on one of the three province changes - a land-land edge within a province is no border');
  const bpts = ch.borders.flat().map((p) => bayToPicture(p.x, p.y));
  assert.ok(bpts.some(([px]) => px < 42) && bpts.some(([px, py]) => Math.abs(py - 90) < 1.5 && px > 138), 'Breton|Redguard from coast to the meeting point');
  assert.ok(bpts.some(([px, py]) => Math.abs(px - 180) < 1.5 && py < 32), 'Imperial|Nord up to the coast');
  assert.deepEqual(ch.labels.map((l) => l.key).sort(), ['Hammerfell', 'HighRock', 'Imperial', 'Skyrim']);
  const hr = ch.labels.find((l) => l.key === 'HighRock');
  assert.ok(hr.px > 60 && hr.px < 120 && hr.py > 40 && hr.py < 80, 'the label deep in its land');
  // PIN MOVED (SMOOTH-LAND, test/world/smoothland.test.js): the coast the land's smooth law's own line at the map's pixel -
  // a straight run thinned to its ends, a corner a curve of its points (the zone's own runs whole)
  const pts = ch.coast.reduce((n, c) => n + c.length, 0);
  assert.ok(pts > 200 && pts < 2500, `${pts} points: the rectangles' runs thinned, their corners curves`);
  const run = ch.coast.flat().filter((p) => { const [px, py] = bayToPicture(p.x, p.y); return Math.abs(py - 30) < 0.01 && px > 60 && px < 120; });
  assert.ok(run.length <= 2, `the north coast's straight run between its ends (${run.length} points on it)`);
});

test('TAMRIEL3 ink: placeCity keeps a city on its own province\'s land, moves one within CITY_SNAP_PX onto it, leaves one further off; and on the authored shape every city stands where it is', () => {
  assert.equal(CITY_SNAP_PX, 10);
  for (const c of CITIES) assert.deepEqual(placeCity(c), c.at, `${c.name} stands (authored)`);
  assert.equal(placeCity({ name: 'x', province: 'Skyrim', at: [0, 0] }), null, 'off any land, no trace: nothing to snap to');
  let wx = 105; while (provinceAt(wx, 74)?.key === 'HighRock') wx--;
  assert.equal(provinceAt(wx, 74), null, 'the authored sea west of High Rock');
  assert.equal(placeCity({ name: 'y', province: 'HighRock', at: [wx, 74] }), null, 'on the authored shape nothing snaps: a city stands or is off');
  setTamrielTrace(fixture());
  assert.deepEqual(placeCity({ name: 'a', province: 'HighRock', at: [90, 60] }), [90, 60]);
  const moved = placeCity({ name: 'b', province: 'HighRock', at: [36, 60] });
  assert.ok(moved && moved[0] >= 40 && moved[0] < 41 && Math.abs(moved[1] - 60.5) < 1e-9, `snapped east onto the land: ${moved}`);
  assert.equal(placeCity({ name: 'c', province: 'HighRock', at: [20, 60] }), null, '20 px out is left off');
  assert.deepEqual(placeCity({ name: 'c7', province: 'HighRock', at: [33, 23] }), [40.5, 30.5], '7 by 7 (9.9 px) reaches the corner');
  assert.equal(placeCity({ name: 'c8', province: 'HighRock', at: [32, 22] }), null, '8 by 8 (11.3 px) is past the reach, square or not');
  assert.deepEqual(placeCity({ name: 'd', province: 'Imperial', at: [160, 60] }), [160, 60]);
  const wrong = placeCity({ name: 'e', province: 'Skyrim', at: [90, 60] });
  assert.equal(wrong, null, 'on another province\'s land, no Skyrim within reach');
});

test('TAMRIEL3 ink: the built model on a trace is the traced coast and borders (clipped outside the Bay), every province of the trace named, a sea name on the picture\'s land dropped, the cities placed, and `traced`/`version` reported; the cache rebuilds when the version moves', () => {
  const plain = buildTamrielInk();
  assert.equal(plain.traced, false);
  assert.equal(plain.provinces.length, PROVINCES.length);
  setTamrielTrace(fixture());
  setTamrielFit({ ox: 50 * 18, oy: 40 * 18, ppu: 18 });
  const ink = buildTamrielInk();
  assert.equal(ink.traced, true);
  assert.equal(ink.version, tamrielLandVersion());
  assert.deepEqual(ink.provinces.map((p) => p.key).sort(), ['Hammerfell', 'HighRock', 'Imperial', 'Skyrim']);
  assert.equal(ink.provinces.find((p) => p.key === 'Sumurset'), undefined, 'a province the picture has no land for is not named');
  assert.equal(ink.provinces.find((p) => p.key === 'Imperial').name, 'Imperial Province');
  for (const c of ink.coast) for (const p of c) assert.ok(!(p.x > 1e-9 && p.y > 1e-9 && p.x < BAY_W - 1e-9 && p.y < BAY_H - 1e-9), 'no coast on the Bay (a lake under it is cut; a cut end lies on the edge)');
  assert.ok(ink.borders.length >= 1);
  for (const c of ink.cities) { assert.ok(c.province, 'placed'); assert.ok(!(c.x >= 0 && c.y >= 0 && c.x < BAY_W && c.y < BAY_H)); }
  for (const s of ink.seas) assert.equal(provinceKeyAt(...bayToPicture(s.x, s.y)), null, `${s.name} named at sea`);
  for (const c of ink.carets) assert.ok(provinceKeyAt(...bayToPicture(c.x, c.y)), 'a caret only on the picture\'s land');
  const model = { coast: [] };
  const a = tamrielInkFor(model);
  assert.equal(tamrielInkFor(model), a, 'one model a trace');
  setTamrielTrace(tamrielTrace());
  const b = tamrielInkFor(model);
  assert.notEqual(a, b, 'rebuilt when the version moves');
  assert.equal(b.version, tamrielLandVersion());
});

// ── THE CLIENT, THE WORKER, THE DOOR, THE HOST ────────────────────

test('TAMRIEL3 worker: setTamriel sets the trace and the fit on the host\'s modules, drops the ground cache, and posts copies of the arrays with the fit to the worker (transferred); the worker sets its own the same way', () => {
  const posted = [];
  const factory = () => ({ postMessage: (m, t) => posted.push({ m, t }), terminate() {}, onmessage: null, onerror: null });
  const c = new TerrainGenClient({ woods: { getHeightMapValue: () => 0 }, woodsBytes: new Uint8Array(16), workerFactory: factory });
  const trace = fixture();
  tamrielHeightByte(-2, 100);
  assert.ok(groundCacheSize() > 0);
  c.setTamriel({ trace, fit: { ox: 900, oy: 720, ppu: 18 } });
  assert.equal(groundCacheSize(), 0, 'the ground\'s cache dropped: every byte it held was the authored shape\'s');
  assert.equal(tamrielTrace().land, trace.land, 'set here');
  assert.deepEqual(tamrielFit(), { ox: 900, oy: 720, ppu: 18 });
  // PIN MOVED (MAP-WATERS): the trace's message is no longer the last - the waters' ask follows it, the map's copy of
  // the law compiled on the far side once the trace stands there (answered 'watersInk')
  assert.deepEqual(posted[posted.length - 1], { m: { t: 'waters' }, t: undefined }, 'the waters asked after the trace');
  const last = posted[posted.length - 2];
  assert.equal(last.m.t, 'tamriel');
  assert.deepEqual(last.m.fit, { ox: 900, oy: 720, ppu: 18 });
  assert.equal(last.m.trace.w, W); assert.equal(last.m.trace.h, H);
  assert.notEqual(last.m.trace.land, trace.land, 'a copy crosses; the host keeps its own');
  assert.deepEqual(last.t, [last.m.trace.land.buffer, last.m.trace.province.buffer], 'transferred');
  assert.equal(last.m.trace.dist, undefined, 'the field is remade on the far side');
  c.setTamriel({ trace: null, fit: null });
  assert.equal(tamrielTrace(), null); assert.equal(tamrielFit().ppu, PIXELS_PER_PICTURE_UNIT);
  assert.deepEqual(posted[posted.length - 2], { m: { t: 'tamriel', trace: null, fit: null }, t: [] });
  const bare = new TerrainGenClient({ woods: { getHeightMapValue: () => 0 }, woodsBytes: null });
  bare.setTamriel({ trace, fit: { ox: 1, oy: 2, ppu: 18 } });
  assert.equal(tamrielFit().ox, 1, 'the fallback kernel\'s own state, no worker');
  const worker = read('src/world/terrain/terrainGenWorker.js');
  assert.match(worker, /if \(m\.t === 'tamriel'\) \{ setTamrielTrace\(m\.trace \?\? null\); setTamrielFit\(m\.fit \?\? null\); dropGroundCache\(\); return; \}/);
  const land = read('src/world/tamriel/tamrielLand.js');
  for (const bad of ['document', 'globalThis.', 'fetch(', 'localStorage', 'getPref', 'ImgFile']) assert.ok(!land.includes(bad), `pure: no ${bad}`);
});

test('TAMRIEL3 door: `?tamrieltrace=off` keeps the authored shape, and nothing else does; no row (a door for a day the trace reads a picture wrong)', () => {
  assert.equal(tamrielTraceOn(''), true);
  assert.equal(tamrielTraceOn('?tamriel=off'), true);
  assert.equal(tamrielTraceOn('?tamrieltrace=off'), false);
  assert.equal(tamrielTraceOn('?x=1&tamrieltrace=off'), false);
  assert.equal(tamrielTraceOn('?tamrieltrace=on'), true);
  const features = read('src/systems/features.js');
  assert.ok(!features.includes('tamrielTrace'), 'no Features row');
});

test('TAMRIEL3 host: the world host builds the trace after the travel art from the Bay as its files came, by the one water law, installs it and its fit through the client, and resets the stream\'s frame; a land that will not load leaves the authored shape and says so; the held map\'s static key carries the version', () => {
  const src = read('src/scenes/world.js');
  // PIN MOVED (LORE-LAND): the lore land seamed to the Bay, where the two picture files were traced and the Bay's fit searched for
  assert.match(src, /import \{ preloadLoreTrace, bayOfReads \} from '\.\.\/world\/tamriel\/loreTrace\.js';/);
  assert.match(src, /import \{ tamrielLandVersion \} from '\.\.\/world\/tamriel\/tamrielLand\.js';/);   // PIN MOVED (WW2): the picture's version, for a theatre's gate scan
  const i = src.indexOf('if (tamrielTraceOn()) {');
  assert.ok(i > 0);
  const block = src.slice(i, src.indexOf('preloadTravelControlArt({', i));
  assert.match(block, /const filedWoods = \(x, y\) => filedHeight\(x, y, woods\.getHeightMapValue\(x, y\)\);/, 'the files as they came');   // PIN MOVED (AUDIT FOUNDATION II L1)
  assert.match(block, /preloadLoreTrace\(bayOfReads\(\{ landAt: \(x, y\) => !isWaterPixel\(filedClimate\(x, y, maps\.getClimateIndex\(x, y\)\), filedWoods\(x, y\)\), heightAt: filedWoods, regionAt: \(x, y\) => maps\.getRegionIndexAt\(x, y\) \}\)\)\.then\(\(\{ trace, fit \}\) => \{/, 'the Bay\'s land by the one water law');
  assert.match(block, /trace = keepTwoLands\(trace\);[^\n]*\n\s*terrainGen\.setTamriel\(\{ trace, fit \}\);/, 'TWO-LANDS: the two lands kept before any reader has it');
  assert.match(block, /StreamingWorldState\.frame = tamrielLand \? tamrielFrameInBay\(\) : null;/, 'the stream\'s frame at the new fit');
  assert.match(block, /\.catch\(\(e\) => console\.warn\('\[tamriel\] the lore land did not load; the authored continent stands:'/);
  assert.match(block, /\.finally\(\(\) => arenaTraceLanded\(\)\)/, 'landed or not, the boot goes on');
  assert.equal((src.match(/tamrielTraceOn\(\)/g) ?? []).length, 1, 'the door read once');
  assert.ok(src.indexOf('preloadTravelMapArt(') < i, 'after the travel art');
  const held = read('src/ui/heldMap.js');
  assert.match(held, /tamrielLandVersion\(\),   \/\/ TAMRIEL3/, 'the sheet repaints when the trace lands');
  const ground = read('src/world/tamriel/tamrielGround.js');
  assert.match(ground, /import \{ provinceKeyAt, coastDistanceAt, coastDepthAt, tamrielTrace \} from '\.\/tamrielLand\.js';/);   // PIN MOVED (TESA x AUDIT TESA II): the trace's straits ask whether it stands; PIN MOVED (SMOOTH-LAND): the land's smooth law and its waterline, CYRODIIL-SHORES' lakes folded into it
  assert.ok(!/\bprovinceAt\(|\bcoastDistance\(/.test(ground), 'the ground reads the land module, never the authored rings directly');
  const raster = read('src/world/tamriel/tamrielRaster.js');
  assert.match(raster, /import \{ provinceKeyAt \} from '\.\/tamrielLand\.js';/);
  assert.match(raster, /const \{ ox, oy \} = tamrielFit\(\);/);
  const client = read('src/world/terrain/terrainGenClient.js');
  assert.match(client, /import \{ setTamrielTrace \} from '\.\.\/tamriel\/tamrielLand\.js';/);
});
