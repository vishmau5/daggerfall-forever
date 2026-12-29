// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// PILLAR 3: PRODUCTION -> SHOP PRICES / BUY-ORDERS -> CARAVAN SUPPLY CHAINS
//
// Connects townPolitics stockpiles (`wood`, `fruit`, `ore`), trade routes,
// shopStock pricing (`townPrices.js`), and autonomous inter-town supply caravans:
//  - Towns post dynamic Buy Orders when stockpiles run low, and Surplus Exports
//    when stockpiles overflow.
//  - Scarcity/surplus feeds a bounded price multiplier (0.80x..1.35x) into
//    canonical `townPriceFactor()`.
//  - Surplus towns automatically dispatch supply caravans to needy neighbors;
//    caravans travel real days, face regional risk ambushes, and deliver goods
//    into canonical `r.st` and gold into `r.g`.
//  - Players can also fulfill Buy Orders directly from Town Hall -> Resources.
// Pure logic — zero DOM or scene imports.
// ═══════════════════════════════════════════════════════════════════════════════

import { mix } from '../cityEvents/cityEventLaw.js';
import * as V from '../politics/villageLaw.js';
import { AUTONOMY_LIMITS } from './npcAutonomyConfig.js';

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) =>
  Math.max(a, Math.min(b, n));

export const SUPPLY_PRICE_MIN = 0.8;
export const SUPPLY_PRICE_MAX = 1.35;

/**
 * Evaluates a town's live supply/demand status from its stockpile ratios.
 *
 * @param {{ wood: number, fruit: number, ore: number }} stock
 * @param {{ wood: number, fruit: number, ore: number }} caps
 * @param {{ crisisType?: string, underSiege?: boolean }} [env]
 * @returns {{
 *   ratios: Record<'wood'|'fruit'|'ore', number>,
 *   priceFactor: number,
 *   buyOrders: Array<{ good: 'wood'|'fruit'|'ore', want: number, unitGold: number }>,
 *   surpluses: Array<{ good: 'wood'|'fruit'|'ore', excess: number, unitGold: number }>,
 * }}
 */
export function evaluateTownSupply(stock, caps, env = {}) {
  /** @type {Record<'wood'|'fruit'|'ore', number>} */
  const ratios = { wood: 0.5, fruit: 0.5, ore: 0.5 };
  /** @type {Array<{ good: 'wood'|'fruit'|'ore', want: number, unitGold: number }>} */
  const buyOrders = [];
  /** @type {Array<{ good: 'wood'|'fruit'|'ore', excess: number, unitGold: number }>} */
  const surpluses = [];
  const crisis = String(env.crisisType ?? 'PEACE').toUpperCase();
  const siegeMult = env.underSiege ? 1.25 : 1;

  let pressure = 0;
  for (const g of /** @type {const} */ (['wood', 'fruit', 'ore'])) {
    const cap = Math.max(20, Number(caps[g]) || 150);
    const have = Math.max(0, Number(stock[g]) || 0);
    const ratio = clamp(have / cap, 0, 1.5);
    ratios[g] = ratio;

    const baseGold = /** @type {any} */ (V.GOOD)[g]?.gold ?? 3;
    const crisisBoost =
      (g === 'fruit' && crisis === 'FAMINE') ? 1.45
        : (g === 'ore' && crisis === 'WAR') ? 1.35
          : (crisis === 'PLAGUE' || crisis === 'CIVIL_STRIFE') ? 1.15
            : 1;

    if (ratio < 0.35) {
      const deficit = Math.max(8, Math.round((0.45 - ratio) * cap * 0.5));
      const unitGold = Math.max(baseGold + 1, Math.round(baseGold * (1.35 + (0.35 - ratio)) * crisisBoost * siegeMult));
      buyOrders.push({ good: g, want: Math.min(80, deficit), unitGold });
      pressure += (0.35 - ratio) * 0.65;
    } else if (ratio > 0.72) {
      const excess = Math.max(6, Math.round((ratio - 0.65) * cap * 0.45));
      const unitGold = Math.max(1, Math.round(baseGold * 0.85));
      surpluses.push({ good: g, excess: Math.min(80, excess), unitGold });
      pressure -= (ratio - 0.72) * 0.35;
    }
  }

  let factor = 1 + pressure;
  if (crisis === 'FAMINE' || crisis === 'WAR') factor += 0.1;
  if (env.underSiege) factor += 0.12;
  const priceFactor = Math.round(clamp(factor, SUPPLY_PRICE_MIN, SUPPLY_PRICE_MAX) * 100) / 100;

  return { ratios, priceFactor, buyOrders, surpluses };
}

/**
 * Advances active autonomous supply caravans and dispatches new ones between
 * surplus towns and towns with open Buy Orders.
 *
 * @param {any} storeState - root autonomy store state
 * @param {{
 *   day: number,
 *   towns: Array<{
 *     key: string,
 *     name: string,
 *     region: number,
 *     stock: { wood: number, fruit: number, ore: number },
 *     caps: { wood: number, fruit: number, ore: number },
 *     crisisType?: string,
 *     underSiege?: boolean,
 *     riskTier?: number,
 *     distanceTo?: (otherKey: string) => number,
 *   }>,
 *   onDeliver?: (caravan: any) => void,
 *   onDispatch?: (caravan: any) => void,
 *   onIntercepted?: (caravan: any) => void,
 *   onChronicle?: (textKey: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 * @returns {{ delivered: number, intercepted: number, dispatched: number }}
 */
export function tickSupplyCaravansDay(storeState, ctx) {
  const { day, towns, onDeliver, onDispatch, onIntercepted, onChronicle } = ctx;
  const caravans = (storeState.caravans ??= []);
  const history = (storeState.caravanHistory ??= []);
  const byKey = new Map(towns.map((t) => [t.key, t]));

  let delivered = 0;
  let intercepted = 0;
  let dispatched = 0;

  // 1. Resolve arriving or ambushed caravans
  for (let i = caravans.length - 1; i >= 0; i--) {
    const c = caravans[i];
    if (day < c.arriveDay) continue;
    caravans.splice(i, 1);

    const dest = byKey.get(c.to);
    const riskTier = clamp(Number(c.riskTier) || 1, 1, 4);
    const ambushChance = (dest?.underSiege ? 28 : 4) + (riskTier - 1) * 5;
    const roll = mix(mix(c.id, day), 0x72616964) % 100;

    if (roll < ambushChance) {
      intercepted++;
      c.status = 'ambushed';
      history.unshift({ ...c, doneDay: day });
      onIntercepted?.(c);
      onChronicle?.(
        'dff.autonomy.evCaravanLost',
        'A supply caravan carrying {qty} {good} from {from} to {to} was raided on the road.',
        { qty: c.qty, good: c.good, from: c.fromName, to: c.toName },
      );
    } else {
      delivered++;
      c.status = 'delivered';
      history.unshift({ ...c, doneDay: day });
      onDeliver?.(c);
      onChronicle?.(
        'dff.autonomy.evCaravanArrived',
        'A caravan from {from} delivered {qty} {good} to {to} for {gold} gold.',
        { from: c.fromName, qty: c.qty, good: c.good, to: c.toName, gold: c.payout },
      );
    }
  }
  if (history.length > AUTONOMY_LIMITS.MAX_CARAVAN_HISTORY) {
    history.length = AUTONOMY_LIMITS.MAX_CARAVAN_HISTORY;
  }

  // 2. Refresh supply evaluations & dispatch new caravans from surplus to buy-order towns
  const evals = new Map();
  for (const town of towns) {
    evals.set(town.key, evaluateTownSupply(town.stock, town.caps, town));
  }

  for (const src of towns) {
    if (caravans.length >= AUTONOMY_LIMITS.MAX_ACTIVE_CARAVANS) break;
    if (src.underSiege) continue;
    const srcEval = evals.get(src.key);
    if (!srcEval?.surpluses.length) continue;

    for (const surplus of srcEval.surpluses) {
      if (caravans.length >= AUTONOMY_LIMITS.MAX_ACTIVE_CARAVANS) break;
      // Avoid duplicate active caravan for same origin+good
      if (caravans.some((/** @type {any} */ c) => c.from === src.key && c.good === surplus.good)) continue;

      const dest = towns
        .filter((d) => {
          if (d.key === src.key || d.region !== src.region) return false;
          const de = evals.get(d.key);
          return de?.buyOrders.some((/** @type {any} */ bo) => bo.good === surplus.good);
        })
        .sort((a, b) => (src.distanceTo?.(a.key) ?? 10) - (src.distanceTo?.(b.key) ?? 10))[0];

      if (!dest) continue;
      const order = evals.get(dest.key).buyOrders.find((/** @type {any} */ bo) => bo.good === surplus.good);
      const qty = Math.min(surplus.excess, order.want, 40);
      if (qty < 6) continue;

      const dist = src.distanceTo?.(dest.key) ?? 12;
      const travelDays = clamp(Math.ceil(dist / 10), 1, 4);
      const id = (storeState.nextCaravanId = (storeState.nextCaravanId || 0) + 1);
      const caravan = {
        id,
        from: src.key,
        fromName: src.name,
        to: dest.key,
        toName: dest.name,
        region: src.region,
        good: surplus.good,
        qty,
        payout: qty * order.unitGold,
        departDay: day,
        arriveDay: day + travelDays,
        riskTier: Math.max(src.riskTier ?? 1, dest.riskTier ?? 1),
        status: 'enroute',
      };
      caravans.push(caravan);
      dispatched++;
      onDispatch?.(caravan);
      break;
    }
  }

  return { delivered, intercepted, dispatched };
}
