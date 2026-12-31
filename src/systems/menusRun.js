// @ts-check
// THE GAME GOES ON UNDER A MENU (Daggerfall Ultimate): the pause menu with its pages (System, Settings, Stats, Quests) and whatever the quick
// dial opens hold nothing any more, alone or on a LAN: the hours pass, hunger and stamina move, foes walk and strike. What the menu keeps is the
// player's own hands and feet. A talk, a shop, a quest's box, a rest, the tactical pause and the death screen hold the game as they did. One
// switch gives the pause back (`menusPause`).
import { getPref } from './uiPrefs.js';

let _menu = /** @type {any} */ (null), _dial = false, _dialAt = 0;
const nowMs = () => globalThis.performance?.now?.() ?? Date.now();
/** The pause menu's window, as its door opens it. */
export function noteRunningMenu(/** @type {any} */ win) { _menu = win ?? null; }
/** The quick dial opened something: it runs until no window stands. */
export function noteDialOpened() { _dial = true; _dialAt = nowMs(); }
/** Asked each frame by the world: with no window up the dial's word is over (a page may take a moment to load). */
export function noteWindowUp(/** @type {boolean} */ up) { if (!up && _dial && nowMs() - _dialAt > 1500) _dial = false; }
export const menusRunning = () => getPref('menusPause') !== true && (_dial || (!!_menu && !_menu.done));
export function resetMenusRun() { _menu = null; _dial = false; }
