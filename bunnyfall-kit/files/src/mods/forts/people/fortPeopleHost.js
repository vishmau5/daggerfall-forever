// @ts-check
// dff-bunnyfall kit: Forts of Daggerfall's people in Daggerfall Forever - the garrisons, archers, raiders, lords,
// hounds and prisoners each fort's roster gives (fortGarrison.js), spawned through the world's own foes.
// After Bunnyfall's mods/forts/people/fortWorld.js (Killbow/bunnyfall, AGPL-3.0), without what Daggerfall Forever
// lacks: the ballistas (Dungeon Systems), the fort quests (phase 4), the traps (phase 5), the town soldiers and the
// Bounty Warden. The world scene calls `exteriorSim` once a frame outdoors (scenes/world.js, BF-FORTS3).
import { createFortPeople } from './fortGarrison.js';
import { fortPeopleOn } from './fortInstall.js';
import { createFortQuestWorld, setFortQuestUi } from '../quests/fortQuestWorld.js';
import { refreshPoolRows } from '../quests/fortQuestOffers.js';
import { pickActivatableHit, tooFarAwayText } from '../../../player/activate.js';

/**
 * @param {{
 *   records: () => any[], foes: any, ready: () => boolean, feet: () => number[],
 *   translation: (px: number, py: number) => number[], ground: (x: number, z: number) => number, collider: () => any,
 *   encounter: () => number, day: () => number, say: (text: string) => void, saved: () => void,
 *   peerSites?: () => Set<string>, peerHeldAgo?: (site: string) => number, forgetPeer?: (site: string) => void,
 *   sprang?: (site: string) => void, unsprang?: (site: string) => void,
 *   region?: () => { name: string, index: number }, pixel?: () => { x: number, y: number }, night?: () => boolean,
 *   questBridge?: () => any, entity?: any, box?: (text: string) => void, regionName?: (i: number) => string,
 *   warCost?: (regionIndex: number, court: number, legal: number) => void, gold?: any,
 * }} w
 */
export function createDffFortPeople(w) {
  const ray = (/** @type {number[]} */ o, /** @type {number[]} */ d, /** @type {number} */ max) => {
    const h = w.collider()?.surfaceHit?.(o, d, max);
    return h && Number.isFinite(h.dist) ? { dist: h.dist } : null;
  };
  const garrison = createFortPeople({
    on: fortPeopleOn, ready: w.ready, feet: w.feet, records: w.records, translation: w.translation, ray, ground: w.ground,
    foes: w.foes, encounter: w.encounter, day: w.day, say: w.say, saved: w.saved,
    peerSites: w.peerSites ?? (() => new Set()), peerHeldAgo: w.peerHeldAgo, forgetPeer: w.forgetPeer, sprang: w.sprang, unsprang: w.unsprang,
    ballistas: null,
  });
  let failed = false, questsFailed = false;
  // The fort quests' world (mods/forts/quests/): the guild and noble quests' nobles, captives and quest foes, over the garrison.
  /** @type {any} */
  let quests = null;
  try {
    if (w.box) setFortQuestUi({ box: w.box });
    quests = createFortQuestWorld({ ...w, ray, sprung: w.peerSites?.() ?? new Set(), wodSprang: w.sprang, wodUnsprang: w.unsprang }, garrison);
  } catch (e) { questsFailed = true; console.error('[forts] the fort quests did not start:', e); }
  let poolPixel = '', poolRetry = 0;
  const targets = () => {
    if (!fortPeopleOn()) return [];
    return [...garrison.targets(), ...(quests && !questsFailed ? quests.targets() : [])];
  };
  return {
    garrison, quests,
    /** Once a frame, outdoors. @param {number} now ms @param {number} dt seconds */
    exteriorSim(now, dt) {
      if (!failed) {
        try { garrison.exteriorSim(now, dt); } catch (e) { failed = true; console.error('[forts] the fort people stopped:', e); }
      }
      if (quests && !questsFailed) {
        try {
          quests.addon.exteriorSim(now, dt);
          // FortQuestPools.Refresh: the givers' fort rows follow the player (Bunnyfall does it on entering a building;
          // here once each time the player's map pixel changes, before he reaches the givers)
          const px = w.pixel?.(), key = px ? `${px.x},${px.y}` : '';
          if (key && key !== poolPixel && now >= poolRetry) {
            // the quest pack (its place table) loads after the world: until then try again every few seconds
            try { refreshPoolRows(w.questBridge?.()?.machine ?? null); poolPixel = key; } catch { poolRetry = now + 5000; }
          }
        } catch (e) { questsFailed = true; console.error('[forts] the fort quests stopped:', e); }
      }
    },
    /**
     * The press: a fort noble, a quest captive or a cage lever under the ray, nearer than anything else it strikes.
     * @param {number[]} eye @param {number[]} dir @param {number} rival the distance of the nearest other hit
     * @param {(text: string) => void} say @returns {boolean} the press was taken
     */
    press(eye, dir, rival, say) {
      if (failed) return false;
      try {
        const list = targets();
        if (!list.length) return false;
        const hit = pickActivatableHit(eye, dir, list, w.collider());
        if (!hit || !(hit.distance < (Number.isFinite(rival) ? rival : Infinity))) return false;
        if (hit.distance > hit.reach) { say(tooFarAwayText()); return true; }
        return !!(quests?.activate(hit.key) || garrison.activate(hit.key));
      } catch (e) { console.error('[forts] press:', e); return false; }
    },
    dispose() {
      try { quests?.addon.dispose(); } catch { /* the world is going */ }
      try { garrison.dispose(); } catch { /* the world is going */ }
    },
  };
}
