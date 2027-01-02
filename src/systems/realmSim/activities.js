// @ts-check
// THE REALM SIMULATION — ACTIVITIES & TRAVEL (Daggerfall Ultimate):
// Host Feasts, Hunts, and Grand Tournaments with travel time between holdings,
// Stress relief, Opinion boosts, Renown/Prestige gains, and deterministic intrigue events.
// Pure & headless: zero DOM, zero window, zero Math.random.
import activitiesJson from '../../../data/grand-strategy/activities.json' with { type: 'json' };
import { alive, dice, isPlayer } from './characters.js';
import { addHouseRenown } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { remember } from './opinions.js';
import { findRegionPath } from './armies.js';
import { addSecret } from './secrets.js';
import { heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const ACTIVITY_DATA = Object.freeze(activitiesJson);
export const ACTIVITY_DEFS = Object.freeze(Object.fromEntries(ACTIVITY_DATA.activities.map((a) => [a.id, Object.freeze(a)])));
export const TRAVEL_DAYS_PER_HOP = Number(ACTIVITY_DATA.travelDaysPerHop ?? 3);

/** Starts an Activity (`feast`|`hunt`|`tournament`) at `targetRegion` with travel time from `originRegion`. */
export function startActivity(
  /** @type {RealmState} */ s,
  /** @type {string} */ hostId,
  /** @type {'feast'|'hunt'|'tournament'} */ kind,
  /** @type {number} */ targetRegion,
  /** @type {{ originRegion?: number, guestIds?: string[], beside?: Record<number, number[]>, goldPort?: { payGold?: (n: number) => boolean }|null }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const def = /** @type {any} */ (ACTIVITY_DEFS)[kind];
  if (!def) return { ok: false, reason: 'Unknown activity.' };
  s.activities ??= [];
  if (s.activities.some((a) => a.hostId === hostId && a.phase !== 'done')) {
    return { ok: false, reason: 'You already have an active event or journey underway.' };
  }
  const hostChar = !isPlayer(hostId) ? s.chars[hostId] : null;
  if (isPlayer(hostId) && opts.goldPort?.payGold) {
    if (!opts.goldPort.payGold(def.cost)) return { ok: false, reason: `Need ${def.cost} gold.` };
  } else if (hostChar) {
    if (hostChar.gold < def.cost) return { ok: false, reason: `Need ${def.cost} gold.` };
    hostChar.gold = Math.max(0, hostChar.gold - def.cost);
  }

  const origin = opts.originRegion ?? heldBy(s, hostId)[0]?.region ?? targetRegion;
  const path = origin === targetRegion ? [origin] : findRegionPath(origin, targetRegion, opts.beside ?? {});
  const travelDays = Math.max(0, (path.length - 1) * TRAVEL_DAYS_PER_HOP);
  const guests = (opts.guestIds && opts.guestIds.length)
    ? opts.guestIds.slice(0, 8)
    : Object.values(s.chars).filter((c) => alive(c) && c.id !== hostId && (c.region === targetRegion || c.region === origin)).slice(0, 5).map((c) => c.id);

  const act = {
    id: s.next++,
    hostId,
    kind: def.id,
    name: def.name,
    originRegion: origin,
    region: targetRegion,
    path,
    travelTotal: travelDays,
    travelDone: 0,
    durationTotal: def.durationDays,
    durationDone: 0,
    phase: /** @type {'travel'|'active'|'done'} */ (travelDays > 0 ? 'travel' : 'active'),
    guests,
    firedEvents: /** @type {string[]} */ ([]),
    startedDay: s.day,
  };
  s.activities.push(act);
  if (out) out.push({ t: 'activityStarted', day: s.day, region: targetRegion, activityId: act.id, hostId, kind: def.id, travelDays });
  return { ok: true, activity: act };
}

/** Daily tick advancing Travel progress, firing mid-activity intrigue/social events, and resolving rewards. */
export function dailyActivities(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  if (!Array.isArray(s.activities) || !s.activities.length) return;
  for (const act of s.activities) {
    if (act.phase === 'done') continue;
    const def = /** @type {any} */ (ACTIVITY_DEFS)[act.kind];
    if (!def) { act.phase = 'done'; continue; }

    if (act.phase === 'travel') {
      act.travelDone += 1;
      if (act.travelDone >= act.travelTotal) {
        act.phase = 'active';
        if (out) out.push({ t: 'activityArrived', day: s.day, region: act.region, activityId: act.id, hostId: act.hostId, kind: act.kind });
      }
      continue;
    }

    act.durationDone += 1;
    // Fire one deterministic intrigue/social event halfway through the activity
    const mid = Math.max(1, Math.floor(act.durationTotal / 2));
    if (act.durationDone === mid && !act.firedEvents.length && Array.isArray(def.events) && def.events.length) {
      const ev = def.events[dice(s, act.id + s.day, 0xac1, def.events.length)];
      act.firedEvents.push(ev.label);
      const guestId = act.guests.find((g) => alive(s.chars[g]));
      if (ev.kind === 'hook' && guestId) {
        if (!s.hooks.some((h) => h.by === act.hostId && h.on === guestId)) {
          s.hooks.push({ by: act.hostId, on: guestId, strong: false, since: s.day });
        }
      } else if (ev.kind === 'secret' && guestId) {
        addSecret(s, 'murder_plot', guestId, undefined);
      } else if (ev.kind === 'opinion' && guestId) {
        remember(s, guestId, act.hostId, 'activity_bond', Number(ev.value ?? 8));
      }
      if (out) out.push({ t: 'activityEvent', day: s.day, region: act.region, activityId: act.id, hostId: act.hostId, kind: act.kind, eventId: ev.id, label: ev.label });
    }

    if (act.durationDone >= act.durationTotal) {
      act.phase = 'done';
      const lf = lifestyleModifiers(s, act.hostId);
      const hostChar = !isPlayer(act.hostId) ? s.chars[act.hostId] : null;
      if (hostChar && alive(hostChar)) {
        hostChar.stress = Math.max(0, (hostChar.stress ?? 0) - def.stressRelief);
      }
      const opGain = Math.round(def.opinionBoost * lf.giftOpinionMult);
      for (const gid of act.guests) {
        if (alive(s.chars[gid])) remember(s, gid, act.hostId, `activity_${act.kind}`, opGain);
      }
      const house = Object.values(s.houses ?? {}).find((h) => h.region === act.region || h.region === act.originRegion);
      if (house) {
        house.prestige += def.prestigeGain;
        addHouseRenown(s, house.id, def.renownGain, out);
      }
      if (out) {
        out.push({
          t: 'activityCompleted',
          day: s.day,
          region: act.region,
          activityId: act.id,
          hostId: act.hostId,
          kind: act.kind,
          stressRelief: def.stressRelief,
          opinionBoost: opGain,
          prestigeGain: def.prestigeGain,
          renownGain: def.renownGain,
        });
      }
    }
  }
  // Keep last 8 completed activities for UI log
  const done = s.activities.filter((a) => a.phase === 'done');
  if (done.length > 8) {
    const drop = new Set(done.slice(0, done.length - 8).map((a) => a.id));
    s.activities = s.activities.filter((a) => !drop.has(a.id));
  }
}
