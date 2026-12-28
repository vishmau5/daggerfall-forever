// @ts-check
// WHAT MAY BE DONE FROM A SETTINGS TAB (Daggerfall Ultimate): the Town, Transport and Sail tabs open with buttons that do a thing in the
// game at once. A press closes the menu (scenes/world.js `dff-do`) and presses the action's own key on the phone (android.js __dffPress).
import { t } from '../../systems/textManager.js';

/** By tab: [action or key:code, its words]. */
export const TAB_ACTS = Object.freeze({
  town: () => [['key:TownHall', t('settings.act.town', 'Open the town page')], ['key:Creator', t('settings.act.creator', 'Open the Creator')]],
  transport: () => [['Transport', t('settings.act.transport', 'Choose transport')], ['HorseMount', t('settings.act.mount', 'Mount or dismount')], ['HorseSummon', t('settings.act.summon', 'Call your horse')], ['SaddlePanel', t('settings.act.saddle', 'Saddlebags')]],
  sail: () => [['BoatToggleSail', t('settings.act.sail', 'Sail up or down')], ['BoatSailUp', t('settings.act.sailUp', 'More sail')], ['BoatSailDown', t('settings.act.sailDown', 'Less sail')], ['BoatTrimLeft', t('settings.act.trimLeft', 'Trim left')], ['BoatTrimRight', t('settings.act.trimRight', 'Trim right')],
    ['BoatToggleLight', t('settings.act.light', 'Boat light')], ['BoatDisembark', t('settings.act.ashore', 'Go ashore')], ['ShipHold', t('settings.act.hold', 'Ship hold')], ['Spyglass', t('settings.act.spyglass', 'Spyglass')]],
});
/** The buttons of tab `id`, or null: none there, or no phone to press them. */
export function tabActs(/** @type {string} */ id, doc = document, press = send) {
  const acts = /** @type {any} */ (TAB_ACTS)[id]?.();
  if (!acts || !(/** @type {any} */ (globalThis).DffAndroid)) return null;
  const box = doc.createElement('div');
  box.className = 'opt-acts';
  for (const [act, label] of acts) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'act'; b.textContent = label;
    b.onclick = (/** @type {Event} */ e) => { e.stopPropagation(); if (!press(act)) b.textContent = t('dff.make.loadFirst', 'Load a game first'); };
    box.append(b);
  }
  return box;
}
/** Whether a game stood to hear it. */
const send = (/** @type {string} */ act) => !window.dispatchEvent(new CustomEvent('dff-do', { cancelable: true, detail: act }));
