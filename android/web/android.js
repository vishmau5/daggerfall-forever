/* Daggerfall Ultimate (from Daggerfall Forever) - Android additions.
 * Loaded by play/index.html before the game starts (injected by build-apk.sh).
 *  1. Heat presets (Cool / Balanced / Full) for the game's graphics options.
 *  2. A frame limiter so the whole game loop, not just drawing, runs at the cap.
 *  3. A "Tool" button that opens the key panel, Saves, Cmd, Co-op, Layout and Heat.
 *  6. Console helper: keyboard + extra keys for the game's console.
 *  5. Shop helper: the shop window laid out for a landscape phone, and a Move button.
 *  4. Save backup: the game's saves are copied to a phone folder the player
 *     picked (dreaded-quest-saves.json), so uninstalling does not lose them.
 */
(function () {
  'use strict';

  // ---- Update 61: mods from a folder on the phone ----------------------
  // The game reads mods through the desktop app's bridge (daggerShell.mods: list, readFile, openFolder). On the phone
  // the same three come from a folder the player picks (MainActivity modsList / modsRead / pickModsFolder): each
  // sub-folder with a manifest.json is one mod. Set before the game loads, so its first scan sees them.
  var MODS_BRIDGE = window.DffAndroid || null;
  if (MODS_BRIDGE && typeof MODS_BRIDGE.modsList === 'function') {
    var modsPicked = [];
    globalThis.__dffAndroidMods = {
      list: function () {
        try { var a = JSON.parse(MODS_BRIDGE.modsList() || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
      },
      readFile: function (folder, rel) {
        try { var t = MODS_BRIDGE.modsRead(String(folder), String(rel)); return t == null ? null : String(t); } catch (e) { return null; }
      },
      openFolder: function (then) {
        if (typeof then === 'function') modsPicked.push(then);
        try { MODS_BRIDGE.pickModsFolder(); } catch (e) { }
      },
      folder: function () { try { return String(MODS_BRIDGE.modsFolder() || ''); } catch (e) { return ''; } }
    };
    globalThis.__dffModsFolderPicked = function (label) {
      var h = modsPicked.slice(); modsPicked.length = 0;
      var n = label ? globalThis.__dffAndroidMods.list().length : 0;
      var text = label ? 'Mods folder: ' + label + ' (' + n + ' mod' + (n === 1 ? '' : 's') + ' found). In the main menu, open Mods and press Rescan.'
        : 'No mods folder chosen.';
      if (!h.length) { try { window.alert(text); } catch (e) { } }
      h.forEach(function (f) { try { f(String(label || ''), n, text); } catch (e) { } });
    };
  }

  var SETTINGS = 'dagger.settings.v1'; // { Video: { TargetFrameRate: "30" }, ... }
  var PREFS = 'dagger.ui.v1';          // { renderScale: 0.75, fxaa: false, ... }
  var MARK = 'dff.android.preset';     // which preset the player picked

  function load(key) {
    try {
      var o = JSON.parse(localStorage.getItem(key) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) { return {}; }
  }
  function save(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { }
  }

  // ---- 0. Co-op server address ---------------------------------------
  // The game finds a private server through the desktop app
  // (daggerShell.privateServer.url). src/net/privateServer.js is patched to
  // also read globalThis.__dffPrivateServer, which is set here from the
  // address picked in the Fn panel's Co-op tab.
  var SERVER_KEY = 'dff.android.server';
  var PORT = 7777;
  try {
    var savedServer = localStorage.getItem(SERVER_KEY);
    if (savedServer) globalThis.__dffPrivateServer = savedServer;
  } catch (e) { }

  // ---- 1. Heat presets -----------------------------------------------
  // Keys and values come from the game's own graphics options (uiPrefs).
  // A value of null means "back to the game's default".
  //   fps  = the game's own Target frame rate setting (it accepts 30 and up)
  //   afps = an extra Android-side cap below that (0 = none)
  //   dpr  = pixel-density cap for the whole game (0 = the phone's own)
  var COOL_PREFS = {
    renderScale: 0.75, landViewDistance: 3, grassDensity: 0.25,
    waterQuality: 'simple', wetWorld: 'off', waterCaustics: false,
    coloredAo: false, playerLightShadows: 'off', sunContactShadows: false,
    dualKawaseBloom: false, filmicGrading: false, fxaa: false,
    casSharpening: false, atmosphericFog: 'sun', foliageBacklight: false,
    moddedLighting: 'off', cloudQuality: 'lo', realWindows: 'rooms',
    surfaceDetail: false, floraSway: false,
    // Update 96 (optimization pass): the heavy switches added to the game since these presets were written
    // (0.8.6-0.8.8 and the port's own) - the shadow pass, character shading, the dense real forests, the jungle, the
    // wind wisps - off; the land seen two map squares out (5 x 5 squares built, was 7 x 7) and less grass.
    steadyShadows: false, characterShading: false, realForests: false, banthaJungle: false, windWisps: false
  };
  COOL_PREFS.landViewDistance = 2;
  COOL_PREFS.grassDensity = 0.15;
  // Keys the newer presets set, put back to the game's own default by Balanced and Full.
  var NEW_KEYS = ['steadyShadows', 'characterShading', 'realForests', 'banthaJungle', 'windWisps', 'enhancedLighting'];
  function withPrefs(base, over) {
    var o = {};
    for (var k in base) o[k] = base[k];
    for (var j in over) o[j] = over[j];
    return o;
  }
  var PRESETS = {
    saver: {
      label: 'Battery saver', note: '20 fps, low pixels, effects off', fps: '30', afps: 20, dpr: 1,
      prefs: withPrefs(COOL_PREFS, { renderScale: 0.6, landViewDistance: 2, grassDensity: 0, enhancedLighting: false })
    },
    cool: {
      label: 'Cool', note: '30 fps, low pixels, effects, shadows and dense forests off', fps: '30', afps: 0, dpr: 1,
      prefs: COOL_PREFS
    },
    balanced: {
      label: 'Balanced', note: '30 fps, medium pixels', fps: '30', afps: 0, dpr: 1.5,
      prefs: {
        renderScale: 0.75, landViewDistance: 4, grassDensity: 0.25,
        waterQuality: 'simple', wetWorld: 'wet', waterCaustics: false,
        coloredAo: false, playerLightShadows: 'off', sunContactShadows: false,
        dualKawaseBloom: false, filmicGrading: null, fxaa: false,
        casSharpening: false, atmosphericFog: null, foliageBacklight: null,
        moddedLighting: null, cloudQuality: 'lo', realWindows: null,
        surfaceDetail: null, floraSway: null
      }
    },
    full: {
      label: 'Full', note: '60 fps, full look, hot', fps: '60', afps: 0, dpr: 0,
      prefs: {
        renderScale: null, landViewDistance: null, grassDensity: null,
        waterQuality: null, wetWorld: null, waterCaustics: null,
        coloredAo: null, playerLightShadows: null, sunContactShadows: null,
        dualKawaseBloom: null, filmicGrading: null, fxaa: null,
        casSharpening: null, atmosphericFog: null, foliageBacklight: null,
        moddedLighting: null, cloudQuality: null, realWindows: null,
        surfaceDetail: null, floraSway: null
      }
    }
  };
  var PRESET_ORDER = ['saver', 'cool', 'balanced', 'full'];
  // Update 99: update 98 removed. Its Living Tamriel and wildlife settings go back to the game's own, in every preset.
  ['livingAdventurers', 'livingRoadAdventurers', 'livingWilderness', 'livingCamps', 'livingNaval', 'livingUrban', 'livingTravel', 'ambientLife']
    .forEach(function (k) { PRESET_ORDER.forEach(function (n) { PRESETS[n].prefs[k] = null; }); });
  ['balanced', 'full'].forEach(function (n) { NEW_KEYS.forEach(function (k) { if (!(k in PRESETS[n].prefs)) PRESETS[n].prefs[k] = null; }); });
  PRESETS.balanced.prefs.realForests = false; PRESETS.balanced.prefs.steadyShadows = false;

  function setItem(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
  function getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function applyPreset(name) {
    var p = PRESETS[name];
    if (!p) return;
    var prefs = load(PREFS);
    Object.keys(p.prefs).forEach(function (k) {
      if (p.prefs[k] === null) delete prefs[k]; else prefs[k] = p.prefs[k];
    });
    save(PREFS, prefs);
    var s = load(SETTINGS);
    s.Video = s.Video || {};
    s.Video.TargetFrameRate = p.fps;
    save(SETTINGS, s);
    setItem('dff.android.fps', p.afps);
    setItem('dff.android.dpr', p.dpr);
    setItem(MARK, name);
  }

  function currentPreset() { return getItem(MARK) || ''; }

  // A preset picked in the Fn panel is applied here, on the next start, before
  // the game loads its settings. (Applying it while the game runs could be
  // undone when the game saves its own copy on the way out.)
  var PENDING = 'dff.android.pendingPreset';
  var want = getItem(PENDING);
  if (want) { try { localStorage.removeItem(PENDING); } catch (e) { } applyPreset(want); }

  // First launch: start in Cool. Presets changed in update 10 (pixel-density
  // cap, Battery saver), so an older choice is applied again once.
  var PRESET_VER = '5';   // update 99: re-applied once to undo update 98   // update 96: the optimization pass re-applies the chosen preset once
  if (!currentPreset()) applyPreset('cool');
  else if (getItem('dff.android.presetVer') !== PRESET_VER) applyPreset(currentPreset());
  setItem('dff.android.presetVer', PRESET_VER);

  // ---- 1b. Pixel-density cap -------------------------------------------
  // The game sizes its canvas and effect buffers from devicePixelRatio, which
  // is 2.5-3.5 on phones: up to 9x the pixels of a 1x screen. Capping it here,
  // before the game starts, lowers the work for every frame.
  var realDpr = window.devicePixelRatio || 1;
  var dprCap = parseFloat(getItem('dff.android.dpr'));
  var usedDpr = realDpr;
  if (dprCap > 0 && realDpr > dprCap) {
    usedDpr = dprCap;
    try {
      Object.defineProperty(window, 'devicePixelRatio', {
        configurable: true, get: function () { return dprCap; }
      });
    } catch (e) { usedDpr = realDpr; }
  }

  // ---- 2. Frame limiter + automatic cool-down ---------------------------
  // The game's own "Target frame rate" only skips drawing; its loop still
  // runs on every screen refresh. Here requestAnimationFrame itself is held
  // back to the cap, so the CPU work drops too. It follows the in-game
  // setting, an extra Android cap (Battery saver), and drops to 20 fps while
  // the phone is hot (auto cool-down).
  var cap = 30;
  var androidCap = parseInt(getItem('dff.android.fps'), 10) || 0;
  function readCap() {
    var v = parseInt((load(SETTINGS).Video || {}).TargetFrameRate, 10);
    cap = v >= 30 ? Math.min(v, 120) : 0; // 0 = uncapped
  }
  readCap();
  setInterval(readCap, 2000);

  // Update 93 (the phone at 48 C): cool-down starts earlier and has a second, harder step.
  var HOT_C = 37, COOLED_C = 35, HOT_FPS = 20, VERY_HOT_C = 40, VERY_HOT_FPS = 15;   // update 95: earlier still
  var veryHot = false;
  if (getItem('dff.android.autocoolV93') !== '1') { setItem('dff.android.autocool', '1'); setItem('dff.android.autocoolV93', '1'); }   // update 93: switched back on once
  var autoCool = getItem('dff.android.autocool') !== '0';
  var hot = false, tempC = -1, charging = false;
  function bridge() { return window.DffAndroid || null; }
  function readTemp() {
    var b = bridge();
    if (!b) return;
    try { tempC = Number(b.batteryTemp()); charging = !!b.charging(); } catch (e) { return; }
    if (!(tempC > 0)) return;
    if (!hot && tempC >= HOT_C) hot = true;
    else if (hot && tempC <= COOLED_C) hot = false;
    if (!veryHot && tempC >= VERY_HOT_C) veryHot = true;
    else if (veryHot && tempC <= HOT_C) veryHot = false;
  }
  readTemp();
  setInterval(readTemp, 10000);

  function effectiveCap() {
    var c = cap;
    if (androidCap > 0) c = c > 0 ? Math.min(c, androidCap) : androidCap;
    if (autoCool && hot) c = c > 0 ? Math.min(c, HOT_FPS) : HOT_FPS;
    if (autoCool && veryHot) c = c > 0 ? Math.min(c, VERY_HOT_FPS) : VERY_HOT_FPS;
    return c;
  }

  // ---- 2a. Sound power saver (update 101) -------------------------------
  // The phone stayed at 45 C even held at 15 fps on an empty snowfield, so much of the heat is work that does not
  // follow the frame cap. The game's sound runs on its own audio thread the whole time: a WebAudio context asking for
  // the shortest latency wakes the processor hundreds of times a second, and its room echo is a convolution reverb (an
  // FFT on every sound, all the time). Here the context asks for 'playback' latency (bigger buffers, far fewer
  // wake-ups - nothing you can hear in a game like this) and, unless "Echo" is turned on in Fn > Heat, a reverb is a
  // silent pass instead of a convolver. Applied before the game makes its audio context.
  var reverbOn = getItem('dff.android.reverb') === '1';
  (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || AC.__dffWrapped) return;
    var Wrapped = function (opts) {
      var o = {};
      if (opts) for (var k in opts) o[k] = opts[k];
      if (!o.latencyHint) o.latencyHint = 'playback';
      return new AC(o);
    };
    Wrapped.prototype = AC.prototype;
    Wrapped.__dffWrapped = true;
    try { window.AudioContext = Wrapped; if (window.webkitAudioContext) window.webkitAudioContext = Wrapped; } catch (e) { }
    if (!reverbOn) {
      var BP = (window.BaseAudioContext && window.BaseAudioContext.prototype) || AC.prototype;
      BP.createConvolver = function () { var g = this.createGain(); g.gain.value = 0; return g; };
    }
  })();

  // ---- 2b. Performance probe (update 97) ---------------------------------
  // To optimise the engine where it really costs, the phone measures it: the game's own frame work (the time its
  // animation-frame callbacks take on the CPU), the WebGL draw calls and triangles each frame sends to the GPU, the long
  // tasks (over 50 ms: a map square being built, a save, garbage collection), the JS heap, the canvas size. Every 5 s a
  // window is summed up; the last 24 (2 minutes) make the Perf report in Fn > Heat. Counting costs a few additions a draw.
  var perf = { frames: 0, cpu: 0, cpuMax: 0, draws: 0, tris: 0, longN: 0, longMs: 0, longMax: 0, t0: performance.now() };
  var perfHist = [], perfLast = null, totalFrames = 0;
  // Update 103: draws and triangles by shader program, each named by its uniforms - which part of the scene costs.
  var progByGl = new WeakMap(), progStats = new Map(), curProg = null, progSeq = 0;
  function progOf(gl, p) {
    var st = progByGl.get(p);
    if (st) return st;
    var name = 'prog' + (++progSeq);
    try {
      var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0, us = [];
      for (var i = 0; i < n && us.length < 4; i++) { var u = gl.getActiveUniform(p, i); if (u && !/^(u_?)?(model|view|proj|mvp|time)/i.test(u.name)) us.push(u.name.replace(/\[0\]$/, '')); }
      if (us.length) name += ' ' + us.join(',');
    } catch (e) { }
    st = { name: name, draws: 0, tris: 0 };
    progByGl.set(p, st);
    return st;
  }
  function countDraw(mode, count, inst) {
    perf.draws++;
    if (curProg) { curProg.draws++; if (mode === 4) curProg.tris += Math.floor((count || 0) / 3) * (inst || 1); }
    if (mode === 4) perf.tris += Math.floor((count || 0) / 3) * (inst || 1);   // gl.TRIANGLES
    else if (mode === 5 || mode === 6) perf.tris += Math.max(0, (count || 0) - 2) * (inst || 1);
  }
  [window.WebGL2RenderingContext, window.WebGLRenderingContext].forEach(function (C) {
    if (!C || !C.prototype || C.prototype.__dffCounted) return;
    var P = C.prototype;
    P.__dffCounted = true;
    var de = P.drawElements, da = P.drawArrays, dei = P.drawElementsInstanced, dai = P.drawArraysInstanced, dre = P.drawRangeElements;
    if (de) P.drawElements = function (m, n, t, o) { countDraw(m, n, 1); return de.apply(this, arguments); };
    if (da) P.drawArrays = function (m, f, n) { countDraw(m, n, 1); return da.apply(this, arguments); };
    if (dei) P.drawElementsInstanced = function (m, n, t, o, i) { countDraw(m, n, i); return dei.apply(this, arguments); };
    if (dai) P.drawArraysInstanced = function (m, f, n, i) { countDraw(m, n, i); return dai.apply(this, arguments); };
    if (dre) P.drawRangeElements = function (m, a, b, n) { countDraw(m, n, 1); return dre.apply(this, arguments); };
    var up = P.useProgram;
    if (up) P.useProgram = function (p) { curProg = p ? progOf(this, p) : null; if (curProg) progStats.set(curProg.name, curProg); return up.apply(this, arguments); };
  });
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (e) { perf.longN++; perf.longMs += e.duration; if (e.duration > perf.longMax) perf.longMax = e.duration; });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) { }
  function perfWindow() {
    var now = performance.now(), secs = (now - perf.t0) / 1000, f = Math.max(1, perf.frames);
    var c = document.querySelector('canvas');
    var w = {
      at: new Date().toTimeString().slice(0, 8), fps: Math.round(perf.frames / Math.max(0.001, secs)),
      cpu: Math.round(perf.cpu / f * 10) / 10, cpuMax: Math.round(perf.cpuMax), draws: Math.round(perf.draws / f),
      ktris: Math.round(perf.tris / f / 1000), longN: perf.longN, longMs: Math.round(perf.longMs), longMax: Math.round(perf.longMax),
      heapMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1,
      canvas: c ? c.width + 'x' + c.height : '-', temp: tempC > 0 ? tempC.toFixed(1) : '-', cap: effectiveCap()
    };
    perfLast = w; perfHist.push(w); if (perfHist.length > 24) perfHist.shift();
    perf = { frames: 0, cpu: 0, cpuMax: 0, draws: 0, tris: 0, longN: 0, longMs: 0, longMax: 0, t0: now };
  }
  setInterval(perfWindow, 5000);
  globalThis.__dffPerfReport = function () { return perfReport(); };
  function perfLine(w) {
    return w.at + '  ' + w.fps + 'fps  cpu ' + w.cpu + 'ms (max ' + w.cpuMax + ')  draws ' + w.draws + '  tris ' + w.ktris + 'k  long ' +
      w.longN + 'x/' + w.longMs + 'ms (max ' + w.longMax + ')  heap ' + w.heapMb + 'MB  ' + w.canvas + '  ' + w.temp + 'C  cap ' + w.cap;
  }
  function perfReport() {
    var p = {}; try { p = load(PREFS) || {}; } catch (e) { }
    var head = 'Daggerfall Ultimate perf report  preset ' + (currentPreset() || '-') + '  dpr ' + usedDpr + '  renderScale ' + (p.renderScale != null ? p.renderScale : 'default') +
      '  view ' + (p.landViewDistance != null ? p.landViewDistance : 'default') + '  charging ' + charging;
    var progs = Array.from(progStats.values()).sort(function (a, b) { return b.draws - a.draws; }).slice(0, 10);
    var since = Math.max(1, totalFrames);
    var plines = progs.map(function (p) { return '  ' + Math.round(p.draws / since) + ' draws  ' + Math.round(p.tris / since / 1000) + 'k tris  ' + p.name; });
    return [head].concat(perfHist.map(perfLine), ['Per frame by shader (since start):'], plines).join('\n');
  }

  var nativeRaf = window.requestAnimationFrame.bind(window);
  var queue = new Map();
  var nextId = 1;
  var pending = null;
  var last = 0;
  var framesThisSecond = 0, secondStart = 0, measuredFps = 0;

  function tick(ts) {
    pending = null;
    var c = effectiveCap();
    // 4 ms of slack so 30 fps lands on every 2nd frame at 60 Hz, 20 on every 3rd.
    if (c > 0 && last && ts - last < 1000 / c - 4) {
      pending = nativeRaf(tick);
      return;
    }
    last = ts;
    framesThisSecond++;
    if (ts - secondStart >= 1000) {
      measuredFps = Math.round(framesThisSecond * 1000 / (ts - secondStart));
      framesThisSecond = 0;
      secondStart = ts;
    }
    var run = Array.from(queue.values());
    queue.clear();
    var pt0 = performance.now();
    for (var i = 0; i < run.length; i++) {
      try { run[i](ts); } catch (e) { setTimeout(function (err) { throw err; }, 0, e); }
    }
    var pdt = performance.now() - pt0;
    perf.frames++; perf.cpu += pdt; if (pdt > perf.cpuMax) perf.cpuMax = pdt;
    totalFrames++;
  }
  window.requestAnimationFrame = function (cb) {
    var id = nextId++;
    queue.set(id, cb);
    if (pending === null) pending = nativeRaf(tick);
    return id;
  };
  window.cancelAnimationFrame = function (id) { queue.delete(id); };

  function statusText() {
    var parts = [measuredFps + ' fps'];
    if (tempC > 0) parts.push(tempC.toFixed(1) + ' C' + (hot && autoCool ? ' (cooling down)' : ''));
    parts.push('pixels x' + (Math.round(usedDpr * 100) / 100));
    if (charging) parts.push('charging');
    if (perfLast) parts.push('cpu ' + perfLast.cpu + 'ms  draws ' + perfLast.draws + '  tris ' + perfLast.ktris + 'k  long ' + perfLast.longMs + 'ms/5s');
    return parts.join('  |  ');
  }

  // ---- 3. Fn panel: every key binding + heat presets ---------------------
  // Actions and their default keys come from the game's input table
  // (inputActions). If the player rebinds a key in the game's Controls menu,
  // the button follows the new key (read from localStorage "dagger.keybinds").
  var TABS = [
    ['keys', 'F keys', [
      ['F1', 'Pause', 'key:F1'], ['F2', 'Saddle', 'key:F2'], ['F3', 'Auto run', 'key:F3'],
      ['F4', 'Hold', 'key:F4'], ['F5', 'Save', 'key:F5'], ['F6', 'Inspect', 'key:F6'],
      ['F7', '', 'key:F7'], ['F8', '', 'key:F8'], ['F9', 'Load', 'key:F9'],
      ['F10', '', 'key:F10'], ['F11', 'Photo', 'key:F11'], ['F12', '', 'key:F12'],
      ['Esc', 'Menu', 'key:Escape'], ['Tab', '', 'key:Tab'], ['Enter', '', 'key:Enter']
    ]],
    ['move', 'Move', [
      ['Forward', '', 'MoveForwards'], ['Back', '', 'MoveBackwards'],
      ['Left', '', 'MoveLeft'], ['Right', '', 'MoveRight'],
      ['Turn left', '', 'TurnLeft'], ['Turn right', '', 'TurnRight'],
      ['Jump', '', 'Jump'], ['Crouch', '', 'Crouch'],
      ['Auto run', '', 'AutoRun'], ['Float up', '', 'FloatUp'], ['Float down', '', 'FloatDown'],
      ['Follow path', '', 'FollowPaths']
    ]],
    ['fight', 'Combat', [
      ['Ready weapon', '', 'ReadyWeapon'], ['Attack', '', 'SwingWeapon'],
      ['Block', '', 'BlockParry'], ['Technique', '', 'WeaponTechnique'],
      ['Switch hand', '', 'SwitchHand'], ['Spellbook', '', 'CastSpell'],
      ['Recast', '', 'RecastSpell'], ['Cancel spell', '', 'AbortSpell'],
      ['Magic item', '', 'UseMagicItem'], ['Mode wheel', '', 'ModeWheel'],
      ['Tactical pause', '', 'TacticalPause'], ['Inspect', '', 'InspectTarget']
    ]],
    ['act', 'Actions', [
      ['Dodge', 'the way you move', 'dodge'], ['Swap weapon', 'other weapon', 'QuickSwap'],
      ['Slide', 'while running', 'Slide'], ['Grappling hook', 'throw from pack', 'GrapplingHook'],
      ['Ability 1', 'skill 25', 'Ability1'], ['Ability 2', 'skill 50', 'Ability2'],
      ['Ability 3', 'skill 75', 'Ability3'], ['Ability 4', 'skill 100', 'Ability4'],
      ['Combination 1', 'two skills 75', 'Ability5'], ['Combination 2', 'two skills 100', 'Ability6'],
      ['Racial ability', 'your race', 'Ability7'],
      ['Utility ability', 'chosen in Abilities', 'Ability8'],
      ['Guard', 'raise shield (hold)', 'Guard'],
      ['Interact', '', 'Interact'], ['Activate', '', 'ActivateCenterObject'],
      ['Use cursor', '', 'ActivateCursor'], ['Rest', '', 'Rest'],
      ['Loot all', '', 'QuickLootAll'], ['Open loot', '', 'QuickLootOpen'],
      ['Free mouse', '', 'FreeMouse'], ['Hold free mouse', '', 'HoldFreeMouse'],
      ['Torch light', '', 'TorchToggleLight'], ['Drop torch', '', 'TorchDrop'],
      ['Throw torch', '', 'TorchThrow'], ['Family', '', 'LegacyFamily']
    ]],
    ['menu', 'Menus', [
      ['Character', '', 'CharacterSheet'], ['Inventory', '', 'Inventory'],
      ['Status', '', 'Status'], ['Logbook', '', 'LogBook'], ['Notebook', '', 'NoteBook'],
      ['Map', '', 'AutoMap'], ['Travel map', '', 'TravelMap'], ['Travel view', '', 'TravelView'],
      ['Quick save', '', 'QuickSave'], ['Quick load', '', 'QuickLoad'],
      ['Screenshot', '', 'PrintScreen'], ['Menu', '', 'key:Escape'],
      ['HUD layout', 'move HUD pieces', 'key:AltLeft+KeyU'],
      ['Command', 'open Cmd', 'tab:cmd'], ['Console', 'game console', 'key:Backquote']
    ]],
    ['bar', 'Hotbar', [
      ['Quick use 1', '', 'QuickUse1'], ['Quick use 2', '', 'QuickUse2'],
      ['Quick spell', '', 'QuickSpell'], ['Off hand', '', 'QuickOffHand'],
      ['Slot 5', '', 'Hotbar5'], ['Slot 6', '', 'Hotbar6'], ['Slot 7', '', 'Hotbar7'],
      ['Slot 8', '', 'Hotbar8'], ['Slot 9', '', 'Hotbar9'], ['Slot 10', '', 'Hotbar10'],
      ['Quick dial', '', 'QuickDial'],
      ['Next bar', 'hotbar page', 'HotbarNext'], ['Prev bar', 'hotbar page', 'HotbarPrev'], ['Switch bar', 'active hotbar', 'HotbarFlip']
    ]],
    ['cam', 'Camera', [
      ['Look up', '', 'LookUp'], ['Look down', '', 'LookDown'], ['Center view', '', 'CenterView'],
      ['1st / 3rd person', '', 'TogglePerspective'], ['Auto view', '', 'AutoPerspective'],
      ['Shoulder swap', '', 'ShoulderSwitch']
    ]],
    ['ride', 'Horse & boat', [
      ['Transport', '', 'Transport'], ['Mount', '', 'HorseMount'], ['Summon', '', 'HorseSummon'],
      ['Saddle', '', 'SaddlePanel'], ['Ship hold', '', 'ShipHold'],
      ['Disembark', '', 'BoatDisembark'], ['Boat light', '', 'BoatToggleLight'],
      ['Sail', '', 'BoatToggleSail'], ['Sail up', '', 'ActChoice'], ['Sail down', '', 'BoatSailDown'],
      ['Trim left', '', 'BoatTrimLeft'], ['Trim right', '', 'BoatTrimRight'],
      ['Trim modifier', '', 'BoatTrimModifier'], ['Time faster', '', 'BoatTimeScaleUp'],
      ['Time slower', '', 'BoatTimeScaleDown'], ['Time normal', '', 'BoatTimeScaleReset']
    ]],
    ['undead', 'Minions', [
      ['Follow', '', 'UndeadFollow'], ['Guard', '', 'UndeadGuard'], ['Dismiss', '', 'UndeadDismiss'],
      ['Nexus', '', 'UndeadNexus'], ['Recall', '', 'UndeadRecall'], ['Attack', '', 'UndeadAttack'],
      ['Feign death', '', 'UndeadFeignDeath']
    ]],
    ['abil', 'Abilities', null],
    ['saves', 'Saves', null],
    ['cmd', 'Cmd', null],
    ['coop', 'Co-op', null],
    ['layout', 'Layout', null],
    ['heat', 'Heat', null]
  ];

  // The game's default key for each action (KeyboardEvent.code or MouseN).
  var DEFAULTS = {
    MoveForwards: 'KeyW', MoveBackwards: 'KeyS', MoveLeft: 'KeyA', MoveRight: 'KeyD',
    TurnLeft: 'ArrowLeft', TurnRight: 'ArrowRight', FloatUp: 'PageUp', FloatDown: 'PageDown',
    Jump: 'Space', Crouch: 'ControlLeft', Run: 'ShiftLeft', Rest: 'KeyR', Transport: 'KeyT',
    CastSpell: 'Backspace', RecastSpell: 'KeyQ', AbortSpell: 'Backquote', UseMagicItem: 'KeyU',
    ReadyWeapon: 'KeyZ', SwingWeapon: 'Mouse1', SwitchHand: 'KeyH', Status: 'Numpad5',
    CharacterSheet: 'KeyC', Inventory: 'KeyI', ActivateCenterObject: 'Mouse0',
    ActivateCursor: 'Enter', LookUp: 'Insert', LookDown: 'Delete', CenterView: 'Home',
    LogBook: 'KeyL', NoteBook: 'KeyN', AutoMap: 'KeyM', TravelMap: 'KeyV', PrintScreen: 'F11',
    QuickSave: 'F5', QuickLoad: 'F9', HoldFreeMouse: 'KeyF', QuickLootAll: 'KeyP',
    QuickLootOpen: 'KeyJ', FreeMouse: 'KeyY', TogglePerspective: 'Mouse4', QuickUse1: 'Digit1',
    QuickUse2: 'Digit2', QuickSpell: 'Digit3', QuickOffHand: 'Digit4', Interact: 'KeyE',
    HotbarFlip: 'CapsLock', HotbarPrev: 'Minus', HotbarNext: 'Equal', CameraOrbit: 'AltRight',
    QuickDial: 'Tab', Hotbar5: 'Digit5', Hotbar6: 'Digit6', Hotbar7: 'Digit7', Hotbar8: 'Digit8',
    Hotbar9: 'Digit9', Hotbar10: 'Digit0', TorchToggleLight: 'KeyO', TorchDrop: 'KeyG',
    TorchThrow: 'KeyX', ShoulderSwitch: 'KeyB', AutoPerspective: 'NumpadAdd', FollowPaths: 'KeyK',
    HorseMount: 'Period', HorseSummon: 'Comma', SaddlePanel: 'F2', ShipHold: 'F4',
    BoatDisembark: 'Quote', BoatToggleLight: 'Semicolon', BoatToggleSail: 'End',
    BoatTrimRight: 'BracketRight', BoatTrimLeft: 'BracketLeft', BoatTrimModifier: 'Backslash',
    BoatTimeScaleUp: 'NumpadMultiply', BoatTimeScaleDown: 'NumpadSubtract',
    BoatTimeScaleReset: 'NumpadEnter', ActChoice: 'ArrowUp', BoatSailDown: 'ArrowDown',
    LegacyFamily: 'NumpadDivide', ModeWheel: 'AltLeft', WeaponTechnique: 'Mouse3',
    BlockParry: 'Mouse2', AutoRun: 'F3', TravelView: 'Slash', UndeadNexus: 'Numpad6',
    UndeadRecall: 'Numpad7', UndeadAttack: 'Numpad8', UndeadFeignDeath: 'Numpad9',
    UndeadFollow: 'Numpad1', UndeadGuard: 'Numpad2', UndeadDismiss: 'Numpad3',
    TacticalPause: 'F1', InspectTarget: 'F6',
    WalkMode: 'F13', QuickSwap: 'F14', Slide: 'F15', GrapplingHook: 'F16',
    Ability1: 'F17', Ability2: 'F18', Ability3: 'F19', Ability4: 'F20',
    Ability5: 'F21', Ability6: 'F22', Ability7: 'F23', Ability8: 'F24', Guard: 'F25'
  };

  // Walk mode and Swap weapon have no key in the game by default, and Slide
  // only shares Crouch's key, so a button could not press them. Give each a
  // spare key (F13-F15, not on a phone keyboard) in the game's saved
  // bindings before the game reads them. The game fills in all its other
  // default keys itself. A key the player set in Controls is kept.
  (function extraBinds() {
    var want = [['WalkMode', 'F13'], ['QuickSwap', 'F14'], ['Slide', 'F15'], ['GrapplingHook', 'F16'],
      ['Ability1', 'F17'], ['Ability2', 'F18'], ['Ability3', 'F19'], ['Ability4', 'F20'],
      ['Ability5', 'F21'], ['Ability6', 'F22'], ['Ability7', 'F23'], ['Ability8', 'F24'], ['Guard', 'F25']];
    try {
      var raw = localStorage.getItem('dagger.keybinds');
      var kb = raw ? JSON.parse(raw) : null;
      if (!kb || typeof kb !== 'object') kb = { version: 5, actionKeyBinds: {}, secondaryActionKeyBinds: {} };
      var pri = kb.actionKeyBinds = kb.actionKeyBinds || {};
      var removed = kb.removedPrimaryActions || [];
      var changed = false;
      want.forEach(function (w) {
        var action = w[0], key = w[1];
        if (removed.indexOf(action) >= 0) return;
        for (var k in pri) if (pri[k] === action && !/^Joystick/.test(k)) return;
        if (pri[key]) return;   // the player put something else on that key
        pri[key] = action;
        changed = true;
      });
      if (changed) localStorage.setItem('dagger.keybinds', JSON.stringify(kb));
    } catch (e) { }
  })();

  // Saved bindings may use the game's older (Unity-style) key names.
  var UNITY = {
    Return: 'Enter', KeypadEnter: 'NumpadEnter', Numlock: 'NumLock', Print: 'PrintScreen',
    Menu: 'ContextMenu', UpArrow: 'ArrowUp', DownArrow: 'ArrowDown', LeftArrow: 'ArrowLeft',
    RightArrow: 'ArrowRight', LeftShift: 'ShiftLeft', RightShift: 'ShiftRight',
    LeftControl: 'ControlLeft', RightControl: 'ControlRight', LeftAlt: 'AltLeft',
    RightAlt: 'AltRight', LeftCommand: 'MetaLeft', RightCommand: 'MetaRight',
    BackQuote: 'Backquote', Equals: 'Equal', LeftBracket: 'BracketLeft',
    RightBracket: 'BracketRight', KeypadDivide: 'NumpadDivide', KeypadMultiply: 'NumpadMultiply',
    KeypadMinus: 'NumpadSubtract', KeypadPlus: 'NumpadAdd', KeypadPeriod: 'NumpadDecimal'
  };
  function toCode(name) {
    if (!name) return null;
    if (UNITY[name]) return UNITY[name];
    if (/^[A-Z]$/.test(name)) return 'Key' + name;
    var m = /^Alpha(\d)$/.exec(name); if (m) return 'Digit' + m[1];
    m = /^Keypad(\d)$/.exec(name); if (m) return 'Numpad' + m[1];
    return name; // already a web code (KeyW, F5, Mouse0...)
  }

  // Current key for an action: the player's binding first, then the default.
  function keyFor(action) {
    try {
      var kb = JSON.parse(localStorage.getItem('dagger.keybinds') || 'null');
      if (kb) {
        var lists = [kb.actionKeyBinds, kb.secondaryActionKeyBinds];
        for (var i = 0; i < lists.length; i++) {
          var map = lists[i] || {};
          for (var k in map) {
            if (map[k] === action && !/^Joystick/.test(k)) return toCode(k);
          }
        }
        if ((kb.removedPrimaryActions || []).indexOf(action) >= 0) return null;
      }
    } catch (e) { }
    return DEFAULTS[action] || null;
  }

  // Short text for a key, shown on the button.
  var NICE = {
    Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl',
    ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Backspace: 'Bksp', Backquote: '`',
    Enter: 'Enter', NumpadEnter: 'Num Ent', Escape: 'Esc', Tab: 'Tab', Insert: 'Ins',
    Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
    Period: '.', Comma: ',', Quote: "'", Semicolon: ';', Slash: '/', Backslash: '\\',
    BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', NumpadAdd: 'Num +',
    NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /',
    NumpadDecimal: 'Num .', CapsLock: 'Caps', Mouse0: 'L click', Mouse1: 'R click',
    Mouse2: 'Mid click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5'
  };
  function nice(code) {
    if (!code) return 'unbound';
    if (code.indexOf('+') > 0) return code.split('+').map(nice).join('+');
    if (NICE[code]) return NICE[code];
    var m = /^Key([A-Z])$/.exec(code) || /^Digit(\d)$/.exec(code);
    if (m) return m[1];
    m = /^Numpad(\d)$/.exec(code); if (m) return 'Num ' + m[1];
    return code;
  }

  // KeyboardEvent.key / keyCode for a code (the game reads .code; these are
  // filled in so other listeners behave too).
  var KEYINFO = {
    Space: [' ', 32], Enter: ['Enter', 13], NumpadEnter: ['Enter', 13], Escape: ['Escape', 27],
    Tab: ['Tab', 9], Backspace: ['Backspace', 8], ShiftLeft: ['Shift', 16],
    ShiftRight: ['Shift', 16], ControlLeft: ['Control', 17], ControlRight: ['Control', 17],
    AltLeft: ['Alt', 18], AltRight: ['Alt', 18], CapsLock: ['CapsLock', 20],
    PageUp: ['PageUp', 33], PageDown: ['PageDown', 34], End: ['End', 35], Home: ['Home', 36],
    ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39],
    ArrowDown: ['ArrowDown', 40], Insert: ['Insert', 45], Delete: ['Delete', 46],
    Semicolon: [';', 186], Equal: ['=', 187], Comma: [',', 188], Minus: ['-', 189],
    Period: ['.', 190], Slash: ['/', 191], Backquote: ['`', 192], BracketLeft: ['[', 219],
    Backslash: ['\\', 220], BracketRight: [']', 221], Quote: ["'", 222],
    NumpadMultiply: ['*', 106], NumpadAdd: ['+', 107], NumpadSubtract: ['-', 109],
    NumpadDecimal: ['.', 110], NumpadDivide: ['/', 111]
  };
  function keyInfo(code) {
    if (KEYINFO[code]) return KEYINFO[code];
    var m = /^Key([A-Z])$/.exec(code); if (m) return [m[1].toLowerCase(), m[1].charCodeAt(0)];
    m = /^Digit(\d)$/.exec(code); if (m) return [m[1], 48 + +m[1]];
    m = /^Numpad(\d)$/.exec(code); if (m) return [m[1], 96 + +m[1]];
    m = /^F(\d{1,2})$/.exec(code); if (m) return [code, 111 + +m[1]];
    return [code, 0];
  }

  var held = {}; // code -> true while a button holds it down
  function keyEvent(type, code) {
    var info = keyInfo(code);
    var target = document.activeElement || document.body || document;
    target.dispatchEvent(new KeyboardEvent(type, {
      key: info[0], code: code, keyCode: info[1], which: info[1],
      shiftKey: /^Shift/.test(code) ? type === 'keydown' : !!(held.ShiftLeft || held.ShiftRight),
      ctrlKey: /^Control/.test(code) ? type === 'keydown' : !!(held.ControlLeft || held.ControlRight),
      altKey: /^Alt/.test(code) ? type === 'keydown' : !!(held.AltLeft || held.AltRight),
      bubbles: true, cancelable: true
    }));
  }
  // Mouse buttons in the game's naming: Mouse0 left, Mouse1 right,
  // Mouse2 middle, Mouse3/4 side buttons. Web button numbers differ.
  var WEB_BUTTON = { Mouse0: 0, Mouse1: 2, Mouse2: 1, Mouse3: 3, Mouse4: 4 };
  function mouseEvent(type, code) {
    var canvas = document.getElementById('c') || document.body;
    var r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('mouse' + type, {
      bubbles: true, cancelable: true, button: WEB_BUTTON[code],
      buttons: type === 'down' ? (1 << WEB_BUTTON[code]) : 0,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2
    }));
  }
  function down(code) {
    if (code && code.indexOf('+') > 0) { code.split('+').forEach(down); return; }
    if (!code || held[code]) return;
    held[code] = Date.now();
    if (WEB_BUTTON[code] !== undefined) mouseEvent('down', code); else keyEvent('keydown', code);
  }
  // The game checks keys once per frame, so a key stays down at least 120 ms.
  function up(code) {
    if (code && code.indexOf('+') > 0) { code.split('+').reverse().forEach(up); return; }
    if (!code || !held[code]) return;
    var wait = Math.max(0, 120 - (Date.now() - held[code]));
    setTimeout(function () {
      delete held[code];
      if (WEB_BUTTON[code] !== undefined) mouseEvent('up', code); else keyEvent('keyup', code);
    }, wait);
  }

  var CSS = [
    '#dff-fn,#dff-panel{position:fixed;z-index:2147483000;font:600 13px/1.15 system-ui,sans-serif;',
    'color:#e9e4d9;-webkit-user-select:none;user-select:none}',
    '#dff-fn{left:50%;top:22px;transform:translate(-50%,-50%);',
    'min-width:52px;height:48px;padding:0 8px;border-radius:14px;border:1px solid rgba(255,255,255,.22);',
    'background:rgba(14,16,19,.55);box-shadow:0 2px 8px rgba(0,0,0,.35);',
    '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);',
    'opacity:var(--dff-op,.8);color:#eee;font:600 13px/1 system-ui,sans-serif;touch-action:none}',
    '#dff-fn[aria-expanded=true]{opacity:1;background:rgba(120,120,120,.6)}',
    '#dff-panel{top:calc(env(safe-area-inset-top,0px) + 42px);left:50%;transform:translateX(-50%);',
    'width:min(640px,calc(100vw - 32px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));',
    'max-height:calc(100vh - 56px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));',
    'display:none;flex-direction:column;border-radius:12px;background:#0e1013f0;',
    'border:1px solid #c08a3e55;overflow:hidden}',
    '#dff-panel.open{display:flex}',
    '#dff-tabs{display:flex;gap:4px;padding:6px;overflow-x:auto;flex:none;touch-action:pan-x;',
    'border-bottom:1px solid #2b323b;scrollbar-width:none}',
    '#dff-tabs::-webkit-scrollbar{display:none}',
    '#dff-tabs button{flex:none;height:30px;padding:0 12px;border-radius:15px;border:1px solid #2b323b;',
    'background:#171b21;color:#9a9486;font:inherit}',
    '#dff-tabs button.on{color:#0e1013;background:#c08a3e;border-color:#c08a3e}',
    '#dff-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;',
    'padding:8px;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain}',
    '#dff-grid button{min-height:48px;border-radius:8px;border:1px solid #2b323b;background:#171b21;',
    'color:inherit;font:inherit;display:flex;flex-direction:column;align-items:center;',
    'justify-content:center;gap:3px;padding:4px;touch-action:none;text-align:center}',
    '#dff-grid button small{font-weight:400;font-size:10px;color:#9a9486}',
    '#dff-grid button.hit{background:#c08a3e;color:#0e1013}',
    '#dff-grid button.hit small{color:#0e1013}',
    '#dff-grid button:disabled{opacity:.4}',
    '#dff-grid button.on{border-color:#c08a3e;color:#c08a3e}',
    '#dff-grid .note{grid-column:1/-1;font-weight:400;font-size:11px;color:#9a9486;padding:2px}',
    '#dff-grid .cmdrow{grid-column:1/-1;display:flex;gap:6px}',
    '#dff-grid .cmdrow input{flex:1;min-width:0;height:44px;border-radius:8px;border:1px solid #2b323b;',
    'background:#0e1013;color:#e9e4d9;font:14px/1.2 ui-monospace,monospace;padding:0 10px;',
    '-webkit-user-select:text;user-select:text;touch-action:auto}',
    '#dff-grid .cmdrow button{flex:none;min-height:44px;padding:0 16px}',
    '#dff-grid .cmdout{grid-column:1/-1;max-height:30vh;overflow:auto;margin:0;padding:8px;',
    'border-radius:8px;background:#0e1013;border:1px solid #2b323b;color:#cfc8b8;',
    'font:12px/1.35 ui-monospace,monospace;white-space:pre-wrap;-webkit-user-select:text;',
    'user-select:text;touch-action:pan-y}',
    '#dff-fight{display:none}',
    '#dff-fight.show{display:block}',
    '#dff-fight button{position:fixed;z-index:2147482900;width:64px;height:64px;border-radius:50%;',
    'border:2px solid #c08a3e99;background:#0e1013b3;color:#e9e4d9;opacity:var(--dff-op,.8);',
    'font:600 11px/1.1 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;',
    'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}',
    '#dff-fight button b{font-size:20px;line-height:1}',
    '#dff-fight button.hit{background:#c08a3e;color:#0e1013;opacity:1}',
    '#dff-fight button.atk{width:76px;height:76px;border-color:#b91309cc}',
    '.dff-editing #dff-fn,.dff-editing #dff-fight button{outline:2px dashed #c08a3e;outline-offset:3px;opacity:1}',
    '#dff-editbar{position:fixed;z-index:2147483001;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);',
    'transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;',
    'background:#0e1013f0;border:1px solid #c08a3e88;color:#e9e4d9;font:600 13px/1.2 system-ui,sans-serif;',
    '-webkit-user-select:none;user-select:none;white-space:nowrap}',
    '.dff-editing #dff-editbar{display:flex}',
    '#dff-editbar span{font-weight:400;color:#cfc8b8;padding:0 4px}',
    '#dff-editbar button{height:36px;padding:0 14px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:inherit;font:inherit}',
    '#dff-editbar button.main{background:#c08a3e;border-color:#c08a3e;color:#0e1013}',
    '#dff-grid .slider{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:4px 2px}',
    '#dff-grid .slider label{flex:none;width:68px;font-weight:600}',
    '#dff-grid .slider input{flex:1;accent-color:#c08a3e;touch-action:none;height:32px}',
    '#dff-grid .slider output{flex:none;width:44px;text-align:right;color:#9a9486;font-weight:400}',
    '#dff-custom button{position:fixed;z-index:2147482900;min-width:64px;height:48px;padding:0 10px;',
    'border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.55);color:#eee;',
    'box-shadow:0 2px 8px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);',
    'opacity:var(--dff-op,.8);font:600 13px/1.1 system-ui,sans-serif;touch-action:none;',
    '-webkit-user-select:none;user-select:none;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;gap:2px}',
    '#dff-custom button small{display:none}',
    '#dff-custom button.hit{background:rgba(120,120,120,.6)}',
    '#dff-custom button.hit small{color:#0e1013}',
    '#dff-custom button.latched{background:rgba(192,138,62,.75);border-color:#c08a3e;color:#0e1013;opacity:1}',
    '#dff-custom button.latched small{color:#0e1013}',
    '#dff-custom button.dff-walk{border-color:#7fa7c9;color:#cfe3f5}',
    '#dff-panel.open~#dff-custom{display:none}',
    'html.dff-zoomui #enhanced-menu,html.dff-zoomui #enhanced-pause{zoom:var(--dff-menu-z,1)}',
    '#touch-ui .dftouch-btn.dff-modebtn{left:calc(env(safe-area-inset-left,0px) + 16px)!important;right:auto!important;top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 16px)!important;font-size:12px!important;white-space:nowrap;overflow:hidden}',
    'html.dff-zoomui #enhanced-menu .px-home.px-title>.px-stage:not(.px-acctstage){padding-top:calc(var(--intro-doors-top,62dvh) / var(--dff-menu-z,1) + 6px)}',
    'html.dff-menu:not(.dff-editing) #dff-fn,',
    'html.dff-menu:not(.dff-editing) #dff-custom,',
    'html.dff-menu:not(.dff-editing) #dff-fight{display:none !important}',
    'html:not(.dff-ingame):not(.dff-editing) #dff-fn,',
    'html:not(.dff-ingame):not(.dff-editing) #dff-custom,',
    'html:not(.dff-ingame):not(.dff-editing) #dff-panel{display:none !important}',
    '.dff-editing #dff-custom button{outline:2px dashed #c08a3e;outline-offset:3px}',
    '.dff-editing .dff-sel{outline:3px solid #e9e4d9 !important}',
    '#dff-editbar .sel{display:none;align-items:center;gap:8px;border-left:1px solid #2b323b;padding-left:8px}',
    '#dff-editbar .sel.on{display:flex}',
    '#dff-editbar .sel b{max-width:110px;overflow:hidden;text-overflow:ellipsis}',
    '#dff-editbar input{width:110px;accent-color:#c08a3e;touch-action:none}',
    '#dff-editbar button.del{border-color:#8c3a32;color:#e9a49a}',
    '#dff-savebar{position:fixed;z-index:2147483002;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);',
    'transform:translateX(-50%);display:none;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;',
    'max-width:calc(100vw - 24px);padding:8px 10px;border-radius:12px;background:#0e1013f0;',
    'border:1px solid #c08a3e88;color:#e9e4d9;font:600 13px/1.25 system-ui,sans-serif;',
    '-webkit-user-select:none;user-select:none}',
    '#dff-savebar.show{display:flex}',
    '#dff-savebar span{font-weight:400;color:#cfc8b8;padding:0 4px;max-width:420px}',
    '#dff-savebar button{height:40px;padding:0 14px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:inherit;font:inherit}',
    '#dff-savebar button.main{background:#c08a3e;border-color:#c08a3e;color:#0e1013}',
    /* Shop on a phone: the game stacks its two lists under 1100px wide, which
       leaves a landscape phone one line of each. Side by side, full screen. */
    '@media (max-height:600px){',
    '#enhanced-trade .trade-shell .px-win{width:calc(100vw - 8px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)) !important;',
    'height:calc(100dvh - 8px) !important;max-width:none !important;max-height:none !important}',
    '#enhanced-trade .trade-shell .sb-top{padding:4px 10px !important;grid-template-columns:auto minmax(0,1fr) auto !important;',
    'grid-template-areas:none !important;gap:8px}',
    '#enhanced-trade .trade-shell .sb-top>*{grid-area:auto !important}',
    '#enhanced-trade .trade-shell .sb-who h2{font-size:15px !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#enhanced-trade .trade-shell .sb-top .act{min-height:40px !important;padding:2px 12px !important;font-size:12px !important}',
    '#enhanced-trade .trade-shell .px-body{padding:6px 8px 0 !important}',
    '#enhanced-trade .trade-shell .packlists{grid-template-columns:minmax(0,1fr) minmax(0,1fr) !important;',
    'grid-auto-rows:minmax(0,1fr) !important;overflow:hidden !important;gap:8px !important}',
    '#enhanced-trade .trade-shell .packcol{overflow-y:auto !important;padding:0 2px 8px !important;overscroll-behavior:contain}',
    '#enhanced-trade .trade-shell .remotehead{padding:4px 6px !important;margin:0 0 4px !important}',
    '#enhanced-trade .trade-shell .remotewho{display:flex;align-items:baseline;gap:8px}',
    '#enhanced-trade .trade-shell .remotewho h3{font-size:13px !important;margin:0 !important}',
    '#enhanced-trade .trade-shell .remotewho .meta{margin:0 !important;font-size:12px}',
    '#enhanced-trade .trade-shell .packtabs{display:flex !important;flex-wrap:nowrap !important;overflow-x:auto;gap:4px !important;',
    'margin-bottom:4px;scrollbar-width:none}',
    '#enhanced-trade .trade-shell .packtab{min-height:38px !important;font-size:11px !important;padding:4px 10px !important;flex:none !important}',
    '#enhanced-trade .trade-shell .itemrow{min-height:52px !important}',
    '#enhanced-trade .trade-shell .itemprice{font-size:14px !important}',
    '#enhanced-trade .trade-shell .trade-detail{min-height:0 !important;padding:6px 8px !important;margin-top:6px !important;',
    'max-height:38vh;overflow:auto;align-items:center;gap:10px}',
    '#enhanced-trade .trade-shell .trade-detail-empty{padding:4px 8px !important}',
    '#enhanced-trade .trade-shell .trade-detail-empty .meta{font-size:12px !important}',
    '#enhanced-trade .trade-shell .trade-detail .act{min-height:44px;flex:none}',
    '#enhanced-trade .trade-shell .trade-qtyin,#enhanced-trade .trade-shell .trade-qtyall{min-height:40px !important}',
    '#enhanced-trade .trade-shell .trade-footer{padding:6px 10px !important;gap:8px !important}',
    '#enhanced-trade .trade-shell .trade-footer .act{min-height:46px !important;padding:4px 16px !important}',
    '#enhanced-trade .trade-shell .trade-fig b{font-size:15px !important}',
    '#enhanced-trade .trade-shell .trade-steal{margin-right:0 !important}',
    '}',
    '#enhanced-trade .dff-move{white-space:nowrap}',
    '#df-debug-console .dff-conkeys{display:flex;gap:6px;padding:6px 10px;flex:none;',
    'background:rgba(14,20,32,.95);border-top:1px solid rgba(100,150,210,.25)}',
    '#df-debug-console .dff-conkeys button{flex:1;min-height:40px;border-radius:8px;border:1px solid rgba(100,150,210,.35);',
    'background:rgba(30,40,60,.9);color:#dfe8f5;font:600 13px/1 system-ui,sans-serif;touch-action:manipulation}',
    '#df-debug-console .dff-conkeys button:active{background:rgba(72,187,120,.35)}',
    '#df-debug-console .dff-conkeys button.close{flex:0 0 auto;padding:0 14px;border-color:#8c3a32;color:#f0b3aa}',
    '#dff-hud{position:fixed;z-index:2147482800;left:calc(env(safe-area-inset-left,0px) + 8px);',
    'top:calc(env(safe-area-inset-top,0px) + 6px);display:none;padding:3px 8px;border-radius:6px;',
    'background:#0e1013a0;color:#e9e4d9;font:600 11px/1.3 ui-monospace,monospace;pointer-events:none}',
    '#dff-grid .pickhead{grid-column:1/-1;font-weight:600;font-size:12px;color:#c08a3e;padding:6px 2px 0}'
  ].join('');

  // Keep taps on our panel away from the game's own touch controls.
  function shield(el) {
    ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'touchstart', 'touchend',
     'touchmove', 'mousedown', 'mouseup', 'click', 'contextmenu', 'wheel'].forEach(function (t) {
      el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  // ---- On-screen button layout (Fn panel > Layout) -----------------------
  // Positions are the button's center as a fraction of the screen, so they
  // survive rotation and different phones. Saved in localStorage.
  var LAYOUT_KEY = 'dff.android.layout';
  var LAYOUT_DEFAULT = {
    opacity: 0.8, size: 1,
    pos: { fn: [0.072, 0.22], tech: [0.93, 0.14], atk: [0.92, 0.34], block: [0.93, 0.55] },
    op: {},      // per-button opacity: key -> 0.1..1 (missing = use the global one)
    custom: []   // buttons the player added: {id, label, target, pos: [x, y]}
  };
  function okPos(p) { return p && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); }
  // Update 71: the game's menus (main menu, settings, About, pause menu) drawn smaller to fit a phone. Auto: the
  // screen's height over 520 px (a 390 px tall landscape phone gets 75%), or the size set in Tool > Layout.
  var MENU_SIZE_KEY = 'dff.android.menuSize';
  function menuSizeSaved() {
    var v = parseFloat(localStorage.getItem(MENU_SIZE_KEY) || '');
    return v >= 0.5 && v <= 1.2 ? v : null;
  }
  function menuSizeAuto() { return Math.max(0.6, Math.min(1, (window.innerHeight || 390) / 520)); }
  function applyMenuSize() {
    var z = menuSizeSaved() || menuSizeAuto();
    document.documentElement.style.setProperty('--dff-menu-z', String(Math.round(z * 100) / 100));
    document.documentElement.classList.add('dff-zoomui');
  }
  try { applyMenuSize(); window.addEventListener('resize', applyMenuSize); } catch (e) { }
  var NO_SPEED_BUTTONS = ['cycle:speed', 'Run', 'WalkMode', 'followers'];   // update 77: followers undone too
  function loadLayout() {
    var l = JSON.parse(JSON.stringify(LAYOUT_DEFAULT));
    try {
      var saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null');
      if (saved) {
        if (saved.opacity >= 0.2 && saved.opacity <= 1) l.opacity = saved.opacity;
        if (saved.size >= 0.6 && saved.size <= 1.6) l.size = saved.size;
        for (var k in l.pos) {
          var p = saved.pos && saved.pos[k];
          if (okPos(p)) l.pos[k] = [p[0], p[1]];
        }
        if (saved.op && typeof saved.op === 'object') {
          for (var o in saved.op) {
            if (saved.op[o] >= 0.1 && saved.op[o] <= 1) l.op[o] = saved.op[o];
          }
        }
        if (Array.isArray(saved.custom)) {
          saved.custom.forEach(function (c) {
            // Update 69: no Walk, Run, Sprint or Walk / Run / Sprint button any more (the stick runs, and sprints past 80%)
            if (c && typeof c.target === 'string' && NO_SPEED_BUTTONS.indexOf(c.target) >= 0) return;
            if (c && typeof c.id === 'string' && typeof c.target === 'string' && okPos(c.pos)) {
              l.custom.push({ id: c.id, label: String(c.label || c.target).slice(0, 24),
                target: c.target, pos: [c.pos[0], c.pos[1]], toggle: !!c.toggle });
            }
          });
        }
      }
    } catch (e) { }
    return l;
  }
  var layout = loadLayout();
  try { if (/"target":"(cycle:speed|Run|WalkMode)"/.test(localStorage.getItem(LAYOUT_KEY) || '')) localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) { }
  function saveLayout() {
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) { }
  }
  function customOf(key) {
    for (var i = 0; i < layout.custom.length; i++) {
      if ('c_' + layout.custom[i].id === key) return layout.custom[i];
    }
    return null;
  }
  function posOf(key) {
    var c = customOf(key);
    return c ? c.pos : layout.pos[key];
  }
  function setPos(key, p) {
    var c = customOf(key);
    if (c) c.pos = p; else layout.pos[key] = p;
  }
  var movable = {}; // key -> element
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function place(key) {
    var el = movable[key];
    var p = posOf(key);
    if (!el || !p) return;
    el.style.left = (clamp(p[0], 0.02, 0.98) * 100) + 'vw';
    el.style.top = (clamp(p[1], 0.03, 0.97) * 100) + 'vh';
    el.style.transform = 'translate(-50%,-50%) scale(' + layout.size + ')';
    el.style.opacity = layout.op[key] != null ? String(layout.op[key]) : '';
  }
  function applyLayout() {
    document.documentElement.style.setProperty('--dff-op', String(layout.opacity));
    for (var k in movable) place(k);
  }

  var editing = false;
  // Drag a button while the layout editor is on (Fn > Layout > Move buttons).
  var onSelect = null; // set by build(): called with a key when a button is tapped in edit mode
  function makeMovable(key, el) {
    movable[key] = el;
    var drag = null;
    el.addEventListener('pointerdown', function (e) {
      if (!editing) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    });
    el.addEventListener('pointermove', function (e) {
      if (!editing || !drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.moved = true;
      setPos(key, [clamp(e.clientX / window.innerWidth, 0.02, 0.98),
                   clamp(e.clientY / window.innerHeight, 0.03, 0.97)]);
      place(key);
    });
    function end() {
      if (!drag) return;
      var tapped = !drag.moved;
      drag = null;
      saveLayout();
      if (onSelect) onSelect(key, tapped);
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }


  // ---- 4. Save backup to a phone folder --------------------------------
  // The game keeps saves in localStorage (dagger.save.N, dagger.saveinfo.N,
  // dagger.saveshot.N, dagger.quicksave). The app (MainActivity.DffBridge)
  // writes them as one JSON file into a folder picked with Android's folder
  // picker; the file it replaces is kept once per run as ...-previous.json.
  var BRIDGE = window.DffAndroid || null;
  var canBackup = !!(BRIDGE && typeof BRIDGE.writeSaves === 'function');
  var SAVE_RE = /^dagger\.(save|saveinfo|saveshot)\.|^dagger\.quicksave$/;
  var AUTO_KEY = 'dff.android.autobackup', LAST_KEY = 'dff.android.backupLast';
  var ASK_KEY = 'dff.android.backupAsk';
  var backupTimer = null, backupNote = '';
  var savesListeners = [];
  function savesChanged() { savesListeners.forEach(function (f) { try { f(); } catch (e) { } }); }

  function keepKey(k) {
    if (!k || /^dagger\.(account|online)/.test(k)) return false;   // sign-in secrets stay out
    if (k === LAST_KEY || k === ASK_KEY) return false;
    return /^dagger\.|^dff\./.test(k);
  }
  function countSaves(keys) {
    var n = 0;
    keys.forEach(function (k) { if (/^dagger\.saveinfo\.|^dagger\.quicksave$/.test(k)) n++; });
    return n;
  }
  function localKeys() {
    var out = [];
    try { for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) { }
    return out;
  }
  function localSaveCount() { return countSaves(localKeys()); }
  function saveFolder() {
    if (!canBackup) return '';
    try { return String(BRIDGE.saveFolder() || ''); } catch (e) { return ''; }
  }
  function autoBackup() { return recall(AUTO_KEY) !== '0'; }

  function backupNow() {
    if (!canBackup) return 'Needs the new app build.';
    if (!saveFolder()) return 'Choose a folder first.';
    var keys = {}, names = localKeys().filter(keepKey);
    var n = countSaves(names);
    if (!n) return 'No saves to back up yet.';
    names.forEach(function (k) { try { keys[k] = localStorage.getItem(k); } catch (e) { } });
    var json = JSON.stringify({ app: 'Daggerfall Ultimate', kind: 'saves', version: 1,
      time: new Date().toISOString(), saves: n, keys: keys });
    var r = '';
    try { r = String(BRIDGE.writeSaves(json)); } catch (e) { r = 'error: ' + e; }
    if (r === 'ok') {
      remember(LAST_KEY, String(Date.now()));
      backupNote = 'Backed up ' + n + (n === 1 ? ' save' : ' saves') + ' at ' + new Date().toLocaleTimeString() + '.';
    } else {
      backupNote = 'Backup failed (' + r + '). Choose the folder again.';
    }
    savesChanged();
    return backupNote;
  }
  function scheduleBackup() {
    if (!canBackup || !autoBackup()) return;
    clearTimeout(backupTimer);
    backupTimer = setTimeout(function () { backupTimer = null; if (saveFolder()) backupNow(); }, 3000);
  }
  function flushBackup() {
    if (backupTimer) { clearTimeout(backupTimer); backupTimer = null; if (saveFolder()) backupNow(); }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushBackup(); });

  // Watch the game write or delete saves.
  var rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  if (canBackup) {
    Storage.prototype.setItem = function (k, v) {
      rawSet.call(this, k, v);
      try { if (this === localStorage && SAVE_RE.test(String(k))) scheduleBackup(); } catch (e) { }
    };
    Storage.prototype.removeItem = function (k) {
      rawRemove.call(this, k);
      try { if (this === localStorage && SAVE_RE.test(String(k))) scheduleBackup(); } catch (e) { }
    };
  }

  function readBackup() {
    if (!canBackup) return null;
    var t = '';
    try { t = String(BRIDGE.readSaves() || ''); } catch (e) { return null; }
    if (!t) return null;
    try {
      var o = JSON.parse(t);
      if (o && o.keys && typeof o.keys === 'object') { o.count = countSaves(Object.keys(o.keys)); return o; }
    } catch (e) { }
    return null;
  }
  // Copies every save from the backup in (same slots are replaced, others
  // kept), then reloads so the game reads them.
  function restoreBackup(o) {
    var failed = 0;
    Object.keys(o.keys).forEach(function (k) {
      if (!keepKey(k) || typeof o.keys[k] !== 'string') return;
      try { rawSet.call(localStorage, k, o.keys[k]); } catch (e) { failed++; }
    });
    if (failed) return 'Restored, but ' + failed + ' entries did not fit in the game storage.';
    setTimeout(function () { location.reload(); }, 300);
    return 'Restored ' + o.count + (o.count === 1 ? ' save' : ' saves') + '. Reloading...';
  }
  function backupAge(o) {
    var t = o && Date.parse(o.time);
    return t ? new Date(t).toLocaleString() : 'unknown time';
  }

  // Called by MainActivity after the folder picker closes.
  var pickedHandlers = [];
  globalThis.__dffSaveFolderPicked = function (label) {
    var h = pickedHandlers.slice(); pickedHandlers.length = 0;
    h.forEach(function (f) { try { f(String(label || '')); } catch (e) { } });
    savesChanged();
  };
  function pickFolder(then) {
    if (!canBackup) return;
    if (then) pickedHandlers.push(then);
    try { BRIDGE.pickSaveFolder(); } catch (e) { }
  }
  // After a folder is picked: back up if there are saves, else offer what is there.
  function afterPick(label, say) {
    if (!label) { say('No folder chosen.'); return; }
    remember(ASK_KEY, 'done');
    if (localSaveCount()) { say('Folder: ' + label + '. ' + backupNow()); return; }
    var o = readBackup();
    if (o && o.count) offerRestore(o, label);
    else say('Folder: ' + label + '. Saves will be copied there every time the game saves.');
  }
  var offerRestore = function () { };


  // ---- 5. Shop helper ---------------------------------------------------
  // The game's own shop window (#enhanced-trade) moves an item on a
  // double-click, or when the footer's main button is pressed while an item
  // is picked - and then that button still reads "Buy" or "Sell". After a
  // tap, a clear "Move to <other list>" button is added next to the item.
  function tradeHelper() {
    var host = null, obs = null;
    function title(t) { t = String(t || '').toLowerCase(); return t.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
    function touchUp() {
      if (!host) return;
      var empty = host.querySelector('.trade-detail-empty .meta');
      if (empty && !empty.dataset.dff) {
        empty.dataset.dff = '1';
        empty.textContent = 'Tap an item to see it, then Move. Double-tap moves it at once.';
      }
      var detail = host.querySelector('.trade-detail:not(.trade-detail-empty)');
      if (!detail || detail.querySelector('.dff-move')) return;
      var picked = host.querySelector('.itemrow.picked');
      var main = host.querySelector('.trade-footer .act.primary');
      if (!picked || !main) return;
      var cols = host.querySelectorAll('.packcol');
      var mine = picked.closest('.packcol');
      var other = null;
      for (var i = 0; i < cols.length; i++) if (cols[i] !== mine) other = cols[i];
      var head = other && other.querySelector('.remotewho h3');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'act primary dff-move';
      b.textContent = head ? 'Move to ' + title(head.textContent) : 'Move';
      b.disabled = main.disabled;
      b.addEventListener('click', function (e) { e.stopPropagation(); if (!main.disabled) main.click(); });
      var close = detail.querySelector(':scope > .act');
      detail.insertBefore(b, close || null);
    }
    function attach(el) {
      host = el;
      if (obs) obs.disconnect();
      obs = new MutationObserver(touchUp);
      obs.observe(el, { childList: true, subtree: true });
      touchUp();
    }
    new MutationObserver(function () {
      var el = document.getElementById('enhanced-trade');
      if (el && el !== host) attach(el);
      else if (!el && host) { if (obs) obs.disconnect(); obs = null; host = null; }
    }).observe(document.body, { childList: true });
  }


  // ---- 6. Game console helper (update 39) ---------------------------------
  // When the game's console (#df-debug-console, opened with the ` key) opens:
  // bring up the phone keyboard and add a row of keys a phone keyboard does
  // not have (history up / down, clear, run, close). Closing it hides the
  // keyboard again.
  function consoleHelper() {
    var wasOpen = false;
    function box() { return document.getElementById('df-debug-console'); }
    function field() { return document.getElementById('df-debug-input'); }
    function isOpen() {
      var c = box();
      if (!c || getComputedStyle(c).display === 'none') return false;
      return c.getBoundingClientRect().height > 0;   // (fixed elements have no offsetParent)
    }
    function kb(show) {
      try { if (window.DffAndroid && DffAndroid[show ? 'showKeyboard' : 'hideKeyboard']) DffAndroid[show ? 'showKeyboard' : 'hideKeyboard'](); } catch (e) { }
    }
    function press(code, key, keyCode) {
      var t = field() || document.body;
      var o = { key: key, code: code, keyCode: keyCode, which: keyCode, bubbles: true, cancelable: true };
      t.dispatchEvent(new KeyboardEvent('keydown', o));
      t.dispatchEvent(new KeyboardEvent('keyup', o));
    }
    function addBar(c) {
      if (c.querySelector('.dff-conkeys')) return;
      var bar = document.createElement('div');
      bar.className = 'dff-conkeys';
      [['\u2191 Prev', function () { press('ArrowUp', 'ArrowUp', 38); }],
       ['\u2193 Next', function () { press('ArrowDown', 'ArrowDown', 40); }],
       ['Clear', function () { var f = field(); if (f) { f.value = ''; f.focus(); } }],
       ['Run \u21b5', function () { press('Enter', 'Enter', 13); }],
       ['\u2715 Close', function () { press('Escape', 'Escape', 27); }]
      ].forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = k[0];
        if (/Close/.test(k[0])) b.className = 'close';
        // keep the text field focused so the keyboard stays up
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); k[1](); });
        bar.appendChild(b);
      });
      c.appendChild(bar);
    }
    setInterval(function () {
      var open = isOpen();
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) {
        addBar(box());
        var f = field();
        if (f) { try { f.focus(); } catch (e) { } }
        kb(true);
      } else {
        kb(false);
      }
    }, 200);
  }

  function remember(key, val) { try { localStorage.setItem(key, val); } catch (e) { } }
  function recall(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  function build() {
    if (document.getElementById('dff-fn')) return;
    try { tradeHelper(); } catch (e) { }
    try { consoleHelper(); } catch (e) { }
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var fn = document.createElement('button');
    fn.id = 'dff-fn';
    fn.type = 'button';
    fn.textContent = 'Tool';
    fn.setAttribute('aria-expanded', 'false');

    var panel = document.createElement('div');
    panel.id = 'dff-panel';
    var tabs = document.createElement('div');
    tabs.id = 'dff-tabs';
    var grid = document.createElement('div');
    grid.id = 'dff-grid';
    panel.appendChild(tabs);
    panel.appendChild(grid);

    function toggle(open) {
      if (open === undefined) open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      fn.setAttribute('aria-expanded', String(open));
      if (open) {
        var last = recall('dff.android.tab');
        show(last && !HIDDEN_TABS[last] ? last : 'act');
      }
    }

    // Opens the Tool panel on one tab (the Command button uses it for Cmd).
    function openTab(id) {
      if (panel.classList.contains('open') && recall('dff.android.tab') === id) { toggle(false); return; }
      remember('dff.android.tab', id);
      toggle(true);
      if (id === 'cmd') {
        var inp = grid.querySelector('.cmdrow input');
        if (inp) setTimeout(function () { try { inp.focus(); } catch (e) { } }, 50);
      }
    }

    function actionButton(item) {
      var label = item[0], target = item[2];
      if (target === 'dodge') {
        var db = document.createElement('button');
        db.type = 'button';
        db.innerHTML = label + '<small>' + (item[1] || '') + '</small>';
        db.addEventListener('click', function () { toggle(false); setTimeout(doDodge, 50); });
        return db;
      }
      if (target === 'cycle:speed') {
        var cb = document.createElement('button');
        cb.type = 'button';
        var paintCb = function () { cb.innerHTML = label + '<small>now: ' + SPEED_NAMES[speed] + '</small>'; };
        paintCb(); speedViews.push(paintCb);
        cb.addEventListener('click', cycleSpeed);
        return cb;
      }
      if (target.indexOf('tab:') === 0) {
        var tb = document.createElement('button');
        tb.type = 'button';
        tb.innerHTML = label + '<small>' + (item[1] || '') + '</small>';
        tb.addEventListener('click', function () { openTab(target.slice(4)); });
        return tb;
      }
      var code = target.indexOf('key:') === 0 ? target.slice(4) : keyFor(target);
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = label + '<small>' + (item[1] || nice(code)) + '</small>';
      if (!code) { b.disabled = true; return b; }
      b.addEventListener('pointerdown', function (e) {
        try { b.setPointerCapture(e.pointerId); } catch (err) { }
        b.classList.add('hit');
        down(code);
      });
      function release() {
        if (!b.classList.contains('hit')) return;
        b.classList.remove('hit');
        up(code);
        // Close after save / load / screenshot so the panel does not cover the screen.
        if (code === 'F5' || code === 'F9' || code === 'F11') toggle(false);
      }
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      return b;
    }

    var statusTimer = null;
    var hudOn = recall('dff.android.hud') === '1';
    function heatButtons() {
      var stat = document.createElement('div');
      stat.className = 'note';
      function refresh() {
        stat.textContent = 'Now: ' + statusText() +
          (charging ? '. Charging while playing adds a lot of heat.' : '');
      }
      refresh();
      clearInterval(statusTimer);
      statusTimer = setInterval(function () {
        if (!stat.isConnected) { clearInterval(statusTimer); return; }
        readTemp();
        refresh();
      }, 1000);
      grid.appendChild(stat);

      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Graphics preset. Switching restarts the game, so save first (F5).';
      grid.appendChild(note);
      PRESET_ORDER.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = currentPreset() === name ? 'on' : '';
        b.innerHTML = PRESETS[name].label + '<small>' + PRESETS[name].note + '</small>';
        b.addEventListener('click', function () {
          if (currentPreset() === name) return;
          if (!window.confirm('Switch to ' + PRESETS[name].label +
              ' graphics? The game restarts, so save first (F5).')) return;
          remember(PENDING, name);
          location.reload();
        });
        grid.appendChild(b);
      });

      function toggleButton(label, onText, offText, isOn, flip) {
        var b = document.createElement('button');
        b.type = 'button';
        function paint() {
          b.className = isOn() ? 'on' : '';
          b.innerHTML = label + '<small>' + (isOn() ? onText : offText) + '</small>';
        }
        paint();
        b.addEventListener('click', function () { flip(); paint(); refresh(); });
        grid.appendChild(b);
      }
      toggleButton('Auto cool-down', 'on: 20 fps above ' + HOT_C + ' C', 'off',
        function () { return autoCool; },
        function () { autoCool = !autoCool; remember('dff.android.autocool', autoCool ? '1' : '0'); });
      toggleButton('Show fps & temp', 'on screen', 'hidden',
        function () { return hudOn; },
        function () { setHud(!hudOn); });
      toggleButton('Echo (reverb)', 'on: restart to apply', 'off: less heat',
        function () { return reverbOn; },
        function () { reverbOn = !reverbOn; remember('dff.android.reverb', reverbOn ? '1' : '0'); });
      // Update 97: the Perf report - the last 2 minutes, 5 s a line, to screenshot or copy and send.
      var pr = document.createElement('button');
      pr.type = 'button';
      pr.innerHTML = 'Perf report<small>last 2 minutes</small>';
      var box = document.createElement('textarea');
      box.readOnly = true;
      box.style.cssText = 'display:none;grid-column:1/-1;width:100%;height:46vh;font:11px monospace;background:#111;color:#cfc;border:1px solid #555;white-space:pre;overflow:auto';
      pr.addEventListener('click', function () {
        box.value = perfReport();
        box.style.display = 'block';
        box.focus(); box.select();
        try { navigator.clipboard && navigator.clipboard.writeText(box.value); } catch (e) { }
      });
      grid.appendChild(pr);
      grid.appendChild(box);
    }

    function coopButtons() {
      var current = '';
      try { current = localStorage.getItem(SERVER_KEY) || ''; } catch (e) { }
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = current
        ? 'Co-op is on: ' + current.replace('ws://', '') +
          '. Changing this restarts the game, so save first (F5).'
        : 'Single player. To play together, one phone runs the co-op server ' +
          '(coop-host.sh in Termux), then everyone picks Host or Join here.';
      grid.appendChild(note);

      function choose(url, what) {
        if (!window.confirm(what + '? The game restarts, so save first (F5).')) return;
        try {
          if (url) localStorage.setItem(SERVER_KEY, url);
          else localStorage.removeItem(SERVER_KEY);
        } catch (e) { }
        location.reload();
      }
      function button(label, sub, on, act) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = on ? 'on' : '';
        b.innerHTML = label + '<small>' + sub + '</small>';
        b.addEventListener('click', act);
        grid.appendChild(b);
      }
      var local = 'ws://127.0.0.1:' + PORT;
      button('Host', 'server on this phone', current === local, function () {
        choose(local, 'Play on the server running on this phone');
      });
      button('Join friend', current && current !== local ? current.replace('ws://', '') :
          'enter their address', !!current && current !== local, function () {
        var ip = window.prompt('Host phone address (shown by coop-host.sh), e.g. 192.168.43.1',
          current && current !== local ? current.replace('ws://', '').replace(':' + PORT, '') : '');
        if (!ip) return;
        ip = ip.trim().replace(/^wss?:\/\//, '').replace(/\/.*$/, '');
        if (!/^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(ip)) { window.alert('That does not look like an address.'); return; }
        if (ip.indexOf(':') < 0) ip += ':' + PORT;
        choose('ws://' + ip, 'Join the server at ' + ip);
      });
      button('Single player', 'no server', !current, function () {
        if (!current) return;
        choose('', 'Go back to single player');
      });
    }

    var cmdLog = [];
    // Update 53: Bunnyfall weapon abilities for the weapon in hand (the bunnyfall kit sets __dffAbilities).
    function abilButtons() {
      var head = document.createElement('div');
      head.className = 'pickhead';
      var help = document.createElement('div');
      help.className = 'note';
      var get = window.__dffAbilities;
      var v = null;
      try { v = typeof get === 'function' ? get() : null; } catch (e) { v = null; }
      if (!v) {
        head.textContent = 'Abilities';
        help.textContent = 'Weapon abilities come with the bunnyfall kit (update 50 and later). Rebuild after installing it.';
        grid.appendChild(head); grid.appendChild(help);
        return;
      }
      head.textContent = (v.weapon || 'Weapon') + (v.afterimages ? '  -  afterimages: ' + v.afterimages : '');
      grid.appendChild(head);
      if (v.on === false) {
        help.textContent = 'Bunnyfall weapon abilities are off (game Settings > Controls).';
        grid.appendChild(help);
        return;
      }
      if (!v.list.length) {
        help.textContent = 'This weapon has no abilities.';
        grid.appendChild(help);
        return;
      }
      v.list.forEach(function (a) {
        var b = document.createElement('button');
        b.type = 'button';
        var state = !a.learned ? 'needs ' + a.skills + ' ' + a.rank : a.wait > 0 ? 'ready in ' + a.wait + 's' : 'ready';
        b.innerHTML = 'A' + a.slot + ' ' + a.name + '<small>' + state + ' | ' + a.cooldown + 's | ' + a.fatigue + ' fatigue' + (a.beats > 1 ? ' | ' + a.beats + ' hits' : '') + '</small>';
        if (!a.learned) b.style.opacity = '0.5';
        b.addEventListener('click', function () { help.textContent = a.name + ': ' + (a.description || ''); });
        grid.appendChild(b);
      });
      help.textContent = 'Tap an ability to read it. Use it with A' + v.list.map(function (a) { return a.slot; }).join(' / A') + ' (or the Ability keys).';
      grid.appendChild(help);
      // Update 55: the race's own ability (R) and trait.
      if (v.racial) {
        var rh = document.createElement('div');
        rh.className = 'pickhead';
        rh.textContent = 'Racial' + (v.racial.stance > 0 ? '  -  stance ' + v.racial.stance + 's' : '');
        grid.appendChild(rh);
        var rb = document.createElement('button');
        rb.type = 'button';
        var rstate = !v.racial.fits ? (v.racial.equipment === 'ranged' ? 'needs a bow' : 'needs a melee weapon or bare hands')
          : v.racial.wait > 0 ? 'ready in ' + v.racial.wait + 's' : 'ready';
        rb.innerHTML = 'R ' + v.racial.name + '<small>' + rstate + ' | ' + v.racial.cooldown + 's | fatigue ' + v.racial.fatigue + '</small>';
        if (!v.racial.fits) rb.style.opacity = '0.5';
        var rnote = document.createElement('div');
        rnote.className = 'note';
        rnote.textContent = v.racial.trait ? 'Trait: ' + v.racial.trait : '';
        rb.addEventListener('click', function () { rnote.textContent = v.racial.name + ': ' + (v.racial.description || ''); });
        grid.appendChild(rb);
        grid.appendChild(rnote);
      }
      // Update 56: the utility abilities - tap one to use it now; U then uses the last one tapped.
      var ulist = null;
      try { ulist = typeof window.__dffUtilities === 'function' ? window.__dffUtilities() : null; } catch (e) { ulist = null; }
      if (ulist && ulist.length) {
        var uh = document.createElement('div');
        uh.className = 'pickhead';
        uh.textContent = 'Utility (any weapon skill at the rank)';
        grid.appendChild(uh);
        var unote = document.createElement('div');
        unote.className = 'note';
        unote.textContent = 'Tap to use it now. The U button then uses the one marked U.';
        ulist.forEach(function (u) {
          var b = document.createElement('button');
          b.type = 'button';
          var st = !u.learned ? 'needs a weapon skill ' + u.rank : u.wait > 0 ? 'ready in ' + u.wait + 's' : 'ready';
          b.innerHTML = (u.picked ? 'U: ' : '') + u.name + '<small>' + st + ' | ' + u.cooldown + 's' + (u.anchor === false ? ' | no anchor' : '') + '</small>';
          if (!u.learned) b.style.opacity = '0.5';
          if (u.picked) b.style.borderColor = '#e0b050';
          b.addEventListener('click', function () {
            var used = false;
            try { if (u.learned && typeof window.__dffPickUtility === 'function') window.__dffPickUtility(u.id); } catch (e) { /* the pick */ }
            try { used = typeof window.__dffUseUtility === 'function' && window.__dffUseUtility(u.id); } catch (e) { used = false; }
            show('abil');
            var n = grid.querySelector('.note.util');
            if (n) n.textContent = u.name + ': ' + (u.description || '') + (used ? ' (used)' : '');
          });
          grid.appendChild(b);
        });
        unote.className = 'note util';
        grid.appendChild(unote);
      }
      // Update 54: the weapon's combinations. C1 uses the rank 75 one marked "C1 uses", C2 the rank 100 one.
      if (v.combos && v.combos.length) {
        var ch = document.createElement('div');
        ch.className = 'pickhead';
        ch.textContent = 'Combinations' + (v.mark ? '  -  mark: ' + v.mark.left + 's' : '');
        grid.appendChild(ch);
        var chelp = document.createElement('div');
        chelp.className = 'note';
        chelp.textContent = 'A combination needs two weapon skills at its rank. Tap one to read it and make C' +
          '1 (rank 75) or C2 (rank 100) use it.';
        v.combos.forEach(function (c) {
          var b = document.createElement('button');
          b.type = 'button';
          var cs = c.slot === 5 ? 'C1' : 'C2';
          var state = !c.learned ? 'needs ' + c.skills + ' ' + c.rank : c.wait > 0 ? 'ready in ' + c.wait + 's' : 'ready';
          b.innerHTML = (c.active ? cs + ' uses: ' : cs + ' ') + c.name + '<small>' + c.skills + ' | ' + state + ' | ' + c.cooldown + 's' +
            (c.link === 'mark' ? ' | bow: marks' : c.link === 'follow' ? ' | after the bow mark' : '') + '</small>';
          if (!c.learned) b.style.opacity = '0.5';
          if (c.active) b.style.borderColor = '#e0b050';
          b.addEventListener('click', function () {
            var ok = false;
            try { ok = typeof window.__dffComboPick === 'function' && window.__dffComboPick(c.combo); } catch (e) { ok = false; }
            show('abil');
            var n = grid.querySelector('.note.combo');
            if (n) n.textContent = c.name + ': ' + (c.description || '') + (ok ? ' (' + cs + ' now uses it.)' : '');
          });
          grid.appendChild(b);
        });
        chelp.className = 'note combo';
        grid.appendChild(chelp);
      }
      var again = document.createElement('button');
      again.type = 'button';
      again.innerHTML = 'Refresh<small>after switching weapon</small>';
      again.addEventListener('click', function () { show('abil'); });
      grid.appendChild(again);
    }

    function savesButtons() {
      var note = document.createElement('div');
      note.className = 'note';
      grid.appendChild(note);
      if (!canBackup) {
        note.textContent = 'Saving to a phone folder needs the new app build (update 32). Rebuild the APK.';
        return;
      }
      var folderBtn = document.createElement('button');
      folderBtn.type = 'button';
      var autoBtn = document.createElement('button');
      autoBtn.type = 'button';
      var nowBtn = document.createElement('button');
      nowBtn.type = 'button';
      nowBtn.innerHTML = 'Back up now<small>write the file</small>';
      var restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      var armed = null;
      var help = document.createElement('div');
      help.className = 'note';
      help.textContent = 'Saves go into dreaded-quest-saves.json in that folder (the one before it is kept as ' +
        'dreaded-quest-saves-previous.json). After a reinstall, choose the same folder to get them back. ' +
        'Sign-in data is never written.';

      function paint() {
        if (!grid.contains(note)) return;
        var f = saveFolder(), last = recall(LAST_KEY), n = localSaveCount();
        note.textContent = (f ? 'Folder: ' + f : 'No folder chosen yet.') + ' Saves in the game: ' + n + '. ' +
          (backupNote || (last ? 'Last backup: ' + new Date(+last).toLocaleString() + '.' : ''));
        folderBtn.innerHTML = (f ? 'Change folder' : 'Choose folder') + '<small>' + (f ? f.replace(/^.*\//, '') : 'on your phone') + '</small>';
        autoBtn.className = autoBackup() ? 'on' : '';
        autoBtn.innerHTML = 'Auto backup<small>' + (autoBackup() ? 'on: after each save' : 'off') + '</small>';
        nowBtn.disabled = !f;
        restoreBtn.disabled = !f;
        restoreBtn.innerHTML = armed ? 'Tap again<small>restore ' + armed.count + ' saves</small>'
          : 'Restore<small>from the folder</small>';
        restoreBtn.className = armed ? 'on' : '';
      }
      folderBtn.addEventListener('click', function () {
        pickFolder(function (label) { afterPick(label, function (t) { backupNote = t; }); });
      });
      autoBtn.addEventListener('click', function () {
        remember(AUTO_KEY, autoBackup() ? '0' : '1'); paint();
      });
      nowBtn.addEventListener('click', function () { backupNote = backupNow(); paint(); });
      restoreBtn.addEventListener('click', function () {
        if (armed) { backupNote = restoreBackup(armed); armed = null; paint(); return; }
        var o = readBackup();
        if (!o || !o.count) { backupNote = 'No backup in that folder yet.'; paint(); return; }
        armed = o;
        backupNote = 'Backup from ' + backupAge(o) + ' has ' + o.count + ' saves. Saves in the same slots are replaced.';
        paint();
        setTimeout(function () { if (armed === o) { armed = null; paint(); } }, 6000);
      });
      [folderBtn, autoBtn, nowBtn, restoreBtn].forEach(function (b) { grid.appendChild(b); });
      grid.appendChild(help);
      // Update 61: the mods folder.
      var mods = globalThis.__dffAndroidMods;
      if (mods) {
        var mh = document.createElement('div');
        mh.className = 'pickhead';
        mh.textContent = 'Mods';
        var modsBtn = document.createElement('button');
        modsBtn.type = 'button';
        var modsNote = document.createElement('div');
        modsNote.className = 'note';
        var paintMods = function (text) {
          var f = mods.folder(), n = f ? mods.list().length : 0;
          modsBtn.innerHTML = (f ? 'Change mods folder' : 'Choose mods folder') + '<small>' + (f ? f.replace(/^.*\//, '') + ': ' + n + ' mod' + (n === 1 ? '' : 's') : 'on your phone') + '</small>';
          modsNote.textContent = text || ('Put each mod in its own folder (with its manifest.json) inside the folder you choose, e.g. ' +
            'Download/DaggerfallUltimate-mods/duelists-flow/. Then in the main menu open Mods and press Rescan; turn mods on or off there.');
        };
        modsBtn.addEventListener('click', function () { mods.openFolder(function (label, n, text) { paintMods(text); }); });
        grid.appendChild(mh); grid.appendChild(modsBtn); grid.appendChild(modsNote);
        paintMods('');
      }
      savesListeners.push(paint);
      paint();
    }

    // Title-screen offer: get saves back after a reinstall, or start backing up.
    var bar = document.createElement('div');
    bar.id = 'dff-savebar';
    document.body.appendChild(bar);
    function showBar(text, buttons) {
      bar.innerHTML = '';
      var sp = document.createElement('span');
      sp.textContent = text;
      bar.appendChild(sp);
      (buttons || [['OK', null, true]]).forEach(function (b) {
        var el = document.createElement('button');
        el.type = 'button';
        el.textContent = b[0];
        if (b[2]) el.className = 'main';
        el.addEventListener('click', function () { bar.classList.remove('show'); if (b[1]) b[1](); });
        bar.appendChild(el);
      });
      bar.classList.add('show');
    }
    function say(text) { showBar(text, [['OK', null, true]]); setTimeout(function () { bar.classList.remove('show'); }, 6000); }
    offerRestore = function (o, label) {
      showBar('Found ' + o.count + (o.count === 1 ? ' save' : ' saves') + ' in ' + label + ' (backup from ' + backupAge(o) + '). Restore them?',
        [['Restore', function () { showBar(restoreBackup(o), []); }, true], ['Not now', null]]);
    };
    function askLater() { remember(ASK_KEY, 'never'); }
    function checkBar() {
      if (!canBackup || document.documentElement.classList.contains('dff-ingame')) return;
      var f = saveFolder(), n = localSaveCount(), ask = recall(ASK_KEY);
      if (f && !n) {
        var o = readBackup();
        if (o && o.count) offerRestore(o, f);
        return;
      }
      if (f || ask === 'never' || ask === 'done') return;
      var choose = function () { pickFolder(function (label) { afterPick(label, say); }); };
      if (n) {
        showBar('Keep your saves safe: copy them to a folder on your phone, so uninstalling the app does not lose them.',
          [['Choose folder', choose, true], ['Later', null], ['Never', askLater]]);
      } else {
        showBar('Reinstalled? Get your saves back from your backup folder.',
          [['Choose folder', choose, true], ['Later', null], ['Never', askLater]]);
      }
    }
    setTimeout(checkBar, 2500);

    function cmdButtons() {
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Game console. Type a command (try "help"), or tap a quick one. ' +
        'The ` key (Tool > Actions > Cancel spell) opens the full console.';
      grid.appendChild(note);

      var regenBtn = document.createElement('button');
      regenBtn.type = 'button';
      function paintRegen() {
        regenBtn.className = regenMode === 'off' ? '' : 'on';
        regenBtn.innerHTML = 'Magicka regen<small>' + REGEN_NAMES[regenMode] +
          (regenMode === 'off' ? '' : ' (' + (REGEN_RATES[regenMode] * 100) + '%/s)') + '</small>';
      }
      paintRegen();
      regenBtn.addEventListener('click', function () {
        var order = ['off', 'slow', 'normal', 'fast'];
        regenMode = order[(order.indexOf(regenMode) + 1) % order.length];
        remember('dff.android.regen', regenMode);
        paintRegen();
      });
      grid.appendChild(regenBtn);

      var row = document.createElement('div');
      row.className = 'cmdrow';
      var input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'command, e.g. heal';
      input.autocapitalize = 'off';
      input.autocomplete = 'off';
      input.spellcheck = false;
      var go = document.createElement('button');
      go.type = 'button';
      go.textContent = 'Run';
      row.appendChild(input);
      row.appendChild(go);
      grid.appendChild(row);

      var out = document.createElement('pre');
      out.className = 'cmdout';
      out.textContent = cmdLog.length ? cmdLog.join('\n') : '(output shows here)';
      grid.appendChild(out);

      function print(text) {
        cmdLog.push(text);
        if (cmdLog.length > 60) cmdLog.splice(0, cmdLog.length - 60);
        out.textContent = cmdLog.join('\n');
        out.scrollTop = out.scrollHeight;
      }
      function run(cmd) {
        cmd = String(cmd || '').trim();
        if (!cmd) return;
        print('> ' + cmd);
        if (typeof globalThis.__console !== 'function') {
          print('The console is not ready yet. Load or start a game first.');
          return;
        }
        try {
          var r = globalThis.__console(cmd);
          if (r && typeof r.then === 'function') {
            r.then(function (v) { print(String(v == null ? 'ok' : v)); },
                   function (e) { print('Error: ' + (e && e.message || e)); });
          } else {
            print(String(r == null ? 'ok' : r));
          }
        } catch (e) { print('Error: ' + (e && e.message || e)); }
      }
      go.addEventListener('click', function () { run(input.value); input.value = ''; });
      input.addEventListener('keydown', function (e) {
        e.stopPropagation(); // typing here must not move the character
        if (e.key === 'Enter') { run(input.value); input.value = ''; }
      });
      input.addEventListener('keyup', function (e) { e.stopPropagation(); });

      [['help', 'help'], ['Heal', 'heal'], ['Kill hostiles', 'killall'],
       ['Noclip / fly', 'noclip'], ['+1000 gold', 'addgold 1000'],
       ['Clear weather', 'set_weather 0'], ['+1 hour', 'time add 1'],
       ['Reveal map', 'map_revealall'], ['Monster list', 'spawnlist']
      ].forEach(function (q) {
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = q[0] + '<small>' + q[1] + '</small>';
        b.addEventListener('click', function () { run(q[1]); });
        grid.appendChild(b);
      });
    }

    function layoutButtons() {
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Add your own on-screen buttons for any key, move every button, and ' +
        'change how see-through and big they are. In Move mode, tap a button to give it ' +
        'its own opacity or delete it. Saved automatically.' +
        (layout.custom.length ? ' You have ' + layout.custom.length + ' added button' +
          (layout.custom.length > 1 ? 's' : '') + '.' : '');
      grid.appendChild(note);

      var moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'on';
      moveBtn.innerHTML = 'Move buttons<small>drag them on screen</small>';
      moveBtn.addEventListener('click', function () { setEditing(true); });
      grid.appendChild(moveBtn);

      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.innerHTML = 'Add button<small>any key or action</small>';
      addBtn.addEventListener('click', pickAction);
      grid.appendChild(addBtn);

      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.innerHTML = 'Reset layout<small>default places</small>';
      resetBtn.addEventListener('click', function () {
        if (!window.confirm('Put all buttons back in their default places and sizes? ' +
            'Buttons you added are kept.')) return;
        var keep = layout.custom;
        layout = JSON.parse(JSON.stringify(LAYOUT_DEFAULT));
        layout.custom = keep;
        saveLayout();
        applyLayout();
        show('layout');
      });
      grid.appendChild(resetBtn);

      function slider(label, min, max, step, value, fmt, onChange) {
        var row = document.createElement('div');
        row.className = 'slider';
        var l = document.createElement('label');
        l.textContent = label;
        var input = document.createElement('input');
        input.type = 'range';
        input.min = min; input.max = max; input.step = step; input.value = value;
        var out = document.createElement('output');
        out.textContent = fmt(value);
        input.addEventListener('input', function () {
          var v = parseFloat(input.value);
          out.textContent = fmt(v);
          onChange(v);
        });
        input.addEventListener('change', saveLayout);
        row.appendChild(l); row.appendChild(input); row.appendChild(out);
        grid.appendChild(row);
      }

      function pct(v) { return Math.round(v * 100) + '%'; }
      slider('Opacity', 0.2, 1, 0.05, layout.opacity, pct, function (v) {
        layout.opacity = v; applyLayout();
      });
      slider('Size', 0.6, 1.6, 0.05, layout.size, pct, function (v) {
        layout.size = v; applyLayout();
      });
      slider('Menu size', 0.5, 1.2, 0.05, menuSizeSaved() || menuSizeAuto(), pct, function (v) {
        try { localStorage.setItem(MENU_SIZE_KEY, String(v)); } catch (e) { }
        applyMenuSize();
      });
      var autoBtn = document.createElement('button');
      autoBtn.type = 'button';
      autoBtn.innerHTML = 'Menu size: auto<small>fit the screen</small>';
      autoBtn.addEventListener('click', function () {
        try { localStorage.removeItem(MENU_SIZE_KEY); } catch (e) { }
        applyMenuSize(); show('layout');
      });
      grid.appendChild(autoBtn);
    }

    // Picker for a new on-screen button: every action from the tabs above.
    function pickAction() {
      grid.innerHTML = '';
      grid.scrollTop = 0;
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Pick what the new button presses. It appears in the middle of the ' +
        'screen; drag it where you want it.';
      grid.appendChild(note);
      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.innerHTML = 'Cancel<small>back to Layout</small>';
      cancel.addEventListener('click', function () { show('layout'); });
      grid.appendChild(cancel);
      TABS.forEach(function (tab) {
        if (!tab[2]) return;
        var head = document.createElement('div');
        head.className = 'pickhead';
        head.textContent = tab[1];
        grid.appendChild(head);
        tab[2].forEach(function (item) {
          var target = item[2];
          var code = target.indexOf('key:') === 0 ? target.slice(4) : keyFor(target);
          var b = document.createElement('button');
          b.type = 'button';
          b.innerHTML = item[0] + '<small>' + (item[1] || nice(code)) + '</small>';
          b.addEventListener('click', function () {
            var c = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
              label: item[0], target: target, pos: [0.5, 0.5] };
            layout.custom.push(c);
            saveLayout();
            addCustom(c);
            applyLayout();
            setEditing(true);
            select('c_' + c.id);
          });
          grid.appendChild(b);
        });
      });
    }

    function show(id) {
      remember('dff.android.tab', id);
      Array.prototype.forEach.call(tabs.children, function (t) {
        t.classList.toggle('on', t.dataset.id === id);
      });
      grid.innerHTML = '';
      grid.scrollTop = 0;
      TABS.forEach(function (tab) {
        if (tab[0] !== id) return;
        if (tab[0] === 'coop') { coopButtons(); return; }
        if (tab[0] === 'cmd') { cmdButtons(); return; }
        if (tab[0] === 'abil') { abilButtons(); return; }
        if (tab[0] === 'saves') { savesButtons(); return; }
        if (tab[0] === 'layout') { layoutButtons(); return; }
        if (!tab[2]) { heatButtons(); return; }
        tab[2].forEach(function (item) { grid.appendChild(actionButton(item)); });
      });
    }

    // Tabs left out of the panel (the game's own touch controls and the
    // combat buttons cover them). Their actions stay in Layout > Add button.
    var HIDDEN_TABS = { keys: 1, move: 1, fight: 1, bar: 1 };
    TABS.forEach(function (tab) {
      if (HIDDEN_TABS[tab[0]]) return;
      var t = document.createElement('button');
      t.type = 'button';
      t.textContent = tab[1];
      t.dataset.id = tab[0];
      t.addEventListener('click', function () { show(tab[0]); });
      tabs.appendChild(t);
    });

    shield(fn);
    shield(panel);
    fn.addEventListener('pointerup', function () { if (!editing) toggle(); });
    makeMovable('fn', fn);
    document.body.appendChild(fn);
    document.body.appendChild(panel);

    // Technique / Attack / Block, shown only while the weapon is drawn.
    // Visibility follows the game's own weapon check (see weaponOut below).
    var fight = document.createElement('div');
    fight.id = 'dff-fight';
    [['Tech', '*', 'WeaponTechnique', '', 'tech'], ['Attack', 'X', 'SwingWeapon', 'atk', 'atk'],
     ['Block', '#', 'BlockParry', '', 'block']].forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = f[3];
      b.innerHTML = '<b>' + f[1] + '</b>' + f[0];
      var code = null;
      makeMovable(f[4], b);
      var lookAt = null; // update 60: the X Attack button turns the camera with the finger holding it
      b.addEventListener('pointerdown', function (e) {
        if (editing) return;
        try { b.setPointerCapture(e.pointerId); } catch (err) { }
        code = keyFor(f[2]);
        if (!code) return;
        b.classList.add('hit');
        if (f[4] === 'atk') lookAt = { id: e.pointerId, x: e.clientX, y: e.clientY };
        down(code);
      });
      if (f[4] === 'atk') {
        b.addEventListener('pointermove', function (e) {
          if (editing || !lookAt || e.pointerId !== lookAt.id) return;
          var dx = e.clientX - lookAt.x, dy = e.clientY - lookAt.y;
          lookAt.x = e.clientX; lookAt.y = e.clientY;
          if (!dx && !dy) return;
          try { if (typeof globalThis.__dffTouchLook === 'function') globalThis.__dffTouchLook(dx, dy); } catch (err) { }
        });
      }
      function release() {
        lookAt = null;
        if (!b.classList.contains('hit')) return;
        b.classList.remove('hit');
        up(code);
      }
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      fight.appendChild(b);
    });


    shield(fight);
    document.body.appendChild(fight);

    // Buttons the player added (Fn > Layout > Add button).
    var custom = document.createElement('div');
    custom.id = 'dff-custom';
    shield(custom);
    document.body.appendChild(custom);
    var latchers = []; // let go of tapped-on (toggle) buttons, e.g. when leaving a scene

    // Walk / Run / Sprint in one button (update 36). The game's walk mode is
    // a toggle that starts off on every app start (deepWaterRuntime: a
    // WalkMode key press flips it, a Run key press turns it off), so it can be
    // tracked here. Run = walk mode off; Sprint = Run key held; Walk = walk
    // mode on.
    var SPEEDS = ['run', 'sprint', 'walk'];
    var SPEED_NAMES = { walk: 'Walk', run: 'Run', sprint: 'Sprint' };
    var speed = 'run', speedViews = [];
    function paintSpeed() { speedViews.forEach(function (f) { try { f(); } catch (e) { } }); }
    function tapKey(code) { if (!code) return false; down(code); up(code); return true; }
    function setSpeed(next) {
      var walkKey = keyFor('WalkMode'), runKey = keyFor('Run') || 'ShiftLeft';
      if (speed === 'sprint') up(runKey);           // leaving sprint: let go of Run
      if (speed === 'walk' && next !== 'walk') {    // leaving walk: walk mode off
        if (next === 'sprint') { /* holding Run turns walk mode off by itself */ }
        else if (!tapKey(walkKey)) return;
      }
      if (next === 'walk' && speed !== 'walk') {
        if (!walkKey) return;
        // let a released Run key land first, then switch walk mode on
        setTimeout(function () { tapKey(walkKey); }, speed === 'sprint' ? 160 : 0);
      }
      if (next === 'sprint') down(runKey);
      speed = next;
      paintSpeed();
    }
    // Dodge button (update 42): asks the game's motor (bunnyfall kit, globalThis.__dffDodge) for a dodge the way the
    // movement keys / stick point now - sideways first, then back, then forward - or backwards when standing still.
    var moveDown = {};
    function trackMove(e, on) {
      var map = { MoveForwards: 'forwards', MoveBackwards: 'backwards', MoveLeft: 'left', MoveRight: 'right' };
      for (var a in map) if (e.code && e.code === keyFor(a)) moveDown[map[a]] = on;
    }
    addEventListener('keydown', function (e) { trackMove(e, true); }, true);
    addEventListener('keyup', function (e) { trackMove(e, false); }, true);
    addEventListener('blur', function () { moveDown = {}; });
    function dodgeDir() {
      if (moveDown.left && !moveDown.right) return 'left';
      if (moveDown.right && !moveDown.left) return 'right';
      if (moveDown.backwards) return 'backwards';
      if (moveDown.forwards) return 'forwards';
      return 'backwards';
    }
    function doDodge() {
      if (typeof globalThis.__dffDodge !== 'function') return false;
      try { globalThis.__dffDodge(dodgeDir()); return true; } catch (e) { return false; }
    }
    function cycleSpeed() { setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]); }
    latchers.push(function () { if (speed === 'sprint') { up(keyFor('Run') || 'ShiftLeft'); speed = 'run'; paintSpeed(); } });
    function addCustom(c) {
      var key = 'c_' + c.id;
      var b = document.createElement('button');
      b.type = 'button';
      var code0 = c.target.indexOf('key:') === 0 ? c.target.slice(4) : keyFor(c.target);
      b.innerHTML = c.label + '<small>' + nice(code0) + '</small>';
      makeMovable(key, b);
      var code = null;
      if (c.target === 'dodge') {
        b.innerHTML = c.label + '<small>dodge</small>';
        b.addEventListener('pointerdown', function () {
          if (editing) return;
          b.classList.add('hit');
          if (!doDodge()) b.classList.add('dff-nododge');
          setTimeout(function () { b.classList.remove('hit'); }, 150);
        });
        custom.appendChild(b);
        return;
      }
      if (c.target === 'cycle:speed') {
        var paintB = function () {
          b.innerHTML = SPEED_NAMES[speed] + '<small>speed</small>';
          b.classList.toggle('latched', speed === 'sprint');
          b.classList.toggle('dff-walk', speed === 'walk');
        };
        paintB(); speedViews.push(paintB);
        b.addEventListener('pointerdown', function () { if (!editing) cycleSpeed(); });
        custom.appendChild(b);
        return;
      }
      if (c.target.indexOf('tab:') === 0) {
        b.addEventListener('pointerup', function () { if (!editing) openTab(c.target.slice(4)); });
        custom.appendChild(b);
        return;
      }
      function codeNow() {
        return c.target.indexOf('key:') === 0 ? c.target.slice(4) : keyFor(c.target);
      }
      if (c.toggle) {
        // Tap once to hold the key down (e.g. keep sprinting while the other
        // thumb steers), tap again to let go.
        b.addEventListener('pointerdown', function () {
          if (editing) return;
          if (b.classList.contains('latched')) {
            b.classList.remove('latched');
            up(code);
          } else {
            code = codeNow();
            if (!code) return;
            b.classList.add('latched');
            down(code);
          }
        });
        latchers.push(function () {
          if (b.classList.contains('latched')) { b.classList.remove('latched'); up(code); }
        });
      } else {
        b.addEventListener('pointerdown', function (e) {
          if (editing) return;
          try { b.setPointerCapture(e.pointerId); } catch (err) { }
          code = codeNow();
          if (!code) return;
          b.classList.add('hit');
          down(code);
        });
        var release = function () {
          if (!b.classList.contains('hit')) return;
          b.classList.remove('hit');
          up(code);
        };
        b.addEventListener('pointerup', release);
        b.addEventListener('pointercancel', release);
        b.addEventListener('lostpointercapture', release);
      }
      custom.appendChild(b);
    }
    function removeCustom(key) {
      var el = movable[key];
      if (el && el.parentNode) el.parentNode.removeChild(el);
      delete movable[key];
      delete layout.op[key];
      layout.custom = layout.custom.filter(function (c) { return 'c_' + c.id !== key; });
      saveLayout();
    }
    // First start of update 16: add a Crouch button above the game's own
    // buttons (Jump already exists there). It can be moved or deleted in Layout.
    if (recall('dff.android.crouchAdded') !== '1') {
      var hasCrouch = layout.custom.some(function (c) { return c.target === 'Crouch'; });
      if (!hasCrouch) {
        layout.custom.push({ id: 'crouch', label: 'Crouch', target: 'Crouch', pos: [0.8, 0.72] });
        saveLayout();
      }
      remember('dff.android.crouchAdded', '1');
    }
    // Layout v2 (update 17), applied once: Tool button under the two top-left
    // game buttons, Crouch in the bottom-right corner (Jump moves up above it),
    // Sprint in the lower-left corner next to the movement area.
    if (recall('dff.android.layoutV2') !== '1') {
      var W = window.innerWidth || 844, H = window.innerHeight || 390;
      var p0 = layout.pos.fn;
      if (Math.abs(p0[0] - 0.5) < 0.01 && Math.abs(p0[1] - 0.06) < 0.01) layout.pos.fn = [0.087, 0.22];
      var corner = [1 - 48 / W, 1 - 44 / H];
      var crouch = null;
      layout.custom.forEach(function (c) { if (c.target === 'Crouch') crouch = c; });
      if (crouch) crouch.pos = corner;
      else layout.custom.push({ id: 'crouch', label: 'Crouch', target: 'Crouch', pos: corner });
      var hasSprint = layout.custom.some(function (c) { return c.target === 'Run'; });
      if (!hasSprint) {
        layout.custom.push({ id: 'sprint', label: 'Sprint', target: 'Run', toggle: true,
          pos: [44 / W, 1 - 44 / H] });
      }
      saveLayout();
      remember('dff.android.layoutV2', '1');
      remember('dff.android.crouchAdded', '1');
    }
    // Layout v3 (update 19), applied once: the game's Jump button moved up in
    // update 17 and now sits where Block was, so move Tech / Attack / Block up
    // to clear it (only if they are still in their old default places).
    if (recall('dff.android.layoutV3') !== '1') {
      var H3 = window.innerHeight || 390;
      var olds = { tech: [0.93, 0.3], atk: [0.92, 0.5], block: [0.93, 0.7] };
      var blockY = Math.max(0.3, (H3 - 84 - 48 - 16 - 32) / H3);
      var news = { block: [0.93, blockY], atk: [0.92, blockY - 82 / H3], tech: [0.93, Math.max(0.1, blockY - 164 / H3)] };
      Object.keys(olds).forEach(function (k) {
        var p = layout.pos[k];
        if (Math.abs(p[0] - olds[k][0]) < 0.01 && Math.abs(p[1] - olds[k][1]) < 0.01) layout.pos[k] = news[k];
      });
      saveLayout();
      remember('dff.android.layoutV3', '1');
    }
    // Layout v4 (update 21): Tool now has the game's button shape, so nudge it
    // left of the smiley if it is still in the v2 place.
    if (recall('dff.android.layoutV4') !== '1') {
      var f4 = layout.pos.fn;
      if (Math.abs(f4[0] - 0.087) < 0.005 && Math.abs(f4[1] - 0.22) < 0.01) { layout.pos.fn = [0.072, 0.22]; saveLayout(); }
      remember('dff.android.layoutV4', '1');
    }
    // Update 34, once: on-screen Walk (above Sprint), Swap and Slide (left of
    // the combat buttons). Move or delete them in Tool > Layout.
    if (recall('dff.android.moreButtons') !== '1') {
      var W5 = window.innerWidth || 844, H5 = window.innerHeight || 390;
      var addOnce = function (id, label, target, pos) {
        if (layout.custom.some(function (c) { return c.target === target; })) return;
        layout.custom.push({ id: id, label: label, target: target, pos: pos });
      };
      addOnce('walk', 'Walk', 'WalkMode', [44 / W5, 1 - 104 / H5]);
      addOnce('swap', 'Swap', 'QuickSwap', [0.8, 0.14]);
      saveLayout();
      remember('dff.android.moreButtons', '1');
    }
    // Update 36, once: Sprint and Walk become one Walk / Run / Sprint button
    // where Sprint was.
    if (recall('dff.android.speedCycle') !== '1') {
      var Wd = window.innerWidth || 844, Hd = window.innerHeight || 390;
      var spot = [44 / Wd, 1 - 44 / Hd];
      layout.custom = layout.custom.filter(function (c) {
        if (c.target === 'Run' && c.toggle) { spot = c.pos; return false; }
        if (c.target === 'WalkMode' && c.id === 'walk') return false;
        return true;
      });
      if (!layout.custom.some(function (c) { return c.target === 'cycle:speed'; })) {
        layout.custom.push({ id: 'speed', label: 'Speed', target: 'cycle:speed', pos: spot });
      }
      saveLayout();
      remember('dff.android.speedCycle', '1');
    }
    // Update 37, once: a Console button that opens the game's own console
    // (the ` key). While it is open the game blocks taps outside it, so it
    // is closed with Android's Back button (= Escape).
    if (recall('dff.android.consoleButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'key:Backquote'; })) {
        layout.custom.push({ id: 'console', label: 'Console', target: 'key:Backquote', pos: [0.072, 0.38] });
        saveLayout();
      }
      remember('dff.android.consoleButton', '1');
    }
    // Update 42, once: a Dodge button left of Block (shown in game; works once the bunnyfall kit is in the game).
    if (recall('dff.android.dodgeButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'dodge'; })) {
        layout.custom.push({ id: 'dodge', label: 'Dodge', target: 'dodge', pos: [0.8, 0.55] });
        saveLayout();
      }
      remember('dff.android.dodgeButton', '1');
    }
    // Update 48, once: a Hook button above Dodge (throws the Grappling Hook from the pack; the bunnyfall kit adds it).
    if (recall('dff.android.hookButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'GrapplingHook'; })) {
        layout.custom.push({ id: 'hook', label: 'Hook', target: 'GrapplingHook', pos: [0.8, 0.42] });
        saveLayout();
      }
      remember('dff.android.hookButton', '1');
    }
    // Update 50, once: four ability buttons (Bunnyfall weapon abilities, by weapon skill 25 / 50 / 75 / 100).
    if (recall('dff.android.abilityButtons') !== '1') {
      [['ab1', 'A1', 'Ability1', [0.8, 0.17]], ['ab2', 'A2', 'Ability2', [0.8, 0.29]],
       ['ab3', 'A3', 'Ability3', [0.68, 0.17]], ['ab4', 'A4', 'Ability4', [0.68, 0.29]]].forEach(function (b) {
        if (!layout.custom.some(function (c) { return c.target === b[2]; })) layout.custom.push({ id: b[0], label: b[1], target: b[2], pos: b[3] });
      });
      saveLayout();
      remember('dff.android.abilityButtons', '1');
    }
    // Update 54, once: two combination buttons (Bunnyfall combinations, two weapon skills at 75 / 100).
    if (recall('dff.android.comboButtons') !== '1') {
      [['cb1', 'C1', 'Ability5', [0.56, 0.17]], ['cb2', 'C2', 'Ability6', [0.56, 0.29]]].forEach(function (b) {
        if (!layout.custom.some(function (c) { return c.target === b[2]; })) layout.custom.push({ id: b[0], label: b[1], target: b[2], pos: b[3] });
      });
      saveLayout();
      remember('dff.android.comboButtons', '1');
    }
    // Update 55, once: the racial ability button.
    if (recall('dff.android.racialButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'Ability7'; })) layout.custom.push({ id: 'rb1', label: 'R', target: 'Ability7', pos: [0.68, 0.41] });
      saveLayout();
      remember('dff.android.racialButton', '1');
    }
    // Update 56, once: the utility ability button.
    if (recall('dff.android.utilityButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'Ability8'; })) layout.custom.push({ id: 'ub1', label: 'U', target: 'Ability8', pos: [0.56, 0.41] });
      saveLayout();
      remember('dff.android.utilityButton', '1');
    }
    // Update 58, once: the Swap button goes (it sat on top of A1). Tool > Actions can still add one.
    if (recall('dff.android.noSwap') !== '1') {
      layout.custom = layout.custom.filter(function (c) { return c.target !== 'QuickSwap'; });
      saveLayout();
      remember('dff.android.noSwap', '1');
    }
    // Update 62, once: the shield Guard button (Bunnyfall 0.2.239), left of Dodge.
    if (recall('dff.android.guardButton') !== '1') {
      if (!layout.custom.some(function (c) { return c.target === 'Guard'; })) layout.custom.push({ id: 'gd1', label: 'G', target: 'Guard', pos: [0.68, 0.55] });
      saveLayout();
      remember('dff.android.guardButton', '1');
    }
    // Update 64, once: Block and Guard are one button (with a shield, Block raises the guard), so G goes; and the
    // Walk / Run / Sprint button goes (the stick sprints past 80% of its throw). Both stay in Tool > Layout > Add.
    if (recall('dff.android.merge64') !== '1') {
      layout.custom = layout.custom.filter(function (c) { return c.target !== 'Guard' && c.target !== 'cycle:speed'; });
      saveLayout();
      remember('dff.android.merge64', '1');
    }
    // Update 69: never a Walk, Run, Sprint or Walk / Run / Sprint button (any older step above that added one)
    if (layout.custom.some(function (c) { return NO_SPEED_BUTTONS.indexOf(c.target) >= 0; })) {
      layout.custom = layout.custom.filter(function (c) { return NO_SPEED_BUTTONS.indexOf(c.target) < 0; });
      saveLayout();
    }
    // Update 35, once: a Command button under Tool that opens the Cmd tab.
    if (recall('dff.android.cmdButton') !== '1') {
      remember('dff.android.cmdButton', '1');   // (the on-screen Cmd button was removed in update 38)
    }
    // Update 38, once: take the on-screen Slide and Cmd buttons away (both stay
    // in Tool and in Layout > Add).
    if (recall('dff.android.trim38') !== '1') {
      layout.custom = layout.custom.filter(function (c) {
        return !((c.id === 'slide' && c.target === 'Slide') || (c.id === 'cmd' && c.target === 'tab:cmd'));
      });
      layout.custom.forEach(function (c) {   // Console moves into Cmd's place under Tool
        if (c.id === 'console' && Math.abs(c.pos[0] - 0.15) < 0.01 && Math.abs(c.pos[1] - 0.38) < 0.01) c.pos = [0.072, 0.38];
      });
      saveLayout();
      remember('dff.android.trim38', '1');
    }
    layout.custom.forEach(addCustom);

    var editbar = document.createElement('div');
    editbar.id = 'dff-editbar';
    editbar.innerHTML = '<span>Drag to move. Tap one to change it.</span>';
    var sel = document.createElement('div');
    sel.className = 'sel';
    var selName = document.createElement('b');
    var selOp = document.createElement('input');
    selOp.type = 'range';
    selOp.min = '0.1'; selOp.max = '1'; selOp.step = '0.05';
    var selDel = document.createElement('button');
    selDel.type = 'button';
    selDel.className = 'del';
    selDel.textContent = 'Delete';
    sel.appendChild(selName); sel.appendChild(selOp); sel.appendChild(selDel);
    editbar.appendChild(sel);
    var doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'main';
    doneBtn.textContent = 'Done';
    doneBtn.addEventListener('click', function () { setEditing(false); });
    editbar.appendChild(doneBtn);
    shield(editbar);
    document.body.appendChild(editbar);

    var selected = null;
    var NAMES = { fn: 'Tool', tech: 'Tech', atk: 'Attack', block: 'Block' };
    function select(key) {
      if (selected && movable[selected]) movable[selected].classList.remove('dff-sel');
      selected = key && movable[key] ? key : null;
      sel.classList.toggle('on', !!selected);
      if (!selected) return;
      movable[selected].classList.add('dff-sel');
      var c = customOf(selected);
      selName.textContent = c ? c.label : NAMES[selected] || selected;
      selOp.value = String(layout.op[selected] != null ? layout.op[selected] : layout.opacity);
      selDel.style.display = c ? '' : 'none';
    }
    onSelect = function (key, tapped) { if (tapped) select(key); };
    selOp.addEventListener('input', function () {
      if (!selected) return;
      layout.op[selected] = parseFloat(selOp.value);
      place(selected);
    });
    selOp.addEventListener('change', saveLayout);
    selDel.addEventListener('click', function () {
      if (!selected || !customOf(selected)) return;
      var key = selected;
      select(null);
      removeCustom(key);
    });

    function setEditing(on) {
      editing = on;
      document.documentElement.classList.toggle('dff-editing', on);
      if (on) toggle(false);
      else { select(null); saveLayout(); }
      refreshFight();
    }

    applyLayout();
    window.addEventListener('resize', applyLayout);

    // Optional fps / temperature readout (Fn > Heat > Show fps & temp).
    var hud = document.createElement('div');
    hud.id = 'dff-hud';
    document.body.appendChild(hud);
    var hudTimer = null;
    function setHud(on) {
      hudOn = on;
      remember('dff.android.hud', on ? '1' : '0');
      hud.style.display = on ? 'block' : 'none';
      clearInterval(hudTimer);
      if (on) {
        hud.textContent = statusText();
        hudTimer = setInterval(function () { hud.textContent = statusText(); }, 1000);
      }
    }
    setHud(hudOn);

    // globalThis.__dffSheathed is the current scene's "is the weapon sheathed?"
    // check (from patch-combat.sh); it is unset until a 3D scene is running.
    function weaponOut() {
      try {
        if (typeof globalThis.__dffSheathed === 'function') return !globalThis.__dffSheathed();
        if (typeof globalThis.__dffWeapon === 'function') {
          var w = globalThis.__dffWeapon();
          return !!w && !w.sheathed;
        }
      } catch (e) { }
      return false;
    }
    // In game = a 3D scene is running. The game builds its own touch controls
    // (#touch-ui) when a scene starts and removes them when it ends, so the Fn
    // button and the added buttons only show while that element exists
    // (not on the title screen, loading or character creation).
    // The game's own touch buttons (div.dftouch-btn inside #touch-ui): relabel
    // E -> Action, Z -> Atk, the double-arrow -> Jump, and move the smiley
    // (interact with another player) to the lower-left corner. They are found
    // by their original text and marked, so each is changed once per scene.
    var GAME_BUTTONS = {
      'E': { label: 'Action' },
      'Z': { label: 'Atk' },
      '\u2191\u2191': { label: 'Jump', raise: true },
      '\u263A': { underMenu: true }
    };
    function tuneGameTouch(root) {
      var btns = root.querySelectorAll('.dftouch-btn:not([data-dff])');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        // Update 84: the game's interaction-mode button (its label is the live mode: steal / grab / info / dialogue)
        // goes to the lower-left corner, off the Fatigue bar (CSS .dff-modebtn wins over the game's own placing).
        if (/^(steal|grab|info|dialogue|talk)$/i.test((b.textContent || '').trim())) {
          b.setAttribute('data-dff', '1');
          b.classList.add('dff-modebtn');
          continue;
        }
        var rule = GAME_BUTTONS[(b.textContent || '').trim()];
        if (!rule) continue;
        b.setAttribute('data-dff', '1');
        if (rule.label) {
          b.textContent = rule.label;
          b.style.fontSize = '13px';
          b.style.fontWeight = '600';
          b.style.whiteSpace = 'nowrap';
          b.style.overflow = 'hidden';
        }
        if (rule.underMenu) {
          // Under the second of the game's two top-left buttons (the menu).
          b.style.right = 'auto';
          b.style.bottom = 'auto';
          b.style.left = 'calc(14.5vw - 24px)';
          b.style.top = 'calc(22vh - 24px)';
        }
        if (rule.raise) {
          // Up one row, so the Crouch button can take the corner below it.
          b.style.bottom = 'calc(env(safe-area-inset-bottom, 0px) + 84px)';
        }
      }
    }

    // A game menu (inventory, character sheet, map, shops...) is open when
    // something covers the game's own Action button: then our buttons hide
    // too, the same way the game's own buttons disappear behind the menu.
    function gameMenuOpen(touchUi) {
      var probe = null, list = touchUi.querySelectorAll('.dftouch-btn[data-dff]');
      for (var i = 0; i < list.length; i++) {
        if (list[i].textContent === 'Action' || list[i].textContent === 'Atk') { probe = list[i]; break; }
      }
      if (!probe) return false;
      var r = probe.getBoundingClientRect();
      if (!r.width || !r.height) return true; // hidden by the game
      var hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!hit) return false;
      if (probe === hit || probe.contains(hit)) return false;
      // Our own panels and buttons do not count as a game menu.
      return !(hit.closest && hit.closest('#dff-panel,#dff-custom,#dff-fight,#dff-fn,#dff-editbar,#dff-hud'));
    }

    var inGame = false;
    function refreshInGame() {
      var touchUi = document.getElementById('touch-ui');
      if (touchUi) tuneGameTouch(touchUi);
      var menu = !!touchUi && !editing && !panel.classList.contains('open') && gameMenuOpen(touchUi);
      if (document.documentElement.classList.contains('dff-menu') !== menu) {
        document.documentElement.classList.toggle('dff-menu', menu);
        if (menu) latchers.forEach(function (f) { f(); });
      }
      var now = !!touchUi;
      if (now === inGame) return;
      inGame = now;
      document.documentElement.classList.toggle('dff-ingame', inGame);
      if (!inGame && !editing) toggle(false);
      if (!inGame) latchers.forEach(function (f) { f(); });
    }
    refreshInGame();
    setInterval(refreshInGame, 300);

    // Magicka regeneration. The game only restores magicka by resting; this
    // adds a steady trickle. Every 2 s it reads magicka with the console's
    // read-only "raceaudit" command (it prints mp=current/max) and tops it up
    // with "setmp". Half speed in combat. Paused while a menu or the Tool
    // panel is open. Rate is a share of max magicka per second.
    var REGEN_RATES = { off: 0, slow: 0.005, normal: 0.01, fast: 0.025 };
    var REGEN_NAMES = { off: 'Off', slow: 'Slow', normal: 'Normal', fast: 'Fast' };
    var regenMode = recall('dff.android.regen') || 'normal';
    if (!(regenMode in REGEN_RATES)) regenMode = 'normal';
    var regenCarry = 0, regenLast = 0;
    function regenTick() {
      var rate = REGEN_RATES[regenMode];
      var now = Date.now();
      var dt = regenLast ? Math.min(5, (now - regenLast) / 1000) : 0;
      regenLast = now;
      if (!rate || !dt || !inGame || editing || panel.classList.contains('open') ||
          document.documentElement.classList.contains('dff-menu') ||
          typeof globalThis.__console !== 'function') { regenCarry = 0; return; }
      var out;
      try { out = String(globalThis.__console('raceaudit') || ''); } catch (e) { return; }
      var m = /mp=(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/.exec(out);
      if (!m) return;
      var cur = parseFloat(m[1]), max = parseFloat(m[2]);
      if (!(max > 0) || cur >= max) { regenCarry = 0; return; }
      var fighting = false;
      try { fighting = typeof globalThis.__dffIsInCombat === 'function' && !!globalThis.__dffIsInCombat(); } catch (e) { }
      regenCarry += max * rate * dt * (fighting ? 0.5 : 1);
      var add = Math.floor(regenCarry);
      if (add < 1) return;
      regenCarry -= add;
      try { globalThis.__console('setmp ' + Math.min(max, Math.round(cur) + add)); } catch (e) { }
    }
    setInterval(regenTick, 2000);

    // Which of A1-A4 (slots 1-4) and C1 / C2 (5, 6) the weapon in hand can use now, read from the game at most
    // every 0.6 s (the list is rebuilt only then, to keep the phone cool).
    var slotsAt = 0, slotsCache = null;
    function abilitySlots() {
      var now = Date.now();
      if (slotsCache && now - slotsAt < 600) return slotsCache;
      slotsAt = now;
      var out = {};
      try {
        var v = typeof window.__dffAbilities === 'function' ? window.__dffAbilities() : null;
        if (v && v.on !== false) {
          (v.list || []).forEach(function (a) { if (a && a.learned) out[a.slot] = true; });
          (v.combos || []).forEach(function (c) { if (c && c.learned) out[c.slot] = true; });
        }
      } catch (e) { out = {}; }
      slotsCache = out;
      return out;
    }
    function refreshFight() {
      var show = editing || (inGame && weaponOut() && !panel.classList.contains('open'));
      // Swap weapon buttons only show while the weapon is drawn (update 38); so do the ability buttons A1-A4, C1, C2,
      // R and U (update 58), and Dodge and Hook (update 59). Atk (draw / sheathe) always shows: it is the way back.
      // Update 63: A1-A4 and C1 / C2 show only when the weapon in hand has a learned ability for that button.
      var have = show && !editing ? abilitySlots() : null;
      layout.custom.forEach(function (c) {
        if (c.target !== 'QuickSwap' && c.target !== 'dodge' && c.target !== 'GrapplingHook' && c.target !== 'Guard' && !/^Ability[1-8]$/.test(c.target)) return;
        var el = movable['c_' + c.id];
        var on = show, m = /^Ability([1-6])$/.exec(c.target);
        if (c.target === 'GrapplingHook') on = true;   // update 72: Hook always shows, weapon drawn or not
        if (c.target === 'dodge') {   // update 79: Dodge always shows; dim while it waits its 3 s or the stamina is short
          on = true;
          var ds = null; try { ds = globalThis.__dffDodgeState ? globalThis.__dffDodgeState() : null; } catch (e) { ds = null; }
          var dim = !editing && ds && (ds.wait > 0 || ds.tired) ? '0.35' : '';
          if (el && el.style.opacity !== dim) el.style.opacity = dim;
        }
        if (on && have && m) on = !!have[m[1]];
        if (el) {
          var want = on ? '' : 'none';
          if (el.style.display !== want) {
            el.style.display = want;
            if (!on && m) { var k = keyFor(c.target); if (k && held[k]) up(k); }
          }
        }
      });
      if (fight.classList.contains('show') !== show) {
        fight.classList.toggle('show', show);
        if (!show) Object.keys(held).forEach(function (c) { if (/^(Mouse.*|F14|F1[7-9]|F2[0-5])$/.test(c)) up(c); });
      }
    }
    setInterval(refreshFight, 200);

    // Update 57: the weapon kit meter (Edge, Fury, Daze, Focus, Momentum, Seals) under the crosshair. Read 3 times a
    // second and written only when it changes, so it costs nothing while it shows nothing.
    var kitStrip = document.createElement('div');
    kitStrip.style.cssText = 'position:fixed;left:50%;top:58%;transform:translateX(-50%);z-index:5;pointer-events:none;' +
      'font:bold 12px sans-serif;color:#f0d890;text-shadow:0 0 3px #000,0 0 2px #000;white-space:nowrap;display:none';
    document.body.appendChild(kitStrip);
    var kitLast = '';
    setInterval(function () {
      var t = '';
      try { t = inGame && typeof window.__dffKitLine === 'function' ? window.__dffKitLine() || '' : ''; } catch (e) { t = ''; }
      if (t === kitLast) return;
      kitLast = t;
      kitStrip.textContent = t;
      kitStrip.style.display = t ? '' : 'none';
    }, 330);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
