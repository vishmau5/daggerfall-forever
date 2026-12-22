// THE LAW AS WRITTEN: an import for the tests of the original project's own rules, where Daggerfall Forever or
// Daggerfall Ultimate has laid a switch over one. It holds those switches where the original rule stands, as a player
// may set them; the switches' other side has tests of its own (test/systems/ultimate_*.test.js and
// revenant_persistence_setting.test.js). They are held over the store, so a test that empties its store keeps them.
import { _holdPrefsForTests } from '../src/systems/uiPrefs.js';

export const LAW = Object.freeze({
  livingNemesis: 0,              // Nemesis: only an elite or a champion with the mark rises
  revenantMode: 'cross-save',    // v0.9.0: the character's mirror carries its revenants between saves
  bfActiveBlockRules: false,     // Active Block's own shares
  bfGlance: false,               // no glancing blows
  bfSwingStamina: false,         // a swing's own fatigue, not Bunnyfall's whole points
  bfStrikeAnyone: false,         // the town's defenders are spared
});
_holdPrefsForTests(LAW);
