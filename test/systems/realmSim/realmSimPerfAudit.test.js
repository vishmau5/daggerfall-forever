// @ts-check
import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { createPoliticalMapBridge } from '../../../src/render/politicalMapBridge.js';
import {
  _resetRenderScaleDoor,
  effectiveDevicePixelRatio,
  getGraphicsQualityPreset,
  isMobileViewport,
  setGraphicsQualityPreset,
} from '../../../src/systems/renderScale.js';
import { createPerfSampler } from '../../../src/ui/perfHudOverlay.js';
import { SLICE_MS } from '../../../src/systems/politics/realmSimPorts.js';

afterEach(() => {
  _resetRenderScaleDoor();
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
});
