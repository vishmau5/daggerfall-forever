import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRealmMap } from '../../src/ui/realmMap.js';

function makeMockCtx() {
  const calls = [];
  const noop = (name) => (...args) => calls.push([name, args]);
  const grad = { addColorStop: noop('addColorStop') };
  return {
    calls,
    setTransform: noop('setTransform'),
    fillRect: noop('fillRect'),
    strokeRect: noop('strokeRect'),
    drawImage: noop('drawImage'),
    beginPath: noop('beginPath'),
    closePath: noop('closePath'),
    moveTo: noop('moveTo'),
    lineTo: noop('lineTo'),
    quadraticCurveTo: noop('quadraticCurveTo'),
    arc: noop('arc'),
    rect: noop('rect'),
    fill: noop('fill'),
    stroke: noop('stroke'),
    setLineDash: noop('setLineDash'),
    strokeText: noop('strokeText'),
    fillText: noop('fillText'),
    save: noop('save'),
    restore: noop('restore'),
    translate: noop('translate'),
    rotate: noop('rotate'),
    measureText: (txt) => ({ width: String(txt).length * 6 }),
    createRadialGradient: () => grad,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop('putImageData'),
  };
}

function makeMockDoc() {
  const listeners = new Map();
  let ctx = null;
  const doc = {
    hidden: false,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    emit(type) {
      for (const fn of listeners.get(type) ?? []) fn();
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
    createElement(tag) {
      const el = {
        tagName: tag.toUpperCase(),
        className: '',
        style: { cssText: '' },
        children: [],
        width: 0,
        height: 0,
        clientWidth: 420,
        clientHeight: 300,
        isConnected: true,
        append(...kids) { this.children.push(...kids); },
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 420, height: 300 }),
        addEventListener() {},
        getContext() {
          if (!ctx) ctx = makeMockCtx();
          return ctx;
        },
      };
      return el;
    },
    getCtx: () => ctx,
  };
  return doc;
}

describe('CK3 Live Immersive Realm Map (createRealmMap)', () => {
  it('renders castles, trade caravans, curved war marches, siege rings, armies, compass rose, and region banner', () => {
    const doc = makeMockDoc();
    const rafQueue = [];
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    let nextId = 1;
    globalThis.requestAnimationFrame = (fn) => { const id = nextId++; rafQueue.push({ id, fn }); return id; };
    globalThis.cancelAnimationFrame = (id) => {
      const idx = rafQueue.findIndex((x) => x.id === id);
      if (idx >= 0) rafQueue.splice(idx, 1);
    };

    try {
      const data = {
        sig: '17|realm|1',
        region: 17,
        regionName: 'Daggerfall',
        control: 74,
        atWar: true,
        embargoes: 0,
        cells: { x0: 0, y0: 0, w: 20, h: 20, own: new Int16Array(400) },
        look: () => ({ realm: 'r1', ink: [120, 140, 90] }),
        holds: [
          { k: 'c1', x: 5, y: 5, type: 0, name: 'Daggerfall City', wild: false, men: 320, mine: true, capital: true, besieged: true },
          { k: 't1', x: 12, y: 8, type: 1, name: 'Chesterwark', wild: false, men: 110, mine: false, capital: false, besieged: false },
          { k: 'w1', x: 16, y: 15, type: 2, name: 'Orc Camp', wild: true, men: 45, mine: false, capital: false, besieged: false },
        ],
        names: [{ x: 10, y: 10, n: 120, name: 'House Gothryd' }],
        me: [6, 6],
        wars: [{ a: [12, 8], b: [5, 5], foe: true, men: 240, progress: 0.45 }],
        routes: [{ a: [5, 5], b: [12, 8], embargoed: false }],
        armies: [{ x: 5, y: 5, men: 450, foe: false, name: 'Royal Guard' }],
      };
      const view = {};
      const map = createRealmMap(data, view, 'c1', () => {}, doc);
      assert.equal(typeof map.dispose, 'function');
      assert.equal(typeof map.zoomBy, 'function');
      assert.equal(typeof map.home, 'function');

      // Run initial size + first animation tick
      while (rafQueue.length) {
        const job = rafQueue.shift();
        job.fn(100);
        if (rafQueue.length > 0) break;
      }
      // Step a second animation frame >= 33ms later
      assert.ok(rafQueue.length >= 1, 'animation loop should schedule next rAF');
      rafQueue.shift().fn(150);

      const ctx = doc.getCtx();
      const fillTexts = ctx.calls.filter(([n]) => n === 'fillText').map(([, a]) => a[0]);
      assert.ok(fillTexts.includes('Daggerfall'), 'should draw region name banner');
      assert.ok(fillTexts.includes('CTRL 74%'), 'should draw regional control indicator');
      assert.ok(fillTexts.includes('AT WAR'), 'should draw war status badge');
      assert.ok(fillTexts.includes('N'), 'should draw compass rose north marker');
      assert.ok(ctx.calls.some(([n]) => n === 'quadraticCurveTo'), 'should draw curved war campaign arcs');

      // Pause on visibilitychange
      doc.hidden = true;
      doc.emit('visibilitychange');
      assert.equal(rafQueue.length, 0, 'should cancel rAF when hidden');

      // Clean dispose
      map.dispose();
      assert.equal(doc.listenerCount('visibilitychange'), 0, 'dispose should remove visibilitychange listener');
    } finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });

  it('caps mobile DPR at 1.5x and stays compatible with legacy minimal data payloads', () => {
    const doc = makeMockDoc();
    const origDpr = globalThis.devicePixelRatio;
    const origMatch = globalThis.matchMedia;
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    const rafQueue = [];
    globalThis.devicePixelRatio = 3;
    globalThis.matchMedia = () => ({ matches: true });
    globalThis.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
    globalThis.cancelAnimationFrame = () => {};

    try {
      const legacyData = {
        sig: '1|realm|0',
        region: 1,
        cells: { x0: 0, y0: 0, w: 10, h: 10, own: new Int16Array(100) },
        look: () => ({ realm: 'r1', ink: [100, 120, 100] }),
        holds: [{ k: 'h1', x: 3, y: 3, type: 0, name: 'Wayrest', wild: false }],
        names: [],
        me: null,
        wars: [],
      };
      const map = createRealmMap(legacyData, {}, null, () => {}, doc);
      if (rafQueue.length) rafQueue.shift()(16);
      const canvas = map.box.children[0];
      assert.equal(canvas.width, Math.round(420 * 1.5), 'mobile canvas width should cap DPR at 1.5x');
      assert.equal(canvas.height, Math.round(300 * 1.5), 'mobile canvas height should cap DPR at 1.5x');
      map.dispose();
    } finally {
      globalThis.devicePixelRatio = origDpr;
      globalThis.matchMedia = origMatch;
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });
});
