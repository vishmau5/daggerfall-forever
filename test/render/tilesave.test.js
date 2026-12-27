// TILE-SAVE, LAMPS-ASKED, STARS-ASKED (Daggerfall Ultimate): less memory held and carried on a phone's graphics chip, the same picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DynamicSkiesRenderer, isStarField, STARS_KEEP_MS, STARS_AHEAD } from '../../src/render/dynamicSkiesRenderer.js';
import { ShadowPass, SHADOW_POINT_CASTERS, SHADOW_POINT_IDLE, SHADOW_POINT_STEP } from '../../src/render/shadowPass.js';
import { EL_LANE } from '../../src/render/enhancedLighting.js';
import { Renderer, WORLD_FRAME } from '../../src/render/renderer.js';

const glOf = (calls) => { let n = 0; const G = new Proxy({}, { get: (_t, k) => (typeof k !== 'string' ? undefined : /^[A-Z0-9_]+$/.test(k) ? { DEPTH_COMPONENT24: 0x81A6, TEXTURE0: 0x84C0, FRAMEBUFFER: 0x8D40, NONE: 0 }[k] ?? k.length * 131 + k.charCodeAt(0) : (...a) => { calls.push([k, ...a]);
  if (k.startsWith('create')) return { id: ++n, k }; if (/Parameter$/.test(k)) return k === 'getProgramParameter' || k === 'getShaderParameter' ? true : 4096; if (k === 'getUniformLocation') return a[1]; if (k === 'getAttribLocation') return 0; if (k === 'getExtension') return null; if (k === 'getProgramInfoLog' || k === 'getShaderInfoLog') return ''; return undefined; }) }); return G; };

test('LAMPS-ASKED: no lamp maps until a lamp casts, room four at a time, never shrunk while any casts, given back after a minute without one', () => {
  const calls = [], gl = glOf(calls), canvas = { getContext: () => gl, clientWidth: 320, clientHeight: 200, width: 320, height: 200 };
  const r = new Renderer(canvas); r.setLightingLane(EL_LANE); const sp = r.shadows; assert.ok(sp instanceof ShadowPass);
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const room = { vao: { id: 'v' }, buffers: [], bounds: new Float32Array([0, 2, 0, 9]), subMeshes: [{ textureArchive: 1, textureRecord: 1, startIndex: 0, primitiveCount: 2 }] }; r.textures.set('1_1', { id: 't' });
  const frame = (n) => { const l = new Float32Array(n * 4), c = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) { l[i * 4] = i; l[i * 4 + 1] = 2.5; l[i * 4 + 3] = 10; } r.setPointLights(l, c); r.beginFrame(I, I, new Float32Array([0.45, 0.8, 0.35]), WORLD_FRAME); r.drawMesh(room, I, null); };
  const held = () => calls.filter((c) => c[0] === 'texStorage3D' && c[4] === 512).map((c) => c[6] / 6);
  for (let i = 0; i < 3; i++) frame(0);
  assert.equal(sp._pointCap, 0); assert.deepEqual(held(), []);
  frame(2); frame(2); assert.equal(sp._pointCap, SHADOW_POINT_STEP); assert.deepEqual(held(), [4, 4], 'the maps and their cache');
  assert.ok([0, 1].every((k) => sp._slotCached[k] && sp.pointParams[k * 4 + 3] > 0), 'both lamps drawn in the frame that made room');
  frame(7); assert.equal(sp._pointCap, 8); assert.equal([...sp._slotCached].filter(Boolean).length, 7, 'every lamp drawn afresh at once');
  frame(1); assert.equal(sp._pointCap, 8, 'fewer lamps: the room stands');
  frame(30); assert.equal(sp._pointCap, SHADOW_POINT_CASTERS);
  for (let i = 0; i <= SHADOW_POINT_IDLE + 1; i++) frame(0);
  assert.equal(sp._pointCap, 0); assert.equal(sp.cacheTex, null); assert.equal(sp.pointFbos.length, 0);
  frame(3); assert.equal(sp._pointCap, 4); assert.ok(sp._slotCached[2]);
});

test('STARS-ASKED: the big star pictures come at dusk with the sky that shows them, once, and an unseen one is let go', () => {
  const calls = [], sky = new DynamicSkiesRenderer(glOf(calls)), asked = []; sky.wants = (n) => { asked.push(n); sky.setTexture(n, {}); };
  const st = (y, star, mask, start = 0.01) => ({ sunDir: [0, y, 1], mat: { _StarTex: star, _StarTwinkleTex: mask, _TwinkleTex: 'NLstarsHighlight', _NightStartHeight: start } }), real = Date.now; let now = 1e6; Date.now = () => now;
  try {
    sky.setState(st(0.9, 'VanillaStars', 'VanillaStarsTwinkleMask')); assert.deepEqual(asked, [], 'none by day: the shader reads none');
    sky.setState(st(0.01 + STARS_AHEAD - 0.01, 'VanillaStars', 'VanillaStarsTwinkleMask')); assert.deepEqual(asked, ['VanillaStars', 'VanillaStarsTwinkleMask'], 'well before the first is seen');
    sky.setState(st(-0.5, 'VanillaStars', 'VanillaStarsTwinkleMask')); assert.equal(asked.length, 2, 'once');
    now += STARS_KEEP_MS + 1; sky.setState(st(-0.5, 'DefaultStars', 'DefaultStarsTwinkleMask')); assert.equal(asked.length, 4); assert.ok(sky.textures.has('DefaultStars') && !sky.textures.has('VanillaStars'));
    sky.setState(st(-0.5, 'VanillaStars', 'VanillaStarsTwinkleMask')); assert.equal(asked.length, 6, 'asked again when shown again');
  } finally { Date.now = real; }
  assert.ok(isStarField('NLStarsBlack') && !isStarField('NLstarsHighlight') && !isStarField('DefaultStarsTwinkleNoise') && !isStarField('CdMSunny'));
});

test('TILE-SAVE: the clouds are marched before the world\'s frame is open, and what a pass writes whole is not read back first', () => {
  const src = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
  const w = src('scenes/world.js'), use = w.indexOf('sky.use((currentEntry'), march = w.indexOf('sky.march?.('), open = w.indexOf('renderer.beginFrame(proj, view, sunDirection(minute), WORLD_FRAME)');
  assert.ok(use > 0 && use < march && march < open);
  assert.match(src('scenes/shared.js'), /if \(marched\) marched = false; else clouds\?\.update\(viewport\);/, 'a host that does not march early has them marched in draw, as ever');
  const air = src('render/airPass.js'); assert.match(air, /quad\(PB, T\.bloom\);/, 'the bright pass is added over the emitters: it keeps what is there');
  assert.match(air, /if \(this\.resolveTo\) discardColor\(gl\)/);
});
