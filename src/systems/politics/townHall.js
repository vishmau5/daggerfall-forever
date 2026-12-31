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
  const engines = (/** @type {string} */ k) => rec(k)?.tr ?? [];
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
    if (engines(k).length >= S.enginesMost(p)) { o.say(t('dff.hall.most', '{town} has room for {n} defences. Take one down first.', { town: p.name, n: S.enginesMost(p) })); return false; }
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
  const down = (/** @type {string} */ k, /** @type {number} */ i) => { const x = change(k, i, () => null); if (!x) return false; o.give(S.backFor(x.e)); o.say(t('dff.hall.down', '{what} taken down. You get {g} gold back.', { what: ENGINE(x.e), g: S.backFor(x.e) })); return true; };
  const turn = (/** @type {string} */ k, /** @type {number} */ i, /** @type {number} */ by = 45) => !!change(k, i, (x) => ({ ...x, yaw: (x.yaw + by) % 360 }));
  /** An engine touched: the lord's own may be turned or taken down. */
  function touch(/** @type {string} */ k, /** @type {number} */ i, /** @type {string} */ e) {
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
    const have = engines(key);
    return [{ type: 'text', wide: true, h: t('dff.hall.hDefOwn', 'Defences: {n} of {m}', { n: have.length, m: S.enginesMost(p) }), lines: [t('dff.hall.how', 'Stand where you want one and face the way it should point, then place it here. Touch one outside to turn it or take it down.'), t('dff.town.stNow', 'Store: {w} wood, {f} food, {o} ore.', { w: line(key, 'wood'), f: line(key, 'fruit'), o: line(key, 'ore') })] },
      ...S.ENGINE_IDS.map((e) => { const x = costOf(key, e), n = have.filter((/** @type {any} */ y) => y.e === e).length; return { type: 'group', items: [{ type: 'text', h: n ? `${ENGINE(e)} (${n})` : ENGINE(e), lines: [ENGINE_IS(e)] }, { type: 'acts', items: [{ label: t('dff.hall.place', 'Place it in front of you ({g} gold, {w} wood, {o} ore)', { g: x.gold, w: x.wood, o: x.ore }), kind: 'main', act: () => { set(key, e); } }] }] }; })];
  }
  const ledger = {
    closed() { c.window(null); },
    tabs: () => [{ id: 'folk', label: t('dff.hall.tFolk', 'People') }, { id: 'patrol', label: t('dff.hall.tPatrol', 'Patrols') }, { id: 'work', label: t('dff.hall.tWork', 'Work') }, { id: 'goods', label: t('dff.hall.tGoods', 'Resources') }, { id: 'defence', label: t('dff.hall.tDef', 'Defences') }, ...(c.home && k && mine(k) ? [{ id: 'home', label: t('dff.home.tab', 'Your home') }] : [])],
    view(/** @type {string} */ tab, /** @type {string|null} */ picked) {
      const key = /** @type {string} */ (k), p = place(key), head = { title: t('dff.hall.title', '{town} town hall', { town: p.name }), sub: `${KIND(p)}, ${t('dff.hall.lord', 'lord: {name}', { name: c.lordWord(key) })}`, picked: /** @type {string|null} */ (null) };
      if (tab === 'patrol') { const x = workers.patrolView(key, picked); return { ...head, picked: x.picked, blocks: x.blocks }; }
      if (tab === 'work') return { ...head, blocks: work(key) };
      if (tab === 'goods') return { ...head, blocks: goods(key) };
      if (tab === 'defence') return { ...head, blocks: defence(key) };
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
  return { way, set, down, turn, touch, engines, ledger, costOf,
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
