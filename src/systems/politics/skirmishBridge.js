// @ts-check
// FIRST-PERSON SKIRMISH & SIEGE BRIDGE (Daggerfall Ultimate):
// Connects strategic Field Armies & Sieges in `realmSim/armies.js` to the WebGL2 3D world.
// When the player's current region matches an active battle or siege, offers a 'Join Battle'
// prompt that launches a scaled first-person skirmish, and feeds the combat outcome back
// into strategic War Score, army/siege casualties, House Prestige, and Dread.
import { activeSkirmishAt, applyFirstPersonBattleResult } from '../realmSim/armies.js';
import { applyFirstPersonDuelResult } from '../realmSim/maaKnights.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';

/** Scales strategic army sizes (hundreds) into playable WebGL2 3D skirmish unit counts. */
export function scaleSkirmishEncounter(/** @type {any} */ sk) {
  if (!sk) return null;
  const total = Math.max(50, Number(sk.totalMen) || 200);
  const enemyCount = Math.max(3, Math.min(10, Math.round(3 + total / 160)));
  const allyCount = Math.max(2, Math.min(6, Math.round(2 + total / 240)));
  return {
    kind: sk.kind,
    region: sk.region,
    enemyCount,
    allyCount,
    totalMen: total,
    isSiege: sk.kind === 'siege',
    siegeProgress: sk.siege?.progress ?? 0,
  };
}

/**
 * Checks if an active strategic battle/siege is happening in `region` and offers a
 * 'Join Battle' interactive choice modal via `choose`.
 */
export function offerJoinBattlePrompt(/** @type {any} */ sim, /** @type {number} */ region, {
  regionName = (/** @type {number} */ r) => `Region ${r}`,
  choose,
  spawnSkirmish = null,
  onResolved = null,
  playerId = 'P:0',
}) {
  const sk = activeSkirmishAt(sim, region);
  if (!sk || typeof choose !== 'function') return null;
  const scaled = scaleSkirmishEncounter(sk);
  if (!scaled) return null;
  const title = scaled.isSiege
    ? `Active Siege in ${regionName(region)}`
    : `Field Battle in ${regionName(region)}`;
  const body = scaled.isSiege
    ? `Armies clash at the walls (${scaled.totalMen} troops, siege ${scaled.siegeProgress}%). Join the 3D assault or defense (${scaled.enemyCount} foes, ${scaled.allyCount} allies)?`
    : `Opposing armies meet on the field (${scaled.totalMen} troops). Join the 3D skirmish (${scaled.enemyCount} foes, ${scaled.allyCount} allies) to swing the war?`;

  const launch = (/** @type {'attacker'|'defender'} */ side) => {
    const started = typeof spawnSkirmish === 'function' ? spawnSkirmish({ ...scaled, side }) : null;
    return {
      scaled,
      side,
      started,
      finish: (/** @type {{ victory: boolean, kills?: number }} */ outcome) => {
        const res = applyFirstPersonBattleResult(sim, region, {
          victory: !!outcome?.victory,
          kills: outcome?.kills ?? (outcome?.victory ? scaled.enemyCount : 1),
          side,
          playerId,
        });
        onResolved?.(res);
        return res;
      },
    };
  };

  choose([title, body], [
    { label: 'Join Battle (Fight for Attackers)', act: () => launch('attacker') },
    { label: 'Join Battle (Fight for Defenders)', act: () => launch('defender') },
    { label: 'Watch from the ridge (Leave to commanders)', act: () => null },
  ]);
  return scaled;
}

/**
 * First-Person 3D Knight Duel controller connecting `sim.pendingDuel` to the exterior foe spawner (`stand`)
 * and returning combat outcomes through `applyFirstPersonDuelResult`.
 */
export function createPendingDuelController() {
  let active = /** @type {any} */ (null);

  function start(/** @type {any} */ sim, /** @type {{ stand?: (hit: any) => any, remove?: (f: any) => void, dead?: () => boolean, feet?: () => number[], level?: () => number, say?: (msg: string) => void, onResolved?: (res: any) => void }} */ host) {
    if (!sim?.pendingDuel || active) return false;
    const duel = { ...sim.pendingDuel };
    if (typeof host?.stand !== 'function') return false;
    const foeLevel = Math.max(1, Math.min(30, Math.round((host.level?.() ?? 5) + (duel.knightProwess - 14) * 0.25)));
    active = { sim, duel, host, foe: null, pending: true };
    Promise.resolve(host.stand({
      mobileType: MOBILE_TYPES.Knight,
      minDistance: 6,
      maxDistance: 14,
      lineOfSightCheck: false,
      spawn: { level: foeLevel, champion: null, eliteFoe: true, transient: true },
    })).catch(() => null).then((f) => {
      if (!active || active.duel !== duel) { if (f) host.remove?.(f); return; }
      if (!f?.entity) {
        active = null;
        host.say?.('Find open ground outdoors to begin the duel.');
        return;
      }
      f.entity.name = duel.knightName || 'Rival Knight';
      active.foe = f;
      active.pending = false;
      host.say?.(`Duel begun! ${f.entity.name} (Prowess ${duel.knightProwess}) steps forward!`);
    });
    return true;
  }

  function tick() {
    if (!active || active.pending || !active.foe) return null;
    const { sim, duel, host, foe } = active;
    const foeDead = Boolean(foe.dead || (foe.entity && foe.entity.health <= 0));
    const playerDead = Boolean(host.dead?.());
    let fled = false;
    if (!foeDead && !playerDead && foe.ai?.feet && typeof host.feet === 'function') {
      const pf = host.feet();
      if (pf && pf.length >= 3 && Math.hypot(foe.ai.feet[0] - pf[0], foe.ai.feet[2] - pf[2]) > 65) fled = true;
    }
    if (!foeDead && !playerDead && !fled) return null;
    const victory = foeDead && !playerDead;
    if (!foeDead) host.remove?.(foe);
    active = null;
    const out = /** @type {any[]} */ ([]);
    const res = applyFirstPersonDuelResult(sim, {
      challengerId: duel.challengerId,
      targetOwnerId: duel.targetOwnerId,
      knightId: duel.knightId,
      victory,
      region: duel.region,
    }, out);
    host.say?.(victory
      ? `Victory! You bested ${duel.knightName} in single combat and took them captive.`
      : `Duel lost against ${duel.knightName}.`);
    host.onResolved?.({ res, out });
    return res;
  }

  return { start, tick, active: () => active };
}
