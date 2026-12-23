// Daggerfall Ultimate starts offline every time. Co-op is on only after you choose it under Play LAN, for that game alone.
// Run in the game folder:  node offline-default.mjs       (safe to run again)
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const files = new Map();
let n = 0;
function edit(file, done, find, put) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder (cd ~/daggerfall-forever), after coop-update9.mjs`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  if (s.includes(done)) return;
  if (s.split(find).length !== 2) stop(`${file} is not the version I expected (${s.split(find).length - 1} matches for: ${find.slice(0, 60).trim()})`);
  files.set(file, s.replace(find, () => put)); n++;
}
const A = 'android/web/android.js', P = 'src/ui/lanPane.js';
edit(A, 'OFFLINE-FIRST:', `    var savedServer = localStorage.getItem(SERVER_KEY), lanNow = lanMode();
`, `    // OFFLINE-FIRST: the title is always the player's own offline game. Co-op is chosen under Play LAN each time, and lasts
    // for that game: it stays through a save loaded in it (that page's address carries ?load), and ends at the title.
    // \`once\` is a choice made in the Tool panel, whose restart has to carry it to the title one time.
    if (LAN) {
      localStorage.removeItem(SERVER_KEY);
      var kept = lanMode();
      if (kept && kept.once) { delete kept.once; localStorage.setItem(LAN_KEY, JSON.stringify(kept)); }
      else if (kept && !/[?&]load(key)?(=|&|$)/.test(location.search)) localStorage.removeItem(LAN_KEY);
    }
    var savedServer = localStorage.getItem(SERVER_KEY), lanNow = lanMode();
`);
edit(A, 'mode.once = true', `          if (mode) localStorage.setItem(LAN_KEY, JSON.stringify(mode)); else localStorage.removeItem(LAN_KEY);
          localStorage.removeItem(SERVER_KEY);`, `          if (mode) { mode.once = true; localStorage.setItem(LAN_KEY, JSON.stringify(mode)); } else localStorage.removeItem(LAN_KEY);
          localStorage.removeItem(SERVER_KEY);`);
edit(P, "'menu.rail.lanOn'", `export const lanDoorWord = () => t('menu.rail.lan', 'Play LAN');`, `export const lanDoorWord = () => (lan()?.mode() ? t('menu.rail.lanOn', 'LAN: on') : t('menu.rail.lan', 'Play LAN'));   // a small screen hides the line under it`);
for (const [f, s] of files) fs.writeFileSync(f, s);
console.log(n ? `Done: ${files.size} files updated. The game now starts offline.` : 'Already up to date.');
