// THE TWO LANDS (Daggerfall Ultimate): High Rock and Hammerfell and open sea - the land, the places, the capitals, the ink, the sheet.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { provinceAt } from '../../src/world/tamriel/tamrielGeography.js';
import { PROVINCE_OF_ID, provinceKeyAt, setTamrielTrace, tamrielLandVersion } from '../../src/world/tamriel/tamrielLand.js';
import { bayToPicture, inBay, setTamrielFit, tamrielFrameInBay } from '../../src/world/tamriel/tamrielFrame.js';
import { keepTwoLands, keepsProvince, setTwoLands, tamrielSheetFrame, TWO_LANDS } from '../../src/world/tamriel/twoLands.js';
import { tamrielHeightByte, dropGroundCache } from '../../src/world/tamriel/tamrielGround.js';
import { tamrielBiomeAt } from '../../src/world/tamriel/tamrielBiomes.js';
import { arenaPixels, arenaPlaces, setArenaStanding } from '../../src/world/arenaPlaces.js';
import { CAPITALS, capitalPixel, setCapitalsStanding } from '../../src/world/tamrielCapitals.js';
import { buildTamrielInk } from '../../src/ui/tamrielInk.js';
import { tamrielWaters } from '../../src/world/tamriel/tamrielWaters.js';

const W = 320, H = 200, ID = Object.fromEntries(Object.entries(PROVINCE_OF_ID).map(([i, k]) => [k, Number(i)]));
function whole() {
  const land = new Uint8Array(W * H), province = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = provinceAt(x + 0.5, y + 0.5)?.key; if (k) { land[y * W + x] = 1; province[y * W + x] = ID[k]; } }
  return { w: W, h: H, land, province, relief: null, cacheKey: 'tr:1' };
}
const WHOLE = whole();
afterEach(() => { setTwoLands(false); setArenaStanding(false); setCapitalsStanding(false); setTamrielTrace(null); setTamrielFit(null); dropGroundCache(); });
const stand = () => { setTamrielTrace(keepTwoLands(WHOLE)); setTamrielFit(null); dropGroundCache(); setArenaStanding(true); setCapitalsStanding(true); };

test('off, the trace is the whole continent\'s own', () => {
  assert.equal(keepTwoLands(WHOLE), WHOLE);
  assert.ok(keepsProvince('Morrowind'));
  setTamrielTrace(WHOLE);
  assert.deepEqual(tamrielSheetFrame(), tamrielFrameInBay());
});

test('on, only the two stand: the rest is sea, and the whole trace is not touched', () => {
  setTwoLands(true);
  const before = WHOLE.land.reduce((a, b) => a + b, 0), t = keepTwoLands(WHOLE);
  assert.equal(WHOLE.land.reduce((a, b) => a + b, 0), before);
  assert.notEqual(t.cacheKey, WHOLE.cacheKey);
  assert.deepEqual([...new Set(t.province)].sort(), [0, 1, 2]);
  stand();
  const seen = new Set();
  for (let y = 0.5; y < H; y += 1) for (let x = 0.5; x < W; x += 1) { const k = provinceKeyAt(x, y); if (k) seen.add(k); }
  assert.deepEqual([...seen].sort(), [...TWO_LANDS].sort());
});

test('the places, the capitals and the ink are the two lands\'', () => {
  const full = (setTamrielTrace(WHOLE), arenaPlaces().places.length);
  setTwoLands(true); stand();
  const places = arenaPlaces().places;
  assert.ok(places.length > 10 && places.length < full);
  assert.deepEqual([...new Set(places.map((p) => p.province))].filter((k) => !TWO_LANDS.includes(k)), []);
  for (const p of arenaPixels().stood) assert.ok(TWO_LANDS.includes(provinceKeyAt(...bayToPicture(p.bx + 0.5, p.by + 0.5))), p.name);
  for (const c of CAPITALS) if (!TWO_LANDS.includes(c.province)) assert.equal(capitalPixel(c), null, c.name);
  const ink = buildTamrielInk();
  assert.deepEqual(ink.provinces.map((p) => p.key).sort(), [...TWO_LANDS].sort());
  assert.ok(ink.cities.length && ink.cities.every((c) => TWO_LANDS.includes(c.province)));
  const f = ink.frame, all = tamrielFrameInBay();
  assert.ok(f.w < all.w * 0.6 && f.h < all.h * 0.8, `${f.w} x ${f.h} of ${all.w} x ${all.h}`);
  assert.ok(f.x0 <= 0 && f.y0 <= 0 && f.x0 + f.w >= 1000 && f.y0 + f.h >= 500, 'the Bay whole on it');
  for (const l of [ink.coast, ink.borders]) for (const c of l) for (const p of c) assert.ok(p.x >= f.x0 && p.x <= f.x0 + f.w && p.y >= f.y0 && p.y <= f.y0 + f.h);
  for (const s of ink.seas) assert.ok(s.x >= f.x0 && s.x < f.x0 + f.w && s.y >= f.y0 && s.y < f.y0 + f.h, s.name);
  assert.ok(ink.carets.every((c) => keepsProvince(provinceKeyAt(...bayToPicture(c.x, c.y)))));
});

test('the ground past the two is sea all over, and the rivers with it', () => {
  setTwoLands(true); stand();
  const all = tamrielFrameInBay();
  let land = 0;
  for (let y = all.y0 + 20; y < all.y0 + all.h; y += 97) for (let x = all.x0 + 20; x < all.x0 + all.w; x += 97) {
    if (inBay(x, y)) continue;
    const h = tamrielHeightByte(Math.floor(x), Math.floor(y)); tamrielBiomeAt(Math.floor(x), Math.floor(y));
    const k = provinceKeyAt(...bayToPicture(Math.floor(x) + 0.5, Math.floor(y) + 0.5));
    if (k) land++; else if (Math.floor(x) > 1100 && Math.floor(y) > 700) assert.ok(h <= 2, `${x},${y}: ${h}`);
  }
  assert.ok(land > 20);
  const w = tamrielWaters();
  for (const r of w?.rivers ?? []) assert.ok(keepsProvince(provinceKeyAt(...bayToPicture(r.pts[0], r.pts[1]))) || inBay(r.pts[0], r.pts[1]) || !provinceKeyAt(...bayToPicture(r.pts[0], r.pts[1])), r.key);
  console.log('rivers', w?.rivers.length, 'lakes', w?.lakes.length, tamrielLandVersion());
});
