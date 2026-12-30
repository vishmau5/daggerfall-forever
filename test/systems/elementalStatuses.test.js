import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applySpell,
  tickActiveEffects,
  hasActiveEffect,
  chronoTimeScale,
} from '../../src/systems/effects.js';
import {
  ELEM_STATUS_KINDS,
  ELEMENTAL_STATUS_ROUNDS,
  FATIGUE_MULTIPLIER,
  elementalStatusesEnabled,
} from '../../src/systems/spell/elementalStatuses.js';
import { setPref } from '../../src/systems/uiPrefs.js';
import { FEATURES, checkFeature } from '../../src/systems/features.js';
import { whereIs } from '../../src/ui/settings/settingsMap.js';
import { castRate } from '../../src/systems/castSpeed.js';
import { collectEnemyEffects } from '../../src/ui/hud/enemyEffectsView.js';
import { afflictionRows, STATUS_GLYPHS } from '../../src/ui/hud/hudStatus.js';
import { playerEntity } from '../../src/characters/playerEntity.js';

const dmgEffect = (low = 20, high = 20) => ({
  type: 4,
  subType: 0,
  magnitudeBaseLow: low,
  magnitudeBaseHigh: high,
  magnitudeLevelBase: 0,
  magnitudeLevelHigh: 0,
  magnitudePerLevel: 1,
});

const makeTarget = (overrides = {}) => ({
  health: 200,
  maxHealth: 200,
  fatigue: 100 * FATIGUE_MULTIPLIER,
  maxFatigue: 100 * FATIGUE_MULTIPLIER,
  magicka: 100,
  maxMagicka: 100,
  stats: {
    strength: 50,
    intelligence: 50,
    willpower: 50,
    agility: 50,
    endurance: 50,
    personality: 50,
    speed: 50,
    luck: 50,
  },
  activeEffects: [],
  ...overrides,
});

const noSaveRoll = () => 0.99;

test('elementalStatuses: settings contract & toggle', () => {
  const entry = FEATURES.find((f) => f.id === 'dff-elemental-statuses');
  assert.ok(entry, 'feat:dff-elemental-statuses declared in FEATURES');
  assert.deepEqual(checkFeature(entry), []);
  const loc = whereIs('feat:dff-elemental-statuses');
  assert.equal(loc?.tab?.id, 'combat');
  assert.equal(loc?.section?.id, 'rules');

  setPref('dffElementalStatuses', true);
  assert.equal(elementalStatusesEnabled(), true);
  setPref('dffElementalStatuses', false);
  assert.equal(elementalStatusesEnabled(), false);
  setPref('dffElementalStatuses', true);
});

test('elementalStatuses: Fire applies Burning DoT, +15% Fire vulnerability, and expires after 3 rounds', () => {
  setPref('dffElementalStatuses', true);
  const tgt = makeTarget();
  const hits = [];
  const sinks = { hurt: (n, opts) => { hits.push({ n, opts }); tgt.health = Math.max(0, tgt.health - n); } };

  const fireSpell = { element: 0, rangeType: 2, effects: [dmgEffect(20, 20)] };
  const r1 = applySpell(fireSpell, 5, tgt, sinks, noSaveRoll);
  assert.equal(r1.damage, 20);
  assert.equal(r1.elementalStatus, ELEM_STATUS_KINDS.burn);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.burn), true);

  const burnEntry = tgt.activeEffects.find((a) => a.kind === ELEM_STATUS_KINDS.burn);
  assert.equal(burnEntry.roundsRemaining, ELEMENTAL_STATUS_ROUNDS);
  assert.equal(burnEntry.burnPerRound, 4); // 20 * 0.2 = 4

  // Second fire hit while burning deals +15% bonus damage (20 -> 23)
  const r2 = applySpell(fireSpell, 5, tgt, sinks, noSaveRoll);
  assert.equal(r2.damage, 23);

  // Tick 3 rounds of burn DoT, then 4th tick expires it cleanly
  const beforeTicks = hits.length;
  tickActiveEffects(tgt, sinks, noSaveRoll);
  tickActiveEffects(tgt, sinks, noSaveRoll);
  tickActiveEffects(tgt, sinks, noSaveRoll);
  assert.equal(hits.length - beforeTicks, 3);
  assert.ok(hits.slice(beforeTicks).every((h) => h.n === 5 && h.opts?.element === 0)); // 23 * 0.2 = 5
  tickActiveEffects(tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.burn), false);
});

test('elementalStatuses: Frost drains 50% stamina (64x units), slows movement & enemy clocks, and recovers on expiry', () => {
  setPref('dffElementalStatuses', true);
  const tgt = makeTarget();
  let drainedRaw = 0;
  const sinks = {
    hurt: (n) => { tgt.health = Math.max(0, tgt.health - n); },
    drainFatigue: (raw) => { drainedRaw += raw; tgt.fatigue = Math.max(0, tgt.fatigue - raw); },
  };

  const frostSpell = { element: 1, rangeType: 2, effects: [dmgEffect(20, 20)] };
  const r = applySpell(frostSpell, 5, tgt, sinks, noSaveRoll);
  assert.equal(r.damage, 20);
  assert.equal(r.elementalStatus, ELEM_STATUS_KINDS.freeze);
  assert.equal(r.elementalFatigueDrained, 10);
  assert.equal(drainedRaw, 10 * FATIGUE_MULTIPLIER);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.freeze), true);
  assert.equal(chronoTimeScale(tgt), 0.6);
  assert.equal(tgt._mods?.stats?.speed, -25);
  assert.equal(tgt._mods?.stats?.agility, -15);

  // Tick to expiry -> mods and chronoTimeScale recover
  for (let i = 0; i < ELEMENTAL_STATUS_ROUNDS + 1; i++) tickActiveEffects(tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.freeze), false);
  assert.equal(chronoTimeScale(tgt), 1);
  assert.equal(tgt._mods?.stats?.speed ?? 0, 0);
});

test('elementalStatuses: Shock drains 50% magicka, disrupts cast speed (-35%) and Willpower (-20), and recovers on expiry', () => {
  setPref('dffElementalStatuses', true);
  const tgt = makeTarget();
  let drainedMp = 0;
  const sinks = {
    hurt: (n) => { tgt.health = Math.max(0, tgt.health - n); },
    drainMagicka: (n) => { drainedMp += n; tgt.magicka = Math.max(0, tgt.magicka - n); },
  };

  const baseCastSpeed = castRate(tgt);
  const shockSpell = { element: 3, rangeType: 2, effects: [dmgEffect(20, 20)] };
  const r = applySpell(shockSpell, 5, tgt, sinks, noSaveRoll);
  assert.equal(r.damage, 20);
  assert.equal(r.elementalStatus, ELEM_STATUS_KINDS.shock);
  assert.equal(r.elementalMagickaDrained, 10);
  assert.equal(drainedMp, 10);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.shock), true);
  assert.equal(tgt._mods?.stats?.willpower, -20);
  assert.ok(castRate(tgt) < baseCastSpeed, 'cast speed is disrupted while shocked');

  for (let i = 0; i < ELEMENTAL_STATUS_ROUNDS + 1; i++) tickActiveEffects(tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.shock), false);
  assert.equal(tgt._mods?.stats?.willpower ?? 0, 0);
});

test('elementalStatuses: Fire thaws Freeze, Frost extinguishes Burn, and immunities block statuses', () => {
  setPref('dffElementalStatuses', true);
  const tgt = makeTarget();
  const sinks = { hurt: (n) => { tgt.health = Math.max(0, tgt.health - n); } };

  applySpell({ element: 1, rangeType: 2, effects: [dmgEffect(16, 16)] }, 3, tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.freeze), true);

  // Fire thaws Freeze and applies Burn
  applySpell({ element: 0, rangeType: 2, effects: [dmgEffect(16, 16)] }, 3, tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.freeze), false);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.burn), true);

  // Frost extinguishes Burn and applies Freeze
  applySpell({ element: 1, rangeType: 2, effects: [dmgEffect(16, 16)] }, 3, tgt, sinks, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.burn), false);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.freeze), true);

  // Fire-immune target takes 0 damage and does not burn
  const fireImm = makeTarget({ career: { immunityFlags: 8 } }); // Fire immunity bit
  const rImm = applySpell({ element: 0, rangeType: 2, effects: [dmgEffect(20, 20)] }, 3, fireImm, {}, noSaveRoll);
  assert.equal(rImm.damage, 0);
  assert.equal(hasActiveEffect(fireImm, ELEM_STATUS_KINDS.burn), false);
});

test('elementalStatuses: toggling OFF blocks new statuses and clears active ones on player', () => {
  setPref('dffElementalStatuses', true);
  const tgt = makeTarget();
  setPref('dffElementalStatuses', false);
  applySpell({ element: 0, rangeType: 2, effects: [dmgEffect(20, 20)] }, 3, tgt, {}, noSaveRoll);
  assert.equal(hasActiveEffect(tgt, ELEM_STATUS_KINDS.burn), false);

  // Re-enable, ignite playerEntity, then toggle OFF -> stripped cleanly
  setPref('dffElementalStatuses', true);
  playerEntity.activeEffects = [{ kind: ELEM_STATUS_KINDS.burn, roundsRemaining: 3, burnPerRound: 4 }];
  assert.equal(hasActiveEffect(playerEntity, ELEM_STATUS_KINDS.burn), true);
  setPref('dffElementalStatuses', false);
  assert.equal(hasActiveEffect(playerEntity, ELEM_STATUS_KINDS.burn), false);
  setPref('dffElementalStatuses', true);
});

test('elementalStatuses: HUD glyphs, player afflictionRows, and enemyEffectsView expose Burn/Freeze/Shock', () => {
  setPref('dffElementalStatuses', true);
  assert.ok(STATUS_GLYPHS.elemBurn);
  assert.ok(STATUS_GLYPHS.elemFreeze);
  assert.ok(STATUS_GLYPHS.elemShock);

  const unit = makeTarget({
    activeEffects: [
      { kind: ELEM_STATUS_KINDS.burn, roundsRemaining: 3, burnPerRound: 4 },
      { kind: ELEM_STATUS_KINDS.freeze, roundsRemaining: 2, frostDrain: 2 },
      { kind: ELEM_STATUS_KINDS.shock, roundsRemaining: 1, shockDrain: 3 },
    ],
  });

  const rows = afflictionRows(unit);
  assert.deepEqual(
    rows.map((r) => r.glyph),
    ['elemBurn', 'elemFreeze', 'elemShock'],
  );
  assert.equal(rows[2].blink, true);

  const foeChips = collectEnemyEffects(unit);
  assert.deepEqual(
    foeChips.map((c) => c.glyph),
    ['elemBurn', 'elemFreeze', 'elemShock'],
  );
  assert.equal(foeChips[0].foot, '3r');
  assert.equal(foeChips[2].expiring, true);
});
