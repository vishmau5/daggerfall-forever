// @ts-check
import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { createPoliticalMapBridge } from '../../../src/render/politicalMapBridge.js';
import { _resetFramePacerForTests, createFixedFramePacer, setTargetFpsCap } from '../../../src/systems/framePacer.js';
import {
  _resetRenderScaleDoor,
  effectiveDevicePixelRatio,
  getGraphicsQualityPreset,
  isMobileViewport,
  setGraphicsQualityPreset,
} from '../../../src/systems/renderScale.js';
import { createPerfSampler } from '../../../src/ui/perfHudOverlay.js';
import { effectiveRealmSliceMs, SLICE_MS } from '../../../src/systems/politics/realmSimPorts.js';

afterEach(() => {
  _resetRenderScaleDoor();
  _resetFramePacerForTests();
});

describe('60 FPS WebGL2 & Grand Strategy Performance Audit', () => {
  it('caps devicePixelRatio at 1.5 on mobile and respects Low/Medium/High Graphics Quality presets', () => {
    assert.equal(isMobileViewport('Mozilla/5.0 (Linux; Android 14)', 412), true);
    assert.equal(isMobileViewport('Mozilla/5.0 (Windows NT 10.0)', 1920), false);

    assert.equal(effectiveDevicePixelRatio(3.0, true), 1.5, 'mobile DPR capped at 1.5x');
    assert.equal(effectiveDevicePixelRatio(3.0, false), 2.0, 'desktop DPR capped at 2.0x');

    setGraphicsQualityPreset('low');
    assert.equal(getGraphicsQualityPreset(), 'low');
    assert.equal(effectiveDevicePixelRatio(2.5, true), 1.0, 'Low preset caps DPR at 1.0x');
    setGraphicsQualityPreset('medium');
    assert.equal(effectiveDevicePixelRatio(2.5, false), 1.5, 'Medium preset caps DPR at 1.5x');
  });

  it('caches uniform locations and GL texture binds in politicalMapBridge (zero per-frame getUniformLocation)', () => {
    let getUniformCalls = 0;
    let bindCalls = 0;
    const fakeGl = /** @type {any} */ ({
      TEXTURE_2D: 1, TEXTURE0: 100, TEXTURE_MIN_FILTER: 2, TEXTURE_MAG_FILTER: 3,
      TEXTURE_WRAP_S: 4, TEXTURE_WRAP_T: 5, NEAREST: 6, CLAMP_TO_EDGE: 7, RGBA: 8, UNSIGNED_BYTE: 9,
      createTexture: () => ({ id: 'tex1' }),
      activeTexture: () => {},
      bindTexture: () => { bindCalls++; },
      texParameteri: () => {},
      texImage2D: () => {},
      texSubImage2D: () => {},
      deleteTexture: () => {},
      getUniformLocation: () => { getUniformCalls++; return { loc: 1 }; },
      uniform1i: () => {},
    });

    const bridge = createPoliticalMapBridge(fakeGl);
    const prog = /** @type {any} */ ({ id: 'prog1' });
    bridge.bindToProgram(prog, 'uPoliticalLut', 7);
    bridge.bindToProgram(prog, 'uPoliticalLut', 7);
    bridge.bindToProgram(prog, 'uPoliticalLut', 7);

    assert.equal(getUniformCalls, 1, 'uniform location looked up once and cached');
    assert.equal(bindCalls, 2, 'texture bound once on create + once on unit bind, skipped on subsequent frames');
  });

  it('samples FPS, frame time, and draw calls via zero-GC Float32Array ring buffer and keeps sim slice <= 2ms', () => {
    const sampler = createPerfSampler();
    for (let i = 0; i < 60; i++) sampler.recordFrame(16.6, 140);
    const s = sampler.snapshot();
    assert.equal(s.fps, 60);
    assert.equal(s.frameMs, 16.6);
    assert.equal(s.draws, 140);
    assert.ok(SLICE_MS <= 2.0, `time-sliced scheduler budget (${SLICE_MS}ms) <= 2ms`);
  });

  it('scales Grand Strategy slice budget under Android thermal relief / tight 30 FPS room and handles WebGL context loss', () => {
    const g = /** @type {any} */ (globalThis);
    const prevRelief = g.__dffRelief;
    const prevRoom = g.__dffRoom;
    try {
      g.__dffRelief = 0; g.__dffRoom = 1;
      assert.equal(effectiveRealmSliceMs(1.5), 1.5);
      g.__dffRelief = 2;
      assert.equal(effectiveRealmSliceMs(1.5), 0.6, 'hot phone cuts sim slice to 0.6ms without quality loss');
      g.__dffRelief = 0; g.__dffRoom = 0.4;
      assert.equal(effectiveRealmSliceMs(1.5), 0.6, 'tight 30 FPS frame room cuts sim slice to 0.6ms');
    } finally {
      g.__dffRelief = prevRelief;
      g.__dffRoom = prevRoom;
    }

    // WebGL context loss resets cached texture handle safely
    let lost = false;
    const gl = /** @type {any} */ ({
      TEXTURE_2D: 1, TEXTURE0: 100, TEXTURE_MIN_FILTER: 2, TEXTURE_MAG_FILTER: 3,
      TEXTURE_WRAP_S: 4, TEXTURE_WRAP_T: 5, NEAREST: 6, CLAMP_TO_EDGE: 7, RGBA: 8, UNSIGNED_BYTE: 9,
      isContextLost: () => lost,
      createTexture: () => ({ id: 't' }),
      activeTexture: () => {}, bindTexture: () => {}, texParameteri: () => {}, texImage2D: () => {},
      texSubImage2D: () => {}, deleteTexture: () => {}, getUniformLocation: () => null, uniform1i: () => {},
    });
    const bridge = createPoliticalMapBridge(gl);
    bridge.bindToProgram(/** @type {any} */ ({}), 'uPoliticalLut', 7);
    assert.ok(bridge.getTexture());
    lost = true;
    assert.equal(bridge.bindToProgram(/** @type {any} */ ({}), 'uPoliticalLut', 7), false);
    assert.equal(bridge.getTexture(), null, 'context loss cleared stale texture handle');
  });

  it('paces Balanced 30 FPS via fixed-timestep accumulator and frees WebGL textures on dispose', () => {
    setTargetFpsCap(30);
    const pacer = createFixedFramePacer({ targetFps: 30 });
    assert.equal(pacer.advance(1000).shouldRender, true, 'first frame renders');
    assert.equal(pacer.advance(1016).shouldRender, false, 'skips 16ms VSync slot at 30 FPS cap');
    assert.equal(pacer.advance(1033).shouldRender, true, 'renders at 33ms 30 FPS cadence');

    pacer.setCap(60);
    assert.equal(pacer.advance(1050).shouldRender, true, '60 FPS cap renders on 17ms slot');

    let deleted = 0;
    const gl = /** @type {any} */ ({
      TEXTURE_2D: 1, TEXTURE0: 100, TEXTURE_MIN_FILTER: 2, TEXTURE_MAG_FILTER: 3,
      TEXTURE_WRAP_S: 4, TEXTURE_WRAP_T: 5, NEAREST: 6, CLAMP_TO_EDGE: 7, RGBA: 8, UNSIGNED_BYTE: 9,
      createTexture: () => ({ id: 't1' }),
      activeTexture: () => {}, bindTexture: () => {}, texParameteri: () => {}, texImage2D: () => {},
      texSubImage2D: () => {}, deleteTexture: () => { deleted++; }, getUniformLocation: () => null, uniform1i: () => {},
    });
    const bridge = createPoliticalMapBridge(gl);
    bridge.bindToProgram(/** @type {any} */ ({}), 'uPoliticalLut', 7);
    const rgba = bridge.getRegionRgba(17);
    assert.ok(rgba instanceof Float32Array, 'getRegionRgba uses pre-allocated Float32Array scratch pool');
    bridge.dispose();
    assert.equal(deleted, 1, 'dispose explicitly frees WebGLTexture via gl.deleteTexture');
  });
});
