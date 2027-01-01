// TILE-GPU, FENCED: what a phone's chip is told, and programs prepared where the driver cannot say when they are done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canAskDone, startPrograms, startProgramsInTurn, startedDone, buildProgram } from '../../src/render/glProgram.js';
import { writtenWhole } from '../../src/render/renderTarget.js';
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
/** A context with no KHR_parallel_shader_compile whose fences come `after` asks. */
const gl = (after = 2) => { const g = { links: 0, statusReads: 0, syncs: 0, VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3, SYNC_GPU_COMMANDS_COMPLETE: 4, SYNC_STATUS: 5, SIGNALED: 6, getExtension: () => null,
  createProgram: () => ({ id: ++g.links }), createShader: () => ({}), shaderSource() {}, compileShader() {}, attachShader() {}, linkProgram() {}, deleteShader() {}, deleteProgram() {}, flush() {},
  fenceSync: () => { g.syncs++; return { n: after }; }, getSyncParameter: (s) => (s.n-- > 0 ? 0x9118 : 6), deleteSync: () => { g.syncs--; }, getProgramParameter: () => { g.statusReads++; return true; } }; return g; };
const P = [['a', 'b'], ['c', 'd'], ['e', 'f']];

test('with no extension, a fence says when a program is done, and no status is read to ask', () => {
  const g = gl(2); assert.ok(canAskDone(g)); const ready = startPrograms(g, P);
  assert.equal(ready(), false); assert.equal(startedDone(g, P), false); for (let i = 0; i < 6; i++) ready(); assert.equal(ready(), true);
  assert.equal(g.statusReads, 0); assert.equal(g.links, 3); assert.equal(g.syncs, 0, 'every fence let go');
});
test('the queue starts them one at a time with frames between, and a build takes its own', async () => {
  const g = gl(1), at = []; let t = 0; await startProgramsInTurn(g, P, async () => { t++; at.push(g.links); });
  assert.equal(g.links, 3); assert.ok(t >= 12, `${t}`); assert.ok(at.filter((n) => n === 1).length >= 4);
  buildProgram(g, 'a', 'b'); assert.equal(g.links, 3, 'the one prepared is the one used');
});
test('a context that can say neither way is left as it was', async () => {
  const g = gl(); delete g.fenceSync; assert.equal(canAskDone(g), false); assert.equal(startPrograms(g, P)(), true); const n = g.links; await startProgramsInTurn(g, [['x', 'y']], async () => {}); assert.equal(g.links, n);
});
test('an image written whole is let go first; one that is blended into is not', () => {
  const calls = []; writtenWhole({ FRAMEBUFFER: 1, invalidateFramebuffer: (...a) => calls.push(a) }); assert.deepEqual(calls, [[1, [0x8ce0]]]); writtenWhole({});
  const air = read('src/render/airPass.js'); assert.equal(air.split('if (target !== T.bloom || prog !== this._addsTo) writtenWhole(gl);').length, 3);
  assert.match(air, /const PB = \(this\._addsTo = P\.bright\[glow\]\)/);
});
test('the clouds are marched before the picture is begun, and again only when the land or the weather moved', () => {
  const s = read('src/scenes/shared.js'); assert.match(s, /if \(!marched \|\| clouds\?\.pendingShift \|\| clouds\?\.shadowFull\) clouds\?\.update\(viewport\);/);
  const r = read('src/render/renderer.js'), ahead = r.indexOf('ahead()) this.markForeignPass()'); assert.ok(ahead > r.indexOf('_beginLane(proj, view, lightDir, world) {') && ahead < r.indexOf('this._air.beginFrameTarget(retro ?'));
});
