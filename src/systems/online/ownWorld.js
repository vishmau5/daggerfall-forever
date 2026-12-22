// OWN-WORLD: whose rules this world runs on. Offline, or on a private server (a co-op game of the players' own), the
// game's own additions are theirs to have; on the public servers everyone shares the ladder, the loot and the foes, so
// those keep the game's own numbers.
import { isOnlinePage } from './onlineLane.js';
import { privateServer } from '../../net/privateServer.js';

export const ownWorld = () => !isOnlinePage() || !!privateServer();
