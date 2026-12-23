// Daggerfall Ultimate: 30 frames a second, the phone's one rate, evenly spaced, and the work of a frame fitted to it.
// Run in the game folder:  node fps30.mjs   (safe to run again)
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const files = new Map();
const EDITS = [
 [
  "android/web/android.js",
  "var MAX_FPS = 30;",
  "  function readCap() {\n    var v = parseInt((load(SETTINGS).Video || {}).TargetFrameRate, 10);\n    cap = v >= 30 ? Math.min(v, 120) : 0; // 0 = uncapped\n  }\n  readCap();\n",
  "  // FPS-30: thirty is the game's rate on a phone, and the most it takes - every second refresh of a 60 Hz screen, so each frame stands as long\n  // as the last. The game's own setting says so too, whatever an older save or a preset left there.\n  var MAX_FPS = 30;\n  function readCap() { cap = MAX_FPS; }\n  (function () {\n    var s = load(SETTINGS);\n    if (s.Video && String(s.Video.TargetFrameRate) === String(MAX_FPS)) return;\n    s.Video = s.Video || {};\n    s.Video.TargetFrameRate = String(MAX_FPS);\n    save(SETTINGS, s);\n  })();\n  readCap();\n"
 ],
 [
  "android/web/android.js",
  "var at = ts > 0 ? ts : now;",
  "    // 4 ms of slack so 30 fps lands on every 2nd frame at 60 Hz, 20 on every 3rd.\n    if (c > 0 && last && now - last < 1000 / c - 4) {\n",
  "    // FPS-30: measured from refresh to refresh. By the time this ran, a frame begun late made the next look early, and it was held a\n    // whole refresh more: 33 ms, then 50.\n    var at = ts > 0 ? ts : now;\n    // 4 ms of slack so 30 fps lands on every 2nd frame at 60 Hz, 20 on every 3rd.\n    if (c > 0 && last && at - last < 1000 / c - 4) {\n"
 ],
 [
  "android/web/android.js",
  "    var sinceLast = last ? at - last : 0;",
  "    var sinceLast = last ? now - last : 0;\n    last = now;\n",
  "    var sinceLast = last ? at - last : 0;\n    last = at;\n"
 ],
 [
  "android/web/android.js",
  "NO-BLUR",
  "    '#dff-mystic-hud{opacity:var(--dff-op,.5);",
  "    // NO-BLUR: a blurred panel blurs the 3D picture under it anew each frame it changes, and in play it changes every frame. Each keeps its dim.\n    'html.dff-ingame *,html.dff-ingame *::before,html.dff-ingame *::after{-webkit-backdrop-filter:none !important;backdrop-filter:none !important}',\n    '#dff-mystic-hud{opacity:var(--dff-op,.5);"
 ],
 [
  "src/systems/frameCap.js",
  "DffAndroid",
  "export function frameCapFps() {\n",
  "export function frameCapFps() {\n  // FPS-30: the Android app holds the page's own frames to the cap (android/web/android.js) - a second gate over it, a millisecond apart, dropped frames\n  if (/** @type {any} */ (globalThis).DffAndroid) return 0;\n"
 ],
 [
  "src/ui/settings/settingsLaw.js",
  "DffAndroid",
  "    stops: FRAME_CAP_STOPS,\n",
  "    stops: /** @type {any} */ (globalThis).DffAndroid ? [FRAME_CAP_FLOOR] : FRAME_CAP_STOPS, // FPS-30: thirty is the phone's one rate\n"
 ],
 [
  "src/systems/buildBreather.js",
  "BUILD_SLICE_30_MS =",
  "/** PERF-EXT24: the least a slice lends",
  "/** FPS-30: the most a slice lends on a phone, whose frame is 33 ms: what the frame left, up to this - the ground arrives sooner\n *  and the frame is still on time. */\nexport const BUILD_SLICE_30_MS = 11;\n\n/** PERF-EXT24: the least a slice lends"
 ],
 [
  "src/systems/buildBreather.js",
  "const most =",
  "  if (awaited || streamingMs > BUILD_STREAM_AGE_MS) return BUILD_SLICE_MS;\n  const left = intervalMs - busyMs - BUILD_SLICE_MARGIN_MS;\n  if (Number.isNaN(left)) return BUILD_SLICE_MS; // a NaN in is the old slice out, never a stall\n  return Math.max(BUILD_SLICE_FLOOR_MS, Math.min(BUILD_SLICE_MS, left));\n",
  "  const left = intervalMs - busyMs - BUILD_SLICE_MARGIN_MS;\n  const most = intervalMs >= 30 && intervalMs < 40 && /** @type {any} */ (globalThis).DffAndroid ? BUILD_SLICE_30_MS : BUILD_SLICE_MS; // FPS-30\n  if (awaited || streamingMs > BUILD_STREAM_AGE_MS) return left > BUILD_SLICE_MS ? Math.min(most, left) : BUILD_SLICE_MS;\n  if (Number.isNaN(left)) return BUILD_SLICE_MS; // a NaN in is the old slice out, never a stall\n  return Math.max(BUILD_SLICE_FLOOR_MS, Math.min(most, left));\n"
 ]
];
if (fs.existsSync('android/web/android.js') && !fs.readFileSync('android/web/android.js', 'utf8').includes('function makeGovernor(')) stop('install android-engine.mjs first (node android-engine.mjs), then run this again');
for (const [file, done, find, put] of EDITS) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder: cd ~/daggerfall-forever`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  if (s.includes(done)) continue;
  const n = s.split(find).length - 1;
  if (n !== 1) stop(`${file} is not the version I expected (${n} matches for: ${find.slice(0, 60).trim()})`);
  files.set(file, s.replace(find, () => put));
}
for (const [f, s] of files) fs.writeFileSync(f, s);
console.log(files.size ? `Done: ${files.size} files updated. Now run: bash rebuild.sh` : 'Already up to date.');
