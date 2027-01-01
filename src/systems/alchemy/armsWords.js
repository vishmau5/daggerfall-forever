// @ts-check
// ALCHEMY ARMS, THE WORDS: what a flask or bomb is called and says on its card (alchemyArms.js makes them). A module of its own, for
// every item card reads it and none of them should bring the whole craft along.
import { t } from '../textManager.js';

export const isArms = (/** @type {any} */ item) => item?.alch?.form === 'flask' || item?.alch?.form === 'bomb';
export const formName = (/** @type {string} */ form) => (form === 'bomb' ? t('alch.arms.bomb', 'Bomb') : form === 'flask' ? t('alch.arms.flask', 'Throwing flask') : t('alch.arms.bottle', 'Potion or poison'));
export const elementName = (/** @type {string} */ el) => /** @type {any} */ ({ fire: t('alch.arms.fire', 'fire'), frost: t('alch.arms.frost', 'frost'), shock: t('alch.arms.shock', 'sparks'), poison: t('alch.arms.poison', 'poison gas'), force: t('alch.arms.force', 'blast') })[el] ?? '';
/** What a flask or bomb says of itself on its card. */
export function armsLines(/** @type {any} */ item) {
  const a = item?.alch;
  if (!isArms(item)) return [];
  const out = [`${formName(a.form)}: ${elementName(a.el)}`, t('alch.arms.dmg', 'Damage {n}, within {r} metres', { n: a.dmg, r: a.r })];
  if (a.pool > 0) out.push(t('alch.arms.pool', 'Stays on the ground for {s} seconds', { s: a.pool }));
  return out;
}
