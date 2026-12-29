// DWEMER: the devices and the salvage, what is glued and built, the machines standing, rolling, flying and gone back, Ascend, and what a
// fused part does in a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../../src/systems/dwemer/dwemerLaw.js';
import { ascendSpot } from '../../src/systems/dwemer/dwemerAscend.js';
import { buildPartModel, partModelId } from '../../src/world/dwemerModels.js';
import { createDwemerHost } from '../../src/scenes/dwemerHost.js';
import { createDwemerDesk } from '../../src/systems/dwemer/dwemerDesk.js';
import { fusedArrow, fusedStrike, fusedShaft, fusedReach } from '../../src/systems/dwemer/dwemerFuse.js';
import { eventOfSlot, familyOf, newCityEvent, DWEMER_FAMILY } from '../../src/systems/cityEvents/cityEventLaw.js';
import { createCityEvents } from '../../src/systems/cityEvents/cityEvents.js';
import { Collider } from '../../src/player/collider.js';
import { SCENE_MAP_RATIO } from '../../src/world/streamingWorld.js';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import { setKitClock, runDue, clearQueue } from '../../src/combat/bunnyfall/kits/kitCore.js';

const EYE = [...L.EYE], part = (k, o = [0, 0, 0], r = EYE) => ({ k, o: [...o], r: [...r] });
const settle = () => new Promise((r) => setTimeout(r, 0));

test('the devices come one by one, all in one attack, and the record keeps', () => {
  L._resetDwemerForTests();
  assert.deepEqual(L.loot({ rand: () => 0.5 }).devices, ['ultrahand']);
  assert.ok(L.partCount('plate') >= 2 && L.partCount('wheel') >= 4 && L.partCount('helm') >= 1);
  for (let i = 1; i < 15; i++) L.loot({ rand: () => 0.5 });
  assert.deepEqual([...L.dwemer().devices], [...L.DEVICES]);
  L._resetDwemerForTests();
  assert.equal(L.loot({ boss: true, rand: () => 0.5 }).devices.length, 5);
  const kept = JSON.parse(JSON.stringify(L.cleanRecord(L.dwemer())));
  L._resetDwemerForTests(); L.setDwemer(kept);
  assert.ok(L.owns('recall') && L.dwemer().scrap >= 40);
  assert.deepEqual(L.cleanRecord({ parts: { gold: 4, plate: -2, fan: 1.5, wheel: 3 }, machines: [{ i: 1, n: [0, 0, NaN], y: 0, parts: [part('plate')] }], arrows: { id: 'nope', n: 3 } }).parts, { wheel: 3 });
});

test('the Dwemer march in their turn, with the Steam Centurion at their head', () => {
  assert.equal(eventOfSlot(0).fm, DWEMER_FAMILY);
  for (let s = 0; s < 60; s++) if (s % 3 === 1) assert.notEqual(eventOfSlot(s).fm, DWEMER_FAMILY);
  const e = newCityEvent({ slot: 4, city: { name: 'Daggerfall', region: 17, px: 200, py: 200 }, at: 1000, what: { tb: 1, fm: DWEMER_FAMILY }, wait: 5000 });
  assert.equal(e.go, 6000); assert.equal(familyOf(e).id, 'dwemer'); assert.equal(familyOf(e).boss, 290);
});

test('an attack is called to the nearest city, in place of one only told of', () => {
  let now = 1000, clock = 0; const said = [];
  const c = createCityEvents({ solo: true, now: () => now, clock: () => clock, day: () => 3, on: () => true, ready: () => true, pixel: () => ({ x: 10, y: 10 }), cities: () => [{ name: 'Daggerfall', region: 17, px: 12, py: 10 }], who: () => 'me', feet: () => null, say: (x) => said.push(x), rand: () => 0.4 });
  c.frame(); assert.notEqual(c._event().fm, DWEMER_FAMILY);   // the day's own
  assert.deepEqual(c.call(), { city: 'Daggerfall', already: false }); assert.equal(c._event().fm, DWEMER_FAMILY);
  assert.deepEqual(c.call(), { city: 'Daggerfall', already: true });
  clock += 2000; c.frame(); assert.match(said.at(-1), /Dwemer machines march on Daggerfall/);
});

test('every part has a shape of its own size', () => {
  for (const [k, p] of Object.entries(L.PARTS)) {
    const m = buildPartModel(k);
    assert.ok(m.indices.length >= 36, k);
    for (let i = 0; i < m.positions.length; i++) assert.ok(Math.abs(m.positions[i]) <= p.h[i % 3] + 0.2, `${k} ${m.positions[i]}`);
  }
  assert.equal(new Set(Object.keys(L.PARTS).map(partModelId)).size, Object.keys(L.PARTS).length);
});

test('glue joins two parts where their sides meet, and keeps their turns', () => {
  const A = { at: [0, 3, 0], R: L.yaw3(0.7), parts: [part('fan')] }, B = { at: [0.3, 2.4, 0], R: L.yaw3(-0.4), parts: [part('plate')] };
  const g = L.glueSpot(A, B);
  assert.ok(g && g[2] < 1.7);
  const by = [0, 1, 2].map((k) => g[1][k] - g[0][k]), [p] = L.joined(A, B, by), w = L.app3(B.R, p.o);
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(B.at[k] + w[k] - (A.at[k] + by[k])) < 1e-9);
  const R = L.mul3(B.R, p.r); for (let k = 0; k < 9; k++) assert.ok(Math.abs(R[k] - A.R[k]) < 1e-9);
  assert.equal(L.glueSpot(A, { ...B, at: [9, 0, 0] }), null);
});

// a flat land, y 0, and the game's own collider
async function field({ yaw = 0, pitch = 0 } = {}) {
  L._resetDwemerForTests();
  const col = new Collider(() => 0), body = { pos: [0, 0, 0], grounded: true, groundKey: null, carryBy(x, y, z) { this.pos[0] += x; this.pos[1] += y; this.pos[2] += z; } };
  const cam = { feet: body.pos, yaw, pitch, get eye() { return [body.pos[0], body.pos[1] + 1.7, body.pos[2]]; } };
  const cpuModels = new Map(), host = { collider: () => col, motor: () => body, pull: () => null, toNatives: (p) => [p[0] * SCENE_MAP_RATIO, p[1], p[2] * SCENE_MAP_RATIO], fromNatives: (n) => [n[0] / SCENE_MAP_RATIO, n[1], n[2] / SCENE_MAP_RATIO],
    meshes: { cpuModels, getGpuMesh: async (id) => { const k = Object.keys(L.PARTS).find((x) => partModelId(x) === id); cpuModels.set(id, buildPartModel(k)); return { id }; } } };
  const w = createDwemerHost({ host, camera: () => cam });
  const put = (parts, at, y = 0) => { const m = { i: L.dwemer().machines.length + 1, n: at, y, parts }; L.dwemer().machines.push(m); return m; };
  const run = async (s, dt = 0.05) => { for (let t = 0; t < s; t += dt) { w.tick(dt); if (t < 0.3) await settle(); } };
  return { col, body, cam, w, put, run, of: (m) => w._run.get(`dwemer:${m.i}`) };
}
const CART = () => [part('plate'), part('wheel', [-1.1, -0.4, 0.7]), part('wheel', [1.1, -0.4, 0.7]), part('wheel', [-1.1, -0.4, -0.7]), part('wheel', [1.1, -0.4, -0.7]), part('helm', [0, 0.64, 0.7])];

test('a machine falls, rests on the ground, and is solid', async () => {
  const g = await field(), m = g.put([part('plate')], [0, 5, 6]);
  await g.run(3);
  assert.ok(Math.abs(g.of(m).at[1] - 0.09) < 0.02, String(g.of(m).at[1]));
  assert.ok(g.of(m).rest);
  const hit = g.col.raycastHit([0, 3, 6], [0, -1, 0], 10);
  assert.ok(Math.abs(hit.dist - (3 - 0.18)) < 0.05, String(hit.dist));
  const top = g.put([part('core')], [0, 2, 6]);   // and one rests on another
  await g.run(2);
  assert.ok(Math.abs(g.of(top).at[1] - 0.5) < 0.06, String(g.of(top).at[1]));
});

test('a cart with a helm goes where its rider looks, and carries them', async () => {
  const g = await field(), m = g.put(CART(), [0, 1, 0]);
  await g.run(1);
  const r = g.of(m); g.body.pos[1] = r.at[1] + 0.09; g.body.groundKey = r.k;
  m.on = true;
  await g.run(3);
  assert.ok(r.at[2] > 15, `forward ${r.at[2]}`); assert.ok(Math.hypot(g.body.pos[0] - r.at[0], g.body.pos[2] - r.at[2]) < 0.5, 'its rider with it');
  g.cam.yaw = Math.PI / 2;
  await g.run(3);
  assert.ok(Math.abs(m.y - Math.PI / 2) < 0.05); assert.ok(r.at[0] > 10);
  m.on = false; await g.run(3); assert.ok(r.rest, 'it rolls to a stop');
});

test('a wall stops it, two fans and a helm fly, a rocket burns out, a hover stone holds', async () => {
  const g = await field(), wall = { p: [-20, -1, 8, 20, -1, 8, 20, 9, 8, -20, 9, 8], i: [0, 1, 2, 0, 2, 3] };
  g.col.addMesh('wall', wall.p, wall.i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const cart = g.put(CART(), [0, 1, 0]);
  await g.run(1); cart.on = true; await g.run(3);
  assert.ok(g.of(cart).at[2] < 7.2, String(g.of(cart).at[2]));
  const f = await field({ pitch: 0.6 }), fly = f.put([part('plate'), part('fan', [-1.6, 0, 0]), part('fan', [1.6, 0, 0]), part('helm', [0, 0.64, 0.7])], [0, 0.3, 0]);
  await f.run(1); f.body.groundKey = f.of(fly).k; fly.on = true; await f.run(3);
  assert.ok(f.of(fly).at[1] > 6, `up ${f.of(fly).at[1]}`); assert.ok(f.body.pos[1] > 5);
  const h = await field(), rocket = h.put([part('plate'), part('rocket', [0, 0.7, 0])], [0, 0.2, 0]), stone = h.put([part('hover')], [9, 6, 0]);
  stone.on = true; rocket.on = true; await h.run(4);
  assert.ok(h.of(rocket).at[1] > 20); assert.ok(Math.abs(h.of(stone).at[1] - 6) < 0.3, String(h.of(stone).at[1]));
  await h.run(16); assert.ok(h.of(rocket).at[1] < 1, 'and comes down');
});

test('Ultrahand lifts, turns, glues and lets go; Recall takes it back the way it came', async () => {
  const g = await field(), plate = g.put([part('plate')], [0, 0.09, 6]);
  await g.run(1);
  g.cam.pitch = -0.25; await g.run(0.3);
  assert.ok(g.w.looked, 'seen'); assert.ok(g.w.grab());
  g.cam.pitch = 0.4; await g.run(2);
  assert.ok(g.of(plate).at[1] > 3, String(g.of(plate).at[1]));
  assert.equal(g.w.release(), 'down');
  await g.run(2); assert.ok(g.of(plate).at[1] < 0.3);
  g.cam.pitch = -0.25; await g.run(0.3);
  assert.equal(g.w.recall(), 'back');
  let high = 0; for (let i = 0; i < 80; i++) { g.w.tick(0.05); high = Math.max(high, g.of(plate).at[1]); }
  assert.ok(high > 3, `back up ${high}`);
  await g.run(8);
  assert.ok(g.w.take('fan')); g.w.turn('up'); g.w.turn('down');
  const held = g.w.held.r; for (let i = 0; i < 60 && !g.w.held.near; i++) { const d = [g.of(plate).at[0], g.of(plate).at[1] + 0.6, g.of(plate).at[2]]; g.cam.yaw = Math.atan2(d[0], d[2]); g.cam.pitch = Math.atan2(d[1] - 1.7, Math.hypot(d[0], d[2])); g.w.held.d = Math.hypot(d[0], d[1] - 1.7, d[2]); g.w.tick(0.05); }
  assert.ok(g.w.held.near, 'close enough'); assert.equal(g.w.release(), 'glued');
  assert.deepEqual(plate.parts.map((p) => p.k).sort(), ['fan', 'plate']); assert.ok(!g.w._run.has(held.k));
  g.cam.yaw = 2.5; g.cam.pitch = -0.8; g.w.tick(0.2);
  assert.equal(g.w.landAhead(), 'boulder'); assert.ok(g.w.grab()); assert.equal(g.w.held.r.m.parts[0].k, 'boulder');
});

test('a schematic is made of what lies near, of the bag, and of scrap for the rest', () => {
  L._resetDwemerForTests();
  assert.equal(L.savePlan(CART()).name, 'Cart');
  L.givePart('plate', 1); L.givePart('wheel', 1);
  const c = L.planCost(CART(), { wheel: 2 });
  assert.deepEqual([c.lying, c.bag, c.missing, c.scrap], [{ wheel: 2 }, { plate: 1, wheel: 1 }, 2, 6]);
});

const box = (x0, x1, y0, y1, z0, z1) => ({ p: [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1], i: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6] });
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
test('Ascend: up through a roof into the open, up to the room above underground, never out of the world', () => {
  const col = new Collider(() => 0), slab = (k, y0, y1) => { const b = box(-5, 5, y0, y1, -5, 5); col.addMesh(k, b.p, b.i, I); };
  assert.deepEqual(ascendSpot(col, [0, 0, 0], { sky: true }), { no: 'open' });
  slab('roof', 4, 4.5);
  assert.ok(Math.abs(ascendSpot(col, [0, 0, 0], { sky: true }).to[1] - 4.55) < 0.02);
  assert.deepEqual(ascendSpot(col, [0, 0, 0]), { no: 'solid' });   // a dungeon's outer roof
  slab('above', 9, 9.5);
  assert.ok(Math.abs(ascendSpot(col, [0, 0, 0]).to[1] - 4.55) < 0.02);
  const low = new Collider(() => 0); const a = box(-5, 5, 4, 4.5, -5, 5), b = box(-5, 5, 5.5, 6, -5, 5); low.addMesh('a', a.p, a.i, I); low.addMesh('b', b.p, b.i, I);
  assert.ok(ascendSpot(low, [0, 0, 0], { sky: true }).to[1] > 5.9, 'a crawl space is no floor');
});

test('fused weapons and arrows: harder blows, their element, wear, and nothing on a player', () => {
  let clock = 0; setKitClock(() => clock); clearQueue(); L._resetDwemerForTests();
  const foe = (x) => ({ ai: { feet: [x, 0, 0], isHostile: true, yaw: 0 }, entity: { health: 100, maxHealth: 100, team: 'a' } }), a = foe(2), b = foe(4), hurt = [];
  setPlayerDoor({ foes: () => [a, b], feet: () => [0, 0, 0], hurtFoe: (f, n) => { hurt.push([f, n]); f.entity.health -= n; }, isPuppet: () => false });
  const sword = { templateIndex: 120, nativeMaterialValue: 1, name: 'Longsword' };
  assert.equal(fusedStrike(a, 10, sword), 10);
  L.dwemer().blades[L.gearKey(sword)] = { id: 'ruby', n: 2 };
  assert.equal(fusedStrike(a, 10, sword), 12);
  clock = 5; runDue(); assert.equal(hurt.length, 3, 'burns three times');
  assert.equal(fusedStrike({ ...a, entity: { ...a.entity, isPlayer: true } }, 10, sword), 10);
  fusedStrike(a, 10, sword); assert.equal(fusedStrike(a, 10, sword), 10, 'worn out');
  L.dwemer().blades[L.gearKey(sword)] = { id: 'beam', n: 9 }; assert.ok(fusedReach(sword) > 1); assert.equal(fusedReach(null), 0);
  L.dwemer().arrows = { id: 'feather', n: 1 };
  const m = fusedShaft({ speedScale: 1 }); assert.equal(m.speedScale, 1.6); assert.equal(L.dwemer().arrows, null);
  assert.equal(fusedArrow({ dwHead: { mul: 1.4 } }, a, 10), 14);
  fusedArrow({ dwHead: { muddle: true } }, a, 5);
  assert.notEqual(a.entity.team, b.entity.team); assert.ok(a.entity.skirmishForceInfighting && b.entity.skirmishForceInfighting);
  clock = 30; runDue(); assert.equal(a.entity.team, 'a'); assert.ok(!a.entity.skirmishForceInfighting);
  setPlayerDoor(null); setKitClock(null);
});

test('Dwemer Mode: its pages, on eight buttons, and a fusion made from the pack', async () => {
  const g = await field(), said = [], me = { level: 5, isPlayer: true, items: [{ templateIndex: 0, stackCount: 2, name: 'Ruby' }] };
  const d = createDwemerDesk({ me: () => me, say: (x) => said.push(x), motor: () => g.body, collider: () => g.col, place: () => 'street', lift: (p) => { g.body.pos = p; }, hurt() {}, horn: () => 'called' });
  assert.equal(d.view(), null); d.open = true;
  assert.match(d.view().line, /No device yet/); assert.ok(d.view().acts.A.off);
  d.fell(true); assert.match(said.at(-1), /Ultrahand.*Autobuild/); d.frame(5);
  for (const p of ['page:parts', 'page:fuse', 'page:plans', 'back']) { d.press(p); const v = d.view(); assert.ok(v.title && v.line); for (const k of Object.keys(v.acts)) assert.ok(['Up', 'Down', 'Left', 'Right', 'A', 'B', 'X', 'Y'].includes(k)); }
  d.press('page:fuse'); d.press('slot:-1');
  let n = 0; while (!/Ruby/.test(d.view().line) && n++ < 30) d.press('next');
  d.press('fuse'); assert.equal(L.dwemer().arrows.id, 'ruby'); assert.equal(me.items[0].stackCount, 1);
  d.press('fuse'); d.press('fuse'); assert.equal(me.items.length, 0);
  d.press('back'); d.press('page:parts'); d.press('horn'); assert.equal(d.view().line, 'called');
  d.press('take'); assert.ok(g.w.held); assert.equal(d.view().title, 'Ultrahand'); d.press('release'); assert.equal(g.w.held, null);
});

test('the console gives every power and part, and takes nothing away', () => {
  L._resetDwemerForTests(); L.givePart('fan', 33); L.giveAll();
  assert.deepEqual([...L.dwemer().devices], [...L.DEVICES]); assert.equal(L.partCount('fan'), 33);
  for (const k of L.PART_IDS) assert.ok(L.partCount(k) >= 20, k);
  assert.equal(L.dwemer().scrap, 500);
  assert.match(readFileSync(new URL('../../src/scenes/world.js', import.meta.url), 'utf8'), /gateConsoleCommand\('dwemer', \(\) => !!dwemerDesk && dwemerOn\(\)\)/);
});

test('it is wired where it belongs', () => {
  const src = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
  assert.match(src('scenes/world.js'), /dwemerDesk = citySolo \|\| privateHost \? createDwemerDesk\(/);
  assert.match(src('scenes/dungeonContext.js'), /fusedShaft\(/); assert.match(src('scenes/invasionField.js'), /deps\.salvage\?\.\(/);
  assert.match(src('scenes/camps.js'), /dwemer\?\.resync\(\)/);
});
