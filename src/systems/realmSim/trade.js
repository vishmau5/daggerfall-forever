// @ts-check
// THE REALM SIMULATION, PHASE 3 — ILIAC BAY TRADE ROUTES & EMBARGOES (Daggerfall Ultimate): connects Daggerfall (17), Wayrest (23),
// Sentinel (20), and Betony (19) with volume/value tracking, war disruption, and embargoes. Pure & headless.
import { BAY_REGION_COUNT } from '../../formats/mapsTables.js';
import { alive } from './characters.js';
import { remember } from './opinions.js';
import { dId } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').TradeRoute} TradeRoute @typedef {import('./types.d.ts').Embargo} Embargo @typedef {import('./types.d.ts').Event} Event */

export const TRADE_HUBS = Object.freeze({ DAGGERFALL: 17, BETONY: 19, SENTINEL: 20, WAYREST: 23 });

const BASE_ROUTES = Object.freeze([
  { id: 'df-betony', from: 17, to: 19, volume: 80, value: 45 },
  { id: 'betony-sentinel', from: 19, to: 20, volume: 75, value: 42 },
  { id: 'df-sentinel', from: 17, to: 20, volume: 70, value: 50 },
  { id: 'df-wayrest', from: 17, to: 23, volume: 85, value: 58 },
  { id: 'wayrest-sentinel', from: 23, to: 20, volume: 80, value: 54 },
  { id: 'betony-wayrest', from: 19, to: 23, volume: 65, value: 38 },
]);

const OUTER_ROUTES = Object.freeze([
  { id: 'highrock-skyrim', from: 62, to: 64, volume: 70, value: 48 },
  { id: 'skyrim-morrowind', from: 64, to: 65, volume: 72, value: 52 },
  { id: 'skyrim-cyrodiil', from: 64, to: 70, volume: 85, value: 60 },
  { id: 'hammerfell-cyrodiil', from: 63, to: 70, volume: 78, value: 56 },
  { id: 'cyrodiil-morrowind', from: 70, to: 65, volume: 82, value: 62 },
  { id: 'cyrodiil-elsweyr', from: 70, to: 68, volume: 74, value: 54 },
  { id: 'cyrodiil-valenwood', from: 70, to: 67, volume: 68, value: 46 },
  { id: 'cyrodiil-blackmarsh', from: 70, to: 69, volume: 62, value: 44 },
  { id: 'valenwood-sumurset', from: 67, to: 66, volume: 76, value: 58 },
]);

/** Ensures the canonical Iliac Bay (plus outer Tamriel when present) trade network is initialized on `s.trade`. */
export function ensureTrade(/** @type {RealmState} */ s) {
  if (s.trade && s.trade.routes.length) return s.trade;
  const hasOuter = Object.values(s.titles ?? {}).some((t) => t.region >= BAY_REGION_COUNT);
  const defs = hasOuter ? [...BASE_ROUTES, ...OUTER_ROUTES] : BASE_ROUTES;
  s.trade = {
    routes: defs.map((r) => ({ ...r, disrupted: false })),
    embargoes: [],
  };
  return s.trade;
}

/** Whether an active embargo exists between regions `a` and `b`. */
export function isEmbargoed(/** @type {RealmState} */ s, /** @type {number} */ a, /** @type {number} */ b) {
  const em = s.trade?.embargoes ?? [];
  return em.some((e) => (e.until == null || e.until > s.day) && ((e.by === a && e.target === b) || (e.by === b && e.target === a)));
}

/** Imposes a trade embargo from region `by` against `target`. */
export function imposeEmbargo(/** @type {RealmState} */ s, /** @type {number} */ by, /** @type {number} */ target, days = 360, /** @type {Event[]|null} */ out = null) {
  if (by === target) return false;
  const tr = ensureTrade(s);
  const existing = tr.embargoes.find((e) => e.by === by && e.target === target);
  const until = days > 0 ? s.day + days : undefined;
  if (existing) {
    existing.since = s.day;
    if (until != null) existing.until = until; else delete existing.until;
  } else {
    tr.embargoes.push({ by, target, since: s.day, ...(until != null ? { until } : {}) });
  }
  const hBy = s.titles[dId(by)]?.holder;
  const hTarget = s.titles[dId(target)]?.holder;
  if (hBy && hTarget) remember(s, hTarget, hBy, 'embargo', -25);
  if (out) out.push({ t: 'embargoImposed', day: s.day, region: by, by, target, until });
  return true;
}

/** Lifts an embargo from `by` against `target`. */
export function liftEmbargo(/** @type {RealmState} */ s, /** @type {number} */ by, /** @type {number} */ target, /** @type {Event[]|null} */ out = null) {
  if (!s.trade) return false;
  const before = s.trade.embargoes.length;
  s.trade.embargoes = s.trade.embargoes.filter((e) => !(e.by === by && e.target === target));
  const changed = s.trade.embargoes.length < before;
  if (changed && out) out.push({ t: 'embargoLifted', day: s.day, region: by, by, target });
  return changed;
}

/** Monthly trade tick: prunes expired embargoes, marks war/embargo disruptions, and distributes trade income to hub rulers. */
export function monthlyTrade(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  const tr = ensureTrade(s);
  tr.embargoes = tr.embargoes.filter((e) => e.until == null || e.until > s.day);
  for (const route of tr.routes) {
    const atWar = s.wars.some((w) => (w.a === dId(route.from) && w.b === dId(route.to)) || (w.a === dId(route.to) && w.b === dId(route.from)));
    const blocked = atWar || isEmbargoed(s, route.from, route.to);
    const wasDisrupted = !!route.disrupted;
    route.disrupted = blocked;
    if (blocked && !wasDisrupted) {
      out.push({ t: 'tradeDisrupted', day: s.day, region: route.from, route: route.id, from: route.from, to: route.to, reason: atWar ? 'war' : 'embargo' });
    }
    const ctrlAvg = ((s.control?.[route.from] ?? 80) + (s.control?.[route.to] ?? 80)) / 200;
    const effVolume = blocked ? 0 : Math.round(route.volume * (0.4 + 0.6 * ctrlAvg));
    const payout = blocked ? 0 : Math.round(route.value * (effVolume / 100));
    if (payout > 0) {
      for (const r of [route.from, route.to]) {
        const h = s.titles[dId(r)]?.holder;
        const c = h ? s.chars[h] : null;
        if (c && alive(c)) c.gold = Math.min(20000, c.gold + Math.round(payout / 2));
      }
    }
  }
}

/** Summary of active/disrupted trade volume and monthly income for a region. */
export function tradeSummaryFor(/** @type {RealmState} */ s, /** @type {number} */ region) {
  const tr = s.trade;
  if (!tr) return { activeRoutes: 0, disruptedRoutes: 0, monthlyIncome: 0, embargoes: 0 };
  let activeRoutes = 0, disruptedRoutes = 0, monthlyIncome = 0;
  for (const r of tr.routes) {
    if (r.from !== region && r.to !== region) continue;
    if (r.disrupted || isEmbargoed(s, r.from, r.to)) disruptedRoutes++;
    else { activeRoutes++; monthlyIncome += Math.round(r.value * (r.volume / 100) / 2); }
  }
  const embargoes = tr.embargoes.filter((e) => (e.until == null || e.until > s.day) && (e.by === region || e.target === region)).length;
  return { activeRoutes, disruptedRoutes, monthlyIncome, embargoes };
}
