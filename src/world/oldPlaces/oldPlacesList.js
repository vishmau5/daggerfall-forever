// @ts-check
// OLD PLACES (Daggerfall Ultimate): what is added to the map, as names and kinds alone. Three sets, each a switch of its own:
//   betony       a town, four villages, six dungeons and thirteen lonely sites on the isle of Betony
//   oldTowns     the towns of the older maps of High Rock and Hammerfell, with dungeons and wayside places of their own
//   strongholds  Castle Llugwych behind a curtain wall, and four walled sanctuaries of the Dark Brotherhood
// The ideas are those of Betony Restored (Cliffworms), Arena in Daggerfall (GoatBoy11), Guilds Overhauled - Dark Brotherhood (the Cities
// Overhauled Team) and Forts Overhauled - Castle Llugwych; nothing of their files is here. Where each place stands, and of which of
// the player's own blocks it is made, is oldPlacesMake.js's.

/** @typedef {{ name: string, region: string, kind: string, set: 'betony'|'oldTowns'|'strongholds' }} OldPlace */
const B = (/** @type {string} */ kind, /** @type {string[]} */ names) => names.map((name) => ({ name, region: 'Betony', kind, set: /** @type {const} */ ('betony') }));
export const BETONY = Object.freeze([
  ...B('city', ['Betony City']), ...B('village', ['Saltmere', 'Gullrest', 'Craghithe', 'Nethercombe']),
  ...B('dungeon', ['The Drowned Cellars', 'Kelpie Hold', 'The Lanternless Mine', 'Widow Trevaine\'s Crypt', 'The Smugglers\' Undercroft', 'Gannet Keep']),
  ...B('farm', ['Oatstrand Farm', 'The Windward Croft', 'Marram Farm', 'Pellow\'s Acre']), ...B('shack', ['The Wrecker\'s Hut', 'Netmender\'s Shack', 'The Salt Hermit\'s Hovel', 'Tidewatch Hut']),
  ...B('tavern', ['The Blind Gull', 'The Ferryman\'s Supper']), ...B('shrine', ['Shrine on the Cliff']), ...B('manor', ['Trevaine Manor']), ...B('grave', ['The Sailors\' Graves']),
]);

/** The older maps' towns, by the region each is given: [region, towns], a city-state marked * and a village marked -. The four the Bay
 *  has already (Daggerfall, Wayrest, Sentinel, Lainlyn) are not among them. */
const TOWNS = /** @type {[string, string[]][]} */ ([
  ['Daggerfall', ['-Ebon Wastes', 'Eagle Brook']], ['Glenpoint', ['-Glenpoint']], ['Glenumbra Moors', ['*Camlorn', 'Kings Guard']], ['Ilessan Hills', ['-Thorkan Park']], ['Shalgora', ['-Norvulk Hills', 'Meir Darguard']],
  ['Daenia', ['-Black Wastes']], ['Dwynnen', ['-Moonguard']], ['Urvaius', ['-Karthgran Vale']], ['Ykalon', ['Portdun Creek']], ['Northmoor', ['*North Point', '-Dunkarn Haven']], ['Kambria', ['Old Gate']], ['Phrygias', ['-Dunlain Falls']],
  ['Bhoriane', ['*Shornhelm']], ['Anticlere', ['-Reich Gradkeep']], ['Alcaire', ['-White Haven']], ['Koegria', ['*Evermore']], ['Menevia', ['-Wind Keep']], ['Wayrest', ['-Meir Thorvale', 'Vermeir Wastes']], ['Gavaudon', ['*Jehanna']], ['Wrothgarian Mountains', ['*Farrun', 'Cloud Spring', '-Normar Heights']], ['Tulune', ['-Markwasten Moor', 'Raven Spring']],
  ['Sentinel', ['*Rihad', 'Roseguard']], ['Alik\'r Desert', ['*Hegathe', '*Gilane', 'Sunkeep']], ['Dragontail Mountains', ['*Dragonstar', '*Skaven', '*Elinhir', '-Dragon Gate']], ['Dak\'fron', ['Belkarth Guard', '-Cliff Keep']], ['Mournoth', ['-Corten Mont', 'Heldorn Mount']], ['Bergama', ['-Chasetown', '-Riverview']], ['Antiphyllos', ['-Karnver Falls']],
  ['Santaki', ['-Chaseguard']], ['Ephesus', ['-Verkarth City']], ['Kozanset', ['-Nimbel Moor']], ['Satakalaam', ['North Hall']], ['Totambu', ['-Stonedale']], ['Lainlyn', ['-Vulkneu Town', 'Riverpoint']], ['Tigonus', ['-Stonemoor']], ['Myrkwasa', ['*Taneth', '-Thorstad Place']], ['Pothago', ['Vulnim Gate']], ['Kairou', ['Lainebon Place']], ['Ayasofya', ['-Dragon Grove']], ['Abibon-Gora', ['-Shadymarch']],
]);
const SIZE = /** @type {Record<string, string>} */ ({ '*': 'city', '-': 'village' });

/** What the old dungeons and waysides are called: a first and a last word each, drawn by the region so no two in one are alike. */
const DARK = ['Ashen', 'Broken', 'Forgotten', 'Howling', 'Iron', 'Mourning', 'Nameless', 'Rotting', 'Silent', 'Thirteenth', 'Weeping', 'Sunless'];
const DEEP = ['Vaults', 'Galleries', 'Barrow', 'Oubliette', 'Warrens', 'Catacomb', 'Redoubt', 'Delve', 'Cistern', 'Ossuary'];
const WAY = ['Crossing', 'Hollow', 'Thistle', 'Milestone', 'Old Oak', 'Copper', 'Drover\'s', 'Heron', 'Long Mile', 'Ember'];
const WAYS = /** @type {[string, string][]} */ ([['farm', 'Farmstead'], ['tavern', 'Inn'], ['shrine', 'Shrine'], ['grave', 'Graves'], ['shack', 'Den'], ['manor', 'House']]);

export const OLD_TOWNS = Object.freeze((() => {
  /** @type {OldPlace[]} */ const out = [];
  TOWNS.forEach(([region, names], r) => {
    for (const x of names) out.push({ name: SIZE[x[0]] ? x.slice(1) : x, region, kind: SIZE[x[0]] ?? 'town', set: 'oldTowns' });
    for (let i = 0; i < (r % 4 === 3 ? 2 : 1); i++) out.push({ name: `The ${DARK[(r * 5 + i * 7) % DARK.length]} ${DEEP[(r * 3 + i) % DEEP.length]}`, region, kind: 'dungeon', set: 'oldTowns' });
    for (let i = 0; i < 2; i++) { const [kind, word] = WAYS[(r + i * 3) % WAYS.length]; out.push({ name: `${WAY[(r * 7 + i * 3) % WAY.length]} ${word}`, region, kind, set: 'oldTowns' }); }
  });
  return out;
})());

export const SANCTUARIES = Object.freeze(/** @type {OldPlace[]} */ ([['Blackthorn Sanctuary', 'Daggerfall'], ['Nightfall Sanctuary', 'Wayrest'], ['Cinder Sanctuary', 'Sentinel'], ['Scorpion Sanctuary', 'Alik\'r Desert']].map(([name, region]) => ({ name, region, kind: 'sanctuary', set: 'strongholds' }))));
/** In this order always: a place's number, and so its identity in a save, is its row here. New ones go at the end. */
export const OLD_PLACES = Object.freeze([...BETONY, ...OLD_TOWNS, ...SANCTUARIES]);
