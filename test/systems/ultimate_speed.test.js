// THE PHONE'S FRAME (Daggerfall Ultimate): work made cheaper or spread over frames, held to the answers it gave before.
//   LIVES-FAST     systems/livingWorld/lives.js     a place read by the dice alone where no turn of fate touches it
//   TOWN-SLICE     systems/livingWorld/trips.js     a town's parties and their trouble read a step at a time
//                  systems/livingWorld/livingTown.js  the day's plans and incidents made over frames before the beat asks
//   SETTINGS-KEPT  systems/modSettings.js           a mod's resolved table kept while nothing it reads has moved
//   HORSE-DYER     systems/horse/horseDyer.js       a horse's look dyed in a worker
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeAt, turnKey } from '../../src/systems/livingWorld/lives.js';
import { travellerRoster } from '../../src/systems/livingWorld/census.js';
import { townTrips, townTripsSteps, CALENDAR_MPM } from '../../src/systems/livingWorld/trips.js';
import { LivingTown, ARRIVAL_SLICE_MS, PLAN_WAIT_S } from '../../src/systems/livingWorld/livingTown.js';
import { DAY_MIN, DAY_START_MIN } from '../../src/systems/livingWorld/dayPlan.js';
import { PERSON_MOVE_SPEED } from '../../src/characters/mobile/mobilePerson.js';
import { CLASSIC_MINUTES_PER_SECOND } from '../../src/systems/worldTick.js';
import { MOD_SETTINGS, modSetting, modSettingsOf, setModSetting, _resetModSettings } from '../../src/systems/modSettings.js';
import { asTheRoom } from '../../src/systems/online/onlineLane.js';
import { livingMap, synthMap } from '../lwRoads.mjs';
import { synthTown } from '../lwTown.mjs';
import { createHorseDyer } from '../../src/systems/horse/horseDyer.js';
import { recolorHorse } from '../../src/systems/horse/horseCoats.js';

test('LIVES-FAST: a place no turn of fate touches reads as it did - every town\'s travellers over sixty cycles', () => {
  const { towns } = synthMap({ n: 4 });
  let read = 0, vacant = 0, dies = 0, heirs = 0;
  for (const town of towns) for (const res of travellerRoster(town)) for (let k = 0; k < 60; k += 3) {
    const fast = placeAt(res, k);
    // a turn of this very place, in a cycle long past this one, sends the read down the long way and changes nothing in it
    const far = { spared: new Map([[turnKey(res, 9_999_999), 1]]) };
    assert.deepEqual(fast, placeAt(res, k, far), `${res.id} at cycle ${k}`);
    // a turn of another's place is none of this one's
    const other = { spared: new Map([[turnKey({ id: `${res.id}0` }, k), 1]]), fallen: new Set([turnKey({ id: `M${res.id}` }, k)]) };
    assert.deepEqual(fast, placeAt(res, k, other), `${res.id} at cycle ${k}, another's turn`);
    read++; vacant += fast.vacant ? 1 : 0; dies += fast.dies ? 1 : 0; heirs += fast.holder != null ? 1 : 0;
  }
  assert.ok(read > 500 && vacant > 0 && dies > 0 && heirs > 0, `places of every kind read (${read}: ${vacant} empty, ${dies} dying, ${heirs} heirs)`);
});

test('LIVES-FAST: a turn of fate of the place itself is still read', () => {
  const { towns } = synthMap({ n: 4 });
  let found = 0;
  for (const town of towns) for (const res of travellerRoster(town)) for (let k = 0; k < 60 && found < 12; k++) {
    if (!placeAt(res, k).dies) continue;
    found++;
    assert.equal(placeAt(res, k, { spared: new Map([[turnKey(res, k), 1]]) }).dies, false, 'spared by the player');
  }
  assert.ok(found > 0);
});

const wordOf = (trips) => JSON.stringify(trips?.map((tr) => ({ id: tr.id, out: tr.outT0, back: tr.backT1, enc: tr.enc ? [tr.enc.kind, tr.enc.t0, tr.enc.t1, tr.enc.dead] : null, fallen: tr.fallen?.map((f) => f.res?.id) ?? null, party: (tr.party ?? []).map((m) => m.id) })));

test('TOWN-SLICE: a town\'s parties read a step at a time are the ones read whole, their trouble too', () => {
  let parties = 0, steps = 0, troubled = 0;
  const whole = livingMap(), sliced = livingMap();
  const oa = { mpm: CALENDAR_MPM, memo: new Map() }, ob = { mpm: CALENDAR_MPM, memo: new Map() };
  for (let day = 40; day < 46; day++) for (let i = 0; i < whole.towns.length; i += 5) {
    const t = day * DAY_MIN + 700;
    const a = townTrips(whole.towns[i], t, whole.world, oa);
    const walk = townTripsSteps(sliced.towns[i], t, sliced.world, ob);
    let r = walk.next();
    while (!r.done) { steps++; r = walk.next(); }
    assert.equal(wordOf(r.value), wordOf(a), `town ${i}, day ${day}`);
    // and the read that follows finds it made: the same list, not another
    assert.equal(townTrips(sliced.towns[i], t, sliced.world, ob), r.value);
    parties += a?.length ?? 0; troubled += a?.filter((tr) => tr.enc).length ?? 0;
  }
  assert.ok(parties > 40 && troubled > 0, `${parties} parties, ${troubled} of them troubled`);
  assert.ok(steps > parties, `in ${steps} steps`);
});

const RATE = CLASSIC_MINUTES_PER_SECOND, MPM = PERSON_MOVE_SPEED / RATE;
/** A living town on the synthetic grid at `hour`, planning its day whole (`sliceMs` 0) or a few ms a frame. */
function townAt(sliceMs, hour = 12, clock = () => 100 * DAY_MIN + hour * 60) {
  const built = synthTown({ blocksW: 4, blocksH: 4 });
  return new LivingTown(built.nav, {
    town: { mapId: 24680, blocks: 45, region: 17, people: 3, port: false }, buildings: built.buildings, doors: built.doors, sliceMs,
    makePerson: () => null, suppressSpawns: () => true, clock, rate: () => RATE, mpm: MPM,
    tripsOf: () => ({ away: new Map(), visitors: [], holders: null, news: null, places: ['Daggerfall', 'Sentinel'] }),
  });
}
const dayWord = (lt) => {
  const day = lt.dayOf(lt._now), people = [...lt.peopleOf(day)];
  const stir = lt._stirDays.get(day);
  return JSON.stringify({
    plans: people.map((r) => [r.id, lt.planOf(r, day)?.map?.((e) => [e.t0, e.t1, e.kind ?? e.act, e.at?.key]) ?? null]),
    stir: stir ? [...stir.by].map(([k, l]) => [k, l.map((i) => [i.kind, i.t0, i.end, i.members?.map((m) => m.id)])]).sort((a, b) => (a[0] < b[0] ? -1 : 1)) : null,
  });
};

/** `run` with a clock that a reading of it moves by a millisecond: a frame's budget is then so many readings. */
function countedClock(run) {
  const real = performance.now; let ms = real.call(performance);
  performance.now = () => (ms += 1);
  try { return run(); } finally { performance.now = real; }
}

test('TOWN-SLICE: a town that plans its day over frames plans the same day, its incidents too - and never all of it in one', () => {
  const whole = townAt(0), sliced = townAt(3);
  const step = (lt, n) => { for (let i = 0; i < n; i++) lt.update(0.1, [40, 0, 40], 0); };
  step(whole, 3);
  const day = sliced.dayOf(sliced._now), people = [...sliced.peopleOf(day)].length;
  countedClock(() => {
    let most = 0, frames = 0, was = sliced._planGen;
    for (; frames < 2000 && !sliced._stirDays.get(day); frames++) { sliced.update(0.001, [40, 0, 40], 0); most = Math.max(most, sliced._planGen - was); was = sliced._planGen; }
    assert.ok(people > 100 && frames > people / ARRIVAL_SLICE_MS, `${people} people's days over ${frames} frames`);
    assert.ok(most <= ARRIVAL_SLICE_MS + 1, `${most} plans in a frame at the most, on the way in`);
  });
  step(sliced, 3);
  assert.equal(dayWord(sliced), dayWord(whole));
});

test('TOWN-SLICE: once the street stands, a new day\'s plans take the smaller slice, and the street goes on meanwhile', () => {
  let now = 100 * DAY_MIN + DAY_START_MIN - 2;   // two minutes before a day of the town's begins
  const sliced = townAt(3, 0, () => now);
  for (let i = 0; i < 60; i++) sliced.update(0.1, [40, 0, 40], 0);
  assert.equal(sliced._standing(), false, 'the arrival is over');
  const before = sliced.dayOf(now);
  now += 3;
  const day = sliced.dayOf(now);
  assert.equal(day, before + 1);
  countedClock(() => {
    let most = 0, frames = 0, was = sliced._planGen;
    for (; frames < 2000 && !sliced._stirDays.get(day); frames++) { sliced.update(0.001, [40, 0, 40], 0); most = Math.max(most, sliced._planGen - was); was = sliced._planGen; }
    assert.ok(frames > 50, `over ${frames} frames`);
    assert.ok(most <= 4, `${most} plans in a frame at the most`);
  });
});

test('TOWN-SLICE: the beat never waits for good: past PLAN_WAIT_S it makes what is left itself, as it did', () => {
  const sliced = townAt(3);
  countedClock(() => {
    sliced.update(0.001, [40, 0, 40], 0);
    assert.equal(sliced._stirDays.size, 0, 'the first frame plans a little and no more');
    sliced.update(PLAN_WAIT_S + 0.5, [40, 0, 40], 0);
    sliced.update(0.1, [40, 0, 40], 0);
    assert.ok(sliced._stirDays.size > 0, 'three seconds on, the street stands');
  });
});

test('SETTINGS-KEPT: a mod\'s kept table is the one its switches read, moves with a write, and is each asker\'s own', () => {
  _resetModSettings();
  const vendors = Object.keys(MOD_SETTINGS);
  for (const v of vendors) for (let again = 0; again < 2; again++) assert.deepEqual(modSettingsOf(v), Object.fromEntries(Object.keys(MOD_SETTINGS[v].keys).map((k) => [k, modSetting(v, k)])), v);
  const [v, k] = vendors.flatMap((x) => Object.entries(MOD_SETTINGS[x].keys).filter(([, d]) => typeof d.default === 'boolean').map(([key]) => [x, key]))[0];
  const was = modSettingsOf(v)[k];
  const mine = modSettingsOf(v);
  mine[k] = 'scribbled';
  assert.equal(modSettingsOf(v)[k], was, 'what one asker writes in its copy no other reads');
  setModSetting(v, k, !was);
  assert.equal(modSettingsOf(v)[k], !was, 'a switch turned is read at once');
  assert.equal(asTheRoom(() => modSettingsOf(v)[k]), MOD_SETTINGS[v].keys[k].default, 'a room\'s base roll reads what shipped');
  assert.equal(modSettingsOf(v)[k], !was, 'and leaves nothing of it behind');
  _resetModSettings();
  assert.equal(modSettingsOf(v)[k], MOD_SETTINGS[v].keys[k].default, 'a store let go is let go here');
});

/** A little horse: a hide in browns, a saddle, and the ground it stands on see-through. */
function horsePicture(seed) {
  const width = 12, height = 9, colors = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const n = (i * 37 + seed * 11) % 97;
    colors.set(n < 30 ? [0, 0, 0, 0] : [90 + n, 60 + (n >> 1), 30 + (n >> 2), 255], i * 4);
  }
  return { width, height, colors };
}
/** The worker's own file, run beside the test: what the page posts it hears a moment later. */
async function workerHere() {
  const page = { onmessage: null, onerror: null, terminated: false, heard: 0 };
  globalThis.postMessage = (m) => { queueMicrotask(() => page.onmessage?.({ data: m })); };
  await import('../../src/systems/horse/horseDyeWorker.js');
  const hear = globalThis.onmessage;
  page.postMessage = (m) => { page.heard++; const own = structuredClone(m); queueMicrotask(() => hear({ data: own })); };
  page.terminate = () => { page.terminated = true; };
  return page;
}

test('HORSE-DYER: a look dyed in the worker is the page\'s own, picture for picture, and the bay\'s own pixels stay the page\'s', async () => {
  const w = await workerHere();
  const dyer = createHorseDyer(() => w);
  const pictures = [1, 2, 3].map(horsePicture), kept = pictures.map((p) => Uint8Array.from(p.colors));
  for (const look of [0, 1, 5, 9]) for (const [i, p] of pictures.entries()) {
    const got = await dyer.dye(p, look, { view: i });
    const want = recolorHorse(horsePicture(i + 1), look, { view: i });
    assert.deepEqual([got.width, got.height], [p.width, p.height]);
    assert.deepEqual(Uint8Array.from(got.colors), Uint8Array.from(want.colors), `look ${look}, picture ${i}`);
    assert.deepEqual(Uint8Array.from(p.colors), kept[i], 'the page\'s picture is untouched');
  }
  assert.equal(w.heard, 12);
  assert.equal(dyer.failed, false);
});

test('HORSE-DYER: a worker that fails says so once and hands every picture back to the page', async () => {
  const warn = console.warn; let said = 0; console.warn = () => { said++; };
  try {
    const dead = { postMessage() { queueMicrotask(() => dead.onerror?.({ message: 'no such file' })); }, terminate() { dead.gone = true; } };
    const dyer = createHorseDyer(() => dead);
    const asked = [dyer.dye(horsePicture(1), 2), dyer.dye(horsePicture(2), 2)];
    for (const a of asked) await assert.rejects(a);
    assert.equal(dyer.failed, true);
    assert.equal(dead.gone, true);
    await assert.rejects(dyer.dye(horsePicture(3), 2));
    assert.equal(said, 1);
    const none = createHorseDyer(() => { throw new Error('no workers here'); });
    await assert.rejects(none.dye(horsePicture(1), 2));
    assert.equal(none.failed, true);
  } finally { console.warn = warn; }
});
