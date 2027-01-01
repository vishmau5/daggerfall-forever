import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../../src/systems/livingWorld/gangs.js';
import { partyAt, membersAt } from '../../../src/systems/livingWorld/trips.js';
import { createRoadBands, roadRecord } from '../../../src/scenes/roadBandsHost.js';
import { createRoadStands } from '../../../src/scenes/roadStands.js';
import { partyLabel, partyPlaces } from '../../../src/scenes/livingWorld/livingRoads.js';

const A = { mapId: 1, name: 'Aford', px: 10, py: 10, blocks: 4 }, B = { mapId: 2, name: 'Bridge', px: 16, py: 10, blocks: 6 };
const world = { routeOf: (a, b) => { const l = []; for (let x = Math.min(a.px, b.px); x <= Math.max(a.px, b.px); x++) l.push({ x, y: 10 }); return { pixels: a.px <= b.px ? l : l.reverse(), kinds: l.map(() => 'road') }; } };
const h = { key: 'O5.0', area: 5, a: 1, b: 2, px: 13, py: 11 }, band = { key: 'O5.0~0', name: 'the Black Hand', level: 6 };
const o = { pace: 6.5 * 40, name: (s, f) => `${f ? 'Ana' : 'Bo'} ${s % 97}`, towns: () => [A, B] };
const out = () => { for (let t = 0; t < 60 * 1440; t += 60) { const g = G.gangOf(h, () => band, world, t, o); if (g && partyAt(g, t).phase === 'out' && !partyAt(g, t).camp) return [g, t]; } throw new Error('none'); };

test('A GANG rides out of its hideout: the same people on the same road for everyone, there and home again', () => {
  const [g, t] = out(), g2 = G.gangOf(h, () => band, world, t, o); assert.deepEqual(g.party, g2.party); assert.ok(g.party.length >= 3 && g.party.length <= 5); assert.ok(g.party.every((p) => p.quiet && p.cls >= 128)); assert.equal(partyLabel(g), `The Black Hand, to ${g.to.name}`);
  const p = partyAt(g, t); assert.ok(p.x > 10 * 32768 && p.x < 17 * 32768); assert.equal(partyAt(g, g.backT0 + 60 * 12).phase, 'back'); assert.equal(G.gangOf(h, () => null, world, t, o), null, 'no band, no gang'); assert.equal(G.gangOf(h, () => band, { routeOf: () => undefined }, t, o), undefined, 'its road not known yet');
  let days = 0; for (let d = 0; d < 120; d++) if (G.gangOf(h, () => band, world, d * 1440 + 720, o)) days++; assert.ok(days > 25 && days < 115, `${days} of 120 days out`);
});
test('AN ARMY is there on its day however far, a few seen for all of them', () => {
  const w = { a: '10,10', b: '16,10', n: 60, day: 20 }, a = G.armyOf(w, { from: A, to: B, days: 2, named: '60 soldiers of Aford', foe: true, name: o.name }, world);
  assert.equal(partyAt(a, 18 * 1440).phase, 'home'); assert.equal(partyAt(a, 19 * 1440 + 600).phase, 'out'); assert.ok(a.outT1 <= 20 * 1440); assert.equal(a.party.length, 8); assert.equal(a.army.each * 8, 60); assert.equal(partyAt(a, 21 * 1440).phase, 'home');
});
const rig = (over = {}) => { const g = { gold: 1000, said: [], asked: [], beaten: 0, creep: false, hits: 0, t: 0 }; Object.assign(roadRecord(), { dead: {}, gone: {}, met: {}, track: null });
  g.b = createRoadBands({ on: () => true, solo: true, clock: () => g.t, world, hideouts: () => [h], bandAt: () => band, towns: () => [A, B], pace: () => o.pace, name: o.name, wars: () => [], level: () => 4, gold: () => g.gold, pay: (n) => { g.gold -= n; return true; }, give: (n) => { g.gold += n; }, speech: () => 40, sneaking: () => g.creep, busy: () => false, choose: (l, opts) => g.asked.push(opts), say: (s) => g.said.push(s), beaten: () => { g.beaten++; }, armyHit: () => { g.hits++; return 30; }, roll: () => 0.1, ...over }); return g; };

test('MET: a gang asks once, lets by who pays, does not see who creeps, and fights who will not', () => {
  const [trip, t] = out(), g = rig(); g.t = t; const near = g.b.near(Math.floor(partyAt(trip, t).x / 32768), 10, t); assert.equal(near.length, 1); assert.equal(near[0].trip.id, trip.id); assert.equal(g.b.near(60, 60, t).length, 0);
  const lead = trip.party[0]; assert.equal(g.b.raider(lead, trip, 40), null); assert.equal(g.asked.length, 0, 'too far'); g.creep = true; g.b.raider(lead, trip, 15); assert.equal(g.asked.length, 0, 'unseen'); g.creep = false;
  assert.equal(g.b.raider(lead, trip, 15), null); assert.equal(g.asked.length, 1); g.b.raider(trip.party[1], trip, 15); assert.equal(g.asked.length, 1, 'asked once'); g.asked[0][0].action(); assert.ok(g.gold < 1000); assert.equal(g.b.raider(lead, trip, 5), null);
  const k = rig(); k.t = t; k.b.raider(lead, trip, 15); k.asked[0][2].action(); assert.ok(k.b.raider(lead, trip, 30).say); assert.equal(k.b.raider(trip.party[1], trip, 30).say, '', 'the leader speaks for them');
});
test('BEATEN: each one down stays down; the last pays out and the towns hear of it; an army loses its own', () => {
  const [trip, t] = out(), g = rig(); g.t = t; for (const m of trip.party) assert.equal(g.b.fell(m, trip, t, true), true); assert.equal(g.beaten, 1); assert.ok(g.gold > 1000); assert.equal(g.b.near(13, 10, t, 9).length, 0); assert.equal(g.b.fell({ id: 'x' }, trip, t), false, 'no traveller of a town');
  const a = G.armyOf({ a: '10,10', b: '16,10', n: 60, day: 20 }, { from: A, to: B, days: 2, named: 'x', foe: true, name: o.name }, world); assert.ok(g.b.raider(a.party[0], a, 30).say); g.b.fell(a.party[1], a, t, true); assert.equal(g.hits, 1);
});
test('STOOD: a gang draws through the roads\' own stands, and none of it is a murder', async () => {
  const [trip, t] = out(), g = rig(); g.t = t; g.b.raider(trip.party[0], trip, 10); g.asked[0][2].action(); const slain = [], recs = [];
  const s = createRoadStands({ spawn: async () => { const r = { entity: {} }; recs.push(r); return r; }, remove() {}, inPool: () => true, ready: () => true, sceneOf: () => [0, 0, 0], relations: () => ({ standing: () => 'neutral', note: (...a) => slain.push(a) }), slay: (...a) => slain.push(a), killed() {}, died() {}, fighting: () => false, raider: g.b.raider, fell: g.b.fell });
  const at = partyAt(trip, t), c = trip.party.map((res) => ({ res, trip, x: at.x, z: at.z })); s.frame(c, { x: at.x, z: at.z }, t); await new Promise((r) => setTimeout(r)); assert.equal(recs.length, trip.party.length);
  recs[0].dead = true; recs[0].corpse = {}; recs[0].killedBy = 'player'; s.frame(c, { x: at.x, z: at.z }, t); assert.equal(slain.length, 0); assert.equal(Object.keys(roadRecord().dead).length, 1); s.frame(c, { x: at.x, z: at.z }, t); await new Promise((r) => setTimeout(r)); assert.equal(recs.length, trip.party.length, 'one down is not stood again'); assert.equal(membersAt(g.b.near(Math.floor(at.x / 32768), 10, t)[0].trip, t).length, trip.party.length - 1);
});
test('AN ARMY PASSES: a captain, the banner, then two and two; its captain hails once, may be joined, and an ambush is an ambush', () => {
  const w = { a: '10,10', b: '16,10', n: 60, day: 20 }, a = G.armyOf(w, { from: A, to: B, days: 2, named: '60 soldiers of Aford', foe: false, r: 17, name: o.name }, world); assert.equal(a.army.r, 17); let t = 19 * 1440 + 600; while (partyAt(a, t).camp) t += 30;
  const at = partyAt(a, t), pl = partyPlaces(a, at); assert.equal(pl.length, a.party.length); assert.ok(Math.abs(pl[2].x - pl[3].x) + Math.abs(pl[2].z - pl[3].z) > 40, 'abreast'); const back = (i) => Math.hypot(pl[i].x - pl[0].x, pl[i].z - pl[0].z); assert.ok(back(1) > 40 && back(2) > back(1) && back(4) > back(2) + 40); assert.ok(pl.every((x) => Number.isFinite(x.yaw)));
  const joined = [], g = rig({ armyMeet: () => ({ say: 'We march.', join: true }), armyJoin: (x) => (joined.push(x), true) }); g.t = t; const lead = a.party[0];
  assert.equal(g.b.raider(lead, a, 30), null); assert.equal(g.asked.length, 0); g.b.raider(a.party[1], a, 5); assert.equal(g.asked.length, 0, 'the captain alone'); g.b.raider(lead, a, 9); assert.equal(g.asked.length, 1); g.asked[0][0].action(); assert.equal(joined.length, 1); g.b.raider(lead, a, 9); assert.equal(g.asked.length, 1, 'once');
  const h = rig({ armyMeet: () => ({ say: 'x', join: false }) }); h.t = t; h.b.raider(lead, a, 9); assert.equal(h.asked[0].length, 2); h.asked[0][0].action(); assert.ok(h.b.raider(lead, a, 30).say); assert.equal(h.b.raider(a.party[3], a, 30).say, '');
});
test('BY SOURCE: an army\'s two towns are read by the settlement\'s own px and py - by x and y none ever walked', async () => {
  const { readFileSync } = await import('node:fs'); assert.match(readFileSync(new URL('../../../src/scenes/world.js', import.meta.url), 'utf8'), /livingTownAt\(w\.pa\.px, w\.pa\.py\), to: livingTownAt\(w\.pb\.px, w\.pb\.py\)/);
});
