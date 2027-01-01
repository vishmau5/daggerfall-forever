// @ts-check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it, afterEach } from 'node:test';
import {
  _resetGrandStrategyAudioForTests,
  getAudioHapticsConfig,
  playGrandStrategyCue,
  setAudioHapticsConfig,
  triggerHaptic,
} from '../../../src/audio/grandStrategyAudio.js';
import { MAX_CHRONICLE_FRAMES, recordChronicleFrame } from '../../../src/systems/realmSim/chronicle.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { create } from '../../../src/systems/realmSim/state.js';
import { lockLandscape, registerGrandStrategySW, toggleFullscreen, unlockOrientation } from '../../../src/ui/pwaFullscreen.js';

afterEach(() => {
  _resetGrandStrategyAudioForTests();
});

describe('1) Procedural Web Audio & Android Haptics (Graceful Fallback + Toggles)', () => {
  it('fails gracefully without throwing when AudioContext and navigator.vibrate are unsupported', () => {
    for (const cue of /** @type {const} */ (['waxSeal', 'warHorn', 'siegeDrum', 'goldCoins', 'dilemmaAlert'])) {
      const res = playGrandStrategyCue(cue);
      assert.equal(res.audioPlayed, false);
      assert.equal(res.hapticFired, false);
    }
    assert.equal(triggerHaptic('warHorn'), false);
  });

  it('plays procedural Web Audio cues and fires haptics when supported, respecting Mute/Haptics toggles', () => {
    let oscCount = 0;
    const origAC = globalThis.AudioContext;
    const origVib = globalThis.navigator?.vibrate;
    const vibPatterns = [];

    class FakeAudioContext {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      createOscillator() {
        oscCount++;
        return {
          type: 'sine',
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {}, start() {}, stop() {},
        };
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
      }
    }

    try {
      /** @type {any} */ (globalThis).AudioContext = FakeAudioContext;
      if (globalThis.navigator) Object.defineProperty(globalThis.navigator, 'vibrate', { configurable: true, value: (p) => { vibPatterns.push(p); return true; } });

      const r1 = playGrandStrategyCue('warHorn');
      assert.equal(r1.audioPlayed, true);
      assert.ok(oscCount >= 2, 'warHorn synthesized dual oscillators');
      if (globalThis.navigator) assert.equal(r1.hapticFired, true);

      // Mute suppresses audio while keeping haptics independent
      setAudioHapticsConfig({ muted: true, haptics: false });
      assert.deepEqual(getAudioHapticsConfig(), { muted: true, haptics: false });
      const r2 = playGrandStrategyCue('goldCoins');
      assert.equal(r2.audioPlayed, false);
      assert.equal(r2.hapticFired, false);
    } finally {
      /** @type {any} */ (globalThis).AudioContext = origAC;
      if (globalThis.navigator) Object.defineProperty(globalThis.navigator, 'vibrate', { configurable: true, value: origVib });
    }
  });
});

describe('2) Yearly Chronicle & Map Timelapse Snapshots', () => {
  it('records yearly snapshots, enforces MAX_CHRONICLE_FRAMES cap, and survives pack/unpack round-trip', () => {
    const s = create({
      seed: 0x2ea1,
      day: 1,
      lands: [
        { r: 17, seat: '100,100', people: 17, at: [100, 100], towns: [{ k: '100,100', p: 1701 }] },
        { r: 23, seat: '150,100', people: 23, at: [150, 100], towns: [{ k: '150,100', p: 2301 }] },
      ],
    });
    for (let yr = 0; yr < MAX_CHRONICLE_FRAMES + 5; yr++) {
      s.day = 1 + yr * 365;
      recordChronicleFrame(s);
    }
    assert.equal(s.chronicle?.length, MAX_CHRONICLE_FRAMES, 'chronicle snapshots strictly capped');
    const packed = pack(s);
    const restored = unpack(JSON.parse(JSON.stringify(packed)));
    assert.ok(restored && restored.chronicle?.length === MAX_CHRONICLE_FRAMES);
    assert.ok(restored.chronicle[0].rulers[17], 'duchy ruler preserved in snapshot');
  });
});

describe('3) Offline PWA Manifest, Service Worker & Fullscreen Controls', () => {
  it('ships valid standalone/fullscreen PWA manifest and Service Worker caching shaders, JS, and data/grand-strategy JSONs', async () => {
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
    assert.ok(['fullscreen', 'standalone'].includes(manifest.display));
    assert.ok(manifest.start_url && manifest.icons.length >= 2);

    const swSrc = readFileSync('public/sw.js', 'utf8');
    for (const file of ['factions.json', 'houses.json', 'traits.json', 'guilds.json', 'tradeRoutes.json', 'dilemmas.json']) {
      assert.ok(swSrc.includes(`data/grand-strategy/${file}`), `SW precaches ${file}`);
    }
    assert.ok(swSrc.includes('glsl') && swSrc.includes("addEventListener('fetch'"), 'SW caches WebGL2 shaders & handles fetch');

    // Graceful headless fallbacks for PWA fullscreen/orientation/SW helpers
    const swRes = await registerGrandStrategySW();
    assert.equal(swRes.ok, false);
    assert.equal(await toggleFullscreen(), false);
    assert.equal(await lockLandscape(), false);
    assert.equal(unlockOrientation(), true);
  });
});
