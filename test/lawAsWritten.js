// THE LAW AS WRITTEN: an import for the tests of the original project's own rules, where Daggerfall Forever or
// Daggerfall Ultimate has laid a switch over one. It holds those switches where the original rule stands, as a player
// may set them; the switches' other side has tests of its own (test/systems/ultimate_*.test.js, test/ai/ultimate_fights.test.js,
// test/combat/ultimate_blows.test.js and revenant_persistence_setting.test.js). They are held over the store, so a test that empties its store keeps them.
import { _holdPrefsForTests } from '../src/systems/uiPrefs.js';

export const LAW = Object.freeze({
  livingNemesis: 0,              // Nemesis: only an elite or a champion with the mark rises
  revenantMode: 'cross-save',    // v0.9.0: the character's mirror carries its revenants between saves
  bfActiveBlockRules: false,     // Active Block's own shares
  postureGuard: false,           // POSTURE: the bars, the deflect and the deathblow are the port's own
  bfGlance: false,               // no glancing blows
  bfSwingStamina: false,         // a swing's own fatigue, not Bunnyfall's whole points
  bfStrikeAnyone: false,         // the town's defenders are spared
  bfFightProfiles: false,        // no fight styles: who feints, steps back and breaks is the original's
  bfFoeTells: false,             // the original's kinds alone telegraph, from level 5
  bfShieldGate: false,           // a breaking Shield passes its overflow on
  bfArrowfall: false,            // an arrow stays where it struck
  bfSpellTells: false,           // a foe's spell is loosed as it is chosen, no wind-up before it
  bfRunStamina: false,           // a sprint costs nothing as it goes, and a jump DFU's own amount
  bfStaminaRefill: false,        // fatigue comes back by resting alone
  bfMeleeRework: false,          // each weapon's blow is its own dice: no family's bonus
  bfKits: false,                 // nor a weapon's special quality
  bfAbilities: false,            // no weapon ability is born in the hand: a technique is a master's
  bfRacialTraits: false,         // nor a race's stance in the blow
});
_holdPrefsForTests(LAW);
