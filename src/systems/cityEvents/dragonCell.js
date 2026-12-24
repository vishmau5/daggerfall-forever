// @ts-check
// A CALLED DRAGON'S FIGHT ON A PLAYER'S OWN DEVICE: the cell's half of DFO's relay (its localDragonFights.js), for one player or for everyone
// in a private co-op game (invasionCell.js's twin). The brain is the relay's own (net/dragon/dragonBrain.js), its words the
// relay's words, so the dragon's host (scenes/dragonHost.js) draws and fights it as it does online.
import { DRAGON_SEAM } from '../../net/bossSeam.js';
import { DRAGON_TICK_MS, DRAGON_ADMIT_R, dragonResume, dragonEarnedBy } from '../../net/dragon/dragonBrain.js';
import { dragonAdmits, dragonHolds, dragonTimes, dragonLookOf, dragonSiteOk, dragonPlaceOf, dragonCalledOf, DRAGON_NATIVE_PER_M } from '../../net/dragon/dragonLaw.js';
import { roostLeg } from '../../net/dragon/dragonBody.js';
import { mintDragonReceipt } from '../../net/dragon/dragonReceipt.js';
import { validDragonOut } from '../../net/wire.js';

/**
 * As createInvasionCell's; `fell(event, receipts)` its receipts by fighter: `[[sub, receipt]]`, unsigned.
 * @param {{ event: () => any, bodies: () => import('./invasionCell.js').Body[], say: (word: any, to?: string|null) => void, fell: (event: any, receipts: Array<[string, string]>) => void, now: () => number, rand?: () => number }} o
 */
export function createDragonCell({ event, bodies, say, fell, now, rand = Math.random }) {
  /** @type {any} */ let fight = null;
  let beatAt = -Infinity;
  /** @type {Promise<any>} */ let chain = Promise.resolve();
  const tell = (/** @type {any} */ word, /** @type {string|null} */ to = null) => { const w = validDragonOut(word); if (w) say(w, to); };
  const fan = (/** @type {any[]} */ frames) => { for (const f of frames) tell({ ...f, w: fight.w, sx: fight.sx, sz: fight.sz }); };
  const spot = (/** @type {any} */ b) => ({ x: (b.x - fight.sx) / DRAGON_NATIVE_PER_M, z: (b.z - fight.sz) / DRAGON_NATIVE_PER_M });
  const omen = () => dragonCalledOf(event());
  const settle = () => {
    if (!fight.fell || fight.said) return;
    fight.said = true;
    const f = fight, e = event(), place = dragonPlaceOf(f.sx, f.sz), { at, top, n, dm } = f.fell;
    fan([{ k: 'mv', legs: f.legs }, { k: 'fell', at, top, n, ...(dm ? { dm } : {}) }]);
    const earned = Object.keys(f.players).filter((sub) => DRAGON_SEAM.earned(f, sub));
    chain = Promise.all(earned.map(async (sub) => /** @type {[string, string]} */ ([sub, await mintDragonReceipt(
      { q: f.w, ...(place >= 0 ? { p: place } : {}), b: f.b, s: sub, c: Math.floor(rand() * 0x100000000) >>> 0, x: dragonEarnedBy(f, sub), l: f.players[sub].lv },
      null, { subtle: /** @type {any} */ (globalThis.crypto?.subtle), nowS: Math.floor(now() / 1000) },
    )]))).then((rows) => fell(e, rows)).catch((err) => console.warn('[city dragon] its hoard', err?.message ?? err));
  };
  return {
    /** A fighter's word. @param {string} sub @param {any} word */
    hear(sub, word) {
      const o = omen(), t = now(), body = bodies().find((b) => b.sub === sub && !b.dd) ?? null;
      if (!o || word?.ev !== o.ev) return;
      if (fight && fight.ev !== o.ev) fight = null;
      if (word.k === 'in') {
        if (!body || !dragonSiteOk(o, word.sx, word.sz) || word.w !== o.w) return;
        if (Math.hypot((body.x - word.sx) / DRAGON_NATIVE_PER_M, (body.z - word.sz) / DRAGON_NATIVE_PER_M) > DRAGON_ADMIT_R) { tell({ k: 'no', m: 'far' }, sub); return; }
        if (!dragonHolds(o, t)) { tell(fight ? DRAGON_SEAM.stateOf(fight) : { k: 'no', m: 'gone' }, sub); return; }
        if (!fight) {
          if (!dragonAdmits(o, t)) { tell({ k: 'no', m: 'gone' }, sub); return; }
          fight = DRAGON_SEAM.new({ w: o.w, b: dragonLookOf(o), sx: word.sx, sz: word.sz, now: t, leaveAt: dragonTimes(o).leaveAt, roost: roostLeg(o) });
          fight.ev = o.ev;
        } else fan(dragonResume(fight, t));
        const joined = DRAGON_SEAM.join(fight, sub, body.name, word.lv, t, null, { admits: dragonAdmits(o, t) });
        tell(DRAGON_SEAM.stateOf(fight), sub);
        if (!joined) tell({ k: 'no', m: fight.fell ? 'slain' : 'gone' }, sub);
        return;
      }
      if (word.k !== 'hit' || !fight?.players[sub] || fight.fell || fight.gone) return;
      fan(dragonResume(fight, t));
      DRAGON_SEAM.hit(fight, sub, word.d, word.r, body ? spot(body) : null, t);
      settle();
    },
    tick() {
      const t = now();
      if (!omen()) { fight = null; return; }
      if (!fight || fight.fell || fight.gone || (t - beatAt < DRAGON_TICK_MS && t >= beatAt)) return;
      beatAt = t;
      fan(DRAGON_SEAM.step(fight, t, bodies().map((b) => ({ sub: b.sub, ...spot(b), dead: b.dd })), rand));
      settle();
    },
    drop() { fight = null; },
    fight: () => fight,
    settled: () => chain,
  };
}
