// @ts-check
// HOW A SETTLEMENT STANDS TODAY (Daggerfall Ultimate), read off what is already kept of it - its own record, the marches on it, its prosperity - and
// never written down a second time. Pure.

export const SITE = Object.freeze({ ruined: 'ruined', besieged: 'besieged', troubled: 'troubled', thriving: 'thriving', normal: 'normal' });
/** Prosperity from which a town shows it. */
export const THRIVES_AT = 3;
/**
 * `state` the word its record carries ('empty', 'hunger', 'chief') or null, `burnt` sacked in the last days, `foe` the day an army on its way is due
 * or null, `prosperity` -5..5.
 * @param {{ state?: string|null, burnt?: boolean, foe?: number|null, day: number, prosperity?: number }} o
 */
export function siteState(o) {
  if (o.state === 'empty' || o.burnt) return SITE.ruined;
  if (o.foe != null && o.foe - o.day <= 1) return SITE.besieged;   // the army is before the walls from the day before it strikes
  if (o.state) return SITE.troubled;
  return (o.prosperity ?? 0) >= THRIVES_AT ? SITE.thriving : SITE.normal;
}
