// @ts-check
// THE PLAYER'S OWN MUSIC BY PLACE (Daggerfall Ultimate): any songs off the phone or computer, as many as wanted for each kind
// of place - battles, dungeons, towns, the night - played at random there. The files stay on the device, whole and on disk
// (an IndexedDB store of their own, as Blobs, streamed one at a time); nothing is uploaded and the game ships none.
// The player of them is the mods' own (mods/modAudioRegistry.js); a place without songs keeps the music it had.
import { t } from './textManager.js';
import { clearModAudioForMod, registerModMusicCategory } from './mods/modAudioRegistry.js';

export const OWN_MUSIC_ID = 'own-music';
export const SONG_BYTES_MAX = 64 * 1024 * 1024;
const TYPES = /** @type {Record<string, string>} */ ({ mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', wav: 'audio/wav' });
export const MUSIC_PLACES = Object.freeze(['explore', 'battle', 'dungeon', 'town', 'night', 'tavern', 'temple', 'interior']);
export const placeName = (/** @type {string} */ id) => (/** @type {Record<string, string>} */ ({
  explore: t('ownMusic.explore', 'Everywhere else'), battle: t('ownMusic.battle', 'Battles'), dungeon: t('ownMusic.dungeon', 'Dungeons'), town: t('ownMusic.town', 'Towns'),
  night: t('ownMusic.night', 'Outside at night'), tavern: t('ownMusic.tavern', 'Taverns'), temple: t('ownMusic.temple', 'Temples'), interior: t('ownMusic.interior', 'Other buildings'),
}))[id] ?? id;
/** What a file is played as, by its name's ending; null when it is no song. */
export const songType = (/** @type {string} */ name) => TYPES[/\.([a-z0-9]+)$/i.exec(String(name ?? ''))?.[1]?.toLowerCase() ?? ''] ?? null;

let _db = /** @type {Promise<IDBDatabase>|null} */ (null);
function db() {
  return (_db ??= new Promise((ok, no) => {
    const open = globalThis.indexedDB.open('dff-place-music', 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('songs'); };
    open.onsuccess = () => ok(open.result);
    open.onerror = () => no(open.error);
  }).catch((e) => { _db = null; throw e; }));
}
/** @param {'readonly'|'readwrite'} mode @param {(s: IDBObjectStore) => IDBRequest|void} act @returns {Promise<any>} */
async function store(mode, act) {
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction('songs', mode), req = act(tx.objectStore('songs'));
    tx.oncomplete = () => ok(req ? req.result : null);
    tx.onerror = tx.onabort = () => no(tx.error ?? new Error('storage'));
  });
}

let _keys = /** @type {string[]} */ ([]);
/** How many songs a place has (all of them with none named). A song's key is `place/its file name`. */
export const ownMusicCount = (/** @type {string|null} */ place = null) => (place ? _keys.filter((k) => k.startsWith(`${place}/`)).length : _keys.length);
/** The songs kept are given to the player, a place at a time. Answers how many. */
export async function registerOwnMusic() {
  _keys = (typeof indexedDB === 'undefined' ? [] : await store('readonly', (s) => s.getAllKeys())).map(String);
  clearModAudioForMod(OWN_MUSIC_ID, { origin: 'all' });
  for (const place of MUSIC_PLACES) {
    const mine = _keys.filter((k) => k.startsWith(`${place}/`));
    if (mine.length) registerModMusicCategory(OWN_MUSIC_ID, place, mine.map((k) => ({ id: `${OWN_MUSIC_ID}:${k}`, mimeType: songType(k) ?? undefined, loadBytes: () => store('readonly', (s) => s.get(k)) })), { priority: 1000 });
  }
  return _keys.length;
}
/** Songs kept for a place. Answers { added, refused: names }. @param {string} place @param {Iterable<File>} files */
export async function addOwnMusic(place, files) {
  const refused = [];
  let added = 0;
  for (const f of files) {
    const type = songType(f.name);
    if (!MUSIC_PLACES.includes(place) || !type || !(f.size > 0) || f.size > SONG_BYTES_MAX) { refused.push(f.name); continue; }
    try { await store('readwrite', (s) => s.put(f.slice(0, f.size, type), `${place}/${f.name}`)); added++; } catch (e) { console.warn('[music]', f.name, /** @type {any} */ (e)?.message ?? e); refused.push(f.name); }
  }
  await registerOwnMusic();
  return { added, refused };
}
/** A place's songs forgotten (every place's with none named); the files they came from are untouched. */
export async function removeOwnMusic(/** @type {string|null} */ place = null) {
  await store('readwrite', (s) => { for (const k of _keys) if (!place || k.startsWith(`${place}/`)) s.delete(k); });
  return registerOwnMusic();
}
