// The Red Moon: its days, its sky, and its dead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RED_MOON_BLOCK_DAYS, RED_MOON_KILLS_FOR_LORD, isRedMoonDay, redMoonMinute, redMoonPhase, redMoonSalt } from '../../../src/systems/redMoon/redMoonLaw.js';
import { createRedMoon } from '../../../src/systems/redMoon/redMoon.js';
import { RED_MOON_COLOR, createRedMoonMaterial, redMoonMoons, redMoonState } from '../../../src/world/redMoonSky.js';
import { skyState, moonlightTerm } from '../../../src/render/enhancedSky.js';
import { MATERIAL_DEFAULTS, moonDirection } from '../../../src/systems/dynamicSkies/dynamicSkies.js';
import { sunScale, isNight } from '../../../src/world/worldClock.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';
import { KNOWN_UNDEAD_MOBILE_TYPES } from '../../../src/systems/necromancy/corpseRegistry.js';

const START = 363;
const redDays = (salt, n = 400) => Array.from({ length: n }, (_, i) => START + i).filter((d) => isRedMoonDay(d, salt));

test('one day in every two weeks, never at a character\'s start, another for another character', () => {
  const a = redDays(redMoonSalt('solo-a')), b = redDays(redMoonSalt('solo-b'));
  assert.ok(a.length >= 27 && a.length <= 29, String(a.length));
  assert.ok(a[0] >= START + 3);
  for (let i = 1; i < a.length; i++) assert.ok(a[i] - a[i - 1] >= 4 && a[i] - a[i - 1] < RED_MOON_BLOCK_DAYS * 2);
  assert.ok(new Set(a.map((d) => d % RED_MOON_BLOCK_DAYS)).size > 5, 'no fixed weekday');
  assert.notDeepEqual(a, b);
  const d = a[0] * 1440, s = redMoonSalt('solo-a');
  assert.deepEqual([d - 361, d - 360, d - 1, d, d + 1439].map((m) => redMoonPhase(m, s)), [null, 'eve', 'eve', 'red', 'red']);
});

test('no sun at any hour of it, and no jump at either midnight', () => {
  for (let m = 0; m < 1440; m += 7) { const n = redMoonMinute(m, 1); assert.equal(sunScale(n), 0); assert.ok(isNight(n)); assert.equal(redMoonMinute(m, 0), m); }
  assert.ok(redMoonMinute(3, 0.5) < 3 && redMoonMinute(1437, 0.5) > 1437);
});

test('only a red moon: the dome\'s and the mod\'s', () => {
  const s = redMoonState(skyState({ minuteOfDay: redMoonMinute(720, 1), skyMinutes: 400 * 1440 }), 1);
  assert.equal(s.secunda.vis, 0);
  assert.equal(s.masser.vis, 1);
  assert.ok(s.masser.dir[1] > 0.8 && s.sunDir[1] < 0);
  const light = moonlightTerm(s);
  assert.deepEqual([...light.color], [...RED_MOON_COLOR]);
  assert.ok(light.scale > 0);
  assert.deepEqual(light.ambient, [0, 0, 0]);
  const mat = { ...MATERIAL_DEFAULTS }, was = JSON.stringify(mat), red = createRedMoonMaterial();
  assert.equal(red(mat, 0), mat);
  const m = red(mat, 1);
  assert.equal(JSON.stringify(mat), was, 'the mod\'s own material is left alone');
  assert.ok(moonDirection(m, 'Moon')[1] > 0.6, 'Masser high');
  assert.ok(moonDirection(m, 'Secunda')[1] < 0, 'Secunda under the ground');
  assert.equal(red(mat, 1), m, 'made once');
  const moons = redMoonMoons({ masser: { vis: 1 }, secunda: { vis: 1 } }, m, 1);
  assert.deepEqual([moons.secunda.vis, moons.masser.vis], [0, 1]);
});

/** A game with a red day under it. */
function game({ level = 12, store = new Map(), who = 'solo-a', at = null } = {}) {
  const day = redDays(redMoonSalt(who))[0];
  const g = { minutes: at ?? day * 1440, day, pool: [], said: [], hits: [], on: true, raises: true, who };
  let r = 7;
  g.host = createRedMoon({
    solo: true, on: () => g.on, minutes: () => g.minutes, who: () => g.who, raises: () => g.raises, level: () => level, player: { level },
    rand: () => (r = (r * 16807) % 2147483647) / 2147483647, place: () => ({ regionIndex: 17, climateIndex: 231 }), say: (x) => g.said.push(x),
    store: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    inPool: (f) => g.pool.includes(f), remove: (f) => { g.pool = g.pool.filter((x) => x !== f); },
    stand: async (hit) => { const f = { mobileType: hit.mobileType, spawn: hit.spawn, ai: {}, entity: { items: [] }, dead: false }; g.hits.push(hit); g.pool.push(f); return f; },
  });
  g.run = async (sec) => { for (let i = 0; i < sec * 2; i++) { g.host.frame(0.5); await null; await null; await null; await null; } };
  return g;
}

test('the dead rise in waves to a limit; twelve down bring the necromancer, whose fall ends it for the day', async () => {
  const store = new Map(), g = game({ store });
  await g.run(14);
  assert.equal(g.pool.length, 0, 'a breath first');
  await g.run(200);
  assert.equal(g.pool.length, 8, 'the wanderers\' limit');
  assert.ok(g.pool.every((f) => KNOWN_UNDEAD_MOBILE_TYPES.has(f.mobileType)));
  for (let i = 0; i < 40 && !g.said.some((x) => /has come for you/.test(x)); i++) { for (const f of g.pool.filter((x) => !x.dead).slice(0, 3)) f.dead = true; await g.run(26); }
  const lord = g.pool.find((f) => f.spawn?.forcedBossTraits);
  assert.ok(lord && lord.entity.items.length >= 2 && /mancer/.test(lord.entity.name));
  assert.equal(g.pool.filter((f) => f.spawn?.forcedBossTraits).length, 1);
  assert.ok(g.pool.filter((f) => f.dead && f !== lord).length >= RED_MOON_KILLS_FOR_LORD);
  lord.dead = true;
  await g.run(1);
  const hits = g.hits.length;
  await g.run(200);
  assert.equal(g.hits.length, hits, 'no more rise');
  assert.equal(g.host.on, true, 'the moon stands till midnight');
  const again = game({ store });   // the game loaded again that day
  await again.run(100);
  assert.equal(again.hits.length, 0);
});

test('nobody rises indoors, paused or with it off; the end lays them down', async () => {
  const g = game();
  g.raises = false; await g.run(100); assert.equal(g.hits.length, 0);
  g.raises = true;
  for (let i = 0; i < 500; i++) g.host.frame(0);
  assert.equal(g.hits.length, 0);
  await g.run(60);
  assert.ok(g.pool.length > 0);
  g.minutes += 1440;
  await g.run(1);
  assert.equal(g.pool.length, 0);
  assert.equal(g.host.on, false);
  assert.ok(g.host.weight > 0.9, 'the sky turns back slowly');
  await g.run(13);
  assert.equal(g.host.weight, 0);
  const off = game(); off.on = false; await off.run(100);
  assert.deepEqual([off.host.on, off.host.weight, off.hits.length, off.said.length], [false, 0, 0, 0]);
});

test('a low level meets fewer; the console calls and ends it', async () => {
  const g = game({ level: 1, at: START * 1440 });
  assert.equal(g.host.on, false);
  g.host.frame(0.5);
  assert.match(g.host.force('on'), /forced on/);
  await g.run(200);
  assert.equal(g.pool.length, 3);
  g.host.force('lord'); await g.run(1);
  assert.equal(g.pool.length, 4);
  g.host.force('auto'); await g.run(1);
  assert.equal(g.host.on, false);
});

test('its setting stands with the invasions', () => {
  const f = FEATURES.find((x) => x.id === 'dff-red-moon');
  assert.deepEqual(checkFeature(f), []);
  assert.deepEqual([whereIs('feat:dff-red-moon')?.tab?.id, whereIs('feat:dff-red-moon')?.section?.id], ['world', 'encounters']);
});
