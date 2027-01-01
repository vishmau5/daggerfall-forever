// PC CONTROLS: the action layout (systems/pcLayout.js), the dodge's own key (player/motor.js) and what the skill list says (ui/pcPlay.js).
import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k), key: () => null, length: 0 };
const L = await import('../../src/systems/pcLayout.js'), I = await import('../../src/systems/inputActions.js'), M = await import('../../src/player/motor.js');
const P = await import('../../src/ui/pcPlay.js'), { getPref, setPref } = await import('../../src/systems/uiPrefs.js'), { setBindings } = await import('../../src/ui/input.js');
const fresh = () => { const s = I.createBindings(); I.resetDefaults(s); return s; };

test('the action layout: every key once, nothing the player needs left without one', () => {
  const s = fresh(), was = new Set([...s.primary.values()]); L.layAction(s);
  for (const [k, a] of L.ACTION_LAYOUT) { assert.equal(s.primary.get(k), a); assert.ok(I.ACTIONS.includes(a), a); }
  assert.equal(new Set(L.ACTION_LAYOUT.map((x) => x[0])).size, L.ACTION_LAYOUT.length); assert.equal(new Set(L.ACTION_LAYOUT.map((x) => x[1])).size, L.ACTION_LAYOUT.length);
  const now = new Set([...s.primary.values()]), lost = [...was].filter((a) => !now.has(a)); assert.deepEqual(lost, [...L.LAYOUT_DROPS]);
  assert.equal(L.layoutOf(s), 'action'); assert.equal(L.layoutOf(fresh()), 'classic');
  const kept = I.createBindings(); I.loadKeyBinds(kept, JSON.parse(JSON.stringify(I.serializeKeyBinds(s)))); I.resetDefaults(kept, true); assert.equal(L.layoutOf(kept), 'action', 'a restart keeps it');
});
test('laid once over untouched keys on a PC; a player of their own keys keeps them; never on a phone', () => {
  mem.clear(); setPref('modernMouseCombat', false); const phone = fresh(); assert.equal(L.settleLayout(phone, false), null); assert.equal(L.layoutOf(phone), 'classic');
  const own = fresh(); I.setBinding(own, 'KeyG', 'Rest', true); assert.equal(L.settleLayout(own, true), 'own'); assert.equal(own.primary.get('KeyG'), 'Rest'); assert.equal(getPref('modernMouseCombat'), false);
  mem.delete('dff.pc.layout'); const s = fresh(); assert.equal(L.settleLayout(s, true), 'action'); assert.equal(getPref('modernMouseCombat'), true); L.chooseLayout(s, 'classic');
  assert.equal(L.settleLayout(s, true), null, 'asked once'); assert.equal(L.layoutOf(s), 'classic'); assert.equal(getPref('modernMouseCombat'), false);
  assert.equal(L.onPc({ DffAndroid: {}, daggerShell: {} }), false); assert.equal(L.onPc({ daggerShell: {} }), true); assert.equal(L.onPc(undefined), false);
});
test('a dodge goes the way the keys are held, eight ways, back when standing; a press a moment early still counts', () => {
  const a = M.heldDodgeAngle; assert.equal(a({ forwards: true }), 0); assert.equal(a({ right: true }), Math.PI / 2); assert.equal(a({ forwards: true, left: true }), -Math.PI / 4); assert.equal(a({}), Math.PI); assert.equal(a({ left: true, right: true }), Math.PI);
  let ready = true, n = 0; const m = Object.create(M.PlayerMotor.prototype); Object.assign(m, { grounded: true, _dodge: null, isDown: () => false, stats: { speed: 50, dodgeTap: () => false, dodgeReady: () => ready, dodged: () => { n++; } } });
  M.requestDodge('held'); m._captureDodge({ forwards: true, right: true }, 0); assert.equal(n, 1, 'with the double tap off too'); assert.ok(m._dodge.x > 0 && Math.abs(m._dodge.x - m._dodge.z) < 1e-9);
  m._dodge = null; ready = false; M.requestDodge('held'); m._captureDodge({}, 0); assert.equal(n, 1); ready = true; m._captureDodge({}, 0); assert.equal(n, 2, 'the cooldown ended in time'); assert.ok(m._dodge.z < 0);
  m._dodge = null; m.grounded = false; M.requestDodge('held'); m._captureDodge({}, 0); assert.equal(n, 2); m.grounded = true; m._captureDodge({}, 0); assert.equal(n, 3, 'pressed just before landing');
  const real = performance.now.bind(performance); m._dodge = null; ready = false; M.requestDodge('left'); m._captureDodge({}, 0); performance.now = () => real() + 5000; ready = true; m._captureDodge({}, 0); performance.now = real; assert.equal(n, 3, 'a stale press is dropped');
  let gone = 0; const q = { ...{ height: 1.8, grounded: true, pos: [0, 0, 0], collider: { move: (_p, x) => { gone += x; } }, _dodge: { x: M.dodgeReach(50), z: 0, left: M.DODGE_S } } }, firsts = []; for (let i = 0; i < 20 && q._dodge; i++) { const b = gone; M.PlayerMotor.prototype._stepDodge.call(q, 1 / 60); firsts.push(gone - b); }
  assert.ok(Math.abs(gone - 1.7) < 1e-9 && firsts[0] > firsts.at(-2), `${gone}`); assert.ok(M.dodgeReach(50, 1) > 2.5);
  m.stats.dodgeTap = () => true; m._dodgeHeld = {}; m._captureDodge({ left: true }, 0); m._captureDodge({}, 0); m._captureDodge({ left: true }, 0); assert.equal(n, 4, 'the double tap as before');
});
test('the list names each ability by its key; the action menu opens what is there', () => {
  const s = fresh(); L.layAction(s); setBindings(s); setPref('modernMouseCombat', true);
  assert.deepEqual(['Dodge', 'Ability1', 'ActionMenu', 'BlockParry', 'Crouch'].map(P.capOf), ['Alt', 'R', 'B', 'RMB', 'Ctrl']);
  const rows = P.skillRows({ __dffDodgeState: () => ({ wait: 400, tired: false }), __dffAbilities: () => ({ on: true, list: [{ slot: 1, name: 'Surge', learned: true, wait: 3 }, { slot: 2, name: 'Quiet', learned: true, passive: true }, { slot: 3, name: 'Later', learned: false }], racial: null }) });
  assert.deepEqual(rows.map((r) => r.a), ['Dodge', 'Ability1', 'ActionMenu']); assert.equal(rows[0].wait, 0.4);
  let shut = 0; const m = P.actionMenu({ shut: () => { shut++; }, page: (id) => id !== 'TownHallPage' }), v = m.view('do'); const labels = v.blocks.flatMap((b) => b.items.map((i) => i.label));
  assert.ok(labels.includes('Rest [F8]') && labels.includes('Squad') && !labels.some((l) => /Town hall/.test(l)), labels.join()); assert.ok(m.view('keys').blocks.every((b) => b.lines.length > 2)); assert.equal(m.key('KeyB'), true); assert.equal(m.key('KeyZ'), false); assert.equal(shut, 1);
  setPref('modernMouseCombat', false);
});
