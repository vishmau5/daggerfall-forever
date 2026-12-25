// SNOW-AHEAD (Daggerfall Ultimate; src/scenes/snowCoverHost.js) - THE SNOW'S NEXT POINTS ARE MADE BEFORE THEY ARE WANTED.
// The relief lands after the boot and the lattice forgets the old land's points: the window went on with them until the
// player crossed a lattice cell, then made all 121 in one frame and ran a year of weather for each - four heavy seconds on
// the first ride out of every game. Held here: they are made again while the window stands, a little a frame, and so is
// the edge walked toward; it is the same snow; off a phone nothing is made ahead; a leap across the map is no way walked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSnowCoverHost, SNOW_AHEAD_MS, SNOW_COVER } from '../../src/scenes/snowCoverHost.js';
import { SnowpackLattice } from '../../src/systems/weather/snowpack.js';
import { setAirGround } from '../../src/systems/weather/airTemperature.js';
import { CLIMATES } from '../../src/formats/mapsFile.js';

const woods = () => CLIMATES.Woodlands;
const T = (406 * 360 + 330) * 1440 + 600;   // deep in the winter half: snow to compare
/** The one clock: an ask of it, and each pixel's highest ground read, take their time. */
const clock = { ms: 0 };
const land = { version: 1, lift: 0 };
const air = () => { land.version = 1; land.lift = 0; setAirGround({ climateAt: woods, groundAt: () => 0, version: () => land.version, topAt: (px, py) => { clock.ms += 0.01; return 300 + land.lift + ((px * 7 + py * 3) % 9) * 80; } }); };

/** A host and a clock that runs `step` ms an ask. */
function hostOf(aheadMs) {
  const state = { compensation: [0, 0, 0], mapOrigin: { x: 200, y: 100 }, current: { x: 200, y: 100 }, pixelTranslation: (px, py, out = [0, 0, 0]) => { out[0] = (px - 200) * 819.2; out[1] = 0; out[2] = (100 - py) * 819.2; return out; } };
  const host = createSnowCoverHost({ renderer: { tileArrays: new Map() }, climateAt: woods, mapHeight: 500, stateOf: () => state, builtOf: () => new Map(),
    owns: () => true, markReskin: () => {}, markRebuild: () => {}, now: () => T, place: () => state.current, clock: () => (clock.ms += 0.01), ...(aheadMs === undefined ? {} : { aheadMs }) });
  /** a frame with the feet at (x, y) in map pixels: the feet's own ask first, as the game's frame has it */
  const frame = (x, y) => { clock.ms += 40; host.winterAt([(x - 200) * 819.2, 40, (101 - y) * 819.2], false); host.tick({ px: Math.floor(x), py: Math.floor(y), dt: 0.033 }); };
  const stand = (px, py) => { let n = 0; do { frame(px, py); assert.ok(++n < 1e5, 'the window stands in the end'); } while (!host.ready); return n; };
  return { host, frame, stand };
}
/** Every line the window holds about pixel (px, py): what its ground wears. */
const linesAbout = (host, px, py) => { const out = []; for (let y = py - 9; y <= py + 9; y += 3) for (let x = px - 9; x <= px + 9; x += 3) out.push(host.lineAt(x * 819.2 + 100, (500 - y) * 819.2 - 100, [0, 0, 0], 'target').map((v) => +v.toFixed(3)).join()); return out; };

/** How many points the lattice makes, a frame. */
function counted(run) {
  const real = SnowpackLattice.prototype.meltsOut;   // asked once for each point made
  const made = { n: 0 };
  SnowpackLattice.prototype.meltsOut = function (...a) { made.n++; return real.apply(this, a); };
  try { return run(made); } finally { SnowpackLattice.prototype.meltsOut = real; }
}

test('SNOW-AHEAD: off a phone nothing is made ahead and the frame is the one it was', () => {
  assert.equal(SNOW_AHEAD_MS, 0);
  assert.equal(SNOW_COVER.frameMs, 12);
});

test('SNOW-AHEAD: walked at, the window\'s next edge stands when the player comes to it - and it is the same snow', () => {
  air();
  try {
    counted((made) => {
      const a = hostOf(0), b = hostOf(1.5);
      a.stand(200.1, 100.5); b.stand(200.1, 100.5);   // the window about pixel 200 moves on at pixel 201's line
      made.n = 0;
      let most = 0;   // a point is a quarter of a millisecond here: six of them the ahead's 1.5
      for (let x = 200.1; x < 200.35; x += 0.01) b.frame(x, 100.5);
      assert.equal(made.n, 0, 'far from the line, nothing yet');
      for (let x = 200.4; x < 200.99; x += 0.0004) { const was = made.n; b.frame(x, 100.5); most = Math.max(most, made.n - was); }
      assert.equal(made.n, 11, 'the edge to the east made');
      assert.ok(most > 0 && most < 8, `within its budget, never eleven at once (${most})`);
      made.n = 0;
      b.frame(201.01, 100.5);   // the window moves
      assert.equal(b.host.ready, true, 'it stands in the frame it moved');
      assert.equal(made.n, 0, 'and made nothing in that frame');
      const late = a.stand(201.01, 100.5);
      assert.ok(late > 5, `as it was, it caught up for ${late} frames`);
      assert.deepEqual(linesAbout(b.host, 201, 100), linesAbout(a.host, 201, 100), 'the same lines, whoever made them when');
      assert.ok(new Set(linesAbout(a.host, 201, 100)).size > 3, 'lines that differ from place to place, so the compare says something');
    });
  } finally { setAirGround(null); }
});

test('SNOW-AHEAD: a turn before the edge is done, and a corner cut, still end in the same snow', () => {
  air();
  try {
    const a = hostOf(0), b = hostOf(1.5);
    a.stand(200.4, 100.6); b.stand(200.4, 100.6);
    // corners of a walk, and how many frames to each: some too quick for the edge to be done
    const path = [[200.9, 100.2, 60], [200.6, 99.9, 9], [201.7, 99.8, 25], [202.95, 98.1, 160], [203.3, 97.2, 3], [204.1, 96.4, 250], [203.4, 96.1, 7], [203.05, 95.2, 30], [205.5, 94.5, 12]];
    let [x, y] = [200.4, 100.6];
    for (const [tx, ty, n] of path) { for (let k = 1; k <= n; k++) for (const h of [a, b]) h.frame(x + ((tx - x) * k) / n, y + ((ty - y) * k) / n); [x, y] = [tx, ty]; }
    a.stand(205.5, 94.5); b.stand(205.5, 94.5);
    assert.deepEqual(linesAbout(b.host, 205, 94), linesAbout(a.host, 205, 94));
  } finally { setAirGround(null); }
});

test('SNOW-AHEAD: a leap across the map is no way walked, and a player who stands still asks for nothing', () => {
  air();
  try {
    counted((made) => {
      const b = hostOf(1.5);
      b.stand(200.9, 100.5);
      made.n = 0;
      for (let k = 0; k < 200; k++) b.frame(200.9, 100.5);
      assert.equal(made.n, 0, 'standing');
      b.stand(260.9, 140.5);
      made.n = 0;
      for (let k = 0; k < 200; k++) b.frame(260.9, 140.5);
      assert.equal(made.n, 0, 'after a journey');
    });
  } finally { setAirGround(null); }
});

test('SNOW-AHEAD: the land that moves after the boot - the window\'s points are made again while it stands, never all at once at the first line crossed, and the lines go over to the new land', () => {
  air();
  try {
    counted((made) => {
      const a = hostOf(0), b = hostOf(1.5);
      a.stand(200.1, 100.5); b.stand(200.1, 100.5);
      const old = linesAbout(b.host, 200, 100);
      land.version++; land.lift = 1400;   // the relief lands: the same valleys under higher ground
      made.n = 0;
      let most = 0, frames = 0;
      const was = b.host._window[0];
      while (b.host._window[0] === was) { const n = made.n; b.frame(200.1, 100.5); most = Math.max(most, made.n - n); assert.equal(b.host.ready, true, 'the ground is never without its snow'); assert.ok(++frames < 1e5); }
      assert.equal(made.n, 121, 'the whole window made again');
      assert.ok(most < 8, `a few a frame (${most})`);
      for (let k = 0; k < 400; k++) b.frame(200.1, 100.5);
      assert.equal(made.n, 121, 'once');
      for (let x = 200.4; x < 200.99; x += 0.002) b.frame(x, 100.5);
      made.n = 0;
      b.frame(201.01, 100.5);
      assert.equal(made.n, 0, 'and the first line crossed makes none');
      assert.equal(b.host.ready, true);
      const before = made.n;
      a.frame(201.01, 100.5);
      assert.equal(made.n - before, 121, 'as it was: all in one frame');
      a.stand(201.01, 100.5);
      assert.deepEqual(linesAbout(b.host, 201, 100), linesAbout(a.host, 201, 100), 'the same lines');
      assert.equal(old.length, linesAbout(b.host, 200, 100).length);
    });
  } finally { setAirGround(null); }
});
