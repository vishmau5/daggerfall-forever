// MENUS RUN (systems/menusRun.js): the pause menu and what the quick dial opens hold neither my game nor a LAN's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../../src/systems/menusRun.js';
import { setPref } from '../../src/systems/uiPrefs.js';
import { windowHoldsDungeon } from '../../src/scenes/windowWorld.js';
import '../../src/systems/features.js';

test('a menu runs till it closes; the switch gives the pause back; the dead are held', () => {
  M.resetMenusRun(); setPref('menusPause', false); assert.equal(M.menusRunning(), false); assert.equal(windowHoldsDungeon(true, true), true, 'a talk still holds');
  const w = { done: false }; M.noteRunningMenu(w); assert.equal(M.menusRunning(), true); assert.equal(windowHoldsDungeon(true, true), false); assert.equal(windowHoldsDungeon(true, false), true, 'never the death screen');
  setPref('menusPause', true); assert.equal(M.menusRunning(), false); assert.equal(windowHoldsDungeon(true, true), true); setPref('menusPause', false); w.done = true; assert.equal(M.menusRunning(), false);
});
test('what the dial opened runs while a window stands, and no longer', () => {
  M.resetMenusRun(); const real = performance.now.bind(performance); let add = 0; performance.now = () => real() + add;
  M.noteDialOpened(); M.noteWindowUp(false); assert.equal(M.menusRunning(), true, 'a page may take a moment'); add = 5000; M.noteWindowUp(true); assert.equal(M.menusRunning(), true); M.noteWindowUp(false); assert.equal(M.menusRunning(), false); performance.now = real;
});
test('the hosts ask it: foes, clocks, stamina, spells and a friend\u2019s game', () => {
  const s = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8'), w = s('scenes/world.js'), m = s('scenes/worldModes.js');
  assert.ok((w.match(/!menuRuns\(\)/g) ?? []).length >= 9); assert.ok(w.includes('return !menusRunning() && windowPauses(w)')); assert.ok(w.includes('playerTicker.tick(_menuDt, { standing: true })'));
  assert.ok(m.includes('interiorTicker.tick(menuDt, { standing: true })') && m.includes('stepCombatTime(dt, { paused: clockHeld })')); assert.ok(s('player/tacticalPause.js').includes('!_menu.done && !menusRunning()'));
});
