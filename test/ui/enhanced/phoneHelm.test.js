// THE PHONE'S HELM (Daggerfall Ultimate): the sail controls on the screen while a boat is steered, in small tiles, the rest behind •••.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { helmButtons, phoneHelmButtons } from '../../../src/ui/enhanced/enhancedHelm.js';
import { BOAT_ACTIONS } from '../../../src/systems/comeSailAway/comeSailAwayActions.js';

const helm = { hasSails: true, sailsUp: false, light: false, timeScale: 1, timeScaleIndex: 0, timeScaleMax: 4, orders: true, cargo: true, shot: 'Bow chasers: Chain shot', glass: true, manualTrim: false };
const acts = (/** @type {any[]} */ l) => l.map((b) => b.act);

test('PHONE HELM: the sails first, then light, glass, hold and leaving; the rest one press away', () => {
  assert.deepEqual(acts(phoneHelmButtons(helm)), ['sails', 'more', 'less', 'light', 'glass', 'cargo', 'leave', 'others']);
  const open = phoneHelmButtons(helm, true);
  assert.deepEqual(acts(open).slice(8).sort(), ['faster', 'normal', 'orders', 'position', 'shot', 'slower']);
  assert.equal(open.find((b) => b.act === 'shot').label, 'Chain shot');
  for (const b of helmButtons({ ...helm, manualTrim: true, hasSquare: true })) assert.ok(phoneHelmButtons({ ...helm, manualTrim: true, hasSquare: true }, true).some((x) => x.act === b.act), b.act);
});
test('PHONE HELM: each is the action its key is, and says what a press will do', () => {
  const by = Object.fromEntries(phoneHelmButtons(helm).map((b) => [b.act, b]));
  assert.deepEqual([by.sails.action, by.more.action, by.less.action, by.leave.action], [BOAT_ACTIONS.toggleSail, BOAT_ACTIONS.sailUp, BOAT_ACTIONS.sailDown, BOAT_ACTIONS.disembark]);
  assert.equal(by.sails.label, 'Sail up');
  assert.equal(phoneHelmButtons({ ...helm, sailsUp: true })[0].label, 'Sail down');
  assert.equal(phoneHelmButtons({ ...helm, hasSails: false })[0].label, 'Row on');
  assert.deepEqual(acts(phoneHelmButtons({ ...helm, manualTrim: true })).slice(3, 5), ['trimLeft', 'trimRight']);
  assert.deepEqual(phoneHelmButtons(null), []);
});
test('PHONE HELM: the phone alone asks for it', () => {
  assert.match(readFileSync(new URL('../../../src/scenes/world.js', import.meta.url), 'utf8'), /phone: !!touch && !!\([^)]*\(globalThis\)\.DffAndroid\)/);
});
