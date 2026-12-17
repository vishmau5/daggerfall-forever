// Ported from Bunnyfall (Killbow/bunnyfall, AGPL-3.0) by the dff-bunnyfall kit; import paths changed for Daggerfall Forever.
// @ts-check
// BUNNYFALL: Forts of Daggerfall phase 3: the forts' people, their heads and the Bounty Warden come in with the forts
// (setting `fortsofdaggerfall / Enabled`, read when the game loads, as the forts themselves are).
import { modSetting } from '../../../systems/modSettings.js';
import { FORT_VENDOR } from '../fortSites.js';
import { installFortPeople } from './fortArt.js';
import { installHeadIcons } from './fortHeads.js';

// DFF: the people have their own switch (Mods menu, Forts of Daggerfall > People), beside the forts' own.
const sw = (/** @type {string} */ k) => { try { return modSetting(FORT_VENDOR, k) === true; } catch { return false; } };
export const fortPeopleOn = () => sw('Enabled') && sw('People');
export const townSoldiersOn = () => false;   // DFF: town soldiers are not ported (Bunnyfall ships them off too)

export function installFortPeopleIfOn() {
  if (!fortPeopleOn()) return false;
  installFortPeople();
  installHeadIcons();
  return true;
}
