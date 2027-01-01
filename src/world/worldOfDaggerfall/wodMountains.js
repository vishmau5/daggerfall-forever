// @ts-check
// HOW MOUNTAINOUS THE WILDERNESS IS (Daggerfall Ultimate). World of Daggerfall's lists stand 33,000 mountain models over the
// Iliac Bay, on every land from the desert to the farm country. The player says how many of them stand (pref wodMountains):
// all, fewer (one in four, and in open country one in eight, so the ranges keep theirs), a few (one in twelve), or none.
// Which ones is the site's own number's answer - the same for everyone, on every visit. The land's own hills are not touched.
export const WOD_MOUNTAIN_SITE = /(?:^|_)WOD_Mountain_/;
export const MOUNTAIN_CHOICES = Object.freeze(['all', 'less', 'few', 'none']);
/** One stands of every so many: on mountain land (the map's Mountain climates), and elsewhere. 0 is none at all. */
const ONE_IN = Object.freeze({ all: [1, 1], less: [4, 8], few: [12, 24], none: [0, 0] });

/** A site's number spread evenly, whatever run it was dealt from. */
const spread = (/** @type {number} */ id) => {
  let h = id >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
/** Whether this pick stands. @param {{ prefabName?: string, locationID?: number }} pick @param {unknown} choice @param {boolean} range on mountain land */
export function mountainStands(pick, choice, range = false) {
  if (!WOD_MOUNTAIN_SITE.test(pick?.prefabName ?? '')) return true;
  const n = ONE_IN[/** @type {keyof typeof ONE_IN} */ (String(choice))]?.[range ? 0 : 1] ?? ONE_IN.less[range ? 0 : 1];
  return n > 0 && spread(Number(pick.locationID) || 0) % n === 0;
}
