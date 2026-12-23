// VILLAGE-CROWD (Daggerfall Ultimate): a village's houses are fuller in a world of the player's own - three more people a
// house on average, farmers and hands, minted after everyone the village kept before, so no one there moves. A town past
// sixteen blocks gets at least two more. The public server keeps the game's own census, which every player there shares.
import { CROWD_FROM_BLOCKS, setHouseCrowd } from './census.js';
import { ownWorld } from '../online/ownWorld.js';

export const VILLAGE_CROWD = 3;
export const TOWN_CROWD = 2;
setHouseCrowd((blocks, own) => (ownWorld() ? Math.max(own, blocks < CROWD_FROM_BLOCKS ? VILLAGE_CROWD : TOWN_CROWD) : own));
