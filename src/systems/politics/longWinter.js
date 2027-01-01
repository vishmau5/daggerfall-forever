// @ts-check
// THE REALM IN DANGER, THE LONG WINTERS (Daggerfall Ultimate): summers that last, and winters nobody can count. Grain is laid up while the sun shines; when the
// snow comes the fields give almost nothing, towns eat their stores and then each other's patience, and an army on the road melts away. strifeLaw.js holds the seasons.
// The sky and the ground keep the calendar's own look: this is the harvest's winter, not the weather's.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as V from './villageLaw.js';
import * as R from './strifeLaw.js';

const NORTH = 130;   // map pixels from the top: the cold end of the two lands
/** @param {any} z */
export function createWinter(z) {
  const { o, S, X, place, nameOf, today, rec, open_, men, mine, myTowns, news, poor, addRep, tell, spend, inRegion, tellWar } = z;
  const on = () => !!o.strife && o.winters?.() !== false;
  const now = (d = today()) => R.seasonAt(d);
  const NAME = () => ({ summer: t('dff.rs.summer', 'The long summer'), autumn: t('dff.rs.autumn', 'The leaves are falling'), winter: t('dff.rs.winter', 'The long winter'), spring: t('dff.rs.spring', 'The thaw') });
  const harvest = () => (on() ? R.HARVEST[now().s] : 1);
  const most = (/** @type {string} */ k) => V.storeMost(z.goodLevel(rec(k), 'fruit'), L.folkNow(place(k), rec(k)));
  const aDay = (/** @type {string} */ k, hard = now().hard) => R.eats(L.folkNow(place(k), rec(k)), men(k), hard, !!X().rat);
  const grain = (/** @type {string} */ k) => Number(rec(k)?.st?.fruit) || 0;
  const lasts = (/** @type {string} */ k) => Math.floor(grain(k) / Math.max(0.01, aDay(k)));
  /** How much worse a hungry town makes those who hold it. */
  const grumble = (/** @type {string} */ k) => (on() && mine(k) && now().s === 'winter' ? (grain(k) < 1 ? 14 : X().rat ? 4 : 0) : 0);
  function day(/** @type {number} */ d) {
    if (!on()) return;
    const x = now(d);
    if (x.from === d && myTowns().length) {
      const [a, b] = R.guess(x, d);
      news(x.s === 'winter' ? t('dff.rs.nWinter', 'The first snow lies, and does not melt. The old people say {a} days, or {b}. Nobody knows. Your towns live on what is in their stores now.', { a, b })
        : x.s === 'autumn' ? t('dff.rs.nAutumn', 'The leaves are turning. Winter is close, and nobody can say how long it will be. Fill your stores.') : x.s === 'spring' ? t('dff.rs.nSpring', 'The ice is breaking. Whoever is still alive comes out to look at the sun.') : t('dff.rs.nSummer', 'The fields are green. It may be a long summer, or not. Wise lords build granaries.'), true, d);
    }
    if (x.s !== 'winter') {
      if (x.s === 'autumn') for (const k of myTowns()) if (!rec(k)?.st) { const r = open_(k); r.st = { wood: 0, fruit: Math.round(most(k) * 0.5), ore: 0 }; tell(k); }   // what the people put by themselves
      return;
    }
    for (const k of myTowns()) {
      const r = open_(k), p = place(k);
      if (p.wild && !(L.folkNow(p, r) > 0)) continue;
      r.st ??= { wood: 0, fruit: Math.round(most(k) * 0.4), ore: 0 };
      const want = aDay(k, x.hard), have = Number(r.st.fruit) || 0;
      r.st = { ...r.st, fruit: Math.max(0, have - want) };
      if (X().rat) addRep(k, -0.25);
      if (have >= want) continue;
      const folk = L.folkNow(p, r), dead = Math.max(1, Math.ceil(folk * 0.006)), gone = men(k) > 3 ? Math.ceil(men(k) * 0.03) : 0;
      r.v = Math.max(5, folk - dead); if (gone) spend(k, gone); addRep(k, -0.8); tell(k);
      if (!have || (have > 0 && have < want)) { const key = `starve ${k}`; if (d - (S().did[key] ?? -99) >= 6) { S().did[key] = d; news(t('dff.rs.starves', '{town} is starving: {n} dead today, and {m} soldiers gone to look for food. Buy grain under Seasons.', { town: p.name, n: dead, m: gone }), true, d); } }
    }
    // the armies on the road
    for (const w of [...S().wars]) {
      if (w.day <= d || (z.share() && !z.share().judges(w))) continue;
      const north = (place(w.b)?.py ?? 999) < NORTH, was = w.n + L.total(w.h);
      w.n = R.marchLeft(w.n, x.hard, north);
      if (w.h) w.h = w.h.map((/** @type {any} */ y) => ({ ...y, n: R.marchLeft(y.n, x.hard, north) }));
      if (w.by === z.me()) { const lost = was - w.n - L.total(w.h); if (lost > 0) news(t('dff.rs.frozen', 'The snow has taken {n} of your soldiers on the road to {town}.', { n: lost, town: nameOf(w.b) }), lost > was * 0.1, d); }
      tellWar(w);
    }
    // others starve too
    const an = z.annals(), late = (d - x.from) / Math.max(1, x.to - x.from);
    if (an?.on() && mix(d, 0x90a) % 100 < 6 + late * 10 * (1 + x.hard)) {
      const r = o.region(), towns = inRegion(r).map(L.keyOf).filter((/** @type {string} */ k) => an.free(k)), k = towns[mix(d, 0x90b) % Math.max(1, towns.length)];
      if (k && (!z.share() || z.share().rolls(r))) an.hunger(k, d);
    }
  }
  function buy(/** @type {string} */ k, /** @type {number} */ n) {
    const x = now(), r = open_(k), room = most(k) - grain(k), m = Math.min(n, Math.floor(room)), g = R.grainGold(m, x.s, x.hard);
    if (m < 1) { o.say(t('dff.rs.full', 'The store of {town} is full. A bigger orchard and lodge hold more.', { town: nameOf(k) })); return; }
    if (!o.pay(g)) { poor(); return; }
    r.st = { wood: Number(r.st?.wood) || 0, ore: Number(r.st?.ore) || 0, fruit: grain(k) + m }; tell(k);
    o.say(t('dff.rs.bought', '{n} sacks go into the store of {town}, for {g} gold.', { n: m, town: nameOf(k), g }));
  }
  function view() {
    const d = today(), x = now(), lands = myTowns(), [a, b] = R.guess(x, d);
    if (!on()) return [{ type: 'text', wide: true, lines: [t('dff.rs.winterOff', 'Long winters are off in the settings.')] }];
    return [
      { type: 'group', items: [{ type: 'text', h: /** @type {any} */ (NAME())[x.s], lines: [t('dff.rs.lastsSo', 'It has lasted {n} days. The old people say {a} more, or {b}. They have been wrong before.', { n: d - x.from, a, b }),
        x.s === 'winter' ? t('dff.rs.howWinter', 'The fields give almost nothing. Towns eat from their stores, and starve when those are empty. Armies freeze on the road, in the far north worst of all.') : t('dff.rs.howSummer', 'Put villagers to farm and buy grain now: in winter it costs many times more. In autumn the people lay up half a store by themselves. The winter to come may last {lo} days, or four times that.', { lo: 30 })] },
      { type: 'acts', items: [{ label: X().rat ? t('dff.rs.ratOn', 'Half rations: on') : t('dff.rs.ratOff', 'Half rations: off'), kind: X().rat ? 'main' : '', act: () => { X().rat = X().rat ? 0 : 1; } }] }, { type: 'text', lines: [t('dff.rs.ratHow', 'In winter, half rations make the grain last twice as long, and nobody thanks you.')] }] },
      { type: 'group', items: [{ type: 'stats', h: t('dff.rs.hGrain', 'Grain in store'), items: lands.length ? lands.map((/** @type {string} */ k) => ({ label: `${nameOf(k)}: ${t('dff.rs.grainFor', '{d} winter days', { d: lasts(k) })}`, value: Math.floor(grain(k)), max: most(k), ink: lasts(k) >= 60 ? '#46b85c' : lasts(k) >= 25 ? '#c9a24a' : '#e24040' })) : [{ label: t('dff.town.noLands', 'You are lord of no settlement.'), value: 0, max: 0, text: '' }] },
        { type: 'acts', items: lands.slice(0, 12).map((/** @type {string} */ k) => ({ label: t('dff.rs.buy', '{town}: buy {n} sacks ({g} gold)', { town: nameOf(k), n: 50, g: R.grainGold(50, x.s, x.hard) }), act: () => buy(k, 50) })) }] }];
  }
  return { on, now, harvest, day, view, grumble, buy, lasts, grain };
}
