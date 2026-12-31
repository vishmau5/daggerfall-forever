// @ts-check
// TOWN POLITICS, THE TOWN HALL (Daggerfall Ultimate): every settlement has one, and the ledger on its table tells whoever opens it who
// lives there, who does what, and what the town holds; the lord gives work and sets the defences from it. scenes/townWorksHost.js
// stands the hall, scenes/siegeHost.js the engines.
import { t } from '../textManager.js';
import * as L from './townLaw.js';
import * as V from './villageLaw.js';
import * as B from './townWorks.js';
import * as S from './siegeLaw.js';
import { mix } from '../cityEvents/cityEventLaw.js';

const SHOWN = 80;
/** @param {any} c what townPolitics.js lends */
export function createTownHall(c) {
  const { o, place, rec, open_, mine, men, today, tell, poor, workers, isWild } = c;
  const ENGINE = (/** @type {string} */ e) => /** @type {any} */ ({ ballista: t('dff.hall.eBallista', 'Ballista'), launcher: t('dff.hall.eLauncher', 'Arrow launcher'), catapult: t('dff.hall.eCatapult', 'Catapult'), spikes: t('dff.hall.eSpikes', 'Spike trap'), fire: t('dff.hall.eFire', 'Fire trap') })[e] ?? e;
  const ENGINE_IS = (/** @type {string} */ e) => { const x = /** @type {any} */ (S.ENGINES)[e]; return /** @type {any} */ ({ ballista: t('dff.hall.dBallista', 'One heavy bolt every {s} seconds, up to {m} metres.', { s: x.every, m: x.reach }), launcher: t('dff.hall.dLauncher', '{n} arrows at once every {s} seconds, up to {m} metres.', { n: x.volley, s: x.every, m: x.reach }),
    catapult: t('dff.hall.dCatapult', 'A stone that hits everyone near where it lands, up to {m} metres. It cannot shoot closer than {l}.', { m: x.reach, l: x.least }), spikes: t('dff.hall.dSpikes', 'Springs under a foe, wounds them and holds them.'), fire: t('dff.hall.dFire', 'Bursts into flame under a foe and burns those near.') })[e]; };
  const engines = (/** @type {string} */ k) => rec(k)?.tr ?? [], guns = (/** @type {string} */ k) => engines(k).filter((/** @type {any} */ x) => !S.isFort(x.e)), forts = (/** @type {string} */ k) => engines(k).filter((/** @type {any} */ x) => S.isFort(x.e));
  const MAT = (/** @type {number} */ m) => [t('dff.sj.mTimber', 'Timber'), t('dff.sj.mClay', 'Clay brick'), t('dff.sj.mStone', 'Stone'), t('dff.sj.mIron', 'Iron-bound stone')][m] ?? '';
  const FORT = (/** @type {string} */ e) => /** @type {any} */ ({ wall: t('dff.sj.wall', 'Wall'), gate: t('dff.sj.gate', 'Gate'), tower: t('dff.sj.tower', 'Watchtower') })[e] ?? ENGINE(e);
  const WORK = (/** @type {string} */ w) => /** @type {any} */ ({ row: t('dff.sj.lRow', 'Five walls in a row'), gatehouse: t('dff.sj.lGate', 'A gate between two towers'), fort: t('dff.sj.lFort', 'A whole fort round you') })[w] ?? w;
  let mat = 0;
  /** What a list of works asks: the gold with what the store lacks bought dear. */
  function fortPrice(/** @type {string} */ k, /** @type {string[]} */ list, /** @type {number} */ m) { const s = list.reduce((a, e) => { const c_ = S.fortCost(e, m); return { gold: a.gold + c_.gold, wood: a.wood + c_.wood, ore: a.ore + c_.ore }; }, { gold: 0, wood: 0, ore: 0 }), wood = Math.min(s.wood, line(k, 'wood')), ore = Math.min(s.ore, line(k, 'ore')); return { gold: s.gold + (s.wood - wood) * 8 + (s.ore - ore) * 15, wood, ore }; }
  /** Walls, a gate, a tower or a whole work of them in front of the player. */
  function raiseFort(/** @type {string} */ k, /** @type {[string, number, number, number][]} */ plan, /** @type {number} */ m) {
    const p = place(k); if (!p || !mine(k)) return 0;
    if (!o.outdoors() || c.spot() !== k) { o.say(t('dff.hall.near', 'Go and stand where you want it, in or beside {town}.', { town: p.name })); return 0; }
    const room = S.fortsMost(p) - forts(k).length, land = (o.fortLand?.(plan) ?? []).slice(0, Math.max(0, room));
    if (room <= 0) { o.say(t('dff.sj.most', '{town} can keep up {n} walls, gates and towers. Take one down first.', { town: p.name, n: S.fortsMost(p) })); return 0; }
    if (!land.length) { o.say(t('dff.hall.noRoom', 'There is no clear ground in front of you for that.')); return 0; }
    const cost = fortPrice(k, land.map((/** @type {any} */ x) => x.e), m);
    if (!o.pay(cost.gold)) { poor(); return 0; }
    const rr = open_(k); let i = Math.max(0, ...engines(k).map((/** @type {any} */ y) => y.i));
    rr.st = { ...rr.st, wood: Math.max(0, (rr.st?.wood ?? 0) - cost.wood), ore: Math.max(0, (rr.st?.ore ?? 0) - cost.ore) };
    rr.tr = [...(rr.tr ?? []), ...land.map((/** @type {any} */ x) => ({ e: x.e, n: x.n, yaw: x.yaw, i: ++i, m }))];
    tell(k); o.say(land.length < plan.length ? t('dff.sj.some', '{n} of {m} pieces stand. The ground did not let the rest.', { n: land.length, m: plan.length }) : t('dff.sj.built', 'Built for {g} gold.', { g: cost.gold }));
    return land.length;
  }
  /** Harm told by the field, 0 whole to 100 fallen; and mending it. */
  function harm(/** @type {string} */ k, /** @type {number} */ i, /** @type {number} */ h) { const x = engines(k).find((/** @type {any} */ y) => y.i === i); if (!x || c.practice?.()) return; if (h > 0) x.h = Math.min(100, Math.round(h)); else delete x.h; if (h >= 100) tell(k); }
  const hurtOnes = (/** @type {string} */ k) => engines(k).filter((/** @type {any} */ x) => x.h > 0), mendPrice = (/** @type {any} */ x) => (S.isFort(x.e) ? S.mendCost(x) : Math.max(1, Math.round((/** @type {any} */ (S.ENGINES)[x.e]?.gold ?? 0) * 0.5 * x.h / 100)));
  function mendAll(/** @type {string} */ k) { const l = hurtOnes(k), g = l.reduce((/** @type {number} */ n, /** @type {any} */ x) => n + mendPrice(x), 0); if (!l.length || !mine(k)) return false; if (!o.pay(g)) { poor(); return false; } for (const x of l) delete x.h; tell(k); o.say(t('dff.sj.mended', 'Every wall and engine is whole again.')); return true; }
  /** A day of the townspeople's own mending: a tenth, for a little of the store. */
  function mendDay(/** @type {string} */ k, /** @type {any} */ r) { if (!c.rules().mend) return; for (const x of r.tr ?? []) if (x.h > 0) { const m = S.MATS[x.m ?? 0], g = m.burns || !S.isFort(x.e) ? 'wood' : 'ore'; if (!((r.st?.[g] ?? 0) >= 1)) continue; r.st[g] -= 1; x.h = Math.max(0, x.h - (x.h >= 100 ? 15 : 12)); if (!x.h) delete x.h; } }
  /** What a town's store has. A town with a lord of its own keeps no book, so its is worked out from its size and the week. */
  const held = (/** @type {string} */ k, /** @type {string} */ g) => (rec(k)?.st || mine(k) ? rec(k)?.st?.[g] ?? 0 : V.storeMost(c.goodLevel(rec(k), g), L.folkNow(place(k), rec(k))) * (0.2 + (mix(mix(L.seedOf(place(k)), Math.floor(today() / 7)), V.GOODS.indexOf(g)) % 50) / 100));
  const line = (/** @type {string} */ k, /** @type {string} */ g) => Math.floor(held(k, g));
  /** The gold an engine asks here: its wood and ore out of the store, and what is not there bought dear. */
  const costOf = (/** @type {string} */ k, /** @type {string} */ e) => { const x = /** @type {any} */ (S.ENGINES)[e], wood = Math.min(x.wood, line(k, 'wood')), ore = Math.min(x.ore, line(k, 'ore')); return { gold: x.gold + (x.wood - wood) * 8 + (x.ore - ore) * 20, wood, ore }; };

  /** Set an engine down in front of the player. */
  function set(/** @type {string} */ k, /** @type {string} */ e) {
    const x = /** @type {any} */ (S.ENGINES)[e], p = place(k);
    if (!x || !p || !mine(k)) return false;
    if (!o.outdoors() || c.spot() !== k) { o.say(t('dff.hall.near', 'Go and stand where you want it, in or beside {town}.', { town: p.name })); return false; }
    if (guns(k).length >= S.enginesMost(p)) { o.say(t('dff.hall.most', '{town} has room for {n} defences. Take one down first.', { town: p.name, n: S.enginesMost(p) })); return false; }
    const land = o.engineLand?.(e);
    if (!land) { o.say(t('dff.hall.noRoom', 'There is no clear ground in front of you for that.')); return false; }
    const cost = costOf(k, e);
    if (!o.pay(cost.gold)) { poor(); return false; }
    const rr = open_(k);
    rr.st = { ...rr.st, wood: (rr.st?.wood ?? 0) - cost.wood, ore: (rr.st?.ore ?? 0) - cost.ore };
    rr.tr = [...(rr.tr ?? []), { e, n: land.n, yaw: land.yaw, i: 1 + Math.max(0, ...engines(k).map((/** @type {any} */ y) => y.i)) }];
    tell(k); o.say(t('dff.hall.set', '{what} set for {town}.', { what: ENGINE(e), town: p.name }));
    return true;
  }
  function change(/** @type {string} */ k, /** @type {number} */ i, /** @type {(x: any) => any} */ fn) {
    const r = rec(k), x = engines(k).find((/** @type {any} */ y) => y.i === i);
    if (!r || !x || !mine(k)) return null;
    r.tr = r.tr.flatMap((/** @type {any} */ y) => { if (y !== x) return [y]; const z = fn(y); return z ? [z] : []; });
    if (!r.tr.length) delete r.tr;
    tell(k);
    return x;
  }
  const down = (/** @type {string} */ k, /** @type {number} */ i) => { const x = change(k, i, () => null); if (!x) return false; const g = backOf(x); o.give(g); o.say(t('dff.hall.down', '{what} taken down. You get {g} gold back.', { what: FORT(x.e), g })); return true; };
  const backOf = (/** @type {any} */ x) => (S.isFort(x.e) ? Math.floor(S.fortCost(x.e, x.m ?? 0).gold / 2 * (1 - (x.h ?? 0) / 100)) : S.backFor(x.e));
  const turn = (/** @type {string} */ k, /** @type {number} */ i, /** @type {number} */ by = 45) => !!change(k, i, (x) => ({ ...x, yaw: (x.yaw + by) % 360 }));
  /** An engine touched: the lord's own may be turned or taken down. */
  function touch(/** @type {string} */ k, /** @type {number} */ i, /** @type {string} */ e) {
    const own = mine(k) ? engines(k).find((/** @type {any} */ y) => y.i === i) : null;
    if (own && (S.isFort(e) || own.h > 0)) {
      const up = S.isFort(e) && (own.m ?? 0) < S.MATS.length - 1 ? (own.m ?? 0) + 1 : 0, price = up ? Math.round(S.fortCost(e, up).gold - S.fortCost(e, up - 1).gold * 0.5) : 0, l = /** @type {[string, () => void][]} */ ([
        ...(own.h > 0 ? [/** @type {[string, () => void]} */ ([t('dff.sj.mendIt', 'Repair it ({g} gold)', { g: mendPrice(own) }), () => { if (!o.pay(mendPrice(own))) { poor(); return; } delete own.h; tell(k); }])] : []),
        ...(up ? [/** @type {[string, () => void]} */ ([t('dff.sj.upIt', 'Rebuild it in {m} ({g} gold)', { m: MAT(up).toLowerCase(), g: price }), () => { if (!o.pay(price)) { poor(); return; } own.m = up; delete own.h; tell(k); }])] : []),
        [t('dff.hall.turn', 'Turn it'), () => { turn(k, i, S.isFort(e) ? 15 : 45); }], [t('dff.hall.take', 'Take it down ({g} gold back)', { g: backOf(own) }), () => { down(k, i); }]]);
      o.choose([`${FORT(e)}${S.isFort(e) ? `, ${MAT(own.m ?? 0).toLowerCase()}` : ''}. ${t('dff.sj.whole', 'It is {n}% whole.', { n: 100 - (own.h ?? 0) })}`], [...l.map(([label, action], n) => ({ code: `Digit${n + 1}`, label: `${n + 1} - ${label}`, action })), { code: 'Digit0', label: `0 - ${t('dff.town.close', 'Close')}`, action: () => {} }]);
      return;
    }
    if (!mine(k)) { o.say(t('dff.hall.theirs', '{what} of {town}.', { what: ENGINE(e), town: place(k)?.name ?? '' })); return; }
    const rows = /** @type {[string, () => void][]} */ ([[t('dff.hall.turn', 'Turn it'), () => { turn(k, i); }], [t('dff.hall.take', 'Take it down ({g} gold back)', { g: S.backFor(e) }), () => { down(k, i); }]]);
    o.choose([`${ENGINE(e)}. ${ENGINE_IS(e)}`], [...rows.map(([label, action], n) => ({ code: `Digit${n + 1}`, label: `${n + 1} - ${label}`, action })), { code: 'Digit0', label: `0 - ${t('dff.town.close', 'Close')}`, action: () => {} }]);
  }

  // ---- the ledger
  let k = /** @type {string|null} */ (null);
  const KIND = (/** @type {any} */ p) => [t('dff.town.city', 'city'), t('dff.town.town', 'town'), t('dff.town.village', 'village')][p.type] ?? '';
  function people(/** @type {string} */ key, /** @type {string|null} */ picked) {
    if (mine(key)) return workers.view(key, picked);
    const all = workers.soulsOf(key), rows = workers.rows(key, all.slice(0, SHOWN)), sel = all.find((/** @type {any} */ w) => w.id === picked) ?? all[0] ?? null;
    return { picked: sel?.id ?? null, blocks: [{ type: 'rows', h: all.length > SHOWN ? t('dff.town.wkFirst', 'The first {n} of {m}', { n: SHOWN, m: all.length }) : t('dff.town.hVillagers', 'The people'), items: rows.length ? rows.map((/** @type {any} */ r) => ({ ...r, on: r.key === sel?.id })) : [{ name: t('dff.town.nobody', 'nobody') }] },
      ...(sel ? [{ type: 'stick', items: workers.facts(key, sel) }] : [])] };
  }
  function work(/** @type {string} */ key) {
    const p = place(key), r = rec(key), by = workers.trades(key), total = by.reduce((/** @type {number} */ a, /** @type {any} */ x) => a + x.n, 0);
    return [{ type: 'stats', h: t('dff.hall.hWork', 'Who does what'), items: by.map((/** @type {any} */ x) => ({ label: x.name, value: x.n, max: Math.max(1, total), ink: x.none ? '#e24040' : '#5c86b0' })) },
      { type: 'group', items: [{ type: 'text', h: t('dff.hall.hHands', 'The town\'s hands'), lines: [t('dff.hall.folk', 'Villagers: {n} of {m}.', { n: L.folkNow(p, r), m: L.folkOf(p) }), t('dff.hall.men', 'Soldiers: {n}.', { n: men(key) }), ...(r?.j ? [t('dff.hall.hands', 'At the works: {w} for wood, {f} for food, {o} for ore.', { w: r.j.wood ?? 0, f: r.j.fruit ?? 0, o: r.j.ore ?? 0 })] : [])] },
        ...(by.find((/** @type {any} */ x) => x.none) ? [{ type: 'text', lines: [t('dff.hall.idle', 'People out of work are poor, and their lord is blamed for it.')] }] : []), ...coin(key)] }];
  }
  /** THE TOWN'S COIN (npcAutonomy/npcPurse.js): what yesterday came to, for those whose purses are kept. */
  function coin(/** @type {string} */ key) {
    const x = c.coinOf?.(key);
    if (!x || !(x.people > 0)) return [];
    return [{ type: 'text', h: t('dff.coin.hall', 'The people\'s coin'), lines: [t('dff.coin.hallHold', '{n} people hold {g} gold, about {a} each.', { n: x.people, g: Math.round(x.coin), a: Math.round(x.coin / x.people) }),
      t('dff.coin.hallDay', 'Yesterday: earned {w}, paid {x} in tax, bought {m} meals.', { w: Math.round(x.wages), x: x.tax.toFixed(1), m: x.meals }), t('dff.coin.hallHungry', 'Hungry: {n}.', { n: x.hungry }),
      ...(x.stolen > 0 || x.caught > 0 ? [t('dff.coin.hallTheft', 'Stolen in the night: {g} gold. Thieves caught: {n}.', { g: Math.round(x.stolen), n: x.caught })] : [])] }];
  }
  function goods(/** @type {string} */ key) {
    const p = place(key), r = rec(key), built = B.WORKS_IDS.filter((id) => B.levelOf(r, id)), makes = c.makes(key);
    const sup = c.supplyOf?.(key) ?? null;
    const out = [
      { type: 'stats', h: t('dff.hall.hStore', 'What the town holds'), items: V.GOODS.map((g) => ({ label: `${c.goodName(g)} (+${makes[g].toFixed(1)} ${t('dff.hall.aDay', 'a day')})`, value: line(key, g), max: Math.round(V.storeMost(c.goodLevel(r, g), L.folkNow(p, r))), ink: '#c9a24a' })) },
      { type: 'group', items: [{ type: 'text', h: t('dff.hall.hGold', 'Gold'), lines: [t('dff.hall.income', 'Taxes: {n} gold a day.', { n: L.incomeOf(p, r, today()) }), ...(mine(key) ? [t('dff.hall.vault', 'In the treasury: {n} gold.', { n: Math.floor(r?.g ?? 0) })] : [t('dff.hall.vaultNo', 'What the treasury holds is the lord\'s business.')]), ...(sup ? [t('dff.autonomy.shopSupply', 'Supply-adjusted shop prices: {p}%.', { p: Math.round(sup.priceFactor * 100) })] : [])] },
        { type: 'text', h: t('dff.hall.hBuilt', 'Buildings'), lines: built.length ? built.map((id) => t('dff.hall.built', '{what}, level {n}', { what: c.worksName(id, key), n: B.levelOf(r, id) })) : [t('dff.hall.noBuilt', 'None beside the houses.')] }] },
    ];
    if (sup) {
      const orderItems = sup.buyOrders.length
        ? sup.buyOrders.map((/** @type {any} */ bo) => ({
            label: t('dff.autonomy.boFill', 'Deliver {what} (wants {n}, pays {g}g each)', { what: c.goodName(bo.good).toLowerCase(), n: bo.want, g: bo.unitGold }),
            act: () => c.fulfillOrder?.(key, bo.good, bo.want, bo.unitGold),
          }))
        : [];
      const caravanLines = sup.caravans?.length
        ? sup.caravans.map((/** @type {any} */ cv) => t('dff.autonomy.cvLine', '{from} -> {to}: {n} {what} (arrives day {d})', { from: cv.fromName, to: cv.toName, n: cv.qty, what: c.goodName(cv.good).toLowerCase(), d: cv.arriveDay }))
        : [t('dff.autonomy.cvNone', 'No supply caravans currently on the road for this settlement.')];
      const farmLines = sup.farms && sup.farms.farmers > 0
        ? [t('dff.farm.hallLine', 'Farmers: {f} · Planted plots: {p} · Seeds: {sd} · Water: {wt} · Crops sold: {so} ({g}g).', {
          f: sup.farms.farmers,
          p: sup.farms.plantedPlots,
          sd: sup.farms.seedsHeld,
          wt: sup.farms.waterHeld,
          so: sup.farms.soldTotal,
          g: sup.farms.earnedGold,
        })]
        : [];
      out.push({
        type: 'group',
        items: [
          { type: 'text', h: t('dff.autonomy.hSupply', 'Buy Orders & Caravans'), lines: [...(sup.buyOrders.length ? [] : [t('dff.autonomy.boNone', 'Local stockpiles are steady — no urgent buy orders.')]), ...caravanLines, ...farmLines] },
          ...(orderItems.length ? [{ type: 'acts', items: orderItems }] : []),
        ],
      });
    }
    return out;
  }
  function defence(/** @type {string} */ key) {
    const p = place(key);
    if (!mine(key)) { const all = S.lordsEngines(p, men(key)), n = (/** @type {string} */ e) => all.filter((x) => x === e).length; return [{ type: 'text', wide: true, h: t('dff.hall.hDef', 'Defences'), lines: all.length ? S.ENGINE_IDS.filter(n).map((e) => `${n(e)} x ${ENGINE(e)}`) : [t('dff.hall.noDef', 'None.')] }, { type: 'text', wide: true, lines: [t('dff.hall.defWar', 'They shoot at whoever attacks the town.')] }]; }
    const have = guns(key);
    return [{ type: 'text', wide: true, h: t('dff.hall.hDefOwn', 'Defences: {n} of {m}', { n: have.length, m: S.enginesMost(p) }), lines: [t('dff.hall.how', 'Stand where you want one and face the way it should point, then place it here. Touch one outside to turn it or take it down.'), t('dff.town.stNow', 'Store: {w} wood, {f} food, {o} ore.', { w: line(key, 'wood'), f: line(key, 'fruit'), o: line(key, 'ore') })] },
      ...S.ENGINE_IDS.map((e) => { const x = costOf(key, e), n = have.filter((/** @type {any} */ y) => y.e === e).length; return { type: 'group', items: [{ type: 'text', h: n ? `${ENGINE(e)} (${n})` : ENGINE(e), lines: [ENGINE_IS(e)] }, { type: 'acts', items: [{ label: t('dff.hall.place', 'Place it in front of you ({g} gold, {w} wood, {o} ore)', { g: x.gold, w: x.wood, o: x.ore }), kind: 'main', act: () => { set(key, e); } }] }] }; })];
  }
  /** WALLS AND SIEGE: the fort built, and how the armies that come may fight. */
  const RULE = (/** @type {string} */ id) => /** @type {any} */ ({ wits: t('dff.sj.rWits', 'How clever they are'), ram: t('dff.sj.rRam', 'They may bring a ram'), dig: t('dff.sj.rDig', 'They may dig under walls'), ladder: t('dff.sj.rLadder', 'They may bring ladders'), fire: t('dff.sj.rFire', 'They may burn timber'), learn: t('dff.sj.rLearn', 'They remember your traps'), dark: t('dff.sj.rDark', 'Night hides them'), mend: t('dff.sj.rMend', 'Your people mend walls each day'), shut: t('dff.sj.rShut', 'Gates barred to all but you') })[id] ?? id;
  function walls(/** @type {string} */ key) {
    const p = place(key), have = forts(key), harmed = hurtOnes(key), r = c.rules(), l = rec(key)?.sl, one = (/** @type {string} */ e) => { const x = fortPrice(key, [e], mat); return { label: t('dff.sj.put', '{what} ({g} gold)', { what: FORT(e), g: x.gold }), act: () => { raiseFort(key, [/** @type {any} */ ([e, 0, 3.6, 0])], mat); } }; };
    const cost = (/** @type {any[]} */ a) => fortPrice(key, a.map((x) => x[0]), mat).gold, WAYW = (/** @type {string} */ w) => /** @type {any} */ ({ open: t('dff.sj.kOpen', 'through a gap'), ram: t('dff.sj.kRam', 'with a ram'), dig: t('dff.sj.kDig', 'by a tunnel'), ladder: t('dff.sj.kLadder', 'by ladder'), burn: t('dff.sj.kBurn', 'with fire'), storm: t('dff.sj.kStorm', 'by force') })[w];
    const soil = o.soil?.() ?? null;
    return [
      { type: 'group', wide: true, items: [{ type: 'text', h: t('dff.sj.h', 'Your fort: {n} of {m} pieces', { n: have.length, m: S.fortsMost(p) }), lines: [t('dff.sj.how', 'Close this, stand where you want it and look the way it should face, then open this page and choose. Walls join on to walls that are near. Touch a piece to repair, rebuild, turn or remove it.')] },
        { type: 'acts', h: t('dff.sj.of', 'Build in'), items: S.MATS.map((x, i) => ({ label: `${MAT(i)}: ${t('dff.sj.str', 'strength {n}', { n: x.hp })}`, kind: mat === i ? 'main' : '', act: () => { mat = i; } })) },
        { type: 'acts', items: [...S.FORT_IDS.map(one), ...Object.entries(S.LAYOUTS).map(([w, a]) => ({ label: `${WORK(w)} (${t('dff.sj.gold', '{g} gold', { g: cost(a) })})`, act: () => { raiseFort(key, a, mat); } }))] },
        ...(harmed.length ? [{ type: 'acts', items: [{ label: t('dff.sj.mendAll', 'Repair all {n} harmed pieces ({g} gold)', { n: harmed.length, g: harmed.reduce((/** @type {number} */ n, /** @type {any} */ x) => n + mendPrice(x), 0) }), kind: 'main', act: () => { mendAll(key); } }] }] : [])] },
      { type: 'group', items: [{ type: 'text', h: t('dff.sj.ground', 'The ground here'), lines: soil ? soil.says : [t('dff.sj.noGround', 'Stand in the town to look at its ground.')] },
        { type: 'text', h: t('dff.sj.known', 'What your enemies know'), lines: l ? [...(l.t.length ? [t('dff.sj.knowTraps', 'They know where {n} of your traps are. Move them, and they know nothing.', { n: l.t.filter((/** @type {number} */ i) => engines(key).some((/** @type {any} */ x) => x.i === i)).length })] : []), ...Object.entries(l.w).map(([w, x]) => t('dff.sj.knowWay', 'They came {way} {n} times, and got in {m}.', { way: WAYW(w), n: /** @type {any} */ (x)[0], m: /** @type {any} */ (x)[1] }))] : [t('dff.sj.knowNone', 'Nothing yet. Nobody has laid siege to this place.')] }] },
      { type: 'group', items: [{ type: 'laws', one: true, h: t('dff.sj.rules', 'How sieges are fought'), items: S.RULE_IDS.map((id) => ({ label: RULE(id), value: id === 'wits' ? [t('dff.sj.w0', 'they walk straight in'), t('dff.sj.w1', 'they plan'), t('dff.sj.w2', 'they plan, and plan again')][r[id]] : r[id] ? t('dff.sj.yes', 'yes') : t('dff.sj.no', 'no'), act: () => { c.setRule(id, id === 'wits' ? (r[id] + 1) % 3 : r[id] ? 0 : 1); } })) },
        { type: 'acts', h: t('dff.sj.drill', 'Practise a siege'), items: [8, 16, 30].map((n) => ({ label: t('dff.sj.drillN', '{n} attackers', { n }), act: () => { if (c.drill(key, n)) c.shut(); } })) }, { type: 'text', lines: [t('dff.sj.drillIs', 'Nobody dies and nothing breaks for good in practice. You can be hurt.')] }] }];
  }
  const ledger = {
    closed() { c.window(null); },
    tabs: () => [{ id: 'folk', label: t('dff.hall.tFolk', 'People') }, { id: 'patrol', label: t('dff.hall.tPatrol', 'Patrols') }, { id: 'work', label: t('dff.hall.tWork', 'Work') }, { id: 'goods', label: t('dff.hall.tGoods', 'Resources') }, { id: 'defence', label: t('dff.hall.tDef', 'Defences') }, ...(k && mine(k) ? [{ id: 'siege', label: t('dff.sj.tab', 'Walls and siege') }] : []), ...(c.home && k && mine(k) ? [{ id: 'home', label: t('dff.home.tab', 'Your home') }] : [])],
    view(/** @type {string} */ tab, /** @type {string|null} */ picked) {
      const key = /** @type {string} */ (k), p = place(key), head = { title: t('dff.hall.title', '{town} town hall', { town: p.name }), sub: `${KIND(p)}, ${t('dff.hall.lord', 'lord: {name}', { name: c.lordWord(key) })}`, picked: /** @type {string|null} */ (null) };
      if (tab === 'patrol') { const x = workers.patrolView(key, picked); return { ...head, picked: x.picked, blocks: x.blocks }; }
      if (tab === 'work') return { ...head, blocks: work(key) };
      if (tab === 'goods') return { ...head, blocks: goods(key) };
      if (tab === 'defence') return { ...head, blocks: defence(key) };
      if (tab === 'siege' && mine(key)) return { ...head, blocks: walls(key) };
      if (tab === 'home' && c.home && mine(key)) return { ...head, blocks: c.home.view(key) };
      const x = people(key, picked); return { ...head, picked: x.picked, blocks: x.blocks };
    },
  };
  /** Where the hall stands from here. */
  function way() {
    const w = o.hallWay?.();
    if (!w) { o.say(t('dff.hall.wayNo', 'You see no town hall from here. Walk about the town\'s edge and ask again.')); return; }
    const names = [t('dff.hall.n', 'north'), t('dff.hall.ne', 'north-east'), t('dff.hall.e', 'east'), t('dff.hall.se', 'south-east'), t('dff.hall.s', 'south'), t('dff.hall.sw', 'south-west'), t('dff.hall.w', 'west'), t('dff.hall.nw', 'north-west')];
    o.say(t('dff.hall.way', 'The town hall stands {m} metres to the {dir}, outside the houses.', { m: Math.round(w.m), dir: names[(Math.round(Math.atan2(w.east, w.north) / (Math.PI / 4)) + 8) % 8] }));
  }
  return { way, set, down, turn, touch, engines, ledger, costOf, raiseFort, harm, mendAll, mendDay,
    /** What a new lord finds in the store: half of what the ledger said. */
    spoils: (/** @type {string} */ k) => Object.fromEntries(V.GOODS.map((g) => [g, Math.floor(held(k, g) / 2)])),
    /** The table clicked: the ledger of `key`, on `tab`. */
    open(/** @type {string} */ key, tab = 'folk') {
      if (!o.on() || !place(key) || isWild(key)) return false;
      k = key;
      const w = o.window?.(ledger);
      if (!w) { const p = place(key); o.say(t('dff.hall.plain', '{town}: {n} villagers, {s} soldiers, {g} gold in taxes a day.', { town: p.name, n: L.folkNow(p, rec(key)), s: men(key), g: L.incomeOf(p, rec(key), today()) })); return true; }
      c.window(w); w.go?.(tab);
      return true;
    } };
}
