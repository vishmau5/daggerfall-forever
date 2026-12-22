// TITLE-MUSIC: the title screen's music from the player's own files - never bundled, never uploaded. The list and the
// pick are Layout's (android/web/android.js); with nothing picked the game's original theme plays.
import { appStorage } from './appStorage.js';

const DB = 'dff-title-music', STORE = 'file', PICK = 'dff.android.titlePick', OLD_NAME = 'dff.android.titleMusic';

/** What is picked: 'original', 'morrowind' (the title track of attached Morrowind data) or an added track's key. */
export function titlePick(store = appStorage()) {
  try { return store.getItem(PICK) || (store.getItem(OLD_NAME) ? 'theme' : 'original'); } catch { return 'original'; }
}

function addedTrack(key) {
  return new Promise((resolve) => {
    const open = globalThis.indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = open.onblocked = () => resolve(null);
    open.onsuccess = () => {
      const db = open.result;
      const end = (v) => { db.close(); resolve(v); };
      try {
        const get = db.transaction(STORE).objectStore(STORE).get(key);
        get.onsuccess = () => end(get.result?.bytes ?? get.result ?? null);
        get.onerror = () => end(null);
      } catch { end(null); }
    };
  });
}

async function morrowindTitle() {
  const [ds, { classifyMwMusicTracks }] = await Promise.all([
    import('../scenes/dataSource.js'), import('../formats/morrowind/mwMusicMap.js'),
  ]);
  const key = classifyMwMusicTracks((await ds.listMorrowindMedia()).music).special.title;
  return key ? await (await ds.loadMorrowindMediaBlob(key))?.arrayBuffer() : null;
}

/** The picked title music, decoded, or null: the game's original theme plays then. Never throws. */
export async function ownTitleBuffer(decode) {
  const pick = titlePick();
  if (pick === 'original') return null;
  try {
    const bytes = await (pick === 'morrowind' ? morrowindTitle() : addedTrack(pick));
    if (bytes?.byteLength) return await decode(bytes);
  } catch (e) { console.warn('[intro] own title music:', e?.message ?? e); }
  return null;
}
