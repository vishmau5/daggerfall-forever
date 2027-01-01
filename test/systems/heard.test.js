import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHeard, bearing, along, MARKS_MAX } from '../../src/systems/heard.js';

const me = { feet: [0, 0, 0], yaw: 0, ear: 1 }, T = 0.2;
const walk = (h, bodies, step, n, walled) => { const fell = []; for (let i = 0; i < n; i++) { for (const b of bodies) step(b, i); fell.push(...h.tick(bodies, me, T, walled)); } return fell; };
test('a side is told as the player looks, and lies along the bar', () => {
  assert.equal(bearing([0, 0, 0], 0, [0, 0, 5]), 0); assert.ok(Math.abs(bearing([0, 0, 0], 0, [5, 0, 0]) - Math.PI / 2) < 1e-9); assert.ok(Math.abs(bearing([0, 0, 0], Math.PI / 2, [5, 0, 0])) < 1e-9);
  assert.equal(along(0), 0.5); assert.equal(along(Math.PI / 2), 0.75); assert.equal(along(-Math.PI / 2), 0.25); assert.equal(along(Math.PI), 1);
});
test('one who walks is heard and steps; one who stands, is set down elsewhere, or is far is not', () => {
  const h = createHeard(), a = { key: 1, pos: [5, 0, 0], kind: 'foe' }, still = { key: 2, pos: [0, 0, 4], kind: 'folk' }, far = { key: 3, pos: [0, 0, 40], kind: 'foe' };
  const fell = walk(h, [a, still, far], (b) => { if (b.key !== 2) b.pos[2] += 0.25; }, 20);
  assert.ok(fell.length >= 2 && fell.length <= 5); const m = h.marks(me); assert.equal(m.length, 1); assert.equal(m[0].kind, 'foe'); assert.ok(m[0].b > 0.5 && m[0].b < Math.PI / 2);
  const g = createHeard(), jump = { key: 1, pos: [5, 0, 0], kind: 'foe' }; g.tick([jump], me, T); jump.pos[2] = 12; g.tick([jump], me, T); assert.equal(g.marks(me).length, 0);
});
test('a wall dulls it, a run carries farther, a flyer makes no footfall, and silence fades', () => {
  const near = (walled, v, fly = false) => { const h = createHeard(), b = { key: 1, pos: [8, 0, 0], kind: 'foe', fly }; const fell = walk(h, [b], (x) => { x.pos[2] += v * T; }, 10, () => walled); return { s: h.marks(me)[0]?.s ?? 0, fell: fell.length, h }; };
  assert.ok(near(true, 1.2).s < near(false, 1.2).s); assert.ok(near(false, 5).s > near(false, 1.2).s); assert.equal(near(false, 3, true).fell, 0); assert.ok(near(false, 3, true).s > 0);
  const { h } = near(false, 1.2); assert.equal(h.marks(me, 2).length, 0);
  const many = createHeard(), crowd = Array.from({ length: 20 }, (_, i) => ({ key: i, pos: [3 + i / 5, 0, 0], kind: 'folk' })); walk(many, crowd, (b) => { b.pos[2] += 0.3; }, 4); assert.equal(many.marks(me).length, MARKS_MAX);
});

test('the player\'s own noise: none when still, more at a run, less when low or skilled', async () => {
  const { ownNoise } = await import('../../src/systems/heard.js');
  assert.equal(ownNoise({ speed: 0 }).n, 0); assert.equal(ownNoise({ speed: 60 }).n, 0);
  const walk = ownNoise({ speed: 1.5 }), run = ownNoise({ speed: 6 }), low = ownNoise({ speed: 1.5, low: true }), good = ownNoise({ speed: 6, stealth: 100 });
  assert.ok(run.reach > walk.reach && walk.reach > low.reach && good.reach < run.reach && run.n <= 1 && low.n > 0);
});
