// Daggerfall Ultimate: the engine fitted to a phone. The 3D picture follows what the phone can draw, heat is met in steps, the game is
// saved as Android puts it away, and it opens again if its page is ended. Run in the game folder:  node android-engine.mjs   (safe to run again)
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const files = new Map();
const EDITS = [
 [
  "android/web/android.js",
  "var WARM_C = 37",
  "  var HOT_C = 37, COOLED_C = 35, HOT_FPS = 20, VERY_HOT_C = 40, VERY_HOT_FPS = 15;   // update 95: earlier still\n",
  "  // AUTO-SMOOTH: in steps. Warm (37 C) draws a smaller picture at the full frame rate; only hot (40 C, or Android's own word that\n  // the phone is being held back) lowers the frame rate, and very hot (43 C) lowers it again.\n  var WARM_C = 37, HOT_C = 40, HOT_FPS = 20, VERY_HOT_C = 43, VERY_HOT_FPS = 15, COOLED_C = 38;\n  var warm = false;\n"
 ],
 [
  "android/web/android.js",
  "warm = warm ?",
  "    if (!(tempC > 0)) return;\n    if (!hot && tempC >= HOT_C) hot = true;\n    else if (hot && tempC <= COOLED_C) hot = false;\n    if (!veryHot && tempC >= VERY_HOT_C) veryHot = true;\n    else if (veryHot && tempC <= HOT_C) veryHot = false;\n",
  "    var held = 0; try { held = typeof b.thermalStatus === 'function' ? Number(b.thermalStatus()) || 0 : 0; } catch (e) { }   // Android 10: 2 moderate, 3 severe\n    if (!(tempC > 0) && !held) return;\n    warm = warm ? tempC > WARM_C - 2 || held >= 1 : tempC >= WARM_C || held >= 1;\n    hot = hot ? tempC > COOLED_C || held >= 2 : tempC >= HOT_C || held >= 2;\n    veryHot = veryHot ? tempC > HOT_C || held >= 3 : tempC >= VERY_HOT_C || held >= 3;\n"
 ],
 [
  "android/web/android.js",
  "function makeGovernor(",
  "  var nativeRaf = window.requestAnimationFrame.bind(window);\n",
  "  // ---- 2c. AUTO-SMOOTH: the picture follows the phone ---------------------\n  // A phone slows as it warms and no two are alike, so no preset stays right. When frames come late although the game's own\n  // work is short, the graphics chip is behind: the 3D picture is drawn a step smaller (the menus and the HUD stay sharp).\n  // Which of the two is behind can't be read off a phone, so the step is tried and judged by what it brought: two steps that\n  // brought nothing are taken back, and it is the game's own work that is long - fewer new wild enemies come instead. The\n  // picture grows back once frames have been on time for a while; a growth that failed waits twice as long for the next.\n  var PICTURE_STEPS = [1, 0.88, 0.76, 0.66, 0.56];\n  function makeGovernor() {\n    var WAIT = 24, WAIT_MAX = 120, step = 0, floor = 0, busy = false, eased = false, lowN = 0, okN = 0, trial = null;\n    var rest = 0, wait = WAIT, restWait = 40, busyWait = 40, avg = 0;\n    function to(s) { step = Math.max(floor, Math.min(PICTURE_STEPS.length - 1, s)); lowN = okN = 0; avg = 0; }\n    return {\n      // one window of play (1.5 s): the frames a second it had and the ones asked for\n      window: function (fps, target) {\n        var t = trial;\n        if (rest > 0) rest--;\n        if (t && ++t.n < 2) return;   // the first window after a step is the step's own hitch\n        avg = avg ? avg * 0.6 + fps * 0.4 : fps;   // a single late window is no slow phone\n        if (t && t.n < 4) return;\n        var low = avg < target * 0.86;\n        if (t) {\n          trial = null;\n          if (t.up) {\n            if (low) { wait = Math.min(WAIT_MAX, wait * 2); to(t.from); return; }\n          } else if (low && avg < t.fps * 1.06) {\n            if (t.second || step >= PICTURE_STEPS.length - 1) { to(t.first); busy = true; eased = false; rest = restWait; restWait = Math.min(320, restWait * 2); return; }\n            trial = { n: 0, second: true, first: t.first, fps: t.fps };\n            to(step + 1);\n            return;\n          } else restWait = 40;\n        }\n        if (low) {\n          okN = 0;\n          if (++lowN < 3) return;\n          if (eased) { busy = true; eased = false; busyWait = Math.min(640, busyWait * 2); rest = 20; lowN = 0; return; }   // fewer enemies had been the cure\n          if (rest <= 0 && step < PICTURE_STEPS.length - 1) { trial = { n: 0, first: step, fps: avg }; to(step + 1); }\n          return;\n        }\n        lowN = 0; okN++;\n        if (busy && okN >= busyWait) { busy = false; eased = true; okN = 0; }\n        else if (eased && okN >= 80) { eased = false; busyWait = 40; }\n        if (step > floor && okN >= wait) { trial = { n: 0, up: true, from: step }; to(step - 1); }\n        else if (step <= floor && okN >= 80) wait = WAIT;\n      },\n      floor: function (f) { if (f === floor) return; floor = f; if (step < f) { trial = null; to(f); } },\n      reset: function () { trial = null; to(floor); rest = 0; busy = eased = false; wait = WAIT; restWait = busyWait = 40; },\n      scale: function () { return PICTURE_STEPS[step]; },\n      busy: function () { return busy; }\n    };\n  }\n  var autoSmooth = getItem('dff.android.autosmooth') !== '0';\n  var governor = makeGovernor();\n  var gov = { t: 0, frames: 0, worst: 0 };\n  function governTell() {\n    globalThis.__dffAutoScale = autoSmooth ? governor.scale() : 1;\n    globalThis.__dffBusy = autoSmooth && governor.busy();\n  }\n  function governFrame(now, gap) {\n    if (!inGameNow || menuUpNow) { gov.t = 0; return; }\n    if (!gov.t) { gov.t = now; gov.frames = 0; gov.worst = 0; return; }\n    gov.frames++; if (gap > gov.worst) gov.worst = gap;\n    if (now - gov.t < 1500) return;\n    var secs = (now - gov.t) / 1000, target = effectiveCap(now) || 60;\n    governor.floor(autoCool ? (veryHot ? 2 : warm ? 1 : 0) : 0);\n    if (gov.worst < 400) governor.window(gov.frames / secs, target);   // a load's one long frame says nothing of the rest\n    gov.t = now; gov.frames = 0; gov.worst = 0;\n    governTell();\n  }\n  governTell();\n\n  var nativeRaf = window.requestAnimationFrame.bind(window);\n"
 ],
 [
  "android/web/android.js",
  "var sinceLast = last ?",
  "    last = now;\n    framesThisSecond++;\n",
  "    var sinceLast = last ? now - last : 0;\n    last = now;\n    framesThisSecond++;\n"
 ],
 [
  "android/web/android.js",
  "governFrame(now, sinceLast);",
  "    totalFrames++;\n    if (glProbeOn) glProbeFrames++;\n",
  "    totalFrames++;\n    governFrame(now, sinceLast);\n    if (glProbeOn) glProbeFrames++;\n"
 ],
 [
  "android/web/android.js",
  "'picture ' +",
  "    if (tempC > 0) parts.push(tempC.toFixed(1) + ' C' + (hot && autoCool ? ' (cooling down)' : ''));\n",
  "    if (tempC > 0) parts.push(tempC.toFixed(1) + ' C' + (hot && autoCool ? ' (cooling down)' : ''));\n    if (autoSmooth && inGameNow && governor.scale() < 1) parts.push('picture ' + Math.round(governor.scale() * 100) + '%');\n"
 ],
 [
  "android/web/android.js",
  "toggleButton('Auto smooth'",
  "      toggleButton('Auto cool-down', 'on: 20 fps above ' + HOT_C + ' C', 'off',\n",
  "      toggleButton('Auto smooth', 'on: picture follows the phone', 'off: always full',\n        function () { return autoSmooth; },\n        function () { autoSmooth = !autoSmooth; remember('dff.android.autosmooth', autoSmooth ? '1' : '0'); governor.reset(); governTell(); });\n      toggleButton('Auto cool-down', 'on: 20 fps above ' + HOT_C + ' C', 'off',\n"
 ],
 [
  "android/web/android.js",
  "'  pic ' + w.pic",
  "w.canvas + '  ' + w.temp + 'C  cap ' + w.cap;",
  "w.canvas + '  ' + w.temp + 'C  cap ' + w.cap + (w.pic != null ? '  pic ' + w.pic + '%' + (w.busy ? ' busy' : '') : '');"
 ],
 [
  "android/web/android.js",
  "pic: Math.round(",
  "temp: tempC > 0 ? tempC.toFixed(1) : '-', cap: effectiveCap()\n",
  "temp: tempC > 0 ? tempC.toFixed(1) : '-', cap: effectiveCap(),\n      pic: Math.round((globalThis.__dffAutoScale || 1) * 100), busy: !!globalThis.__dffBusy\n"
 ],
 [
  "src/systems/renderScale.js",
  "__dffAutoScale",
  "  return door() ?? renderScaleOf(getPref('renderScale')) ?? 1;\n",
  "  const scale = door() ?? renderScaleOf(getPref('renderScale')) ?? 1;\n  const auto = /** @type {any} */ (globalThis).__dffAutoScale;   // AUTO-SMOOTH: Android's own step below the player's tier (android/web/android.js)\n  return auto > 0 && auto < 1 ? Math.max(Math.min(scale, AUTO_SCALE_MIN), scale * auto) : scale;\n"
 ],
 [
  "src/systems/renderScale.js",
  "AUTO_SCALE_MIN =",
  "/** The renderer's source: the door,",
  "/** AUTO-SMOOTH: the smallest picture the phone's own steps come down to - a player's lower tier stands as it is. */\nexport const AUTO_SCALE_MIN = 0.45;\n\n/** The renderer's source: the door,"
 ],
 [
  "src/config/wildEnemies.js",
  "__dffBusy",
  "(online ? base : Math.max(base, WILD_ENEMIES.cap));",
  "(online || /** @type {any} */ (globalThis).__dffBusy ? base : Math.max(base, WILD_ENEMIES.cap));   // AUTO-SMOOTH: the game's own number while the phone is behind"
 ],
 [
  "src/scenes/world.js",
  "const putAway = createPutAwaySave(",
  "  addEventListener('beforeunload', exitAutosave);\n",
  "  addEventListener('beforeunload', exitAutosave);\n  // PUT AWAY: Android ends an app in the background with no word to its page, so the game is saved as it leaves the screen\n  const putAway = createPutAwaySave({\n    phone: () => !!(/** @type {any} */ (globalThis).DffAndroid),\n    may: () => playerSpawned && ownWorld() && !seatOut() && !realmSession && !duelMgr?.duel && playerEntity.health > 0 && !(townTalk.overlay instanceof DeathScreen) && !modes?.deathUp?.() && !successionOpen(),\n    save: (slot) => (modes ? modes?.quickSaveNow(slot, { quiet: true }) : worldQuickSave(slot, { quiet: true })),\n  });\n  globalThis.document?.addEventListener?.('visibilitychange', () => { if (globalThis.document.visibilityState === 'hidden') putAway(); });\n  /** @type {any} */ (globalThis).__dffPutAway = putAway;   // and the shell's own call, before it stops the page's timers\n"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "public int thermalStatus()",
  "        @JavascriptInterface\n        public boolean charging() {",
  "        /** Android's own word on heat: 0 none, 1 light, 2 moderate, 3 severe and up. 0 before Android 10. */\n        @JavascriptInterface\n        public int thermalStatus() {\n            if (Build.VERSION.SDK_INT < 29) return 0;\n            try {\n                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);\n                return pm == null ? 0 : pm.getCurrentThermalStatus();\n            } catch (RuntimeException e) { return 0; }\n        }\n\n        @JavascriptInterface\n        public boolean charging() {"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "public boolean onRenderProcessGone(",
  "    class AssetClient extends WebViewClient {\n",
  "    class AssetClient extends WebViewClient {\n        /** The page's process was ended (memory, a graphics fault): the game opens again at its title instead of the app closing. */\n        @Override\n        public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {\n            if (view != web) return true;\n            freshStart = true;\n            recreate();\n            return true;\n        }\n\n"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "window.__dffPutAway",
  "        web.onPause();\n        web.pauseTimers();\n",
  "        web.evaluateJavascript(\"window.__dffPutAway&&__dffPutAway()\", null);   // saved before the page is stopped\n        web.onPause();\n        web.pauseTimers();\n"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "private boolean freshStart",
  "    private WebView lanPage; ",
  "    private boolean freshStart;               // the page's process is gone: no state of it is kept\n    private WebView lanPage; "
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "if (!freshStart) web.saveState(out);",
  "        web.saveState(out);\n",
  "        if (!freshStart) web.saveState(out);\n"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "web.restoreState(savedInstanceState) == null",
  "        if (savedInstanceState != null) web.restoreState(savedInstanceState);\n        else web.loadUrl(START_URL);\n",
  "        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) web.loadUrl(START_URL);   // nothing kept: from the title\n"
 ],
 [
  "src/scenes/world.js",
  "import { createPutAwaySave }",
  "import { loadSlot, quickLoadSlot, lastSaveKey,",
  "import { createPutAwaySave } from '../systems/save/putAwaySave.js';   // PUT AWAY: saved as Android puts the game away\nimport { loadSlot, quickLoadSlot, lastSaveKey,"
 ]
];
const FRESH = [["src/systems/save/putAwaySave.js", "// PUT AWAY (Daggerfall Ultimate, Android): the game saved as the phone puts it away. A browser asks before it closes a page and the game\n// saves on that question; Android asks nothing - an app in the background is ended whenever the phone wants its memory, and everything\n// since the last save went with it. So the moment the app leaves the screen it is saved, into the character's AutoSave slot alone: a\n// quick save or a named one is never written over.\n\nexport const PUT_AWAY_SLOT = 'AutoSave';\n/** The least between two such saves - a glance at a message and back again writes one. */\nexport const PUT_AWAY_EVERY_MS = 20000;\n\n/**\n * @param {{ phone: () => boolean, may: () => boolean, save: (slot: string) => unknown, now?: () => number }} d\n *   `may`: a living character stands in the world and nothing refuses a save (a death, a duel)\n * @returns {() => boolean} the door the page's hiding opens; answers whether it saved\n */\nexport function createPutAwaySave({ phone, may, save, now = () => performance.now() }) {\n  let last = -Infinity;\n  return () => {\n    if (!phone() || now() - last < PUT_AWAY_EVERY_MS) return false;\n    try {\n      if (!may()) return false;\n      const done = save(PUT_AWAY_SLOT) !== false;\n      if (done) last = now();\n      return done;\n    } catch (e) {\n      console.error('[phone] the save as the game was put away failed', e);\n      return false;\n    }\n  };\n}\n"]];
for (const [file, done, find, put] of EDITS) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder (cd ~/daggerfall-forever), after coop-update9.mjs`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  if (s.includes(done)) continue;
  const n = s.split(find).length - 1;
  if (n !== 1) stop(`${file} is not the version I expected (${n} matches for: ${find.slice(0, 60).trim()})`);
  files.set(file, s.replace(find, () => put));
}
for (const [file, text] of FRESH) if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) files.set(file, text);
for (const [f, s] of files) fs.writeFileSync(f, s);
console.log(files.size ? `Done: ${files.size} files updated. Now run: bash rebuild.sh` : 'Already up to date.');
