// LAN STAMINA: the refill reads the character's own clock, so a world on the host's calendar refills as a game alone does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPref } from '../../src/systems/uiPrefs.js';
import { resetCombatStamina, stepCombatStamina, effectiveMaxFatigue } from '../../src/combat/combatStamina.js';
import { maxFatigue } from '../../src/systems/statMods.js';

const OWN = 400000, HOST = OWN + 60 * 24 * 30;   // the host's world is a month on
const hero = () => ({ isPlayer: true, health: 50, stats: { strength: 50, endurance: 50 }, fatigue: 0, survival: { lastAte: OWN - 60, thirst: 0, sleepDebt: 0, awakeSince: OWN - 60, wet: 0, lastMinute: OWN, notes: {} } });
const rest = (nowMin, s = 60) => { resetCombatStamina(); const e = hero(); for (let i = 0; i < s * 30; i++) stepCombatStamina(1 / 30, { entity: e, nowMin, timeScale: 1 }); return e; };

test('on the own clock it fills; on the host\u2019s it was held down', () => {
  setPref('fatigueMode', 'combat'); setPref('survival', 'veteran');
  const alone = rest(OWN), wrong = rest(HOST), full = maxFatigue(alone);
  assert.equal(alone.fatigue, full); assert.equal(effectiveMaxFatigue(hero(), OWN), full); assert.ok(wrong.fatigue < full, 'what a LAN game did before');
});
test('both hosts hand it the own clock', () => {
  for (const [f, clock] of [['world', 'playerTicker.ownMinutes'], ['worldModes', 'ownMinutes()']]) { const s = readFileSync(new URL(`../../src/scenes/${f}.js`, import.meta.url), 'utf8'), i = s.indexOf('stepCombatStamina(dt, {'); assert.ok(i > 0 && s.slice(i, i + 1600).includes(`nowMin: ${clock},`), f); }
});
