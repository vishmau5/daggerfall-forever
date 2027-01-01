// @ts-check
// EDIT A ROOM (Daggerfall Ultimate): any building's inside furnished as the player likes, with the home decorator's own tools
// (scenes/decor/decorTool.js) - in the player's own world alone, never on a public server. This is the record's part: what an
// edited room keeps when the world moves on and forgets the rest of the shop (systems/sceneCache.js). Nothing is paid and
// nothing is paid back: a piece stood this way cost nothing, so a house bought afterwards gives no gold for it.

/** How many pieces one such room holds. */
export const ROOM_PIECES = 300;

/** The room as it goes to the save: marked as edited while anything in it is the player's doing. `own` a room that is theirs
 *  already (their house, their ship): left as it is. @param {any} state @param {boolean} own */
export function editedState(state, own) {
  if (own || !(state?.decor?.length || state?.hiddenBase?.length)) return state;
  return { ...state, edited: true, decor: (state.decor ?? []).map((/** @type {any} */ p) => (p?.paid ? { ...p, paid: 0 } : p)) };
}

/** What stays of an edited room when an ordinary one is forgotten: what was placed, what that holds, and what was taken out.
 *  The shop's goods, its floor and its doors go, as they always did. Null for a room nobody edited. */
export function editedKept(/** @type {any} */ data) {
  if (!data?.edited) return null;
  return { ...data, lootContainers: [], actionDoors: [], droppedPiles: [], droppedTorches: [], camps: [], guildShelves: {} };
}
