// Unit tests for PC Desktop UI & Control Fit and In-Game Touch Control Removal on PC Port.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { isTouchDevice } from '../../src/ui/touch/touchDevice.js';
import { attachTouch } from '../../src/ui/touch/touch.js';
import { installPcDesktopFit, installPcLanBridge, PC_FIT_STYLE_ID } from '../../src/ui/pcDesktopStyle.js';
import { createCommandBar } from '../../src/ui/commandBar.js';
import { createDwemerBar } from '../../src/ui/dwemerBar.js';
import { createToolStrip } from '../../src/ui/toolStrip.js';

function makeMiniDom() {
  const listeners = new Map();
  const makeEl = (tag = 'div') => {
    const cls = new Set();
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      className: '',
      textContent: '',
      innerHTML: '',
      hidden: false,
      disabled: false,
      dataset: {},
      style: { setProperty() {} },
      children: [],
      classList: {
        add: (...a) => a.forEach((c) => cls.add(c)),
        remove: (...a) => a.forEach((c) => cls.delete(c)),
        contains: (c) => cls.has(c),
      },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = [...nodes]; },
      addEventListener() {},
      remove() {},
      blur() {},
      querySelector(sel) {
        if (sel === '.toolrow-line') return lineEl;
        if (sel === '.toolrow-name') return nameEl;
        if (sel === '.toolrow-say') return sayEl;
        if (sel === 'i') return this._i ?? (this._i = makeEl('i'));
        return null;
      },
    };
    return el;
  };
  const lineEl = makeEl('div');
  const nameEl = makeEl('div');
  const sayEl = makeEl('div');
  const head = makeEl('head');
  const body = makeEl('body');
  const root = makeEl('html');
  root.clientWidth = 1280;
  const win = {
    addEventListener(type, fn) {
      const arr = listeners.get(type) ?? [];
      arr.push(fn);
      listeners.set(type, arr);
    },
    dispatchKey(key) {
      const ev = { key, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
      for (const fn of listeners.get('keydown') ?? []) fn(ev);
      return ev;
    },
  };
  const doc = {
    documentElement: root,
    head,
    body,
    defaultView: win,
    createElement: (tag) => makeEl(tag),
    getElementById: (id) => [...head.children, ...body.children].find((c) => c.id === id) ?? null,
  };
  return { doc, win, head, body, root };
}

describe('PC Desktop UI & Control Fit (Touch Removal on PC Port)', () => {
  it('hard-disables isTouchDevice and attachTouch when running in the PC desktop Electron shell', () => {
    const pcWin = {
      daggerShell: { platform: 'win32' },
      ontouchstart: null,
      navigator: { maxTouchPoints: 10 },
      location: { search: '' },
      matchMedia: () => ({ matches: true }),
    };
    assert.equal(isTouchDevice(pcWin), false);

    const prevShell = globalThis.daggerShell;
    const prevWin = globalThis.window;
    try {
      globalThis.daggerShell = { platform: 'win32' };
      globalThis.window = pcWin;
      assert.equal(attachTouch(null, {}), null, 'attachTouch must return null on PC port');
    } finally {
      if (prevShell === undefined) delete globalThis.daggerShell;
      else globalThis.daggerShell = prevShell;
      if (prevWin === undefined) delete globalThis.window;
      else globalThis.window = prevWin;
    }
  });

  it('installs html.dff-pc and #touch-ui hide stylesheet only on PC desktop shell, never on Android', () => {
    const { doc, head, root } = makeMiniDom();
    assert.equal(installPcDesktopFit({ DffAndroid: {} }, doc), false);
    assert.equal(root.classList.contains('dff-pc'), false);

    assert.equal(installPcDesktopFit({ daggerShell: { platform: 'win32' } }, doc), true);
    assert.equal(root.classList.contains('dff-pc'), true);
    const style = head.children.find((c) => c.id === PC_FIT_STYLE_ID);
    assert.ok(style && style.textContent.includes('html.dff-pc #touch-ui { display: none !important;'));
  });

  it('supports PC keyboard shortcuts (1-8, Tab, Arrow keys, Escape) on Command Bar, Dwemer Bar, and Tool Strip', () => {
    const { doc, win } = makeMiniDom();
    const pressed = [];
    let closed = 0;

    const cmd = createCommandBar({
      press: (id) => pressed.push(id),
      close: () => { closed++; cmd.draw(null); },
      padded: () => false,
      doc,
    });
    cmd.draw({
      horse: { hasHorse: true, horseName: 'Bess', transport: 0, horseMode: 0 },
      men: { on: true, n: 3, order: 'follow', form: 'line', orders: { follow: 'Follow', hold: 'Hold', charge: 'Charge', back: 'Fall back' } },
    });
    win.dispatchKey('1');
    assert.equal(pressed[0], 'horse:come');
    win.dispatchKey('Tab');
    win.dispatchKey('1');
    assert.equal(pressed[1], 'men:follow');
    win.dispatchKey('Escape');
    assert.equal(closed, 1);

    const dwPressed = [];
    let dwClosed = 0;
    const dw = createDwemerBar({
      press: (id) => dwPressed.push(id),
      close: () => { dwClosed++; dw.draw(null); },
      padded: () => false,
      doc,
    });
    dw.draw({
      title: 'Dwemer Ultrahand',
      line: 'Ready',
      acts: { Up: { id: 'push', label: 'Push' }, A: { id: 'grab', label: 'Grab' } },
    });
    win.dispatchKey('ArrowUp');
    win.dispatchKey('2');
    assert.deepEqual(dwPressed, ['push', 'grab']);
    win.dispatchKey('Escape');
    assert.equal(dwClosed, 1);

    let toolAt = 0;
    let toolUsed = 0;
    const strip = createToolStrip({
      view: () => ({
        at: toolAt,
        name: `Tool ${toolAt}`,
        says: 'Ready',
        tools: [{ id: 'grapple', own: true, text: '' }, { id: 'glider', own: true, text: '' }],
      }),
      pick: (i) => { toolAt = i; },
      tapped: () => { toolUsed++; },
      doc,
    });
    strip.open();
    win.dispatchKey('ArrowRight');
    assert.equal(toolAt, 1);
    win.dispatchKey('Enter');
    assert.equal(toolUsed, 1);
    win.dispatchKey('Escape');
    assert.equal(strip.up, false);
  });

  it('installs window.__dffLan PC cross-play bridge over daggerShell.lan only on PC, never on Android', async () => {
    const androidWin = { DffAndroid: {}, daggerShell: { lan: {} } };
    assert.equal(installPcLanBridge(androidWin), false);
    assert.equal(androidWin.__dffLan, undefined);

    let liveUrl = null;
    let finding = false;
    let currentMode = null;
    const pcWin = {
      daggerShell: {
        lan: {
          serverUrl: () => liveUrl,
          state: () => ({
            mode: currentMode,
            status: { open: !!currentMode, ready: true, name: 'PC Keep', port: 7777, error: '', ips: ['192.168.1.20'], state: { players: 1, max: 10 } },
            worlds: [{ host: '192.168.1.55', card: { name: 'Android World', port: 7777, state: { players: 1, max: 10 } } }],
            serverUrl: liveUrl,
            hostName: 'PC',
          }),
          find: (on) => { finding = on; },
          ask: async () => ({ name: 'Android World', port: 7777, state: { players: 1, max: 10 } }),
          host: (name) => {
            currentMode = { mode: 'host', name };
            liveUrl = 'ws://127.0.0.1:7777';
            return { open: true, ready: false, name, port: 7777, error: '', ips: ['192.168.1.20'], state: { players: 0, max: 10 } };
          },
          join: async (host, port, name) => {
            currentMode = { mode: 'join', host, port, name };
            liveUrl = 'ws://127.0.0.1:54321';
            return { ok: true, url: liveUrl };
          },
          leave: () => {
            currentMode = null;
            liveUrl = null;
            return true;
          },
        },
      },
    };
    assert.equal(installPcLanBridge(pcWin), true);
    assert.ok(pcWin.__dffLan);
    pcWin.__dffLan.find(true);
    assert.equal(finding, true);
    assert.equal(pcWin.__dffLan.list()[0].card.name, 'Android World');
    pcWin.__dffLan.host('PC Keep');
    assert.equal(pcWin.__dffPrivateServer, 'ws://127.0.0.1:7777');
    assert.equal(pcWin.__dffLan.mode().mode, 'host');
    const joined = await pcWin.__dffLan.join('192.168.1.55', 7777, 'Android World');
    assert.equal(joined, true);
    assert.equal(pcWin.__dffPrivateServer, 'ws://127.0.0.1:54321');
    pcWin.__dffLan.leave();
    assert.equal(pcWin.__dffPrivateServer, null);
    assert.equal(pcWin.__dffLan.mode(), null);
  });
});
