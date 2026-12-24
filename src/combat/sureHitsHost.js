// SURE-HITS: whose world it is for - the player's own (sureHits.js has the law).
import { setSureHits } from './sureHits.js';
import { ownWorld } from '../systems/online/ownWorld.js';

setSureHits(ownWorld);
