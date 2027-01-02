import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  weatherBand,
  shouldShelterInWeather,
  weatherShelterSpot,
  weatherPaceMult,
  weatherRemark,
  WEATHER_HURRY_PACE,
  WEATHER_BRISK_PACE,
  WEATHER_FOG_PACE,
} from '../../../src/systems/livingWorld/weatherReaction.js';
import { dayPlan, isOutdoor } from '../../../src/systems/livingWorld/dayPlan.js';

function mockPlaces() {
  const spot = (key, kind, x, z, building = null) => ({
    key,
    kind,
    cell: [x, z],
    x: x * 1.28,
    z: z * 1.28,
    yaw: 0,
    building,
  });
  const home = spot('door:1', 'door', 4, 4, 1);
  const tavern = spot('door:2', 'door', 10, 4, 2);
  const temple = spot('door:3', 'door', 4, 10, 3);
  const shop = spot('door:4', 'door', 8, 8, 4);
  const sq = spot('sq', 'square', 6, 6);
  const mkt = spot('mkt', 'market', 7, 7);
  const exit = spot('exit:0', 'exit', 1, 1);
  return {
    doors: new Map([
      [1, home],
      [2, tavern],
      [3, temple],
      [4, shop],
    ]),
    types: new Map([
      [1, 14], // House2
      [2, 15], // Tavern
      [3, 12], // Temple
      [4, 9],  // GeneralStore
    ]),
    square: sq,
    social: [sq],
    market: [mkt],
    corners: [],
    exits: [exit],
    halls: new Map(),
  };
}

describe('Dynamic Daily Schedules & Weather Reactions', () => {
  it('classifies weather bands, shelter rules, and hurry pace multipliers accurately', () => {
    assert.equal(weatherBand('sunny'), 'fair');
    assert.equal(weatherBand('cloudy'), 'fair');
    assert.equal(weatherBand('fog'), 'fog');
    assert.equal(weatherBand('rain'), 'wet');
    assert.equal(weatherBand('snow'), 'wet');
    assert.equal(weatherBand('thunder'), 'severe');

    const civ = { job: 'labourer', guard: false, slot: 3, roll: 'c', drink: 0.7, pious: 0.2 };
    const guard = { job: 'guard', guard: true, slot: 1, roll: 'g', drink: 0.2, pious: 0.3 };

    assert.equal(shouldShelterInWeather(civ, 'fair'), false);
    assert.equal(shouldShelterInWeather(civ, 'severe'), true);
    assert.equal(shouldShelterInWeather(guard, 'severe', true), false);

    assert.equal(weatherPaceMult('thunder', civ, { kind: 'walk' }), WEATHER_HURRY_PACE);
    assert.equal(weatherPaceMult('rain', civ, { kind: 'walk' }), WEATHER_BRISK_PACE);
    assert.equal(weatherPaceMult('fog', civ, { kind: 'walk' }), WEATHER_FOG_PACE);
    assert.equal(weatherPaceMult('thunder', guard, { kind: 'walk', duty: true }), 1);

    const shelter = weatherShelterSpot(civ, { tavern: { key: 'tav' }, temple: { key: 'tmp' } }, { key: 'hm' });
    assert.equal(shelter?.kind, 'tavern');
  });

  it('shifts civilian outdoor leisure indoors during thunderstorms while leaving sunny plans untouched', () => {
    const places = mockPlaces();
    const res = {
      id: 'res-1',
      town: 100,
      slot: 5,
      roll: 'c',
      job: 'labourer',
      guard: false,
      home: 1,
      work: null,
      temper: 1,
      social: 0.85,
      drink: 0.8,
      pious: 0.2,
    };
    const sunnyPlan = dayPlan(res, places, 10, { mpm: 12, weather: 'sunny' });
    const stormPlan = dayPlan(res, places, 10, { mpm: 12, weather: 'thunder' });

    const outdoorMin = (plan) =>
      plan.filter((e) => isOutdoor(e) && e.kind !== 'walk').reduce((sum, e) => sum + (e.t1 - e.t0), 0);
    const tavernMin = (plan) =>
      plan.filter((e) => e.kind === 'tavern').reduce((sum, e) => sum + (e.t1 - e.t0), 0);

    assert.ok(outdoorMin(sunnyPlan) > 0, 'sunny schedule should include outdoor market/square time');
    assert.equal(outdoorMin(stormPlan), 0, 'thunderstorm schedule should shelter outdoor leisure indoors');
    assert.ok(tavernMin(stormPlan) > tavernMin(sunnyPlan), 'social drinkers should flock to the tavern during a storm');
  });

  it('produces atmospheric Elder Scrolls weather remarks in storms, rain, snow, and fog', () => {
    const civ = { guard: false, job: 'keeper', slot: 2 };
    const guard = { guard: true, job: 'guard', slot: 4 };
    assert.equal(weatherRemark('sunny', civ, 600), null);
    assert.ok(weatherRemark('thunder', civ, 600)?.length > 10);
    assert.ok(weatherRemark('thunder', guard, 600)?.includes('watch'));
    assert.ok(weatherRemark('rain', civ, 600)?.length > 10);
    assert.ok(weatherRemark('snow', civ, 600)?.length > 10);
    assert.ok(weatherRemark('fog', civ, 600)?.length > 10);
  });
});
