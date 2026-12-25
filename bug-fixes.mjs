// Daggerfall Ultimate: bug fixes for world-events, city-events and smooth-town. Safe to run again.
//   node bug-fixes.mjs   (inside the game folder)
import fs from 'node:fs';
const EDITS = [
 [
  "src/scenes/world.js",
  [
   "  const riteHost = gateOmen && params.has('online') ? createRiteHost({   // BF-GATES1: the faithful's rite stays online   // SOLO-RITE: in single player too, its word answered here\n",
   "  const riteHost = gateOmen && params.has('online') ? createRiteHost({   // BF-GATES1: the faithful's rite stays online\n"
  ],
  "  const riteHost = gateOmen ? createRiteHost({   // SOLO-RITE: in single player too, its word answered here\n",
  "the cult's ritual comes in single player"
 ],
 [
  "src/scenes/invasionField.js",
  [
   "    const foe = fight.foes.get(num);\n    if (foe === 'pending') return;\n"
  ],
  "    let foe = fight.foes.get(num);\n    if (foe === 'pending') return;\n    const stood = deps.pool?.()?.foes;\n    if (foe && !dead && ((foe.dead && !foe._inv?.dying) || (!foe.dead && Array.isArray(stood) && !stood.includes(foe)))) { fight.foes.delete(num); foe = undefined; }   // the street was made anew (a save loaded): it is stood again\n",
  "Invasion enemies come back after loading a save"
 ],
 [
  "src/systems/cityEvents/cityEvents.js",
  [
   "      else { news('told'); if (cityEventBegun(ev, t)) news('go'); }\n"
  ],
  "      else news(cityEventBegun(ev, t) ? 'go' : 'told');\n",
  "no 'begins in 0:00' for an event already begun"
 ],
 [
  "src/render/townSight.js",
  [
   "    if (!this.live) return;\n    this.frame++;\n"
  ],
  "    if (!this.live) { tell.cells = tell.drawn = tell.hidden = tell.folk = 0; return; }\n    this.frame++;\n",
  "the Perf report's town figure when the switch is off"
 ]
];
const stop = (why) => { console.log('NOTHING was changed: ' + why + '\nSend me a screenshot of this.'); process.exit(1); };
const files = new Map(), done = [];
for (const [f, was, now, name] of EDITS) {
  if (!files.has(f)) { if (!fs.existsSync(f)) stop(f + ' is not here. Run this inside the game folder (cd ~/daggerfall-forever), with world-events, city-events and smooth-town already in.'); files.set(f, fs.readFileSync(f, 'utf8')); }
  const s = files.get(f);
  if (s.split(now).length === 2) continue;
  const hit = was.find((w) => s.split(w).length === 2);
  if (!hit) stop(f + ' is not the version I expected (' + name + ')');
  files.set(f, s.replace(hit, () => now)); done.push(name);
}
if (!done.length) { console.log('Already up to date.'); process.exit(0); }
for (const [f, s] of files) if (s !== fs.readFileSync(f, 'utf8')) fs.writeFileSync(f, s);
console.log('Fixed:\n' + done.map((d) => '  - ' + d).join('\n') + '\nNow run: bash rebuild.sh');
