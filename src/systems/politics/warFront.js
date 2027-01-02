// @ts-check
// PHYSICALLY REACTIVE WAR FRONT & POST-WAR SCARS (Daggerfall Ultimate):
// Feeds `onRealmEvent` (eventBus.js) and `getGrandStrategyMods()` into:
//   1. Frontline Towns & War Atmosphere (guard patrol mult, night braziers, refugees, late smiths, tavern mercs, conscription drain, war-shortage prices)
//   2. Road & Travel War Front (wartime checkpoints, raidable supply convoys, deserter bands, live banner skirmishes)
//   3. Dynamic 30-Day Post-War Reconstruction Scars (banner/heraldry shifts, tax law, prosperity dip & recovery, rumours)

import { onRealmEvent } from '../realmSim/eventBus.js';

const RECONSTRUCTION_DAYS = 30;

/**
 * @typedef {{
 *   region: number,
 *   endedDay: number,
 *   outcome: string,
 *   victorRegion: number,
 *   prosperityDip: number,
 *   bannerShifted: boolean,
 *   rumour: string,
 * }} PostWarScar
 */

/** @type {Map<number, PostWarScar>} */
const _scars = new Map();
/** @type {Map<number, { exhaustion: number, opponent: number, sinceDay: number }>} */
const _activeWars = new Map();

let _subscribed = false;

/** Subscribe once to the realmSim eventBus to keep frontline & scar state live. */
export function initWarFrontListener() {
  if (_subscribed) return;
  _subscribed = true;
  onRealmEvent('*', (_s, ev) => {
    if (!ev) return;
    const t = ev.t || ev.type;
    if (t === 'war' || t === 'war_declared') {
      const a = Number(ev.a ?? ev.region), b = Number(ev.b ?? -1);
      if (Number.isInteger(a) && a >= 0) _activeWars.set(a, { exhaustion: 0, opponent: b, sinceDay: ev.day ?? 0 });
      if (Number.isInteger(b) && b >= 0) _activeWars.set(b, { exhaustion: 0, opponent: a, sinceDay: ev.day ?? 0 });
    } else if (t === 'warSettled' || t === 'war_ended') {
      const a = Number(ev.a ?? -1), b = Number(ev.b ?? ev.region ?? -1);
      _activeWars.delete(a);
      _activeWars.delete(b);
      const targetRegion = Number.isInteger(b) && b >= 0 ? b : a;
      if (targetRegion >= 0) {
        const bannerShifted = ev.outcome === 'enforced' || ev.won === 'a';
        _scars.set(targetRegion, {
          region: targetRegion,
          endedDay: ev.day ?? 0,
          outcome: String(ev.outcome ?? 'white_peace'),
          victorRegion: bannerShifted ? a : b,
          prosperityDip: bannerShifted ? -3 : -1,
          bannerShifted,
          rumour: bannerShifted
            ? 'New banners fly over the keep — tax collectors and fresh garrison troops arrived at dawn.'
            : 'The war is over, yet half the granaries sit empty while masons patch the outer wall.',
        });
      }
    }
  });
}

/** Reset war-front caches (for tests / New Game). */
export function resetWarFront() {
  _scars.clear();
  _activeWars.clear();
}

/** Explicitly record a post-war scar (useful for direct hooks & tests). */
export function recordPostWarScar(/** @type {number} */ region, /** @type {{ day: number, outcome?: string, victorRegion?: number }} */ info) {
  const bannerShifted = info.outcome === 'enforced';
  const scar = {
    region,
    endedDay: info.day,
    outcome: info.outcome ?? 'enforced',
    victorRegion: info.victorRegion ?? -1,
    prosperityDip: bannerShifted ? -3 : -1,
    bannerShifted,
    rumour: bannerShifted
      ? 'New banners fly over the keep — the garrison changed hands after the surrender.'
      : 'Peace was signed, though the town still bears the scars of conscription.',
  };
  _scars.set(region, scar);
  return scar;
}

/** Active 30-day Post-War Reconstruction scar for `region`, with linearly decaying prosperity dip. */
export function postWarScarOf(/** @type {number} */ region, /** @type {number} */ currentDay) {
  const scar = _scars.get(region);
  if (!scar) return null;
  const elapsed = Math.max(0, currentDay - scar.endedDay);
  if (elapsed >= RECONSTRUCTION_DAYS) {
    _scars.delete(region);
    return null;
  }
  const remainingFrac = (RECONSTRUCTION_DAYS - elapsed) / RECONSTRUCTION_DAYS;
  return {
    ...scar,
    daysLeft: RECONSTRUCTION_DAYS - elapsed,
    activeProsperityMod: Math.round(scar.prosperityDip * remainingFrac * 10) / 10,
  };
}

/**
 * Compute live physical war-atmosphere & conscription-drain profile for a town.
 * @param {number} region
 * @param {{ atWar?: boolean, control?: number, exhaustion?: number, underSiege?: boolean }} [gs]
 * @param {number} [day]
 */
export function warFrontTownProfile(region, gs = {}, day = 0) {
  initWarFrontListener();
  const warRec = _activeWars.get(region);
  const frontline = !!(gs.atWar || gs.underSiege || warRec);
  const exhaustion = Math.max(0, Math.min(100, Number(gs.exhaustion ?? warRec?.exhaustion ?? (frontline ? 25 : 0))));
  const aftermath = postWarScarOf(region, day);

  // Conscription drain reduces young civilian street presence and spikes shop/food prices
  const civilianDrainMult = frontline ? Math.max(0.55, 1 - exhaustion * 0.0045) : 1;
  const shortagePriceMult = frontline
    ? Math.round((1 + exhaustion * 0.0035) * 100) / 100
    : aftermath
      ? Math.round((1 + Math.abs(aftermath.activeProsperityMod) * 0.04) * 100) / 100
      : 1;

  const shortageNotice = frontline && exhaustion >= 30
    ? `War Shortages (+${Math.round((shortagePriceMult - 1) * 100)}% prices): levies and supply wagons are requisitioned for the front.`
    : aftermath
      ? `Post-War Reconstruction (${aftermath.daysLeft}d left): ${aftermath.rumour}`
      : null;

  return {
    frontline,
    exhaustion,
    guardPatrolMult: frontline ? 2 : 1,
    nightBraziers: frontline,
    refugeeClusters: frontline || !!aftermath,
    lateSmiths: frontline,
    tavernMercs: frontline,
    civilianDrainMult,
    shortagePriceMult,
    shortageNotice,
    aftermath,
  };
}

/**
 * Roll a wartime road encounter for a border corridor between warring regions.
 * Replaces generic road encounters with supply convoys, deserters, checkpoints, or banner skirmishes.
 * @param {{ regionA: number, regionB: number, exhaustion?: number, playerEnemyAligned?: boolean, rnd?: () => number }} ctx
 */
export function rollWarRoadEncounter({ regionA, regionB, exhaustion = 20, playerEnemyAligned = false, rnd = Math.random }) {
  const r = rnd();
  const deserterChance = Math.min(0.45, 0.1 + exhaustion * 0.0035);
  if (r < 0.28) {
    return {
      kind: 'wartime_checkpoint',
      regionA,
      regionB,
      tollGold: 25 + Math.round(exhaustion * 0.5),
      hostileArrest: !!playerEnemyAligned,
      title: 'Wartime Border Checkpoint',
      prompt: playerEnemyAligned
        ? 'Halberdier captains recognize your enemy banner and order your arrest!'
        : 'Soldiers bar the highway, inspecting travel papers and demanding a wartime transit toll.',
    };
  }
  if (r < 0.28 + deserterChance) {
    return {
      kind: 'deserter_band',
      regionA,
      regionB,
      count: 2 + Math.min(4, Math.floor(exhaustion / 22)),
      warScoreSwing: 0,
      title: 'Deserter Band',
      prompt: 'Ragged conscripts who fled the front line block the road, desperate for coin and rations.',
    };
  }
  if (r < 0.78) {
    return {
      kind: 'supply_convoy',
      regionA,
      regionB,
      warScoreSwing: 12,
      lootGold: 85 + Math.round(rnd() * 115),
      title: 'Military Supply Convoy',
      prompt: 'Heavily laden supply wagons rumble toward the siege lines. Raiding them will swing the war score.',
    };
  }
  return {
    kind: 'border_skirmish',
    regionA,
    regionB,
    warScoreSwing: 15,
    title: 'Warring-Banner Skirmish',
    prompt: 'Two rival detachments clash across the border road. Join either banner to swing the war score!',
  };
}
