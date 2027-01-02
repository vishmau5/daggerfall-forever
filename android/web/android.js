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

  // ---- OLD-ENGINE: a phone whose web engine is behind ------------------
  // The game runs in Android System WebView, which each phone updates on its own. These are the functions it uses that
  // older ones lack: without them the start stopped with "boot failed" and no button answered.
  (function () {
    function add(o, n, f) { if (o && !o[n]) Object.defineProperty(o, n, { value: f, writable: true, configurable: true, enumerable: false }); }
    add(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(Object(o), k); });
    function at(i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return i < 0 || i >= this.length ? undefined : this[i]; }
    add(Array.prototype, 'at', at); add(String.prototype, 'at', at); add(Object.getPrototypeOf(Uint8Array.prototype), 'at', at);
    function lastIndex(f, me) { for (var i = this.length - 1; i >= 0; i--) if (f.call(me, this[i], i, this)) return i; return -1; }
    [Array.prototype, Object.getPrototypeOf(Uint8Array.prototype)].forEach(function (p) {
      add(p, 'findLastIndex', lastIndex);
      add(p, 'findLast', function (f, me) { var i = lastIndex.call(this, f, me); return i < 0 ? undefined : this[i]; });
    });
    add(String.prototype, 'replaceAll', function (a, b) {
      if (a instanceof RegExp) return this.replace(a, b);
      return this.replace(new RegExp(String(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), b);
    });
    add(Element.prototype, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); });
    if (window.AbortSignal) add(AbortSignal, 'timeout', function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; });
    add(window, 'structuredClone', function (value) {
      var seen = new Map();
      function copy(v) {
        if (typeof v === 'function' || typeof v === 'symbol') throw new DOMException('could not be cloned', 'DataCloneError');
        if (v === null || typeof v !== 'object') return v;
        if (seen.has(v)) return seen.get(v);
        var o;
        if (v instanceof Date) o = new Date(+v);
        else if (v instanceof RegExp) o = new RegExp(v.source, v.flags);
        else if (v instanceof ArrayBuffer) o = v.slice(0);
        else if (ArrayBuffer.isView(v)) {
          var buf = copy(v.buffer);
          o = v instanceof DataView ? new DataView(buf, v.byteOffset, v.byteLength) : new v.constructor(buf, v.byteOffset, v.length);
        }
        if (o) { seen.set(v, o); return o; }
        if (v instanceof Map) { o = new Map(); seen.set(v, o); v.forEach(function (x, k) { o.set(copy(k), copy(x)); }); return o; }
        if (v instanceof Set) { o = new Set(); seen.set(v, o); v.forEach(function (x) { o.add(copy(x)); }); return o; }
        o = Array.isArray(v) ? new Array(v.length) : {}; seen.set(v, o);
        Object.keys(v).forEach(function (k) { o[k] = copy(v[k]); });
        return o;
      }
      return copy(value);
    });

    // The menus size themselves in dvh, which older engines drop. The app has no address bar, so vh is the same length.
    if (window.CSS && !window.CSS.supports('height', '1dvh')) {
      var plain = function (s) { var t = s.textContent; if (/\d[ds]v[hw]/.test(t)) s.textContent = t.replace(/(\d)[ds]v([hw])/g, '$1v$2'); };
      new MutationObserver(function (list) {
        list.forEach(function (m) {
          if (m.target.nodeName === 'STYLE') plain(m.target);
          m.addedNodes.forEach(function (n) { if (n.nodeName === 'STYLE') plain(n); else if (n.querySelectorAll) n.querySelectorAll('style').forEach(plain); });
        });
      }).observe(document, { childList: true, subtree: true });
    }

    // And say so, with the way to the update: it is the one fix that brings everything back.
    var ua = navigator.userAgent, v = +((/Chrome\/(\d+)/.exec(ua) || [])[1] || 0), os = +((/Android (\d+)/.exec(ua) || [])[1] || 0);
    if (!window.DffAndroid || !v || v >= 111) return;
    var told = null; try { told = localStorage.getItem('dff.android.oldengine'); } catch (e) { }
    if (told === String(v) && v >= 94) return;
    document.addEventListener('DOMContentLoaded', function () {
      var name = os && os < 10 ? 'Google Chrome' : 'Android System WebView', id = os && os < 10 ? 'com.android.chrome' : 'com.google.android.webview';
      var box = document.createElement('div'); box.id = 'dff-oldengine';
      box.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:2147483600;background:rgba(6,8,12,.92);color:#e9e4d9;font:16px/1.45 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px';
      var card = document.createElement('div'); card.style.maxWidth = '520px';
      var p = document.createElement('p'); p.textContent = 'This phone needs an update. The game runs on ' + name + ', and this phone has version ' + v + '. Until it is updated, buttons may not work.';
      card.appendChild(p);
      [['Update in Play Store', function () { location.href = 'https://play.google.com/store/apps/details?id=' + id; }],
        ['Play anyway', function () { try { localStorage.setItem('dff.android.oldengine', String(v)); } catch (e) { } box.remove(); }]].forEach(function (d) {
        var b = document.createElement('button'); b.textContent = d[0];
        b.style.cssText = 'min-height:52px;margin:8px;padding:0 22px;border:2px solid #c08a3e;background:#2c3440;color:#f1dfb6;font:600 16px system-ui,sans-serif';
        b.addEventListener('click', d[1]); card.appendChild(b);
      });
      box.appendChild(card); document.body.appendChild(box);
    });
  })();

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

  // NET-BTN: the buttons the chat box stands on the screen in co-op and online play. The game writes their class names
  // itself, so they are found by them. Chat has two (the second one while the chat lines are hidden): one place for both.
  var NET_BTN = ['.dfchat button.dfchat-open', '.dfchat button.dfchat-show', '.dfchat button.dfchat-social-out', '.dfchat button.dfchat-here', 'button.town-open'];
  var NET_CAP = NET_BTN.slice(0, 3).concat(NET_BTN[4]);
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
  // LAN play: { mode: 'host', name } or { mode: 'join', host, port, name }. The app keeps the world open, or the way to a
  // friend's, for as long as it runs; each page says again which it wants. The game itself only ever talks to 127.0.0.1.
  var LAN_KEY = 'dff.android.lan';
  var LAN = window.DffAndroid && typeof window.DffAndroid.lanHost === 'function' ? window.DffAndroid : null;
  function lanMode() {
    try {
      var o = JSON.parse(localStorage.getItem(LAN_KEY) || 'null');
      return o && (o.mode === 'host' || (o.mode === 'join' && o.host)) ? o : null;
    } catch (e) { return null; }
  }
  try {
    // OFFLINE-FIRST: the title is always the player's own offline game. Co-op is chosen under Play LAN each time, and lasts
    // for that game: it stays through a save loaded in it (that page's address carries ?load), and ends at the title.
    // `once` is a choice made in the Tool panel, whose restart has to carry it to the title one time.
    if (LAN) {
      localStorage.removeItem(SERVER_KEY);
      var kept = lanMode();
      if (kept && kept.once) { delete kept.once; localStorage.setItem(LAN_KEY, JSON.stringify(kept)); }
      else if (kept && !/[?&]load(key)?(=|&|$)/.test(location.search)) localStorage.removeItem(LAN_KEY);
    }
    var savedServer = localStorage.getItem(SERVER_KEY), lanNow = lanMode();
    if (LAN && !lanNow && savedServer) {   // an address picked before LAN play: the game never took any but its own phone's
      var oldAt = /^ws:\/\/([^:\/]+)(?::(\d+))?/.exec(savedServer);
      if (oldAt) {
        lanNow = { mode: 'join', host: oldAt[1], port: Number(oldAt[2]) || PORT, name: oldAt[1] };
        localStorage.setItem(LAN_KEY, JSON.stringify(lanNow));
        localStorage.removeItem(SERVER_KEY);
      }
    }
    if (LAN) {
      savedServer = null;
      if (!lanNow) LAN.lanStop();
      else if (lanNow.mode === 'host') { LAN.lanHost(String(lanNow.name || ''), 10); savedServer = 'ws://127.0.0.1:' + PORT; }
      else { var lanPort = LAN.lanJoin(String(lanNow.host), Number(lanNow.port) || PORT); if (lanPort > 0) savedServer = 'ws://127.0.0.1:' + lanPort; }
    }
    if (savedServer) globalThis.__dffPrivateServer = savedServer;
  } catch (e) { }

  // The main menu's Play LAN page (src/ui/lanPane.js) works through this: at the title nothing has to restart, as the game
  // reads where it plays only when a world is entered.
  function lanRead(s, none) { try { var o = JSON.parse(s); return o == null ? none : o; } catch (e) { return none; } }
  function lanKeep(o) { try { if (o) localStorage.setItem(LAN_KEY, JSON.stringify(o)); else localStorage.removeItem(LAN_KEY); localStorage.removeItem(SERVER_KEY); } catch (e) { } }
  globalThis.__dffLan = LAN ? {
    mode: lanMode,
    status: function () { return lanRead(LAN.lanStatus(), {}); },
    list: function () { return lanRead(LAN.lanList(), []); },
    find: function (on) { try { LAN.lanFind(!!on); } catch (e) { } },
    ask: function (host, port) { return lanRead(LAN.lanAsk(host, port) || 'null', null); },
    keptName: function () { var n = null; try { n = localStorage.getItem('dff.android.lanname'); } catch (e) { } return n || LAN.phoneName() + ' world'; },
    host: function (name) {
      var s = lanRead(LAN.lanHost(name, 10), {});
      if (s.error) return s;
      try { localStorage.setItem('dff.android.lanname', name); } catch (e) { }
      lanKeep({ mode: 'host', name: name });
      globalThis.__dffPrivateServer = 'ws://127.0.0.1:' + PORT;
      return s;
    },
    join: function (host, port, name) {
      var at = LAN.lanJoin(host, port);
      if (!(at > 0)) return false;
      lanKeep({ mode: 'join', host: host, port: port, name: name });
      globalThis.__dffPrivateServer = 'ws://127.0.0.1:' + at;
      return true;
    },
    leave: function () { lanKeep(null); globalThis.__dffPrivateServer = null; try { LAN.lanStop(); } catch (e) { } }
  } : null;

  // ---- 1. Heat presets -----------------------------------------------
  // Keys and values come from the game's own graphics options (uiPrefs).
  // A value of null means "back to the game's default".
  //   fps  = the game's own Target frame rate setting (it accepts 30 and up)
  //   afps = an extra Android-side cap below that (0 = none)
  //   dpr  = pixel-density cap for the whole game (0 = the phone's own)
  var COOL_PREFS = {
    renderScale: 0.75, landViewDistance: 2, grassDensity: null, grassStyle: null,
    waterQuality: 'simple', wetWorld: 'off', waterCaustics: false,
    coloredAo: false, playerLightShadows: 'off', sunContactShadows: false,
    dualKawaseBloom: false, filmicGrading: true, fxaa: false,
    casSharpening: true, atmosphericFog: 'sun', foliageBacklight: true,
    moddedLighting: 'off', cloudQuality: 'lo', realWindows: 'rooms',
    surfaceDetail: false, floraSway: true,
    steadyShadows: false, characterShading: true, realForests: null, banthaJungle: null, windWisps: false,
    bfWodPhoneRocks: true
  };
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
      prefs: withPrefs(COOL_PREFS, {
        renderScale: 0.6, landViewDistance: 2, grassDensity: 0, enhancedLighting: false,
        sunContactShadows: false, characterShading: false, filmicGrading: false, casSharpening: false, foliageBacklight: false, floraSway: false,
        realForests: false, banthaJungle: false
      })
    },
    cool: {
      label: 'Cool', note: '30 fps, default grass & forests, cool', fps: '30', afps: 0, dpr: 1,
      prefs: COOL_PREFS
    },
    balanced: {
      // BALANCED-30: 30 frames and pixels x1, both held. When the phone falls behind or warms, effects give way in steps (relief,
      // below) - never the picture's size, never the frame rate.
      label: 'Balanced', note: 'fixed 30 fps, pixels x1, effects step down when warm', fps: '30', afps: 0, dpr: 1, held: true,
      prefs: {
        renderScale: 1,   // pixels x1, all of them the game's: the 3D picture is as fine as 0.8 of x1.25 was, with no second stretch
        landViewDistance: 2, grassDensity: 0.25, grassStyle: null,
        waterQuality: 'simple', wetWorld: 'off', waterCaustics: false,
        coloredAo: false, playerLightShadows: 'off', sunContactShadows: false,
        dualKawaseBloom: false, filmicGrading: true, fxaa: false,
        casSharpening: true, atmosphericFog: 'sun', foliageBacklight: true,
        moddedLighting: 'on', cloudQuality: 'lo', realWindows: 'off',
        surfaceDetail: false, floraSway: true, enhancedLighting: true,
        steadyShadows: false, characterShading: true,
        realForests: null, banthaJungle: null, windWisps: false,
        bfWodPhoneRocks: true, wodMountains: 'few', dffWodExpanded: 'sparse'
      }
    },
    full: {
      label: 'High', note: '30 fps, rich visuals, full realistic grass & 3D forests', fps: '30', afps: 0, dpr: 1.5,
      prefs: {
        renderScale: 0.9, landViewDistance: 4, grassDensity: 1, grassStyle: 'smooth',   // update 8: full, soft shaded blades (High only)
        waterQuality: 'simple', wetWorld: 'wet', waterCaustics: false,
        coloredAo: false, playerLightShadows: 'off', sunContactShadows: false,
        dualKawaseBloom: false, filmicGrading: true, fxaa: true,
        casSharpening: true, atmosphericFog: 'full', foliageBacklight: true,
        moddedLighting: 'on', cloudQuality: 'lo', realWindows: 'rooms',
        surfaceDetail: true, floraSway: true, enhancedLighting: true,
        steadyShadows: false, characterShading: true,
        realForests: null, banthaJungle: null, windWisps: false,
        bfWodPhoneRocks: true
      }
    }
  };
  var PRESET_ORDER = ['saver', 'cool', 'balanced', 'full'];
  // Update 99: update 98 removed. Its Living Tamriel and wildlife settings go back to the game's own, in every preset.
  ['livingAdventurers', 'livingRoadAdventurers', 'livingWilderness', 'livingCamps', 'livingNaval', 'livingUrban', 'livingTravel', 'ambientLife']
    .forEach(function (k) { PRESET_ORDER.forEach(function (n) { PRESETS[n].prefs[k] = null; }); });
  ['saver', 'cool', 'full'].forEach(function (n) { PRESETS[n].prefs.wodMountains = null; PRESETS[n].prefs.dffWodExpanded = null; });   // Balanced's own
  ['balanced', 'full'].forEach(function (n) { NEW_KEYS.forEach(function (k) { if (!(k in PRESETS[n].prefs)) PRESETS[n].prefs[k] = null; }); });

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
  function heldPreset() { var p = PRESETS[currentPreset()]; return !!(p && p.held); }

  // A preset picked in the Fn panel is applied here, on the next start, before
  // the game loads its settings. (Applying it while the game runs could be
  // undone when the game saves its own copy on the way out.)
  var PENDING = 'dff.android.pendingPreset';
  var want = getItem(PENDING);
  if (want) { try { localStorage.removeItem(PENDING); } catch (e) { } applyPreset(want); }

  // First launch: start in Cool. Presets changed in update 10 (pixel-density
  // cap, Battery saver), so an older choice is applied again once.
  var PRESET_VER = '8';   // re-apply once: High gets full, realistic (smooth) grass
  if (!currentPreset()) applyPreset('cool');
  else if (getItem('dff.android.presetVer') !== PRESET_VER) applyPreset(currentPreset());
  setItem('dff.android.presetVer', PRESET_VER);
  // PIXELS-X1: Cool and Balanced draw at one pixel each, and light the people as Ultra does. Laid once over a preset picked before.
  if (getItem('dff.android.px101') !== '1') {
    var on = currentPreset();
    if (on === 'cool' || on === 'balanced') {
      var p1 = load(PREFS); p1.characterShading = true;   // EVEN-COOL: no contact shadows here - this step put back on what Cool leaves off
      if (on === 'balanced' && parseFloat(getItem('dff.android.dpr')) === 1.25) p1.renderScale = 1;
      save(PREFS, p1); setItem('dff.android.dpr', '1');
    }
    setItem('dff.android.px101', '1');
  }
  // BALANCED-30: a phone already on Balanced takes the new one once.
  if (getItem('dff.android.balanced30') !== '1') { if (currentPreset() === 'balanced') applyPreset('balanced'); setItem('dff.android.balanced30', '1'); }
  // EVEN-COOL: a phone already on Cool had them switched on by the step above; off once (the game's own switch stands after).
  if (getItem('dff.android.evenCool') !== '1') {
    if (currentPreset() === 'cool') { var pc = load(PREFS); pc.sunContactShadows = false; save(PREFS, pc); }
    setItem('dff.android.evenCool', '1');
  }
  // STEADY-30: a fixed 30 frames a second, set once over whatever stood before (the settings and the Heat panel still change it).
  if (getItem('dff.android.steady30') !== '1') {
    var s30 = load(SETTINGS); s30.Video = s30.Video || {}; s30.Video.TargetFrameRate = '30'; save(SETTINGS, s30);
    var a30 = parseInt(getItem('dff.android.fps'), 10) || 0; if (a30 > 0 && a30 < 30) setItem('dff.android.fps', '30');
    setItem('dff.android.steady30', '1');
  }
  // Bunnyfall #33 on Android: default MeleeAttackDetection to Quality (1, 5-point capsule body check)
  // once if the player has not already chosen a value, so touch-screen melee swings register reliably.
  if (getItem('dff.android.bf33Melee') !== '1') {
    var s33 = load(SETTINGS);
    s33.MeleeAttacks = s33.MeleeAttacks || {};
    if (s33.MeleeAttacks.MeleeAttackDetection == null) {
      s33.MeleeAttacks.MeleeAttackDetection = '1';
      save(SETTINGS, s33);
    }
    setItem('dff.android.bf33Melee', '1');
  }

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

  // ---- 1c. Mobile GPU power hint ---------------------------------------
  // The desktop renderer asks for powerPreference: 'high-performance' so laptops
  // pick their discrete GPU. On phones that pegs the mobile GPU at high clocks
  // even at 20-30 fps; 'low-power' lets the SoC clock down to match the load
  // with identical visuals.
  (function () {
    var P = window.HTMLCanvasElement && HTMLCanvasElement.prototype;
    if (!P || !P.getContext || P.__dffLowPower) return;
    P.__dffLowPower = true;
    var rawGet = P.getContext;
    P.getContext = function (type, opts) {
      if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') {
        var o = {};
        if (opts && typeof opts === 'object') for (var k in opts) o[k] = opts[k];
        o.powerPreference = 'low-power';
        // Mobile tile GPUs (Adreno/Mali): hardware MSAA doubles tile bandwidth & heat; FXAA/CAS handles edges cheaper
        if (o.antialias !== false) o.antialias = false;
        return rawGet.call(this, type, o);
      }
      return rawGet.apply(this, arguments);
    };
  })();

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
  try { window.addEventListener('storage', function (e) { if (!e || !e.key || e.key === SETTINGS) readCap(); }); } catch (e) { }

  // Update 93 (the phone at 48 C): cool-down starts earlier and has a second, harder step.
  // AUTO-SMOOTH: in steps. Warm (37 C) draws a smaller picture at the full frame rate; only hot (40 C, or Android's own word that
  // the phone is being held back) lowers the frame rate, and very hot (43 C) lowers it again.
  // STEADY-30 (you asked for a fixed 30): a hot phone keeps its 30 frames a second and draws a smaller picture instead (governor.floor, below).
  // EVEN-COOL: 25 frames do not divide a 60 Hz screen - they came 33 and 50 ms apart by turns, which the eye takes for stutter. Hot
  // is an even 30 with effects and picture given up (reliefNow, governor.floor); very hot, from 42 C, an even 20.
  var WARM_C = 35, HOT_C = 38, HOT_FPS = 30, VERY_HOT_C = 40, VERY_HOT_FPS = 20, COOLED_C = 36;
  // Android 11's forecast of its own throttling, ten seconds ahead (1: held back hard; -1: not known). The battery warms minutes
  // after the chip, so this gives effects up before the frames go.
  var WARM_ROOM = 0.80, HOT_ROOM = 0.90, headroom = -1;
  var warm = false;
  var veryHot = false;
  if (getItem('dff.android.autocoolV93') !== '1') { setItem('dff.android.autocool', '1'); setItem('dff.android.autocoolV93', '1'); }   // update 93: switched back on once
  if (getItem('dff.android.cool97') !== '1') { setItem('dff.android.autocool', '1'); setItem('dff.android.cool97', '1'); }   // asked for again ("reduce heat"): on once more; the Heat tab's switch stands after
  var autoCool = getItem('dff.android.autocool') !== '0';
  var hot = false, tempC = -1, charging = false;
  var held30 = heldPreset(), tooHot = false, TOO_HOT_C = 43;   // BALANCED-30
  function bridge() { return window.DffAndroid || null; }
  function readTemp() {
    if (document.hidden) return;
    var b = bridge();
    if (!b) return;
    try { tempC = Number(b.batteryTemp()); charging = !!b.charging(); } catch (e) { return; }
    var held = 0; try { held = typeof b.thermalStatus === 'function' ? Number(b.thermalStatus()) || 0 : 0; } catch (e) { }   // Android 10: 2 moderate, 3 severe
    headroom = -1; try { if (typeof b.thermalHeadroom === 'function') headroom = Number(b.thermalHeadroom()); } catch (e) { }
    if (!(headroom >= 0)) headroom = -1;
    if (!(tempC > 0) && !held && headroom < 0) return;
    var chargeBoost = charging ? 2 : 0;
    warm = warm ? (tempC + chargeBoost) > WARM_C - 2 || held >= 1 || headroom > WARM_ROOM - 0.05 : (tempC + chargeBoost) >= WARM_C || held >= 1 || headroom >= WARM_ROOM;
    hot = hot ? tempC > COOLED_C || held >= 2 || headroom > HOT_ROOM - 0.05 : tempC >= HOT_C || held >= 2 || headroom >= HOT_ROOM;
    veryHot = veryHot ? tempC > HOT_C || held >= 3 : tempC >= VERY_HOT_C || held >= 3;
    tooHot = held30 && (tooHot ? tempC > VERY_HOT_C || held >= 4 : tempC >= TOO_HOT_C || held >= 4);   // Android 10: 4 critical
  }
  readTemp();
  setInterval(readTemp, 8000);

  var MENU_IDLE_FPS = 4, MENU_IDLE_MS = 350;
  var inGameNow = false, menuUpNow = false, lastInputAt = performance.now();
  var playingNow = false;   // ANDROID-UI: a card table or a lock being picked - a game under the finger, never slowed as a menu is
  // CO-OP: my enemies are run by my phone and shown on my friend's. With a chat or a panel of mine up and the game going
  // on, six frames a second made them jump on the friend's screen: the saver waits for a game that stands still.
  function isMenuIdle(now) { return inGameNow && menuUpNow && !globalThis.__dffCoopLive && !playingNow && ((now || performance.now()) - lastInputAt) > MENU_IDLE_MS; }

  function effectiveCap(now) {
    if (lagRun) return 0;   // LAG FINDER: the chip's own pace
    var c = cap;
    if (androidCap > 0) c = c > 0 ? Math.min(c, androidCap) : androidCap;
    if (autoCool && hot && !held30) c = c > 0 ? Math.min(c, HOT_FPS) : HOT_FPS;
    if (autoCool && veryHot && !held30) c = c > 0 ? Math.min(c, VERY_HOT_FPS) : VERY_HOT_FPS;
    if (tooHot) c = c > 0 ? Math.min(c, VERY_HOT_FPS) : VERY_HOT_FPS;   // BALANCED-30: the phone's own safety, whatever is held
    if (isMenuIdle(now)) c = c > 0 ? Math.min(c, MENU_IDLE_FPS) : MENU_IDLE_FPS;
    return c;
  }

  // ---- 2a. Sound power saver (update 101) -------------------------------
  // The phone stayed at 45 C even held at 15 fps on an empty snowfield, so much of the heat is work that does not
  // follow the frame cap. The game's sound runs on its own audio thread the whole time: a WebAudio context at 48 kHz
  // with short latency, convolution reverb, and HRTF binaural FFT panning on every 3D sound burns constant CPU.
  // Here: 'playback' latency + 24 kHz sample rate (exact 2:1 divisor of Android's 48 kHz mixer, halving audio DSP load
  // while covering classic 11 kHz SFX and FM MIDI), 'equalpower' 3D stereo panning instead of HRTF FFT convolution,
  // silent pass for reverb unless "Echo" is enabled, and auto-suspend when the app is hidden.
  var reverbOn = getItem('dff.android.reverb') === '1';
  var audioCtxs = [];
  (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || AC.__dffWrapped) return;
    var Wrapped = function (opts) {
      var o = {};
      if (opts) for (var k in opts) o[k] = opts[k];
      if (!o.latencyHint) o.latencyHint = 'playback';
      var triedLowRate = !o.sampleRate;
      if (triedLowRate) o.sampleRate = 24000;
      var ctx;
      try { ctx = new AC(o); }
      catch (e) {
        if (triedLowRate) { delete o.sampleRate; ctx = new AC(o); }
        else throw e;
      }
      audioCtxs.push(ctx);
      return ctx;
    };
    Wrapped.prototype = AC.prototype;
    Wrapped.__dffWrapped = true;
    try { window.AudioContext = Wrapped; if (window.webkitAudioContext) window.webkitAudioContext = Wrapped; } catch (e) { }
    var BP = (window.BaseAudioContext && window.BaseAudioContext.prototype) || AC.prototype;
    if (!reverbOn) {
      BP.createConvolver = function () { var g = this.createGain(); g.gain.value = 0; return g; };
    }
    if (BP.createPanner && !BP.__dffFastPan) {
      BP.__dffFastPan = true;
      var rawPanner = BP.createPanner;
      BP.createPanner = function () {
        var p = rawPanner.apply(this, arguments);
        try {
          p.panningModel = 'equalpower';
          Object.defineProperty(p, 'panningModel', {
            configurable: true,
            get: function () { return 'equalpower'; },
            set: function () { }
          });
        } catch (e) { }
        return p;
      };
    }
    document.addEventListener('visibilitychange', function () {
      for (var i = audioCtxs.length - 1; i >= 0; i--) {
        var c = audioCtxs[i];
        if (!c || c.state === 'closed') { audioCtxs.splice(i, 1); continue; }
        try {
          if (document.hidden) {
            if (c.state === 'running') { c.__dffWasRunning = true; c.suspend().catch(function () { }); }
          } else if (c.__dffWasRunning) {
            c.__dffWasRunning = false;
            c.resume().catch(function () { });
          }
        } catch (e) { }
      }
    });
  })();

  // ---- 2b. Performance probe (update 97) ---------------------------------
  // To optimise the engine where it really costs, the phone measures it: the game's own frame work (the time its
  // animation-frame callbacks take on the CPU), the long tasks (over 50 ms: a map square being built, a save, garbage
  // collection), the JS heap, the canvas size. Every 5 s a window is summed up; the last 24 (2 minutes) make the Perf
  // report in Fn > Heat. WebGL draw/shader prototype wrapping is opt-in (Fn > Heat > GL draw probe) so normal play
  // pays zero JS wrapper overhead per draw call.
  var perf = { frames: 0, cpu: 0, cpuMax: 0, draws: 0, tris: 0, longN: 0, longMs: 0, longMax: 0, t0: performance.now() };
  var perfHist = [], perfLast = null, totalFrames = 0, glProbeFrames = 0;
  var glProbeOn = getItem('dff.android.glprobe') === '1', glProbeInstalled = false;
  var cachedCanvas = null;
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
  function installGlProbe() {
    if (glProbeInstalled) return;
    glProbeInstalled = true;
    [window.WebGL2RenderingContext, window.WebGLRenderingContext].forEach(function (C) {
      if (!C || !C.prototype || C.prototype.__dffCounted) return;
      var P = C.prototype;
      P.__dffCounted = true;
      var de = P.drawElements, da = P.drawArrays, dei = P.drawElementsInstanced, dai = P.drawArraysInstanced, dre = P.drawRangeElements;
      if (de) P.drawElements = function (m, n, t, o) { if (glProbeOn) countDraw(m, n, 1); return de.call(this, m, n, t, o); };
      if (da) P.drawArrays = function (m, f, n) { if (glProbeOn) countDraw(m, n, 1); return da.call(this, m, f, n); };
      if (dei) P.drawElementsInstanced = function (m, n, t, o, i) { if (glProbeOn) countDraw(m, n, i); return dei.call(this, m, n, t, o, i); };
      if (dai) P.drawArraysInstanced = function (m, f, n, i) { if (glProbeOn) countDraw(m, n, i); return dai.call(this, m, f, n, i); };
      if (dre) P.drawRangeElements = function (m, a, b, n, t, o) { if (glProbeOn) countDraw(m, n, 1); return dre.call(this, m, a, b, n, t, o); };
      var up = P.useProgram;
      if (up) P.useProgram = function (p) {
        if (glProbeOn) { curProg = p ? progOf(this, p) : null; if (curProg) progStats.set(curProg.name, curProg); }
        return up.call(this, p);
      };
    });
  }
  if (glProbeOn) installGlProbe();
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (e) { perf.longN++; perf.longMs += e.duration; if (e.duration > perf.longMax) perf.longMax = e.duration; });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) { }
  function perfWindow() {
    if (document.hidden) return;
    var now = performance.now(), secs = (now - perf.t0) / 1000, f = Math.max(1, perf.frames);
    if (!cachedCanvas || !cachedCanvas.isConnected) cachedCanvas = document.querySelector('canvas');
    var c = cachedCanvas;
    var w = {
      at: new Date().toTimeString().slice(0, 8), fps: Math.round(perf.frames / Math.max(0.001, secs)),
      cpu: Math.round(perf.cpu / f * 10) / 10, cpuMax: Math.round(perf.cpuMax),
      draws: glProbeOn ? Math.round(perf.draws / f) : -1,
      ktris: glProbeOn ? Math.round(perf.tris / f / 1000) : -1,
      longN: perf.longN, longMs: Math.round(perf.longMs), longMax: Math.round(perf.longMax),
      heapMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1,
      canvas: c ? c.width + 'x' + c.height : '-', temp: tempC > 0 ? tempC.toFixed(1) : '-', cap: effectiveCap(),
      pic: Math.round((globalThis.__dffAutoScale || 1) * 100), busy: !!globalThis.__dffBusy, room: globalThis.__dffRoom < 1, bake: !!globalThis.__dffSeaBake
    };
    try {   // TOWN-SIGHT, TEXTURE-SQUEEZE: what was left out of the last frame, and what the pictures no longer take
      var si = globalThis.__dffSight && globalThis.__dffSight.read();
      if (si) w.more = (si.cells ? '  town ' + si.drawn + '/' + si.cells + (si.hidden ? ' (' + si.hidden + ' behind walls)' : '') + (si.folk ? ' folk hidden ' + si.folk : '') : '') + (si.made ? '  tex -' + Math.round(si.savedMb) + 'MB' : '');
    } catch (e) { }
    perfLast = w; perfHist.push(w); if (perfHist.length > 24) perfHist.shift();
    perf = { frames: 0, cpu: 0, cpuMax: 0, draws: 0, tris: 0, longN: 0, longMs: 0, longMax: 0, t0: now };
  }
  setInterval(perfWindow, 5000);
  globalThis.__dffPerfReport = function () { return perfReport(); };
  function perfLine(w) {
    var glPart = w.draws >= 0 ? '  draws ' + w.draws + '  tris ' + w.ktris + 'k' : '';
    return w.at + '  ' + w.fps + 'fps  cpu ' + w.cpu + 'ms (max ' + w.cpuMax + ')' + glPart + '  long ' +
      w.longN + 'x/' + w.longMs + 'ms (max ' + w.longMax + ')  heap ' + w.heapMb + 'MB  ' + w.canvas + '  ' + w.temp + 'C  cap ' + w.cap + (w.pic != null ? '  pic ' + w.pic + '%' + (w.busy ? ' busy' : '') : '') + (w.room ? ' trimmed' : '') + (w.bake ? ' sea floor' : '') + (w.more || '');
  }
  function perfReport() {
    var p = {}; try { p = load(PREFS) || {}; } catch (e) { }
    var head = 'Daggerfall Ultimate perf report  preset ' + (currentPreset() || '-') + '  dpr ' + usedDpr + '  renderScale ' + (p.renderScale != null ? p.renderScale : 'default') +
      '  view ' + (p.landViewDistance != null ? p.landViewDistance : 'default') + '  charging ' + charging + '  auto smooth ' + (autoSmooth ? 'on' : 'off') + '  cool-down ' + (autoCool ? 'on' : 'off');
    if (!glProbeOn && !progStats.size) {
      return [head].concat(perfHist.map(perfLine), ['(GL draw/shader counters are off - enable GL draw probe in Heat to measure them.)']).join('\n');
    }
    var progs = Array.from(progStats.values()).sort(function (a, b) { return b.draws - a.draws; }).slice(0, 10);
    var since = Math.max(1, glProbeFrames || totalFrames);
    var plines = progs.map(function (p) { return '  ' + Math.round(p.draws / since) + ' draws  ' + Math.round(p.tris / since / 1000) + 'k tris  ' + p.name; });
    return [head].concat(perfHist.map(perfLine), ['Per frame by shader (while GL probe on):'], plines).join('\n');
  }

  // ---- 2c. AUTO-SMOOTH: the picture follows the phone ---------------------
  // A phone slows as it warms and no two are alike, so no preset stays right. When frames come late although the game's own
  // work is short, the graphics chip is behind: the 3D picture is drawn a step smaller (the menus and the HUD stay sharp).
  // Which of the two is behind can't be read off a phone, so the step is tried and judged by what it brought: two steps that
  // brought nothing are taken back, and it is the game's own work that is long - fewer new wild enemies come instead. The
  // picture grows back once frames have been on time for a while; a growth that failed waits twice as long for the next.
  // SHARP-FIRST: one thing can be read, though: how long the page's own work of a frame took. Where that alone fills most of
  // the frame no smaller picture can bring it in, and a step tried there was kept whenever the road ahead happened to be
  // lighter - a phone with chip to spare played at two thirds of its picture. There the picture is left whole, or given
  // back a step at a time, and fewer new wild enemies come.
  var PICTURE_STEPS = [1, 0.88, 0.76, 0.66, 0.56], OWN_WORK = 0.6;   // the share of a frame the page's own work may fill before it is the late one
  function makeGovernor() {
    var WAIT = 24, WAIT_MAX = 120, step = 0, floor = 0, busy = false, eased = false, lowN = 0, okN = 0, trial = null;
    var rest = 0, wait = WAIT, restWait = 40, busyWait = 40, avg = 0;
    function to(s) { step = Math.max(floor, Math.min(PICTURE_STEPS.length - 1, s)); lowN = okN = 0; avg = 0; }
    return {
      // one window of play (1.5 s): the frames a second it had, the ones asked for, and the page's own ms of a frame
      window: function (fps, target, cpu) {
        var t = trial, own = cpu > 0 && cpu * target > 1000 * OWN_WORK;
        if (rest > 0) rest--;
        if (t && ++t.n < 2) return;   // the first window after a step is the step's own hitch
        avg = avg ? avg * 0.6 + fps * 0.4 : fps;   // a single late window is no slow phone
        if (t && t.n < 4) return;
        var low = avg < target * 0.86;
        if (t) {
          trial = null;
          if (t.up) {
            if (low) { wait = Math.min(WAIT_MAX, wait * 2); to(t.from); return; }
          } else if (low && (own || avg < t.fps * 1.06)) {
            if (own || t.second || step >= PICTURE_STEPS.length - 1) { to(t.first); busy = true; eased = false; rest = restWait; restWait = Math.min(320, restWait * 2); return; }
            trial = { n: 0, second: true, first: t.first, fps: t.fps };
            to(step + 1);
            return;
          } else restWait = 40;
        }
        if (low) {
          okN = 0;
          if (++lowN < 3) return;
          if (own) {   // SHARP-FIRST
            if (!busy && rest <= 0) { busy = true; eased = false; }
            if (step > floor) to(step - 1);
            lowN = 0;
            return;
          }
          if (eased) { busy = true; eased = false; busyWait = Math.min(640, busyWait * 2); rest = 20; lowN = 0; return; }   // fewer enemies had been the cure
          if (rest <= 0 && step < PICTURE_STEPS.length - 1) { trial = { n: 0, first: step, fps: avg }; to(step + 1); }
          return;
        }
        lowN = 0; okN++;
        if (busy && okN >= busyWait) { busy = false; eased = true; okN = 0; }
        else if (eased && okN >= 80) { eased = false; busyWait = 40; }
        if (step > floor && okN >= (own ? Math.min(wait, 6) : wait)) { trial = { n: 0, up: true, from: step }; to(step - 1); }
        else if (step <= floor && okN >= 80) wait = WAIT;
      },
      floor: function (f) { if (f === floor) return; floor = f; if (step < f) { trial = null; to(f); } },
      reset: function () { trial = null; to(floor); rest = 0; busy = eased = false; wait = WAIT; restWait = busyWait = 40; },
      scale: function () { return PICTURE_STEPS[step]; },
      busy: function () { return busy; }
    };
  }
  // BALANCED-30: what gives way instead of the picture's size and the frame rate. Steps 0-3, read by the game (src/systems/frameRoom.js
  // relief): 1 the leaves' glow and the sharpening rest and the meadow is nearer; 2 nearer still, the far shadows drawn less often,
  // fewer new enemies; 3 nearest. The phone's warmth sets the least step; late frames add to it, and it is given back slowly.
  function makeRelief() {
    var late = 0, lowN = 0, okN = 0, wait = 20;
    return {
      window: function (fps, target) {
        if (fps < target * 0.9) { okN = 0; if (++lowN >= 2 && late < 3) { if (wait < 160 && late < 2) wait += 20; late++; lowN = 0; } return; }
        lowN = 0;
        if (++okN >= wait && late > 0) { late--; okN = 0; }
        else if (late === 0 && okN >= 200) wait = 20;
      },
      step: function (heat) { return Math.max(late, heat); },
      reset: function () { late = lowN = okN = 0; wait = 20; }
    };
  }
  var relief = makeRelief();
  // EVEN-COOL: warmth takes effects in every preset; late frames only in Balanced (the others draw a smaller picture for those).
  function reliefNow() { var heat = !autoCool ? 0 : veryHot ? 3 : hot ? 2 : warm ? 1 : 0; return held30 ? relief.step(heat) : heat; }
  var autoSmooth = getItem('dff.android.autosmooth') !== '0';
  var governor = makeGovernor();
  var gov = { t: 0, frames: 0, worst: 0, cpu: 0 };
  // FRAME-ROOM: the page's own work of a frame, smoothed: over 60% of the slot the living world's background work is cut to 40% of its
  // share a frame (src/systems/frameRoom.js), whole again under 42%. A hot phone's (43 C) is cut whatever its frames take.
  var workAvg = 0, tight = false;
  function roomFrame(now, work) {
    if (!inGameNow) { workAvg = 0; tight = false; globalThis.__dffRoom = 1; return; }   // a load takes all it can get
    workAvg = workAvg ? workAvg * 0.9 + Math.min(work, 100) * 0.1 : work;
    var slot = 1000 / (effectiveCap(now) || 60);
    tight = tight ? workAvg > slot * 0.42 : workAvg > slot * 0.6;
    globalThis.__dffRoom = tight || veryHot ? 0.4 : 1;
  }
  var easeTill = 0;
  function governTell() {
    globalThis.__dffRelief = reliefNow();
    if (held30) { globalThis.__dffAutoScale = 1; globalThis.__dffBusy = globalThis.__dffRelief >= 2; return; }   // BALANCED-30: the picture stays whole
    globalThis.__dffAutoScale = autoSmooth ? governor.scale() : autoCool && hot ? PICTURE_STEPS[1] : 1;
    globalThis.__dffBusy = (autoSmooth && governor.busy()) || globalThis.__dffRelief >= 2;
  }
  function governFrame(now, gap, work) {
    if (!inGameNow || menuUpNow) { gov.t = 0; return; }
    if (!gov.t) { gov.t = now; gov.frames = 0; gov.worst = 0; gov.cpu = 0; return; }
    gov.frames++; gov.cpu += work; if (gap > gov.worst) gov.worst = gap;
    if (now - gov.t < 1500) return;
    var secs = (now - gov.t) / 1000, target = effectiveCap(now) || 60;
    governor.floor(!autoCool ? 0 : veryHot ? 2 : hot ? 1 : 0);   // from 40 C the picture at 88%, from 42 C at 76%
    if (gov.worst < 400 && gov.frames / secs < target * 0.75) easeTill = now + 60000;   // EASE: the contact shadows rest a minute when frames run long
    globalThis.__dffEase = now < easeTill;
    if (gov.worst < 400 && held30) relief.window(gov.frames / secs, target);
    else if (gov.worst < 400) governor.window(gov.frames / secs, target, gov.cpu / gov.frames);   // a load's one long frame says nothing of the rest
    gov.t = now; gov.frames = 0; gov.worst = 0; gov.cpu = 0;
    governTell();
  }
  governTell();

  var nativeRaf = window.requestAnimationFrame.bind(window);
  var queue = new Map();
  var runBuf = [];
  var nextId = 1;
  var pending = null;
  var pendingTimer = null;
  var last = 0, cameAt = 0;   // the slot the last frame is counted from, and when it came
  var framesThisSecond = 0, secondStart = 0, measuredFps = 0;
  // ONE-CLOCK: the shell's own looks at the game (buttons, menus, the charge bar) ran on five timers, 28 wakings a second between
  // the frames, so the processor never slept one out. They follow a drawn frame now; where none is drawn one slow timer asks.
  var looks = [], LOOK_IDLE_MS = 450;
  function everyMs(ms, fn) { looks.push({ ms: ms, fn: fn, at: 0 }); }
  function runLooks(now) {
    for (var i = 0; i < looks.length; i++) {
      var l = looks[i];
      if (now - l.at < l.ms - 4) continue;
      l.at = now;
      try { l.fn(); } catch (e) { setTimeout(function (err) { throw err; }, 0, e); }
    }
  }
  setInterval(function () { var n = performance.now(); if (!document.hidden && n - cameAt >= LOOK_IDLE_MS) runLooks(n); }, LOOK_IDLE_MS);

  function armRaf() {
    pendingTimer = null;
    if (pending === null && queue.size > 0 && !document.hidden) pending = nativeRaf(tick);
  }
  function scheduleNext(now) {
    if (pending !== null || pendingTimer !== null || queue.size === 0 || document.hidden) return;
    var c = effectiveCap(now);
    if (c > 0 && last) {
      var rem = (1000 / c - 4) - (now - last);
      // Sleep off Choreographer/VSync until just before the next real frame so RenderThread can idle.
      if (rem > 14 && rem < 1000) {
        pendingTimer = setTimeout(armRaf, Math.max(1, Math.floor(rem - 8)));
        return;
      }
    }
    pending = nativeRaf(tick);
  }
  function wakeInput(force) {
    var wasIdle = isMenuIdle();
    lastInputAt = performance.now();
    if ((force || wasIdle) && pendingTimer !== null && queue.size > 0 && !document.hidden) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
      if (pending === null) pending = nativeRaf(tick);
    }
  }
  function onUserInput() { wakeInput(false); }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, onUserInput, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (pendingTimer !== null) { clearTimeout(pendingTimer); pendingTimer = null; }
    } else if (queue.size > 0) {
      last = cameAt = 0;
      scheduleNext(performance.now());
    }
  });

  // WEBGL-CONTEXT-GUARD: prevent permanent black screen on Android GPU driver reset / thermal pressure.
  var glLostBanner = null;
  window.addEventListener('webglcontextlost', function (e) {
    try { e.preventDefault(); } catch (_) { }
    if (pendingTimer !== null) { clearTimeout(pendingTimer); pendingTimer = null; }
    if (!glLostBanner && document.body) {
      glLostBanner = document.createElement('div');
      glLostBanner.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483500;padding:8px 14px;border-radius:6px;background:rgba(12,10,8,0.92);border:1px solid #c9a24a;color:#f5e6c8;font:600 13px system-ui,sans-serif;pointer-events:none';
      glLostBanner.textContent = 'Restoring graphics context...';
      document.body.appendChild(glLostBanner);
    }
  }, true);
  window.addEventListener('webglcontextrestored', function () {
    if (glLostBanner) { glLostBanner.remove(); glLostBanner = null; }
    last = cameAt = 0;
    if (queue.size > 0 && !document.hidden) scheduleNext(performance.now());
  }, true);

  // OOM-TRIM: invoked by MainActivity.onTrimMemory / onLowMemory to release non-essential JS caches.
  var trimHooks = [];
  globalThis.__dffOnTrimMemory = function (fn) { if (typeof fn === 'function') trimHooks.push(fn); };
  globalThis.__dffTrimMemory = function (level) {
    for (var i = 0; i < trimHooks.length; i++) { try { trimHooks[i](level); } catch (_) { } }
  };

  // CRASH-GUARD: prevent uncaught async promise rejections (storage/audio/network) from crashing WebView.
  window.addEventListener('unhandledrejection', function (e) {
    try { console.warn('[android-guard] unhandledrejection:', e && e.reason ? e.reason : e); e.preventDefault(); } catch (_) { }
  });

  // MULTITOUCH: enforce touch-action:none on game canvas & touch controls so 2/3-finger chords
  // (Move + Jump + Attack + Crouch/Stealth simultaneously) are never hijacked by Android system gestures.
  document.addEventListener('DOMContentLoaded', function () {
    try {
      var st = document.createElement('style');
      st.textContent = 'canvas, #dff-pad, #dff-pad button, .dff-touch-btn { touch-action: none !important; user-select: none; -webkit-user-select: none; }';
      document.head.appendChild(st);
    } catch (_) { }
  });

  function tick(ts) {
    pending = null;
    if (document.hidden) return;
    var now = performance.now();
    var c = effectiveCap(now);
    // 4 ms of slack so 30 fps lands on every 2nd frame at 60 Hz, 20 on every 3rd.
    if (c > 0 && last && now - last < 1000 / c - 4) {
      scheduleNext(now);
      return;
    }
    var sinceLast = cameAt ? now - cameAt : 0;
    cameAt = now;
    // STEADY-30: a frame that came late (over 5 ms past its slot) leaves the next one its own slot, not one counted from the late
    // one: a spike of 50 ms cost a slot for good, and a phone with 25 ms of work a frame played at 20-24 of its 30.
    var late = c > 0 && last ? now - last - 1000 / c : 0;
    last = late > 5 && late < 2200 / c ? now - Math.min(late, 600 / c) : now;
    framesThisSecond++;
    if (now - secondStart >= 1000) {
      measuredFps = Math.round(framesThisSecond * 1000 / (now - secondStart));
      framesThisSecond = 0;
      secondStart = now;
    }
    runBuf.length = 0;
    queue.forEach(function (fn) { runBuf.push(fn); });
    queue.clear();
    var pt0 = performance.now();
    for (var i = 0; i < runBuf.length; i++) {
      try { runBuf[i](ts); } catch (e) { setTimeout(function (err) { throw err; }, 0, e); }
    }
    runBuf.length = 0;
    var pdt = performance.now() - pt0;
    perf.frames++; perf.cpu += pdt; if (pdt > perf.cpuMax) perf.cpuMax = pdt;
    totalFrames++;
    roomFrame(now, pdt);
    governFrame(now, sinceLast, pdt);
    if (glProbeOn) glProbeFrames++;
    runLooks(now);
  }
  window.requestAnimationFrame = function (cb) {
    var id = nextId++;
    queue.set(id, cb);
    if (pending === null && pendingTimer === null) scheduleNext(performance.now());
    return id;
  };
  window.cancelAnimationFrame = function (id) { queue.delete(id); };

  function statusText() {
    var idle = isMenuIdle();
    var parts = [measuredFps + ' fps' + (idle ? ' (menu idle)' : '')];
    if (tempC > 0) parts.push(tempC.toFixed(1) + ' C' + (hot && autoCool ? ' (cooling down)' : ''));
    if (inGameNow && globalThis.__dffRelief) parts.push('effects step ' + globalThis.__dffRelief + ' of 3');
    if (autoSmooth && !held30 && inGameNow && governor.scale() < 1) parts.push('picture ' + Math.round(governor.scale() * 100) + '%');
    parts.push('pixels x' + (Math.round(usedDpr * 100) / 100));
    if (charging) parts.push('charging');
    if (perfLast) {
      var glPart = perfLast.draws >= 0 ? '  draws ' + perfLast.draws + '  tris ' + perfLast.ktris + 'k' : '';
      parts.push('cpu ' + perfLast.cpu + 'ms' + glPart + '  long ' + perfLast.longMs + 'ms/5s');
    }
    return parts.join('  |  ');
  }

  // ---- GPU TEST: what this phone's WebView can draw with ------------------
  // The same scene through WebGL 2 (what the game draws with) and through WebGPU: many small meshes, each its own draw, as a town is.
  // `cpu` is what the main core spends asking for a frame, `frame` the whole of it until the graphics chip is done.
  function gpuTest(say) {
    var W = 1280, H = 720, DRAWS = 2500, FRAMES = 40, WARM = 8;
    var out = [], ua = navigator.userAgent, v = /Chrome\/([\d.]+)/.exec(ua), a = /Android ([\d.]+); ([^;)]+)/.exec(ua);
    function line(s) { out.push(s); say(out.join('\n')); }
    function r1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
    function mesh() {   // a ball: 60 triangles, position and normal
      var p = [], ix = [], R = 6, S = 6, i, j;
      for (i = 0; i <= R; i++) for (j = 0; j <= S; j++) {
        var t = i / R * Math.PI, f = j / S * Math.PI * 2, x = Math.sin(t) * Math.cos(f), y = Math.cos(t), z = Math.sin(t) * Math.sin(f);
        p.push(x, y, z, x, y, z);
      }
      for (i = 0; i < R; i++) for (j = 0; j < S; j++) { var q = i * (S + 1) + j; ix.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); }
      return { v: new Float32Array(p), i: new Uint16Array(ix) };
    }
    function spot(k, f, o, at) {   // where the k-th stands this frame, its size and colour
      o[at] = (k % 50) / 25 - 0.98 + Math.sin(f * 0.1 + k) * 0.01; o[at + 1] = Math.floor(k / 50) / 25 - 0.98; o[at + 2] = (k % 17) / 17; o[at + 3] = 0.035;
      o[at + 4] = (k % 7) / 7; o[at + 5] = (k % 11) / 11; o[at + 6] = (k % 5) / 5; o[at + 7] = 1;
    }
    function mean(l) { var s = 0; l.forEach(function (x) { s += x; }); return s / Math.max(1, l.length); }
    var m = mesh();

    async function viaGl() {
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var gl = c.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
      if (!gl) { line('WebGL 2: not here'); return null; }
      var dbg = gl.getExtension('WEBGL_debug_renderer_info'), ext = gl.getSupportedExtensions() || [];
      function has(n) { return ext.indexOf(n) >= 0 ? 'yes' : 'no'; }
      line('Chip: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
      line('Many draws in one: ' + has('WEBGL_multi_draw') + '   small textures: ASTC ' + has('WEBGL_compressed_texture_astc') + ', ETC ' + has('WEBGL_compressed_texture_etc'));
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform vec4 a;uniform vec4 b;out vec3 c;void main(){c=b.rgb*(0.3+0.7*max(dot(n,normalize(vec3(.4,.7,-.6))),0.));gl_Position=vec4(p*a.w*vec3(.5625,1.,.3)+vec3(a.xy,a.z),1.);}'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec3 c;out vec4 o;void main(){o=vec4(c,1.);}'));
      gl.linkProgram(p); gl.useProgram(p);
      var ua1 = gl.getUniformLocation(p, 'a'), ub = gl.getUniformLocation(p, 'b');
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.enable(gl.DEPTH_TEST); gl.viewport(0, 0, W, H);
      var o = new Float32Array(8), cpu = [], all = [], px = new Uint8Array(4);
      for (var f = 0; f < FRAMES + WARM; f++) {
        var t0 = performance.now();
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (var k = 0; k < DRAWS; k++) {
          spot(k, f, o, 0);
          gl.uniform4f(ua1, o[0], o[1], o[2], o[3]); gl.uniform4f(ub, o[4], o[5], o[6], o[7]);
          gl.drawElements(gl.TRIANGLES, m.i.length, gl.UNSIGNED_SHORT, 0);
        }
        var t1 = performance.now();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // waits for the chip
        if (f >= WARM) { cpu.push(t1 - t0); all.push(performance.now() - t0); }
        await new Promise(function (d) { setTimeout(d, 0); });
      }
      var bad = gl.getError(), lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      if (bad) { line('WebGL 2: error ' + bad); return null; }
      line('WebGL 2   cpu ' + r1(mean(cpu)) + ' ms   frame ' + r1(mean(all)) + ' ms');
      return { cpu: mean(cpu), all: mean(all) };
    }

    async function viaGpu() {
      if (!navigator.gpu) { line('WebGPU: NOT in this WebView'); return null; }
      var ad = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' }), mode = 'full';
      if (!ad) { ad = await navigator.gpu.requestAdapter({ featureLevel: 'compatibility' }); mode = 'compatibility'; }
      if (!ad) { line('WebGPU: there, but this chip is refused'); return null; }
      var info = ad.info || {};
      line('WebGPU: ' + mode + (ad.isFallbackAdapter || info.isFallbackAdapter ? ' (SOFTWARE, not the chip)' : '') + '  ' + [info.vendor, info.architecture, info.description].filter(Boolean).join(' '));
      line('  half precision: ' + (ad.features.has('shader-f16') ? 'yes' : 'no') + '   ASTC: ' + (ad.features.has('texture-compression-astc') ? 'yes' : 'no'));
      var dev = await ad.requestDevice(), lost = '', errs = [];
      dev.lost.then(function (i) { if (i.reason !== 'destroyed') lost = i.message || 'lost'; });
      dev.addEventListener('uncapturederror', function (e) { errs.push(e.error.message); });
      var U = GPUBufferUsage, T = GPUTextureUsage;
      function buf(size, usage, data) { var b = dev.createBuffer({ size: size, usage: usage | U.COPY_DST }); if (data) dev.queue.writeBuffer(b, 0, data); return b; }
      var vb = buf(m.v.byteLength, U.VERTEX, m.v), ib = buf(m.i.byteLength, U.INDEX, m.i), ub = buf(DRAWS * 256, U.UNIFORM);
      var mod = dev.createShaderModule({ code: 'struct U{a:vec4f,b:vec4f};@group(0) @binding(0) var<uniform> u:U;struct V{@builtin(position) p:vec4f,@location(0) c:vec3f};' +
        '@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f)->V{var o:V;o.c=u.b.rgb*(0.3+0.7*max(dot(n,normalize(vec3f(.4,.7,-.6))),0.));o.p=vec4f(p*u.a.w*vec3f(.5625,1.,.3)+u.a.xyz*vec3f(1.,1.,.9)+vec3f(0.,0.,.05),1.);return o;}' +
        '@fragment fn fs(v:V)->@location(0) vec4f{return vec4f(v.c,1.);}' });
      var bgl = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 32 } }] });
      var pipe = dev.createRenderPipeline({ layout: dev.createPipelineLayout({ bindGroupLayouts: [bgl] }),
        vertex: { module: mod, entryPoint: 'vs', buffers: [{ arrayStride: 24, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }] }] },
        fragment: { module: mod, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] }, primitive: { topology: 'triangle-list' },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' } });
      var bg = dev.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub, size: 32 } }] });
      var col = dev.createTexture({ size: [W, H], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT }).createView();
      var dep = dev.createTexture({ size: [W, H], format: 'depth24plus', usage: T.RENDER_ATTACHMENT }).createView();
      function record(e) { e.setPipeline(pipe); e.setVertexBuffer(0, vb); e.setIndexBuffer(ib, 'uint16'); for (var k = 0; k < DRAWS; k++) { e.setBindGroup(0, bg, [k * 256]); e.drawIndexed(m.i.length); } }
      var be = dev.createRenderBundleEncoder({ colorFormats: ['rgba8unorm'], depthStencilFormat: 'depth24plus' }); record(be); var bundle = be.finish();
      var data = new Float32Array(DRAWS * 64), best = null;
      for (var kept = 0; kept < 2; kept++) {
        var cpu = [], all = [];
        for (var f = 0; f < FRAMES + WARM; f++) {
          var t0 = performance.now();
          for (var k = 0; k < DRAWS; k++) spot(k, f, data, k * 64);
          dev.queue.writeBuffer(ub, 0, data);
          var en = dev.createCommandEncoder();
          var ps = en.beginRenderPass({ colorAttachments: [{ view: col, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }], depthStencilAttachment: { view: dep, depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 1 } });
          if (kept) ps.executeBundles([bundle]); else record(ps);
          ps.end(); dev.queue.submit([en.finish()]);
          var t1 = performance.now();
          await dev.queue.onSubmittedWorkDone();
          if (f >= WARM) { cpu.push(t1 - t0); all.push(performance.now() - t0); }
        }
        if (lost || errs.length) { line('WebGPU failed: ' + (lost || errs[0]).slice(0, 160)); return null; }
        line((kept ? 'WebGPU kept' : 'WebGPU new ') + ' cpu ' + r1(mean(cpu)) + ' ms   frame ' + r1(mean(all)) + ' ms');
        if (!best || mean(all) < best.all) best = { cpu: mean(cpu), all: mean(all) };
      }
      dev.destroy();
      return best;
    }

    (async function () {
      line('GPU test - about 20 seconds, please wait');
      line('Android ' + (a ? a[1] + '  ' + a[2] : '?') + '   WebView ' + (v ? v[1] : '?'));
      line('Shared memory between cores: ' + (window.crossOriginIsolated ? 'yes' : 'no'));
      var g = null, w = null;
      try { g = await viaGl(); } catch (e) { line('WebGL 2 failed: ' + e.message); }
      try { w = await viaGpu(); } catch (e) { line('WebGPU failed: ' + e.message); }
      if (g && w) line('WebGPU: main core ' + r1(g.cpu / Math.max(0.05, w.cpu)) + 'x, whole frame ' + r1(g.all / Math.max(0.05, w.all)) + 'x the speed of WebGL 2 here');
      line('Done. Send me a screenshot of this.');
    })();
  }

  // ---- LAG FINDER: which part of a frame the graphics chip is slow at -------
  // The game goes on running. First its frames are counted with parts of the drawing left out, then two frames are drawn with the
  // page waiting for the chip after every single command, so each one's own time can be read. Nothing is kept or changed after it.
  var lagRun = false;
  function lagFinder(say) {
    if (lagRun) return; lagRun = true;
    var P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, kept = {}, out = [], skip = '', timing = false, gl = null;
    var vp = [0, 0, 0, 0], prog = null, rows = new Map(), names = new WeakMap(), tiny = null, floor = 0, errs = new Map(), px = new Uint8Array(4), inFrames = 0, inside = false;
    function line(t) { out.push(t); say(out.join('\n')); }
    function rest(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    function kindOf() {
      if (vp[2] === vp[3] && (vp[2] === 2048 || vp[2] === 512 || vp[2] === 128)) return 'shadow';
      var c = gl && gl.canvas; return c && vp[2] * vp[3] < c.width * c.height * 0.45 ? 'small' : 'main';
    }
    function nameOf() {
      if (!prog) return '?';
      var n = names.get(prog); if (n) return n;
      try {
        (gl.getAttachedShaders(prog) || []).forEach(function (sh) {
          if (gl.getShaderParameter(sh, gl.SHADER_TYPE) !== gl.FRAGMENT_SHADER) return;
          var t = gl.getShaderSource(sh) || '', u = [], m, re = /uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?\w+\s+(\w+)/g;
          while (u.length < 5 && (m = re.exec(t))) u.push(m[1]);
          n = Math.round(t.length / 100) / 10 + 'k ' + u.join(',');
        });
      } catch (e) { }
      n = n || '?'; names.set(prog, n); return n;
    }
    function wait() {   // the only wait a phone's browser really does: one dot read back
      var was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      if (!tiny) {
        var tex = gl.createTexture(), old = gl.getParameter(gl.TEXTURE_BINDING_2D); kept.bindTexture.call(gl, gl.TEXTURE_2D, tex);
        kept.texImage2D.call(gl, gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); kept.bindTexture.call(gl, gl.TEXTURE_2D, old);
        tiny = gl.createFramebuffer(); kept.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, tiny); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      }
      if (pack) kept.bindBuffer.call(gl, gl.PIXEL_PACK_BUFFER, null);
      kept.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, tiny); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); kept.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, was);
      if (pack) kept.bindBuffer.call(gl, gl.PIXEL_PACK_BUFFER, pack);
    }
    function wrap(k, before) { if (!P[k]) return; var f = P[k]; kept[k] = f; P[k] = function () { if (before) before.apply(this, arguments); return f.apply(this, arguments); }; }
    var DRAW = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'];
    var MOVE = ['clear', 'blitFramebuffer', 'bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap', 'invalidateFramebuffer', 'copyTexSubImage2D', 'linkProgram'];
    function timed(k) {
      if (!P[k]) return; var f = P[k], draw = DRAW.indexOf(k) >= 0; kept[k] = f;
      P[k] = function () {
        if (inside) return f.apply(this, arguments);
        gl = this;
        if (skip && draw) { var kd = kindOf(); if (skip === 'all' || skip === kd) return undefined; }
        if (!timing) return f.apply(this, arguments);
        inside = true;
        try {
          wait(); gl.getError(); var t = performance.now(), v = f.apply(this, arguments), e = gl.getError(); wait();
          var d = performance.now() - t, key = draw ? kindOf() + ' ' + vp[2] + 'x' + vp[3] + '  ' + nameOf() : k, row = rows.get(key);
          if (!row) rows.set(key, row = { n: 0, ms: 0, max: 0 });
          row.n++; row.ms += d; if (d > row.max) row.max = d;
          if (e) errs.set(key + ' error ' + e, (errs.get(key + ' error ' + e) || 0) + 1);
          return v;
        } finally { inside = false; }
      };
    }
    async function count(ms) { var n = totalFrames, t = performance.now(); await rest(ms); return ((totalFrames - n) * 1000 / (performance.now() - t)).toFixed(1); }
    (async function () {
      try {
        line('Lag finder - about a minute, please wait and do not touch');
        ['bindTexture', 'bindBuffer', 'texImage2D'].forEach(function (k) { kept[k] = P[k]; });
        wrap('viewport', function (x, y, w, h) { vp = [x, y, w, h]; }); wrap('useProgram', function (p) { prog = p; }); kept.bindFramebuffer = P.bindFramebuffer;
        DRAW.concat(MOVE).forEach(timed);
        line('as it is: ' + await count(6000) + ' fps');
        var parts = [['all', 'nothing drawn'], ['shadow', 'no shadows'], ['main', 'no main picture'], ['small', 'no glow and small passes']];
        for (var i = 0; i < parts.length; i++) { skip = parts[i][0]; await rest(2500); line(parts[i][1] + ': ' + await count(6000) + ' fps'); }
        skip = ''; await rest(1500);
        if (!gl) { line('The game drew nothing: load a save first, then try again.'); return; }
        var dbg = gl.getExtension('WEBGL_debug_renderer_info'), at = gl.getContextAttributes() || {}, v = /Chrome\/([\d.]+)/.exec(navigator.userAgent);
        line('Chip: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) + '  WebView ' + (v ? v[1] : '?') + '  aa ' + !!at.antialias + ' lost ' + gl.isContextLost());
        inside = true; wait(); var fl = []; for (var q = 0; q < 15; q++) { var t0 = performance.now(); wait(); fl.push(performance.now() - t0); } inside = false; floor = fl.sort(function (a, b) { return a - b; })[7];
        var f0 = totalFrames, began = performance.now(); timing = true;
        while (totalFrames - f0 < 3 && performance.now() - began < 45000) await rest(100);
        timing = false; var F = Math.max(1, totalFrames - f0), all = 0, list = [];
        rows.forEach(function (r, k) { r.ms = Math.max(0, r.ms - r.n * floor); all += r.ms; list.push([k, r]); });
        list.sort(function (a, b) { return b[1].ms - a[1].ms; });
        line('one frame, command by command: ' + Math.round(all / F) + ' ms (each wait ' + floor.toFixed(2) + ' ms, ' + F + ' frames)');
        list.slice(0, 16).forEach(function (x) { line('  ' + (x[1].ms / F).toFixed(1) + ' ms  ' + Math.round(x[1].n / F) + 'x  max ' + x[1].max.toFixed(1) + '  ' + x[0]); });
        if (errs.size) { line('Errors:'); Array.from(errs.entries()).slice(0, 8).forEach(function (x) { line('  ' + x[1] + 'x ' + x[0]); }); } else line('No drawing errors.');
      } catch (e) { line('The finder stopped: ' + (e && e.message)); }
      finally {
        skip = ''; timing = false; inside = false; Object.keys(kept).forEach(function (k) { P[k] = kept[k]; }); lagRun = false;
        line('Done. It is copied - paste it to me.'); try { navigator.clipboard && navigator.clipboard.writeText(out.join('\n')).catch(function () { }); } catch (e) { }
      }
    })();
  }
  globalThis.__dffLagFinder = lagFinder;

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
      ['Follow path', '', 'FollowPaths'], ['Walk', 'slow, on / off', 'WalkMode']
    ]],
    ['fight', 'Combat', [
      ['Ready weapon', '', 'ReadyWeapon'], ['Attack', '', 'SwingWeapon'],
      ['Block', '', 'BlockParry'], ['Technique', '', 'WeaponTechnique'],
      ['Switch hand', '', 'SwitchHand'], ['Spellbook', '', 'CastSpell'],
      ['Recast', '', 'RecastSpell'], ['Cancel spell', '', 'AbortSpell'],
      ['Magic item', '', 'UseMagicItem'], ['Mode wheel', '', 'ModeWheel'],
      ['Tactical pause', '', 'TacticalPause'], ['Inspect', '', 'InspectTarget'],
      ['Mystic art', 'Akaviri / Seize', 'MysticArt'], ['Mystic wheel', 'hold for wheel', 'MysticWheel'],
      ['Martial technique', 'hold to aim', 'SignatureTechnique']
    ]],
    ['act', 'Actions', [
      ['Dodge', 'the way you move', 'dodge'], ['Swap weapon', 'other weapon', 'QuickSwap'],
      ['Slide', 'while running', 'Slide'], ['Grappling hook', 'throw from pack', 'GrapplingHook'],
      ['Throw item', 'hold to aim', 'ThrowItem'],
      ['Ability 1', 'your class', 'Ability1'], ['Ability 2', 'your class', 'Ability2'],
      ['Ability 3', 'your class', 'Ability3'],
      ['Combination 1', 'two skills 75', 'Ability5'], ['Combination 2', 'two skills 100', 'Ability6'],
      ['Racial ability', 'your race', 'Ability7'],
      ['Utility ability', 'chosen in Abilities', 'Ability8'],
      ['Guard', 'raise shield (hold)', 'Guard'],
      ['Interact', '', 'Interact'], ['Activate', '', 'ActivateCenterObject'],
      ['Use cursor', '', 'ActivateCursor'], ['Rest', '', 'Rest'],
      ['Loot all', '', 'QuickLootAll'], ['Open loot', '', 'QuickLootOpen'],
      ['Free mouse', '', 'FreeMouse'], ['Hold free mouse', '', 'HoldFreeMouse'],
      ['Torch light', '', 'TorchToggleLight'], ['Drop torch', '', 'TorchDrop'],
      ['Throw torch', '', 'TorchThrow'], ['Family', '', 'LegacyFamily'],
      ['Next choice', 'what the crosshair offers', 'ActChoice'], ['Ping', 'show your party a spot', 'PartyPing']
    ]],
    ['menu', 'Menus', [
      ['Character', '', 'CharacterSheet'], ['Inventory', '', 'Inventory'],
      ['Status', '', 'Status'], ['Logbook', '', 'LogBook'], ['Notebook', '', 'NoteBook'],
      ['Town hall', 'lord, laws, wars', 'key:TownHall'], ['Perks', 'perk trees', 'key:Perks'], ['Alchemy', 'brew, flasks, bombs', 'key:Alchemy'], ['Orders', 'horse, soldiers', 'key:Command'], ['Dwemer', 'lift, fuse, rise', 'key:Dwemer'], ['Map', '', 'AutoMap'], ['Travel map', '', 'TravelMap'], ['Travel view', '', 'TravelView'],
      ['Quick save', '', 'QuickSave'], ['Quick load', '', 'QuickLoad'],
      ['Professions', '', 'Professions'], ['Screenshot', '', 'PrintScreen'], ['Menu', '', 'key:Escape'],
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
      ['Sail', '', 'BoatToggleSail'], ['Sail up', '', 'BoatSailUp'], ['Sail down', '', 'BoatSailDown'],
      ['Trim left', '', 'BoatTrimLeft'], ['Trim right', '', 'BoatTrimRight'],
      ['Trim modifier', '', 'BoatTrimModifier'], ['Time faster', '', 'BoatTimeScaleUp'],
      ['Time slower', '', 'BoatTimeScaleDown'], ['Time normal', '', 'BoatTimeScaleReset'],
      ['Spyglass', 'aboard', 'Spyglass'], ['Next shot', 'the guns\' load', 'ShotCycle']
    ]],
    ['undead', 'Minions', [
      ['Follow', '', 'UndeadFollow'], ['Guard', '', 'UndeadGuard'], ['Dismiss', '', 'UndeadDismiss'],
      ['Nexus', '', 'UndeadNexus'], ['Recall', '', 'UndeadRecall'], ['Attack', '', 'UndeadAttack'],
      ['Feign death', '', 'UndeadFeignDeath']
    ]],
    ['abil', 'Abilities', null],
    ['saves', 'Saves', null],
    ['cmd', 'Cmd', null],
    ['coop', 'LAN co-op', null],
    ['pad', 'Controller', null],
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
    TorchThrow: 'KeyX', ThrowItem: 'KeyX', ShoulderSwitch: 'KeyB', AutoPerspective: 'NumpadAdd', FollowPaths: 'KeyK',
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
    MysticArt: 'F8', MysticWheel: 'ControlRight',
    WalkMode: 'F13', QuickSwap: 'F14', Slide: 'F15', GrapplingHook: 'F16',
    Ability1: 'F17', Ability2: 'F18', Ability3: 'F19', Ability4: 'F20',
    Ability5: 'F21', Ability6: 'F22', Ability7: 'F23', Ability8: 'F24', Guard: 'F25',
    // ALL-REACHED: what a phone had no button for. The first three share the key of the action beside them, as the game has it
    Professions: 'ArrowDown', BoatSailUp: 'ArrowUp', Spyglass: 'KeyK', PartyPing: 'F26', SignatureTechnique: 'F27', ShotCycle: 'F28'
  };

  // Walk mode and Swap weapon have no key in the game by default, and Slide
  // only shares Crouch's key, so a button could not press them. Give each a
  // spare key (F13-F15, not on a phone keyboard) in the game's saved
  // bindings before the game reads them. The game fills in all its other
  // default keys itself. A key the player set in Controls is kept.
  (function extraBinds() {
    var want = [['WalkMode', 'F13'], ['QuickSwap', 'F14'], ['Slide', 'F15'], ['GrapplingHook', 'F16'],
      ['Ability1', 'F17'], ['Ability2', 'F18'], ['Ability3', 'F19'], ['Ability4', 'F20'],
      ['Ability5', 'F21'], ['Ability6', 'F22'], ['Ability7', 'F23'], ['Ability8', 'F24'], ['Guard', 'F25'],
      ['PartyPing', 'F26'], ['SignatureTechnique', 'F27'], ['ShotCycle', 'F28']];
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

  function modernMouseOn() {
    return load(PREFS).modernMouseCombat === true;
  }

  // Current key for an action: the player's binding first, then the default.
  function keyFor(action) {
    var code = null;
    try {
      var kb = JSON.parse(localStorage.getItem('dagger.keybinds') || 'null');
      if (kb) {
        var lists = [kb.actionKeyBinds, kb.secondaryActionKeyBinds];
        for (var i = 0; i < lists.length; i++) {
          var map = lists[i] || {};
          for (var k in map) {
            if (map[k] === action && !/^Joystick/.test(k)) { code = toCode(k); break; }
          }
          if (code) break;
        }
        if (!code && (kb.removedPrimaryActions || []).indexOf(action) >= 0) {
          return action === 'BlockParry' && modernMouseOn() ? 'Mouse1' : null;
        }
      }
    } catch (e) { }
    if (!code) code = DEFAULTS[action] || null;
    // When Modern Mouse Combat is on, src/ui/input.js remaps Mouse0 (left-click) to swing
    // and Mouse1 (right-click) to block, so a mouse SwingWeapon binding must dispatch Mouse0.
    if (action === 'SwingWeapon' && modernMouseOn() && /^Mouse[0-4]$/.test(code || '')) return 'Mouse0';
    return code;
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
  // Mouse2 middle, Mouse3/4 side buttons. Web button numbers & buttons bitmask differ.
  var WEB_BUTTON = { Mouse0: 0, Mouse1: 2, Mouse2: 1, Mouse3: 3, Mouse4: 4 };
  var WEB_BUTTONS_BIT = { Mouse0: 1, Mouse1: 2, Mouse2: 4, Mouse3: 8, Mouse4: 16 };
  function mouseEvent(type, code) {
    var canvas = document.getElementById('c') || document.body;
    var r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('mouse' + type, {
      bubbles: true, cancelable: true, button: WEB_BUTTON[code],
      buttons: type === 'down' ? (WEB_BUTTONS_BIT[code] || 0) : 0,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2
    }));
  }
  var upTimers = {};
  function down(code) {
    if (code && code.indexOf('+') > 0) { code.split('+').forEach(down); return; }
    if (!code) return;
    if (upTimers[code]) {
      clearTimeout(upTimers[code]);
      delete upTimers[code];
      held[code] = Date.now();
      return;
    }
    if (held[code]) return;
    held[code] = Date.now();
    if (WEB_BUTTON[code] !== undefined) mouseEvent('down', code); else keyEvent('keydown', code);
  }
  // The game checks keys once per frame, so a key stays down at least 120 ms.
  function up(code) {
    if (code && code.indexOf('+') > 0) { code.split('+').reverse().forEach(up); return; }
    if (!code || !held[code] || upTimers[code]) return;
    var wait = Math.max(0, 120 - (Date.now() - held[code]));
    upTimers[code] = setTimeout(function () {
      delete upTimers[code];
      delete held[code];
      if (WEB_BUTTON[code] !== undefined) mouseEvent('up', code); else keyEvent('keyup', code);
    }, wait);
  }

  var CSS = [
    // UI-LIGHT: no live frosted glass on a phone. Each blurred button or window made the GPU read back and blur the moving
    // 3D picture behind it on every frame; a slightly darker, plain ground stands in. (The Spire's fall drains the screen's
    // colour with the same property for a second: that one is its picture, and stays.)
    '*:not(.eg-fall-drain),*::before,*::after{-webkit-backdrop-filter:none !important;backdrop-filter:none !important}',
    '.px-dial{background:rgba(10,12,17,.62) !important;transition:opacity .22s steps(5,end) !important}',
    '.pack-shell{background:rgba(10,12,17,.68) !important;transition:opacity .22s steps(5,end) !important}',
    // ...and the menu's sky stands instead of creeping 4% in 160 s, which kept the screen redrawing behind a still menu
    '.px-ground{animation:none !important}',
    // ANDROID-UI: seated at a card table the panel is the controls. A step, a jump, a swing or Action stands the player up,
    // which folds the hand and gives up the stake, and those buttons lay over the panel's own.
    'html.dff-table:not(.dff-editing) #dff-pad,html.dff-table:not(.dff-editing) #dff-fight,html.dff-table:not(.dff-editing) #dff-custom,html.dff-table:not(.dff-editing) #dff-fn,html.dff-table:not(.dff-editing) #dff-actbtn,html.dff-table:not(.dff-editing) #dff-mysticbtn,html.dff-table:not(.dff-editing) #dff-mystic-hud,html.dff-table:not(.dff-editing) #dff-mystic-pop,html.dff-table:not(.dff-editing) #dff-mystic-wheel,html.dff-table:not(.dff-editing) #dff-drawer,html.dff-table:not(.dff-editing) #dff-pop,html.dff-table:not(.dff-editing) #dff-slots,html.dff-table:not(.dff-editing) #dff-wheel,html.dff-table:not(.dff-editing) #dff-throw-bar,html.dff-table:not(.dff-editing) #dff-build-bar,html.dff-table:not(.dff-editing) #dff-place-bar,html.dff-table:not(.dff-editing) #dff-charge,html.dff-table:not(.dff-editing) #dff-hud,html.dff-table:not(.dff-editing) #touch-ui > .dftouch-btn,html.dff-table:not(.dff-editing) #touch-ui > .dff-stick,html.dff-table:not(.dff-editing) .dfchat button.dfchat-open,html.dff-table:not(.dff-editing) .dfchat button.dfchat-show,html.dff-table:not(.dff-editing) .dfchat button.dfchat-social-out,html.dff-table:not(.dff-editing) .dfchat button.dfchat-here{display:none !important}',
    // CREATOR: a thing in hand, its bar is the controls; the stick still walks and the screen still looks
    'html.dff-creating:not(.dff-editing) #dff-pad,html.dff-creating:not(.dff-editing) #dff-fight,html.dff-creating:not(.dff-editing) #dff-custom,html.dff-creating:not(.dff-editing) #dff-fn,html.dff-creating:not(.dff-editing) #dff-actbtn,html.dff-creating:not(.dff-editing) #dff-mysticbtn,html.dff-creating:not(.dff-editing) #dff-mystic-hud,html.dff-creating:not(.dff-editing) #dff-mystic-pop,html.dff-creating:not(.dff-editing) #dff-mystic-wheel,html.dff-creating:not(.dff-editing) #dff-drawer,html.dff-creating:not(.dff-editing) #dff-pop,html.dff-creating:not(.dff-editing) #dff-slots,html.dff-creating:not(.dff-editing) #dff-wheel,html.dff-creating:not(.dff-editing) #dff-throw-bar,html.dff-creating:not(.dff-editing) #dff-build-bar,html.dff-creating:not(.dff-editing) #dff-place-bar,html.dff-creating:not(.dff-editing) #dff-charge,html.dff-creating:not(.dff-editing) #dff-hud,html.dff-creating:not(.dff-editing) #touch-ui > .dftouch-btn,html.dff-creating:not(.dff-editing) .dfchat button.dfchat-open,html.dff-creating:not(.dff-editing) .dfchat button.dfchat-show,html.dff-creating:not(.dff-editing) .dfchat button.dfchat-social-out,html.dff-creating:not(.dff-editing) .dfchat button.dfchat-here{display:none !important}',
    // TRAVEL-CLEAN: on a journey its own bar is the controls (Map, Camp, Exit): the fight's buttons and the stick are put away and take no touch
    'html.dff-travel:not(.dff-editing) #dff-pad,html.dff-travel:not(.dff-editing) #dff-fight,html.dff-travel:not(.dff-editing) #dff-custom,html.dff-travel:not(.dff-editing) #dff-fn,html.dff-travel:not(.dff-editing) #dff-actbtn,html.dff-travel:not(.dff-editing) #dff-mysticbtn,html.dff-travel:not(.dff-editing) #dff-mystic-hud,html.dff-travel:not(.dff-editing) #dff-mystic-pop,html.dff-travel:not(.dff-editing) #dff-mystic-wheel,html.dff-travel:not(.dff-editing) #dff-drawer,html.dff-travel:not(.dff-editing) #dff-pop,html.dff-travel:not(.dff-editing) #dff-slots,html.dff-travel:not(.dff-editing) #dff-wheel,html.dff-travel:not(.dff-editing) #dff-throw-bar,html.dff-travel:not(.dff-editing) #dff-build-bar,html.dff-travel:not(.dff-editing) #dff-place-bar,html.dff-travel:not(.dff-editing) #dff-charge,html.dff-travel:not(.dff-editing) #dff-hud,html.dff-travel:not(.dff-editing) #touch-ui > .dftouch-btn,html.dff-travel:not(.dff-editing) .dfchat button.dfchat-open,html.dff-travel:not(.dff-editing) .dfchat button.dfchat-show,html.dff-travel:not(.dff-editing) .dfchat button.dfchat-social-out,html.dff-travel:not(.dff-editing) .dfchat button.dfchat-here{display:none !important}',
    'html.dff-travel:not(.dff-editing) #touch-ui > .dff-stick,html.dff-travel:not(.dff-editing) button.town-open{display:none !important}',
    '#dff-fn,#dff-panel{position:fixed;z-index:2147483000;font:600 13px/1.15 system-ui,sans-serif;',
    'color:#e9e4d9;-webkit-user-select:none;user-select:none;contain:layout style}',
    '#dff-fn{left:50%;top:22px;transform:translate(-50%,-50%);',
    'min-width:52px;height:48px;padding:0 8px;border-radius:14px;border:1px solid rgba(255,255,255,.22);',
    'background:rgba(14,16,19,.72);box-shadow:0 1px 4px rgba(0,0,0,.45);',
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
    '#dff-tabs button{flex:none;height:40px;padding:0 14px;border-radius:15px;border:1px solid #2b323b;',
    'background:#171b21;color:#9a9486;font:inherit}',
    '#dff-tabs button.on{color:#0e1013;background:#c08a3e;border-color:#c08a3e}',
    '#dff-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;',
    'grid-auto-rows:max-content;',   // a button as tall as its words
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
    '.dff-editing #dff-fn,.dff-editing #dff-fight button,.dff-editing #dff-actbtn,.dff-editing #dff-mysticbtn,.dff-editing #dff-mystic-hud,.dff-editing #dff-focus-hud{outline:2px dashed #c08a3e;outline-offset:3px;opacity:1 !important}',
    // Dedicated on-screen Mystic Arts & Action buttons: styled to match Classic/skinned touch buttons and Controller caps
    '#dff-mysticbtn,#dff-actbtn{position:fixed;z-index:2147482920;min-width:64px;height:48px;padding:0 10px;',
    'border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.72);color:#eee;',
    'box-shadow:0 1px 4px rgba(0,0,0,.45);contain:layout style;',
    'opacity:var(--dff-op,.5);font:600 13px/1.1 system-ui,sans-serif;touch-action:none;',
    '-webkit-user-select:none;user-select:none;display:none;flex-direction:column;align-items:center;justify-content:center;gap:2px}',
    '#dff-mysticbtn.hit,#dff-mysticbtn.open,#dff-actbtn.hit,#dff-actbtn.open{background:rgba(192,138,62,.75);border-color:#c08a3e;color:#0e1013;opacity:1 !important}',
    'html.dff-pad #dff-actbtn,html.dff-pad #dff-mysticbtn{width:46px !important;height:56px !important;min-width:0 !important;padding:0 !important;margin:0;',
    'border:0 !important;border-image:none !important;border-radius:0 !important;background-color:transparent !important;',
    'background-image:var(--dff-pad-bg) !important;background-size:56% auto,100% 100% !important;background-position:center 42%,center !important;',
    'background-repeat:no-repeat !important;box-shadow:none !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important;',
    'image-rendering:pixelated;color:#f1dfb6 !important;opacity:var(--dff-op,.5);-webkit-tap-highlight-color:transparent;transform-origin:center}',
    'html.dff-pad #dff-actbtn::after,html.dff-pad #dff-mysticbtn::after{display:none !important}',
    'html.dff-pad #dff-actbtn>span,html.dff-pad #dff-mysticbtn>span{visibility:visible !important;position:absolute;left:50%;top:100%;transform:translateX(-50%);',
    'margin-top:1px;font:600 10px/1.1 system-ui,sans-serif;color:#f1dfb6;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap;pointer-events:none}',
    'html.dff-pad #dff-actbtn.hit,html.dff-pad #dff-actbtn.open,html.dff-pad #dff-mysticbtn.hit,html.dff-pad #dff-mysticbtn.open{opacity:1 !important;filter:brightness(1.35)}',
    'html.dff-ingame #dff-mysticbtn,html.dff-editing #dff-mysticbtn,html.dff-ingame #dff-actbtn,html.dff-editing #dff-actbtn{display:flex}',
    'html.dff-menu:not(.dff-editing) #dff-mysticbtn,html.dff-tactical #dff-mysticbtn,html.dff-dialhold #dff-mysticbtn{display:none !important}',
    '#dff-panel.open~#dff-mysticbtn{display:none !important}',
    // Hide all touch controls and Mystic UI cleanly on the loading screen and outside gameplay
    'body.ld-up #dff-mysticbtn,body.ld-up #dff-actbtn,body.ld-up #dff-drawer,body.ld-up #dff-mystic-pop,body.ld-up #dff-mystic-hud,body.ld-up #dff-mystic-wheel,body.ld-up #dff-pad,body.ld-up #dff-fight,body.ld-up #dff-custom,body.ld-up #dff-fn,body.ld-up #dff-throw-bar,body.ld-up #dff-build-bar,body.ld-up #dff-place-bar,',
    'body:has(#enhanced-loading) #dff-mysticbtn,body:has(#enhanced-loading) #dff-actbtn,body:has(#enhanced-loading) #dff-drawer,body:has(#enhanced-loading) #dff-mystic-pop,body:has(#enhanced-loading) #dff-mystic-hud,body:has(#enhanced-loading) #dff-mystic-wheel,body:has(#enhanced-loading) #dff-pad,body:has(#enhanced-loading) #dff-fight,body:has(#enhanced-loading) #dff-custom,body:has(#enhanced-loading) #dff-fn,body:has(#enhanced-loading) #dff-throw-bar,body:has(#enhanced-loading) #dff-build-bar,body:has(#enhanced-loading) #dff-place-bar,',
    'html.dff-loading #dff-mysticbtn,html.dff-loading #dff-actbtn,html.dff-loading #dff-drawer,html.dff-loading #dff-mystic-pop,html.dff-loading #dff-mystic-hud,html.dff-loading #dff-mystic-wheel,html.dff-loading #dff-pad,html.dff-loading #dff-fight,html.dff-loading #dff-custom,html.dff-loading #dff-fn,html.dff-loading #dff-throw-bar,html.dff-loading #dff-build-bar,html.dff-loading #dff-place-bar,',
    'html.dff-menu:not(.dff-editing) #dff-build-bar,html.dff-menu:not(.dff-editing) #dff-place-bar,',
    'html:not(.dff-ingame):not(.dff-editing) #dff-mystic-hud,html:not(.dff-ingame):not(.dff-editing) #dff-mystic-wheel,html:not(.dff-ingame):not(.dff-editing) #dff-build-bar,html:not(.dff-ingame):not(.dff-editing) #dff-place-bar{display:none !important}',
    // Akaviri Art / Celestial Seize HUD widget (#dff-mystic-hud): movable, resizable, and fadeable in Tool > Layout
    // MESSAGES CLEAR OF THE BUTTONS: the game slides them in at the right edge, which on a phone is the button cluster. They stand in
    // the middle, over the crosshair; a place the player gave them (the game's own HUD layout) stays.
    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]){left:50%;right:auto;top:29vh;transform:translateX(-50%);align-items:center;gap:3px;max-width:min(420px,38vw);max-height:62vh}',
    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]) .notice.notice-toast{padding:3px 12px;transform:none}',
    'html.dff-fit.dff-ingame .cmdbar{top:calc(30 * var(--dff-u));width:min(340px,var(--dff-mid))}',
    '@media (orientation:portrait){html.dff-fit.dff-ingame .cmdbar{width:min(340px,94vw)}}',
    'html.dff-tactical .cmdbar,html.dff-dialhold .cmdbar{display:none}',
    '#dff-pad button.dff-cmdkey>span{color:rgb(243,239,44) !important;font-size:11px;font-weight:700}',
    '#dff-pad button.dff-cmdkey{opacity:.95}',
    'html.dff-nonames #dff-pad button.dff-cmdkey>span{display:inline !important}',
    '#dff-pad button.dff-cmdon{filter:brightness(1.35) drop-shadow(0 0 4px rgb(243,239,44))}',
    // one thing at a time under the compass: an event's plate waits while the helm bar or the command bar stands there
    'html:is(.dff-helm,.dff-cmd).dff-fit.dff-ingame :is(.inv-hud,.star-hud,.kt-hud,.eg-hud){visibility:hidden}',
    'html:is(.dff-helm,.dff-cmd).dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]):not(:has(> .notice:not(.notice-toast))){top:calc(32 * var(--dff-u,1px) + var(--dff-helm-h,116px));max-height:40vh}',
    // MENU-FIT: a box to be read (a tutorial's page, a quest's word) is no toast - the toasts' cap cut its last lines and its
    // "click or press any key" off. It stands whole in the middle, wide enough that its own lines stay lines.
    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]):has(> .notice:not(.notice-toast)){top:50%;transform:translate(-50%,-50%);max-width:min(620px,72vw);max-height:98vh}',
    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]) .notice:not(.notice-toast){max-width:100%;border-right:2px solid rgba(125,116,96,.6)}',
    'html.dff-ingame .notice-stack .notice:not(.notice-toast) .notice-body{max-height:calc(98vh - 62px)}',
    // MENU-FIT: under a window the world's own panels stand down (the Invasion's stood on the quick dial's Skills)
    'html.dff-menu:not(.dff-editing) :is(.inv-hud,.star-hud,.kt-hud,.eg-hud,.sg-hud,.arena-hud,.dfparty,.evhud,.qtrack,.wb-dmg-chart){visibility:hidden}',
    // MENU-FIT: the pause window takes the phone's screen - it stood in 60% of its height, its tabs on two rows. The date
    // goes from the foot to the free corner above it.
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-pause .px-over>.px-stage:not(.px-acctstage):not(.px-timersstage){justify-content:flex-start;padding:calc(56px / var(--dff-menu-z,1)) 0 0}html.dff-zoomui #enhanced-pause .px-over>.px-stage:not(.px-acctstage):not(.px-timersstage)>.px-win{width:calc((100vw - 2 * max(12px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))) / var(--dff-menu-z,1));height:calc((100dvh - 66px) / var(--dff-menu-z,1));max-height:none}}',
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-pause .px-tabs{flex-wrap:nowrap;justify-content:space-between;gap:0;padding:4px 14px 2px;overflow-x:auto;scrollbar-width:none}html.dff-zoomui #enhanced-pause .px-tabs button{flex:none;white-space:nowrap;padding:4px 5px;min-height:42px}html.dff-zoomui #enhanced-pause .px-win>.px-body{padding:8px 18px 6px}html.dff-zoomui #enhanced-pause .px-qrail .px-qrow{min-height:41px}html.dff-zoomui #enhanced-pause .px-clock{left:calc(max(14px,env(safe-area-inset-left,0px)) / var(--dff-menu-z,1));right:auto;top:calc(12px / var(--dff-menu-z,1));bottom:auto;text-align:left;pointer-events:none}html.dff-zoomui #enhanced-pause .px-profile{top:calc(7px / var(--dff-menu-z,1));padding-left:10px;right:calc(max(12px,env(safe-area-inset-right,0px)) / var(--dff-menu-z,1))}}',
    // MENU-FIT: the game's questions (an ambush, a parley, a toll). They were cut for a tall screen: with five answers and
    // more the text shrank to a line and the last answers hung under the edge. The text stands left and the answers right.
    'html .dlg-shell .dlg-win .dlg-acts{overflow-y:auto;overscroll-behavior:contain}html .dlg-shell .dlg-win .dlg-body{min-height:min(96px,24dvh);overscroll-behavior:contain}',
    '@media (orientation:landscape) and (max-height:560px){html .dlg-shell{padding:8px max(10px,env(safe-area-inset-right,0px)) 8px max(10px,env(safe-area-inset-left,0px))}html .dlg-shell .dlg-win.px-win{max-width:min(660px,100%);max-height:calc(100dvh - 16px)}html .dlg-shell .dlg-head{padding:10px 20px 8px}html .dlg-shell .dlg-win .dlg-body{padding:14px 22px 12px;min-height:0}html .dlg-shell .dlg-row{font-size:16px;line-height:1.4}html .dlg-shell .dlg-win .dlg-acts{padding:10px 16px 12px;flex:none}}',
    '@media (orientation:landscape) and (max-height:560px){html .dlg-shell .dlg-win.px-win:has(.dlg-btn:nth-child(4)){display:grid;grid-template-columns:minmax(0,5fr) minmax(0,8fr);grid-template-rows:auto minmax(0,1fr);width:min(900px,100%);max-width:none}html .dlg-win:has(.dlg-btn:nth-child(4)) .dlg-head{grid-column:1/-1}html .dlg-shell .dlg-win:has(.dlg-btn:nth-child(4)) .dlg-body{text-align:left;padding:14px 16px;grid-column:1}html .dlg-shell .dlg-win:has(.dlg-btn:nth-child(4)) .dlg-acts{grid-column:2;flex-flow:column nowrap;justify-content:safe center;align-items:stretch;gap:6px;min-height:0;padding:10px 14px;border-top:0;border-left:2px solid rgba(125,116,96,.55)}html .dlg-win:has(.dlg-btn:nth-child(4)) .dlg-btn{flex:none;justify-content:flex-start;text-align:left;min-height:42px;padding:4px 12px;font-size:14.5px;line-height:1.2;letter-spacing:.02em;text-indent:0;text-transform:none}}',
    // MENU-FIT: the arrows, Enter and abc are for the game's old screens; they stand down over a window with buttons of its
    // own (they stood on the maps' Close and Find me) - data-dff-win: windowUp
    'html[data-dff-win] #touch-ui [data-dff-key="g_↑"],html[data-dff-win] #touch-ui [data-dff-key="g_↓"],html[data-dff-win] #touch-ui [data-dff-key="g_+"],html[data-dff-win] #touch-ui [data-dff-key="g_−"],html[data-dff-win] #touch-ui [data-dff-key="g_⏎"],html[data-dff-win] #touch-ui [data-dff-key="g_abc"],html[data-dff-win] #touch-ui [data-dff-key="g_✓"],html[data-dff-win] #touch-ui [data-dff-key="g_✕"]{display:none !important}',
    // ...the pause window's way out: a tap beside it has always closed it - the place says so now
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-pause .px-home.px-over:not(.px-title)::after{content:"\\2715";position:absolute;left:50%;top:calc(8px / var(--dff-menu-z,1));transform:translateX(-50%);width:52px;height:44px;line-height:42px;text-align:center;font-size:19px;color:#f1dfb6;background:rgba(24,20,16,.85);border:2px solid #7d7460;box-sizing:border-box;pointer-events:none}}',
    '#dff-mystic-hud{opacity:var(--dff-op,.5);transform-origin:center !important;z-index:2147482890 !important;contain:layout style}',
    '#dff-mystic-hud .ma-cluster{border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.74);box-shadow:0 1px 4px rgba(0,0,0,.45)}',
    '#dff-mystic-hud .ma-wheel-btn{border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(14,16,19,.72)}',
    '#dff-mystic-hud .ma-sub{border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(14,16,19,.76)}',
    '#dff-mystic-hud:has(.ma-slot:active,.ma-wheel-btn:active){opacity:1 !important}',
    'html.dff-menu:not(.dff-editing) #dff-mystic-hud,html.dff-tactical #dff-mystic-hud,html.dff-dialhold #dff-mystic-hud{display:none !important}',
    '#dff-panel.open~#dff-mystic-hud,body:has(#dff-panel.open) #dff-mystic-hud{display:none !important}',
    '.dff-editing #dff-mystic-hud{display:flex !important;pointer-events:auto !important;touch-action:none !important}',
    '.dff-editing #dff-mystic-hud *{pointer-events:none !important}',
    '.dff-editing #dff-focus-hud{display:flex !important;visibility:visible !important;pointer-events:auto !important;touch-action:none !important;bottom:auto !important}',
    '.dff-editing #dff-focus-hud *{pointer-events:none !important}',
    '#dff-mystic-wheel{z-index:2147483170 !important}',
    '#dff-mystic-pop{display:none;position:fixed;left:50%;top:50%;z-index:2147483160;width:min(310px,82vw);max-height:70vh;',
    'flex-direction:column;overflow:hidden;border-radius:12px;background:rgba(12,15,20,.95);contain:layout style;',
    'border:1px solid #c08a3e88;box-shadow:0 4px 12px rgba(0,0,0,.6);',
    'color:#e9e4d9;font:600 12px/1.15 system-ui,sans-serif;',
    '-webkit-user-select:none;user-select:none;touch-action:none;transition:opacity 100ms ease}',
    'html.dff-mystic-pop-open.dff-ingame:not(.dff-menu):not(.dff-editing):not(.dff-tactical) #dff-mystic-pop{display:flex}',
    'html.dff-mystic-aiming #dff-mystic-pop{opacity:.12;pointer-events:none}',
    '#dff-mystic-pop .hd{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-bottom:1px solid #2b323b;flex:none}',
    '#dff-mystic-pop .hd span{color:#e6c07b;font:700 11px/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase}',
    '#dff-mystic-pop .hd .x{width:40px;height:40px;border-radius:8px;border:1px solid #2b323b;background:#171b21;color:#cfc8b8;font:700 13px/1 system-ui,sans-serif;touch-action:none}',
    '#dff-mystic-pop .body{overflow:auto;flex:1;min-height:0}',
    '#dff-mystic-pop .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:5px 6px 6px}',
    '#dff-mystic-pop .g button{min-height:42px;padding:5px 6px;border-radius:8px;border:1px solid #2b323b;background:#171b21;',
    'color:#e9e4d9;font:600 12px/1.15 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;touch-action:none}',
    '#dff-mystic-pop .g button.wide{grid-column:1/-1}',
    '#dff-mystic-pop .g button small{font:400 10px/1.1 system-ui,sans-serif;color:#9a9486}',
    '#dff-mystic-pop .g button.hit{background:#c08a3e;border-color:#f3d27a;color:#0e1013}',
    '#dff-mystic-pop .g button.hit small{color:#261b0b}',
    '#dff-mystic-pop .hint{padding:2px 8px 6px;color:#9a9486;font:400 10px/1.25 system-ui,sans-serif;text-align:center;flex:none}',
    // Dedicated on-screen Action button visibility rules + compact Minions / Transport tabbed drawer
    'html.dff-menu:not(.dff-editing) #dff-actbtn,html.dff-tactical #dff-actbtn,html.dff-dialhold #dff-actbtn{display:none !important}',
    '#dff-panel.open~#dff-actbtn{display:none !important}',
    '#dff-drawer{display:none;position:fixed;left:50%;top:50%;z-index:2147483160;width:min(290px,76vw);max-height:62vh;',
    'flex-direction:column;overflow:hidden;border-radius:12px;background:rgba(12,14,19,.94);contain:layout style;',
    'border:1px solid #c08a3e77;box-shadow:0 4px 12px rgba(0,0,0,.6);',
    'color:#e9e4d9;font:600 12px/1.15 system-ui,sans-serif;',
    '-webkit-user-select:none;user-select:none;touch-action:none}',
    'html.dff-drawer-open.dff-ingame:not(.dff-menu):not(.dff-editing):not(.dff-tactical) #dff-drawer{display:flex}',
    '#dff-drawer .hd{display:flex;align-items:center;gap:4px;padding:6px;border-bottom:1px solid #2b323b;flex:none}',
    '#dff-drawer .tab{flex:1;min-height:40px;padding:0 8px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:#9a9486;font:600 12px/1 system-ui,sans-serif;touch-action:none}',
    '#dff-drawer .tab.on{background:#c08a3e;border-color:#c08a3e;color:#0e1013}',
    '#dff-drawer .x{flex:none;width:40px;height:40px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:#cfc8b8;font:700 13px/1 system-ui,sans-serif;touch-action:none}',
    '#dff-drawer .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:6px;',
    'overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain}',
    '#dff-drawer .g button{min-height:42px;padding:4px 6px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:#e2d9bd;font:500 12px/1.15 system-ui,sans-serif;text-align:center;touch-action:none}',
    '#dff-drawer .g button.hit{background:#c08a3e;border-color:#f3d27a;color:#0e1013}',
    '#dff-throw-bar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 52px);',
    'transform:translateX(-50%);z-index:2147483050;display:none;align-items:center;gap:8px;touch-action:none}',
    'html.dff-throwing.dff-ingame:not(.dff-menu) #dff-throw-bar{display:flex}',
    '#dff-throw-bar button{min-width:74px;height:42px;padding:0 12px;border-radius:12px;',
    'border:1px solid #d9a54888;background:rgba(14,16,19,.84);color:#f1dfb6;',
    'font:600 13px/1 system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}',
    '#dff-throw-bar button.cancel{border-color:#c64a3e99;color:#f5b5ad}',
    '#dff-throw-bar button:active{background:#d9a548;color:#0e1013}',
    // Bunnyfall #33 Android feedback: heavy swing charge bar under crosshair + button glow + dodge i-frame glow
    '#dff-charge{position:fixed;left:50%;top:54%;transform:translateX(-50%);width:76px;height:6px;border-radius:4px;',
    'background:rgba(14,16,19,.72);border:1px solid rgba(217,165,72,.55);overflow:hidden;pointer-events:none;',
    'z-index:2147482850;display:none;contain:layout style paint;box-shadow:0 1px 4px rgba(0,0,0,.6)}',
    '#dff-charge i{display:block;width:100%;height:100%;transform-origin:left center;transform:scaleX(0);will-change:transform;',
    'background:linear-gradient(90deg,#c08a3e,#f5d77f)}',
    '#dff-charge.ready{border-color:#ffd678}#dff-charge.full{border-color:#fff2a6;box-shadow:0 0 8px rgba(255,214,120,.8)}',
    '#dff-charge.full i{background:linear-gradient(90deg,#ffd678,#fff7c4)}',
    '.dff-heavy-ready{filter:drop-shadow(0 0 6px #f0b84c) brightness(1.25) !important}',
    '.dff-heavy-full{filter:drop-shadow(0 0 10px #ffe88a) brightness(1.45) !important}',
    '.dff-iframe{filter:drop-shadow(0 0 9px #6fd8ff) brightness(1.35) !important}',
    '#dff-editbar{position:fixed;z-index:2147483001;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);',
    'transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;',
    'background:#0e1013f0;border:1px solid #c08a3e88;color:#e9e4d9;font:600 13px/1.2 system-ui,sans-serif;',
    '-webkit-user-select:none;user-select:none;white-space:nowrap}',
    '.dff-editing #dff-editbar{display:flex}',
    '#dff-editbar span{font-weight:400;color:#cfc8b8;padding:0 4px}',
    '#dff-editbar button{height:44px;padding:0 14px;border-radius:8px;border:1px solid #2b323b;',
    'background:#171b21;color:inherit;font:inherit}',
    '#dff-editbar button.main{background:#c08a3e;border-color:#c08a3e;color:#0e1013}',
    '#dff-grid .slider{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:4px 2px}',
    '#dff-grid .slider label{flex:none;width:68px;font-weight:600}',
    '#dff-grid .slider input{flex:1;accent-color:#c08a3e;touch-action:none;height:32px}',
    '#dff-grid .slider output{flex:none;width:44px;text-align:right;color:#9a9486;font-weight:400}',
    '#dff-custom button{position:fixed;z-index:2147482900;min-width:64px;height:48px;padding:0 10px;',
    'border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.72);color:#eee;',
    'box-shadow:0 1px 4px rgba(0,0,0,.45);contain:layout style;',
    'opacity:var(--dff-op,.8);font:600 13px/1.1 system-ui,sans-serif;touch-action:none;',
    '-webkit-user-select:none;user-select:none;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;gap:2px}',
    '#dff-custom button small{display:none}',
    // update 121: the tactical pause's own bar for touch (Resume / Inspect), under the game's banner, raised to the top
    '#dff-tac{display:none;position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 118px);transform:translateX(-50%);z-index:2147483000;gap:10px;align-items:center;touch-action:none}',
    'html.dff-tactical.dff-ingame #dff-tac{display:flex}',
    '#dff-tac button{min-width:96px;height:48px;padding:0 14px;border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.7);color:#eee;font:600 14px/1.1 system-ui,sans-serif;touch-action:none}',
    '#dff-tac button.main{background:rgba(192,138,62,.85);border-color:#c08a3e;color:#0e1013}',
    '#dff-tac button:active{background:rgba(120,120,120,.6)}',
    '#dff-tac span{color:#f1dfb6;font:600 12px/1.2 system-ui,sans-serif;text-shadow:0 1px 3px #000;max-width:150px}',
    'html.dff-tactical .hud-tacpause-bar{bottom:auto !important;top:calc(env(safe-area-inset-top,0px) + 64px) !important}',
    'html.dff-tactical #dff-fight,html.dff-tactical #dff-custom{display:none !important}',
    '#dff-custom button.hit{background:rgba(120,120,120,.6)}',
    '#dff-custom button.hit small{color:#0e1013}',
    '#dff-custom button.latched{background:rgba(192,138,62,.75);border-color:#c08a3e;color:#0e1013;opacity:1}',
    '#dff-custom button.latched small{color:#0e1013}',
    '#dff-custom button.dff-walk{border-color:#7fa7c9;color:#cfe3f5}',
    '#dff-panel.open~#dff-custom{display:none}',
    'html.dff-zoomui #enhanced-menu,html.dff-zoomui #enhanced-pause{zoom:var(--dff-menu-z,1)}',
    // WINDOW-FIT: drawn at their size, and given the height that frees: more rows at once (a length in a zoomed box is divided back)
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui :is(.talk-shell .talk-panel,:is(.trade-shell,.sb-shell,.cr-shell,.tavern-shell,.merchant-shell,.rest-shell,.lvl-shell) .px-win){zoom:var(--dff-win-z,1)}' +
    'html.dff-zoomui .talk-shell .talk-panel{width:min(1080px,calc(96vw / var(--dff-win-z,1)));height:calc((100dvh - 12px) / var(--dff-win-z,1))}' +
    'html.dff-zoomui :is(.trade-shell,.sb-shell,.cr-shell) .px-win{width:min(960px,calc(96vw / var(--dff-win-z,1)));height:min(640px,calc(94dvh / var(--dff-win-z,1)))}' +
    'html.dff-zoomui :is(.tavern-shell,.merchant-shell,.rest-shell,.lvl-shell) .px-win{max-height:calc(94dvh / var(--dff-win-z,1))}}',
    '#touch-ui .dftouch-btn.dff-modebtn{left:calc(env(safe-area-inset-left,0px) + 16px)!important;right:auto!important;top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 16px)!important;font-size:12px!important;white-space:nowrap;overflow:hidden}',
    'html.dff-zoomui #enhanced-menu .px-home.px-title>.px-stage:not(.px-acctstage){padding-top:calc(var(--intro-doors-top,62dvh) / var(--dff-menu-z,1) + 6px)}',
    // DFF-HOME> the title screen on a phone: name on one line, the games in one row, the rest in a smaller row under
    // them. Sizes follow the screen, whatever Menu size is set to, so nothing wraps or is cut off.
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui{--intro-title-y:25.5dvh;--intro-doors-top:51dvh}}/*DFF-HOME*/',
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #intro.intro-landed .intro-title{width:max-content !important;max-width:none}html.dff-zoomui #intro.intro-landed .intro-title .brand-text{white-space:nowrap;font-size:min(6.8vw,16dvh)}html.dff-zoomui #intro.intro-landed .intro-map{opacity:.3 !important}}/*DFF-HOME*/',
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over)>.px-stage:not(.px-acctstage){padding-left:0;padding-right:0;padding-bottom:0;overflow:hidden}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-menu{flex-wrap:nowrap;width:auto;gap:calc(1.7dvh / var(--dff-menu-z,1)) calc(1.4vw / var(--dff-menu-z,1))}}/*DFF-HOME*/',
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-menu:not([data-level="top"]) .doorbtn{min-height:calc(11.5dvh / var(--dff-menu-z,1));padding:0 calc(2vw / var(--dff-menu-z,1));font-size:calc(2.15vw / var(--dff-menu-z,1));letter-spacing:.06em;text-indent:.06em;white-space:nowrap}}/*DFF-HOME*/',
    '@media (orientation:landscape) and (max-height:560px){html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-foot{flex-wrap:nowrap;justify-content:center;gap:calc(.55vw / var(--dff-menu-z,1));padding:0 0 calc(5dvh / var(--dff-menu-z,1))}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-footright{flex-wrap:nowrap;gap:calc(.55vw / var(--dff-menu-z,1))}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-foot .px-about{margin:0;min-height:calc(11dvh / var(--dff-menu-z,1));padding:0 calc(.95vw / var(--dff-menu-z,1));font-size:calc(1.4vw / var(--dff-menu-z,1));letter-spacing:.04em;text-indent:.04em;white-space:nowrap}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-profile{zoom:min(1,calc(.95 / var(--dff-menu-z,1)))}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-profiletext{padding-left:10px}html.dff-zoomui #enhanced-menu .px-home.px-title:not(.px-over) .px-foot .px-build{position:absolute;left:0;right:0;bottom:calc(1dvh / var(--dff-menu-z,1));text-align:center;font-size:calc(1.15vw / var(--dff-menu-z,1));opacity:.7}}/*DFF-HOME*/',
    // <DFF-HOME
    'html.dff-menu:not(.dff-editing) #dff-actbtn,',
    'html.dff-menu:not(.dff-editing) #dff-fn,',
    'html.dff-menu:not(.dff-editing) #dff-custom,',
    'html.dff-menu:not(.dff-editing) #dff-pad,',
    'html.dff-menu:not(.dff-editing) #dff-fight,',
    'html.dff-menu:not(.dff-editing) #dff-mystic-hud,',
    'html.dff-menu:not(.dff-editing) #dff-mystic-pop,',
    'html.dff-menu:not(.dff-editing) #dff-mystic-wheel,',
    'html.dff-menu:not(.dff-editing) #dff-drawer,',
    'html.dff-menu:not(.dff-editing) #dff-pop,',
    'html.dff-menu:not(.dff-editing) #dff-slots,',
    'html.dff-menu:not(.dff-editing) #dff-wheel,',
    'html.dff-menu:not(.dff-editing) #dff-throw-bar,',
    'html.dff-menu:not(.dff-editing) #dff-charge,',
    'html.dff-menu:not(.dff-editing) #dff-hud,',
    'html.dff-menu:not(.dff-editing) #touch-ui > .dftouch-btn,',
    'html.dff-menu:not(.dff-editing) #touch-ui > .dff-stick{display:none !important}',
    'html:not(.dff-ingame):not(.dff-editing) #dff-fn,',
    'html:not(.dff-ingame):not(.dff-editing) #dff-custom,',
    'html:not(.dff-ingame):not(.dff-editing):not(.dff-lan) #dff-panel{display:none !important}',
    'html.dff-lan:not(.dff-ingame) #dff-tabs{display:none !important}',
    '#dff-lanbtn{position:fixed;z-index:2147482999;top:calc(env(safe-area-inset-top,0px) + 10px);right:calc(env(safe-area-inset-right,0px) + 12px);max-width:46vw;min-height:44px;padding:8px 16px;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(14,16,19,.82);color:#eee;font:700 14px/1.2 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'html.dff-ingame #dff-lanbtn,html.dff-editing #dff-lanbtn,html.dff-lan #dff-lanbtn{display:none}',
    '.dff-editing #dff-custom button{outline:2px dashed #c08a3e;outline-offset:3px}',
    // NET-PLACE: the HUD editor's own shift on the chat box, though it is none, made that box the page to the fixed buttons in it -
    // Chat and Social stood as far off their places as the box stands from the corner, past the screen's foot
    'html.dff-ingame .dfchat:not([data-hm-moved]){translate:none !important;scale:none !important}',
    // NET-BTN: the look of an added button for the chat box's own (Chat, Social, Play online here)
    NET_BTN.map(function (s) { return 'html ' + s; }).join(',') + '{box-sizing:border-box;margin:0 !important;min-width:64px;height:48px;min-height:0 !important;padding:0 10px;border-radius:14px;' +
    'border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.55);color:#eee;box-shadow:0 2px 8px rgba(0,0,0,.35);opacity:var(--dff-op,.5);' +
    'font:600 13px/1.1 system-ui,sans-serif;white-space:nowrap;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none}',
    NET_BTN.map(function (s) { return 'html ' + s + ':active,html ' + s + '.dff-unread,html.dff-editing ' + s; }).join(',') + '{opacity:1 !important}',
    NET_BTN.map(function (s) { return 'html ' + s + '.dff-ic'; }).join(',') + '{width:64px;padding:0;overflow:visible}',
    NET_BTN.map(function (s) { return 'html.dff-editing ' + s; }).join(',') + '{outline:2px dashed #c08a3e;outline-offset:3px}',
    NET_BTN.map(function (s) { return 'html ' + s + '>.dfchat-badge'; }).join(',') + '{visibility:visible;position:absolute;right:-10px;top:-12px;margin:0;z-index:1;font:700 12px/18px system-ui,sans-serif}',
    // beside the on-screen controller they are caps like its own, the word under each
    NET_CAP.map(function (s) { return 'html.dff-pad ' + s; }).join(',') + '{width:40px !important;height:47px !important;min-width:0 !important;padding:0 !important;border:0 !important;border-image:none !important;' +
    'border-radius:0 !important;background-color:transparent !important;background-image:var(--dff-pad-bg) !important;background-size:58% auto,100% 100% !important;background-position:center 40%,center !important;' +
    'background-repeat:no-repeat !important;box-shadow:none !important;image-rendering:pixelated;color:transparent !important;text-shadow:none !important}',
    NET_CAP.map(function (s) { return 'html.dff-pad ' + s + '::after'; }).join(',') + '{content:attr(data-dff-name) !important;visibility:visible;position:absolute;inset:auto;left:50%;top:100%;right:auto;bottom:auto;transform:translateX(-50%);' +
    'margin-top:1px;background:none;font:600 10px/1.1 system-ui,sans-serif;color:#f1dfb6;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap;pointer-events:none}',
    NET_CAP.map(function (s) { return 'html.dff-pad ' + s + ':active'; }).join(',') + '{filter:brightness(1.35)}',
    'html.dff-pad .dfchat button.dfchat-here{border:2px solid #8a7063 !important;border-image:none !important;border-radius:6px !important;background:#3b4656 !important;color:#f1dfb6 !important;font:600 13px/1.1 system-ui,sans-serif !important}',
    '.dff-editing #touch-ui .dftouch-btn{outline:2px dashed #c08a3e;outline-offset:3px}',
    // update 123: the game's own buttons are see-through too (the Opacity slider, or each button's Fade), and every
    // button shows solid while a finger is on it
    '#touch-ui .dftouch-btn{opacity:var(--dff-op,.5)}',
    '#touch-ui .dftouch-btn[style*="120, 120, 120"],#touch-ui .dftouch-btn:active,#dff-fight button.hit,#dff-custom button.hit,#dff-tac button:active{opacity:1 !important}',
    '.dff-editing #touch-ui .dftouch-btn{opacity:1}',
    // update 124: a button with an icon shows the icon in place of its word (the word stays its name for screen readers)
    'html .dff-ic.dff-ic.dff-ic,html #touch-ui .dftouch-btn.dff-ic.dff-ic,html #dff-fight button.dff-ic.dff-ic,html #dff-custom button.dff-ic.dff-ic,html #dff-tac button.dff-ic.dff-ic{color:transparent !important;text-shadow:none !important}',
    '.dff-ic > *{visibility:hidden}',
    '.dff-ic::after{content:"";position:absolute;left:-12px;top:-12px;right:-12px;bottom:-12px;background:var(--dff-ic) center/auto 28px no-repeat;image-rendering:pixelated;pointer-events:none;visibility:visible}',
    '#dff-tac button{position:relative}',
    // update 125: the on-screen controller, and what steps aside for it
    '#dff-pad{display:none}',
    'html.dff-pad.dff-ingame #dff-pad{display:block}',
    'html.dff-pad #dff-fight,html.dff-pad #dff-custom,html.dff-pad #touch-ui > .dftouch-btn{display:none !important}',
    '#dff-pad button{position:fixed;z-index:2147482900;left:0;top:0;padding:0;margin:0;border:0;background:transparent center/100% 100% no-repeat;image-rendering:pixelated;opacity:var(--dff-op,.5);touch-action:none;-webkit-tap-highlight-color:transparent;transform-origin:center}',
    '#dff-pad button.hit{opacity:1 !important;filter:brightness(1.35)}',
    '#dff-pad button.dff-combo-chord{opacity:1 !important;filter:drop-shadow(0 0 9px #ffd678) brightness(1.45)}',
    '#dff-pad button span{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:1px;font:600 10px/1.1 system-ui,sans-serif;color:#f1dfb6;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap;pointer-events:none}',
    '.dff-editing #dff-pad button{outline:2px dashed #c08a3e;outline-offset:3px;opacity:1}',
    // PHONE-FIT: a finger is wider than its aim - a press just outside a cap is still its press
    '#dff-pad button::before,html.dff-pad #dff-actbtn::before,html.dff-pad #dff-mysticbtn::before{content:"";position:absolute;inset:-4px}',
    // ...the Akaviri rings at a thumb's size whatever the HUD's scale, their word close under them
    'html.dff-fit #dff-mystic-hud{transform:none !important;gap:3px;align-items:center}',
    'html.dff-fit #dff-mystic-hud .ma-shout{position:absolute;left:0;right:0;top:63px;margin:0 9px}',
    'html.dff-fit #dff-mystic-hud .ma-sub{max-width:176px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-sizing:border-box}',
    // ...and the HUD's own pieces in the free middle column, none under a button. One the player moved (Alt+U) stays his.
    'html.dff-fit .hud .hud-compass:not([data-hm-len]){width:min(520px,60vw,calc(var(--dff-mid) / var(--hud-scale,1)))}',
    'html.dff-fit .hud .hud-bottom{transform:translateX(-50%) scale(min(var(--hud-scale),var(--dff-hb)))}',
    'html.dff-fit #dff-hud{left:50%;top:auto;bottom:1px;transform:translateX(-50%);white-space:nowrap}',
    'html.dff-fit.dff-ingame .hudstatus:not([data-hm-moved]){left:calc(8px + env(safe-area-inset-left,0px));top:auto;bottom:3px;max-width:var(--dff-side);font-size:11px}',
    'html.dff-fit.dff-ingame .dfparty:not([data-hm-moved]){left:var(--dff-side);right:auto;top:calc(46 * var(--dff-u));bottom:auto;transform:scale(.7);transform-origin:left top;max-height:calc(150 * var(--dff-u) / .7)}',
    'html.dff-fit.dff-ingame .dfparty-title{text-align:left}',
    'html.dff-fit.dff-ingame .evhud:not([data-hm-moved]){left:var(--dff-side);width:230px;transform:scale(.72);max-width:none}',
    // the chat's last lines under the party list and the event board (--dff-chat-top: fitStack)
    'html.dff-fit.dff-ingame .dfchat:not([data-state="open"]):not([data-hm-moved]){left:var(--dff-side);top:var(--dff-chat-top,64px);width:calc(var(--dff-mid) * .7);--dfchat-scale:.86}',
    'html.dff-fit.dff-ingame .dfchat:not([data-state="open"]) .dfchat-peek>:nth-last-child(n+3){display:none}',
    'html.dff-fit.dff-ingame .qtrack:not([data-hm-moved]){right:var(--dff-side);left:auto;top:calc(46 * var(--dff-u));width:230px;transform:scale(.72);transform-origin:right top}',
    'html.dff-fit.dff-ingame .lootbanner-stack:not([data-hm-moved]){left:50%;right:auto;top:calc(34 * var(--dff-u)) !important;transform:translateX(-50%) scale(.75);transform-origin:center top;align-items:center}',
    'html.dff-fit.dff-ingame .rvncard-stack:not([data-hm-moved]){left:50%;right:auto;top:calc(34 * var(--dff-u));transform:translateX(-50%) scale(.75);transform-origin:center top}',
    'html.dff-fit.dff-ingame .wb-boss-bar:not([data-hm-len]):not([data-hm-moved]){width:min(460px,var(--dff-mid))}',
    'html.dff-fit.dff-ingame .helmpanel.touch .helmpanel-bar:not([data-hm-moved]){left:50%;top:calc(30 * var(--dff-u));width:min(340px,var(--dff-mid));max-width:var(--dff-mid);transform:translateX(-50%)}',
    '@media (orientation:portrait){html.dff-fit.dff-ingame .helmpanel.touch .helmpanel-bar:not([data-hm-moved]){width:min(340px,94vw);max-width:94vw}}',
    // HELM-PHONE: at the helm the ship's card stands small in the bottom left corner, the Brace over the hotbar's end; the
    // helm bar has the Spyglass
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-glassbtn{display:none !important}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-plate{left:calc(8px + env(safe-area-inset-left,0px));right:auto;bottom:4px;width:172px;padding:2px 5px 4px;box-sizing:border-box;transform:none;opacity:.92}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-head{display:none}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-plate :is(.dfnaval-ship,.dfnaval-hint,.dfnaval-gun-count,.dfnaval-gun-load){display:none}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-plate .dfnaval-bar{grid-template-columns:30px 1fr;gap:7px;margin:0 5px 2px 0}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-plate .dfnaval-bar-label{font-size:11px;letter-spacing:0;line-height:1}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-plate .dfnaval-track{height:9px}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-rose{display:flex;gap:4px;margin:3px 0 0}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-gun{flex:1 1 0;min-width:0;min-height:0;padding:1px 0 2px}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-gun-side{font-size:0}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-gun-side::after{font-size:11px;letter-spacing:0;text-transform:none;content:"Bow"}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .port .dfnaval-gun-side::after{content:"Left"}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .starboard .dfnaval-gun-side::after{content:"Right"}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .stern .dfnaval-gun-side::after{content:"Stern"}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch .dfnaval-brace{right:var(--dff-side);bottom:104px;width:72px;height:42px;line-height:38px;font-size:12px;letter-spacing:.06em}',
    'html.dff-fit.dff-ingame .dfnaval-hud.touch.aside .dfnaval-card{right:var(--dff-side);bottom:152px}',
    'html.dff-fit.dff-ingame .saddlepanel .saddlepanel-bar:not([data-hm-moved]){left:50%;right:auto;transform:translateX(-50%) scale(.85);transform-origin:center bottom}',
    // ...and the events' own: every tracker of theirs hung on the right edge, under the buttons (the Invasion's stood on
    // Abilities and Attack). They hang in the middle column's right side, under the quest card; the wide bars and the
    // damage chart are drawn no wider than the column.
    'html.dff-fit.dff-ingame :is(.inv-hud,.star-hud,.kt-hud,.eg-hud){right:var(--dff-side);left:auto;top:min(calc(92px + var(--dfquest-h,0px)),calc(46 * var(--dff-u) + 1000 * var(--dfquest-h,0px)));transform-origin:right top}',
    'html.dff-fit.dff-ingame .inv-hud{max-width:var(--dff-mid)}',
    'html.dff-fit.dff-ingame :is(.star-hud,.kt-hud,.eg-hud){width:min(240px,calc(var(--dff-mid) * .86));padding:6px 9px 7px;transform:scale(.76)}',
    'html.dff-fit.dff-ingame body:has(.wb-boss-bar:not([style*="display: none"])) :is(.inv-hud,.star-hud,.kt-hud,.eg-hud){top:max(calc(92px + var(--dfquest-h,0px)),calc(120 * var(--dff-u)))}',
    'html.dff-fit.dff-ingame .eg-spire .eg-col{left:auto;right:var(--dff-side);top:calc(46 * var(--dff-u));transform:scale(.76);transform-origin:right top;align-items:flex-end}',
    'html.dff-fit.dff-ingame .sg-hud{top:calc(34 * var(--dff-u));width:calc(var(--dff-mid) / .8);max-width:none;transform:translateX(-50%) scale(.8);transform-origin:center top;white-space:pre-wrap}',
    'html.dff-fit.dff-ingame .sg-hud .sg-card{width:auto;max-width:none;margin-top:8px}',
    'html.dff-fit.dff-ingame .sg-hud .sg-self{position:static;margin-top:3px;text-align:center}',
    'html.dff-fit.dff-ingame .arena-hud{width:calc(var(--dff-mid) / .74);max-width:none;transform:translateX(-50%) scale(.74);transform-origin:center top}',
    'html.dff-fit.dff-ingame .arena-session-btn{right:var(--dff-side);top:calc(46 * var(--dff-u))}',
    'html.dff-fit.dff-ingame :is(.wb-gate-banner,.dffreeze,.dfduel-toast){max-width:var(--dff-mid);box-sizing:border-box}',
    'html.dff-fit.dff-ingame .wb-dmg-chart{left:50%;right:auto;bottom:calc(92 * var(--dff-u));max-width:calc(var(--dff-mid) / .86);transform:translateX(-50%) scale(.86);transform-origin:center bottom}',
    'html.dff-nonames #dff-pad button span,html.dff-nonames #dff-actbtn>span,html.dff-nonames #dff-mysticbtn>span{display:none !important}',
    // update 129: the abilities wheel - update 127's rose look, smaller, round the finger
    '#dff-wheel{display:none;position:fixed;inset:0;z-index:2147483200;touch-action:none}',
    'html.dff-wheel-open #dff-wheel{display:block}',
    '#dff-wheel .box{position:absolute;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(8,8,10,.8) 52%,rgba(8,8,10,.55) 64%,rgba(8,8,10,0) 72%)}',
    '#dff-wheel .ring{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:2px solid rgba(125,116,96,.55);border-radius:50%;pointer-events:none}',
    '#dff-wheel .gem{position:absolute;left:50%;top:50%;width:16px;height:16px;transform:translate(-50%,-50%) rotate(45deg);background:linear-gradient(135deg,#f3ef2c,#c08a3e);border:2px solid #2a2420;box-shadow:0 0 0 2px #7d7460;pointer-events:none}',
    '#dff-wheel .item.live{color:#9fd6ff}',
    '#dff-wheel .title{position:absolute;left:50%;top:calc(50% + 18px);transform:translateX(-50%);color:#7d7460;font:600 8px/1 system-ui,sans-serif;letter-spacing:.25em;text-transform:uppercase;text-shadow:1px 1px 0 #000;pointer-events:none}',
    '#dff-wheel .item{position:absolute;transform:translate(-50%,-50%);width:76px;padding:3px 2px;background:none;border:0;color:#c5bda2;text-align:center;text-transform:uppercase;letter-spacing:.08em;text-shadow:1px 1px 0 rgba(0,0,0,.9);font:600 9px/1.15 system-ui,sans-serif;touch-action:none}',
    '#dff-wheel .item b{display:block;font-size:14px;letter-spacing:.12em;color:#e8dcc0}',
    '#dff-wheel .item span{display:block;max-height:2.4em;overflow:hidden}',
    '#dff-wheel .item small{display:block;font-size:8px;color:#9a9486;letter-spacing:.04em;text-transform:none}',
    '#dff-wheel .item i{display:block;width:7px;height:7px;margin:0 auto 2px;transform:rotate(45deg);border:2px solid #7d7460}',
    '#dff-wheel .item.short{width:58px}',
    '#dff-wheel .item.short b{font-size:12px;letter-spacing:.08em}',
    '#dff-wheel .item.dim{opacity:.5}',
    // update 131: the rose held open by the dial button, and the hotbar slot box
    'html.dff-dialhold #dff-pad{display:block !important}',
    'html.dff-dialhold #dff-pad button:not(.dff-holding){visibility:hidden}',
    '#dff-slots{display:none;position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);transform:translateX(-50%);z-index:2147483100;gap:6px;padding:8px 10px;background:rgba(10,12,14,.82);border:2px solid rgba(125,116,96,.7);box-shadow:0 0 0 2px #000,0 4px 12px rgba(0,0,0,.6);pointer-events:none}',
    'html.dff-slots-open #dff-slots{display:flex}',
    // update 132: the dedicated boxes, in the compass rose's look
    // update 132/134: the boxes, minimal - a dim glass card by the button, plain words, a gold wash when pressed
    '#dff-pop{display:none;position:fixed;left:50%;top:50%;z-index:2147483150;max-width:min(460px,60vw);max-height:80vh;overflow:auto;padding:6px;background:rgba(10,12,17,.92);border-radius:12px;contain:layout style;touch-action:none}',
    'html.dff-pop-open #dff-pop{display:block}',
    '#dff-pop .h{color:#8a826c;font:600 9px/1 system-ui,sans-serif;letter-spacing:.25em;text-transform:uppercase;margin:4px 6px 4px}',
    '#dff-pop .g{display:grid;grid-template-columns:repeat(2,minmax(92px,1fr));gap:2px;margin-bottom:4px}',
    '#dff-pop.k-ride .g{grid-template-columns:repeat(4,minmax(80px,1fr))}',
    '#dff-pop .g button{min-height:44px;padding:4px 8px;background:transparent;border:0;border-radius:8px;color:#e2d9bd;font:500 12px/1.1 system-ui,sans-serif;text-align:left;text-shadow:0 1px 2px rgba(0,0,0,.8);touch-action:none}',
    '#dff-pop .g button.hit{background:rgba(243,239,44,.16);color:#f3ef2c}',
    '#dff-pop .x{display:none}',
    // update 133: with the controller on, the Tool button goes (the Console button's box opens the tools); the panel closes itself
    'html.dff-pad:not(.dff-editing) #dff-fn{display:none !important}',
    '#dff-panel-x{position:absolute;right:6px;top:6px;width:42px;height:40px;border:0;border-radius:10px;background:rgba(14,16,19,.8);color:#eee;font:700 16px/1 system-ui,sans-serif;z-index:2}',
    '#dff-panel #dff-tabs{margin-right:52px}',   // PANEL-TABS: the tabs end before the X, not under it
    '#dff-slots .slot{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:2px solid #3a342c;background:rgba(40,44,52,.9);color:#c5bda2;font:700 16px/1 system-ui,sans-serif;text-shadow:1px 1px 0 #000}',
    '#dff-slots .slot.on{border-color:#f3ef2c;color:#f3ef2c;background:rgba(93,77,12,.6);box-shadow:0 0 0 2px #5d4d0c}',
    '#dff-wheel .item.on,#dff-wheel .item:active{color:#f3ef2c;text-shadow:1px 1px 0 #5d4d0c;opacity:1}',
    '#dff-wheel .item.on b,#dff-wheel .item:active b{color:#f3ef2c}',
    '#dff-wheel .item.on i{background:#c08a3e;border-color:#f3ef2c}',
    '.dff-editing .dff-sel{outline:3px solid #e9e4d9 !important}',
    '#dff-editbar .sel{display:none;align-items:center;gap:8px;border-left:1px solid #2b323b;padding-left:8px}',
    '#dff-editbar .sel.on{display:flex}',
    '#dff-editbar .sel b{max-width:110px;overflow:hidden;text-overflow:ellipsis}',
    '#dff-editbar .sel small{color:#9a9486;font-size:11px}',
    '#dff-editbar:has(.sel.on) > span{display:none}',
    '#dff-editbar .sel input{width:80px}',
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
  var LAYOUT_KEY = 'dff.android.layout', LAYOUT_OLD_KEY = 'dff.android.layoutOld';
  var NAMES_KEY = 'dff.android.names';   // PHONE-FIT: '0' hides the words under the buttons
  var LAYOUT_DEFAULT = {
    opacity: 0.5, size: 1,   // update 123: see-through by default (was 0.8)
    pos: { fn: [0.072, 0.22], tech: [0.93, 0.14], atk: [0.92, 0.34], block: [0.93, 0.55], mysticbtn: [0.94, 0.26], mystichud: [0.68, 0.14], focushud: [0.5, 0.78],
      // update 125: the on-screen controller
      p_Y: [0.885, 0.48], p_X: [0.82, 0.62], p_B: [0.95, 0.62], p_A: [0.885, 0.76], p_RT: [0.84, 0.1], p_RB: [0.84, 0.26],
      p_LT: [0.19, 0.1], p_LB: [0.19, 0.26], p_Up: [0.2, 0.47], p_Left: [0.14, 0.59], p_Right: [0.26, 0.59],
      p_Down: [0.2, 0.71], p_Start: [0.56, 0.2], p_Select: [0.44, 0.2], p_Console: [0.33, 0.2], p_Abil: [0.75, 0.4], p_Dial: [0.33, 0.42],
      // NET-BTN: clear of the touch buttons and of the on-screen controller
      n_chat: [0.26, 0.4], n_social: [0.26, 0.2], n_here: [0.5, 0.34] },
    op: {},      // per-button opacity: key -> 0.1..1 (missing = use the global one)
    sz: {},      // update 122: per-button size: key -> 0.5..2 (x the global size)
    fit: 1,      // PHONE-FIT: the places are worked out from the screen (0: the ones saved before it, as they were)
    own: {},     // PHONE-FIT: the buttons the player moved himself: key -> 1
    preset: 'pad',
    custom: []   // buttons the player added: {id, label, target, pos: [x, y]}
  };
  function okPos(p) { return p && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); }
  // PHONE-FIT: WHERE THE CONTROLLER'S BUTTONS STAND. A place kept as a share of the screen put LT on LB and the d-pad on
  // the clock, because a button's size was fixed and the page's is not: the same phone is 780 or 960 px wide by its
  // "Screen zoom". So one measure serves both: a unit is 1/360 of the screen's height - on a phone about 0.18 mm, so 48 of
  // them are a thumb's 9 mm whatever the zoom - and a button stands so many units in from its side and up from the foot
  // (a tablet's hands hold it low). A button the player moves is his (layout.own) and stays where he put it.
  // [side, units in from that side, units down from the top of a phone's 360]
  var FIT = {
    pad: {   // the controller: shoulders in the corners, the d-pad left, A B X Y under the right thumb, the menus on top
      p_LT: ['L', 46, 42], p_LB: ['L', 46, 118], p_Start: ['L', 106, 34], p_Console: ['L', 152, 34], p_Select: ['L', 198, 34],
      p_Dial: ['L', 112, 106], p_Up: ['L', 190, 126], p_Left: ['L', 146, 170], p_Right: ['L', 234, 170], p_Down: ['L', 190, 214],
      p_RT: ['R', 46, 42], p_RB: ['R', 46, 118], mystichud: ['R', 156, 39], p_Abil: ['R', 112, 106], mysticbtn: ['R', 166, 106],
      p_Y: ['R', 112, 176], p_X: ['R', 160, 222], p_B: ['R', 64, 222], p_A: ['R', 112, 268],
      n_social: ['R', 152, 322], n_chat: ['R', 198, 322], n_here: ['C', 0, 118]
    },
    thumb: {   // for two thumbs: everything a fight needs round the right thumb, Attack the biggest
      p_RB: ['R', 82, 276, 1.45], p_LT: ['R', 162, 292], p_LB: ['R', 164, 224, 0.9], p_Y: ['R', 44, 196, 0.95], p_A: ['R', 104, 196, 0.95],
      p_X: ['R', 44, 124, 0.9], p_RT: ['R', 104, 124, 0.9], p_B: ['R', 218, 240, 0.9],
      mystichud: ['R', 110, 39], p_Abil: ['R', 158, 106], mysticbtn: ['R', 212, 106],
      p_Start: ['L', 40, 34], p_Console: ['L', 86, 34], p_Select: ['L', 132, 34], p_Dial: ['L', 46, 106],
      p_Up: ['L', 190, 66], p_Left: ['L', 146, 110], p_Right: ['L', 234, 110], p_Down: ['L', 190, 154],
      n_social: ['L', 178, 322], n_chat: ['L', 224, 322], n_here: ['C', 0, 118]
    }
  };
  var FIT_KEY = /^(p_|n_)|^(actbtn|mysticbtn|mystichud)$/;   // the buttons it places
  var FIT_MID = 262;   // units: where the free middle column begins, on either side
  // how much bigger a button is drawn now than before, so the old places come back at their old size
  var OLD_SIZE = { p_Y: 50 / 48, p_X: 50 / 48, p_B: 50 / 48, p_A: 50 / 48, p_RB: 70 / 64, p_LB: 70 / 64, p_RT: 56 / 52, p_LT: 56 / 52, p_Up: 48 / 44, p_Down: 48 / 44,
    p_Left: 48 / 44, p_Right: 48 / 44, p_Start: 40 / 38, p_Select: 40 / 38, p_Console: 44 / 40, p_Abil: 56 / 46, p_Dial: 56 / 46, mysticbtn: 56 / 46,
    n_chat: 48 / 40, n_social: 48 / 40 };
  function fitUnit() {
    var W = window.innerWidth || 780, H = window.innerHeight || 360;
    // the keyboard up shortens the page: never less than a long phone's own height
    return Math.max(0.8, Math.min(1.4, Math.max(H, W * 0.4) / 360, W / 640));
  }
  function fitted() { return !!layout.fit && padOn(); }
  function fitSpot(key) {
    var f = FIT[layout.preset] || FIT.pad;
    return f[key] || FIT.pad[key] || null;
  }
  // a fitted button's centre, as a share of the screen (what the layout keeps)
  function fitPos(key) {
    var d = fitSpot(key);
    if (!d) return null;
    var W = window.innerWidth || 780, H = Math.max(window.innerHeight || 360, W * 0.4), u = fitUnit();
    var x = d[0] === 'L' ? d[1] * u : d[0] === 'R' ? W - d[1] * u : W / 2 + d[1] * u;
    return [x / W, (H - (360 - d[2]) * u) / (window.innerHeight || 360)];
  }
  // Update 71: the game's menus (main menu, settings, About, pause menu) drawn smaller to fit a phone. Auto: the
  // screen's height over 520 px (a 390 px tall landscape phone gets 75%), or the size set in Tool > Layout.
  // BUTTON SKINS (update 115): art from three packs the user supplied, embedded as data URIs.
  //   Pixel RPG: "UI asset pack Demo" by Franuka (https://franuka.itch.io/), with its FantasyRPGtext font.
  //   Fantasy border: "Fantasy UI Borders" by Kenney (www.kenney.nl), CC0, recoloured gold.
  //   Travel book: "Complete UI Book Styles Pack" (free) by Crusenho (https://crusenho.itch.io), scaled x2.
  var SKIN_ART = {
    rpgBtn: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIoAAAAnCAYAAADQBdBUAAABMUlEQVR4Xu3cMa4BYRTFcSPT6ahptIJQKC1BYg0a0VnAK94CtBprkNiARKkgiFZDTacminfdeckkR1R8/19FYia+yck9M5PMRBmn22zf/HeEbbpaRH9HIBv2oYCKoEAS+7oZtMq2UaFRsc+1/FHaGT7T9lKyP35e7/0i7FSEiQIJQYEk9r/ydeNH0FzaFT7Xs258BjLLgy2JiQIJQYEkUT3/zngRoLQMMFEgISiQSFc9CAdXPXgL1QMJQYGEoEBCUCDhhhsSuOGGt1A9kBAUSAgKJAQFksRVz+50tY2qxZy0A3wXnwGPiQIJQYEkUT0eNRSOtLqhevAyqgeS1OpJqyGEiYkCCUGBJNpMRvbE+u94Jm2EMPz0O7ZQJgokBAUSe0fXg68hoN4b8g43vIbqgeQOY6s71tD7s6YAAAAASUVORK5CYII=',
    rpgBtnHit: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAAAqCAYAAABcF9KrAAABOklEQVR4Xu3cwU0CURQFUDDYgKEECtClWyMVWA8r6rECjFuXWgAlEBtwgXEz8ybhJ8QLiTLnrEgmzMDk5t35s/jTScP+c71vHWN8pjer6aF/fTW+W8EpCRCRWf12ra2n5Ut0Yi5LzUatMxOIiAARmbVqa/Ww6058e7/sLzK/iy7IH7d7737gx9um+1wfaWpmTCAiAkRksAqram3VUTaZ9GONyzZ4dHntq60ygYgIEJFmhQ1rizEaZmB+8BaYQEQEiMgvVmGMhVUYZ6fCiAgQEQEiIkBEvEikyYtEzk6FEREgIgJERICINFdh2+11d+LF4iu6CP9TzUCLCUREgIg0K6xSZ+NxTG1VJhARASJyVIW16gxMICICRGSw750Npmh53jx2h2wwxcmoMCIHt279YZtfKtv8chYqjMg3PIVIMGQIyocAAAAASUVORK5CYII=',
    rpgBtnDown: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIoAAAAnCAYAAADQBdBUAAABPUlEQVR4Xu3cTUrDUBTF8bziyFJIEQelW3AQ6AJcgtA1OHHqAhy4gE6ddA2CSygdFzLoDoofUMSC6NTSgdf7oIETHIX7/42S0oQmHN7pC+GlwplOLn/8PmJ7XC3S7x3oxb4VUBEUSJKvm+HpQDoIMXx8f9qFMqJAQlAgOfHfuij7tntejW179L6TToZuej0r7Ydv62fbXlI9aIvqgSSrHl83fgjaSqdCZ22+jv7lKF7e7HNGFEgICiRZ9fi6QUxNGWBEgYSgQCLNehCHn/ky60FrVA8kBAUSggIJQYGEB27I8MAN/0L1QEJQICEokBAUSLJZz3r396aTf9EacfgMeIwokBAUSLLq8aihOJrqhupBa1QPJKmez2zxnPuHJ+kgxHB3c2UXyogCCUGBxNboOvA1BFTXt6zhhnaoHkj2zbw/Gdjda3UAAAAASUVORK5CYII=',
    rpgSq: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAnCAYAAABEz7vjAAAA+klEQVR4XmNkQAJBxvb/kflDDaw7e5AR5mamoeZ4YsGw9RgLcvLLNleGB4iwkQ6crS/0iNiAogu4+E4Obs/bc1eQ7YRnpWEbY8PWYyzI8Yic/JCjeB9dEhgpAJH8kN3McPIu3JBhG2PD1mMoSRGthBkSAJebh22MDVuPEVUqDmYwWioOFzBs89iox4YaGK2ghxoYzWNDDYzG2FADKKXipcdf4e7Xk+UeEn5BdjMyGE2KQw2gJEVkMJiTJa7kN5oUhzLAmRRxJcuhAkZLxaEGGC/M6YPPUDRN3zjU3I8C6jL94fzRpDjUAHzOFgSQk+VQBAYpRaNz0EMWAAArdTvWJ/nBNgAAAABJRU5ErkJggg==',
    rpgSqHit: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAqCAYAAADvczj0AAABCklEQVR4Xu2asQ3CMBBFYxQWQBkhA0BJi8gEzJOKeZggiJYSBsgIEQtQBNHY35IPRSiKbP97VaQ0933Ppyi2KQTG13mU3qWA2bQmVOcqheLnhC5wiauHGp+a65wLuziYBfWm6zBd4FLSuD0MVsPtvnFKVrvF9fzJ8LCvn/fOPuOWxIx0HaYL7E1pBDVGVYrCaRMb3ta7OdURug7TBRaV9jVOA7/mKlg0XYfpAv8xpeNFp3QAOqU1cO7QdVg/PHKHTmkNnDt0HRandN+vbbPr+p1E47FmCboO0wUWlUZi1nuKxvoTj4lJSkt6pwjd0KIL7N2DyOlA/NId7Y7TA3Emgld7vui1pUygm9IfZDBIMGN3Tv8AAAAASUVORK5CYII=',
    keRect: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAA4klEQVR4Xu2ZsQ2DQAxFOUQdRWKIrMAI7JD5skNGyAoZIlKUBaDyiVgypvF9WfxXQnG+e7YLu7wf89LtcLs/y97/aLz4+ugAoilyQ/3S3s1bY8WX3sDgvSRrIJhqwMv5y3V8Bcfyx+/7mbYfrPjS10Dt8VY3EtAGBB1negNmF2r94hp9vq4JIb0BXgANDaChATQ0gIYG0NAAGhpAQwNoaAANDaChATQ0gIYG0JizUT2LbD0rtWahmvQpVLeUFrIjQxnwNkfpDdQa8PbER3MyivPuib0cRJO+Bg53IRReBqQ3sALMXFbSl2Gk/AAAAABJRU5ErkJggg==',
    keRectHit: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAA3klEQVR4Xu2awQ2DMAxFCWIFlugQqFMhRkCdquoQXYIh6MkILBn34nws/rsRDjh5dg42Zf1Oa3NCeczl7H00XnxtdADRFNmhPmlv57Wx4ktvoPNOkjUQzGbAy/n3a1iCYznwHD/9fsGKL38NSI5btxEa6/aR9fwGrBOunfMa/X1dE0J6A9wAGhpAQwNoaAANDaChATQ0gIYG0NAAGhpAQwNoaAANDaAxe6O6F1m7V2r1QjXpU6jTkw/9fNUZmcSZ34DklDcn/jcno7jvnNibXqJJXwPbvxIWV72FhPQGfmC7WQ8ebNVgAAAAAElFTkSuQmCC',
    keRound: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABD0lEQVR4Xu2a2w3CMAxFKeIbITEEKzACOzAfOzACKzBEJcQCID6C4KIrOyipE9fns+rD7nFcNcmwAK6nwwOPtcTueB4+41m2FNw/rNhFmGkyg8dLw57DKqN/AywzifVme5HOyeF+G/ea8zHe/g2krFnNW4FvmsXnx4C2G9UmtxL8GJC6Uemug+D9sSv5/Q6wLtQK7MufjPgZA4nata6FxYFjo3sDkYA1YcCaMGBNGLAmDFgTBqwJA9aEAWvCgDU/6wNslnjqf2UWB9J9Cb0NsJmv2isyEiyuhB8D0qww1mTpMSHV/HzXB6SVktJINT+fLiSNidpon99/F9Jmikhdoxbu9kp87fx4kdsFpsadgSe0E3lZgJlXwAAAAABJRU5ErkJggg==',
    keRoundHit: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABDElEQVR4Xu2a0Q3CMAxECWIFlmAIxFSIERBTIYZgCYYo4sMIjE6XoCSuU7/Pqqh2n3sVSdNKMd1Pkz42J9LunD7rWc+puH/YoB/pTsWMPl4bdB00Gf4NoM4Y18v+wc4p4XC8bXPO1/X6NyBdo5m3Qt9pVN84BnLTqDWlk+DeQGIpJHekduowJJVYfe4NwBSaC+jNL2bGMSD0nnUEqkO/sd0biAasCQPWhAFrwoA1YcCaMGBNGLAmDFgTBqz52R9Aq8S9/yujOjTuR+htAK2AoXWZXqC6hHEMsFVhPZO1nwk288vdH2A7JbVhM7+cFGLPRGtyr+8/hXI71bDUaMVw30p8ffnxojQFejOcgSc/DXjAUsA/jwAAAABJRU5ErkJggg==',
    bkBtn: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA+CAYAAAB3NHh5AAAApklEQVR4Xu3bwQ1AMABGYRU79GYWZjGXWZjFrVOQSCrRS899fd/Zwe+JUw2DpJaFfPPbst4tD6nZz+PdOtYupAll2Ssl1MY5xt+e7gpPeT6tbLkrl+6usIPpLExnYToL01mYzsJ0FqazMJ2F6SxMZ2E6C9NZmM7CdBamszCdheksTGdhOgvTWZjOwnQWpvvOS+fzxLRz056IL1/h8onQdPfR8r8lugeDbxanGQNxogAAAABJRU5ErkJggg==',
    bkBtnHit: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA+CAYAAAB3NHh5AAAAoElEQVR4Xu3bsQ2AIBQAUTTuQOcsOotzOYvOYscUmphQiKWJmuPeAMDPtfwQJEnSV5p88TSM+1ePeMO8Lues7RuX/UlTlt1S+tP7HutjvJxRXeEuj08rW86VS1dX2IHpLExnYToL01mYzsJ0FqazMJ2F6SxMZ2E6C9NZmM7CdBamszCdheksTGdhOgvTWZjOwnQWprvtPND+Ted/0tXuPBzDHBYDKhdS5QAAAABJRU5ErkJggg==',
    rpgFont: 'data:font/ttf;base64,AAEAAAAKAIAAAwAgT1MvMmOhJgoAAACsAAAAYGNtYXCQU/9nAAABDAAAASxnbHlmy00b6AAAAjgAAEAkaGVhZCpVwicAAEJcAAAANmhoZWEOAgfZAABClAAAACRobXR4Yw36AAAAQrgAAANibG9jYXaehlAAAEYcAAABtG1heHAA4wA6AABH0AAAACBuYW1lcAvORAAAR/AAAAQicG9zdAADANkAAEwUAAAAIAACBAQBkAAFAAQEAAQAAAD/bgQABAAAAAQAAGYBmQAAAAAGAAAAAAAAAIAAAC9AAABKAAAAAAAAAABQWEZHAEAAIPsCBwD+AAEABwACAAAAAAEAAAAAAwAEAAAAACAAAQAAAAIAAAADAAAAFAADAAEAAAAUAAQBGAAAAEIAQAAFAAIAfgCjAKYAqQCsALUAtwC5ALsA7wD/ATEBUwFhAXgBfgGSAscC2gLdIBQgGiAeICIgJiAwIDogRCCsISIiEvsC//8AAAAgAKAApQCoAKsArgC3ALkAuwC/APEBMQFSAWABeAF9AZICxgLYAtwgEyAYIBwgIiAmIDAgOSBEIKwhIiIS+wH////i/8H/wP+//77/vf+8/7v/uv+3/7b/hf9l/1n/Q/8//yz9+f3p/ejgs+Cw4K/grOCp4KDgmOCP4Cjfs97EBdYAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAQAAAAIABAAAAwAJAAApAREhESEZASERAQABAP8AAQD/AAEAAQABAAEA/wAAAAACAAACAAMABAAABQALAAARIRkBIREBIRkBIREBAP8AAgABAP8AAgABAAEA/wD/AAEAAQD/AAAAAAIAAP8ABQAEAAAbAB8AADEhESERIREhESERIREhESERIREhESERIREhESkBESERAQABAAEAAQABAP8AAQD/AP8A/wD/AP8AAQD/AAIAAQD/AAEA/wABAAEAAQABAAEA/wABAP8A/wD/AAEA/wAAAAABAAD/AAMABQAAFQAAMSERIREhGQEhESERIREhGQEhESERIQEAAQABAP8AAQD/AP8A/wABAP8A/wABAAEAAQABAAEAAQD/AP8A/wD/AAAAAAYAAAAABAAEAAADAAcACwAPABMAFwAAMSERIREhESEBIREpAhEhASERIREhESEBAP8AAQD/AAEAAQD/AAEAAQD/AAEAAQD/AAEA/wABAAIAAQD9AAEAAQD9AAEAAgABAAAAAAAEAAAAAAUABAAACwAPABUAGQAAMSkDESERKQERIREhESkDESkBASERIQEAAQABAAEA/wD/AP8A/wABAP8AAQABAAEA/wD/AAMAAQD/AAEAAQD/AAEAAQABAP0AAQAAAAABAAACAAEABAAABQAAESEZASERAQD/AAIAAQABAP8AAAMAAAAAAgAEAAAFAAkADQAAESEZASERASERIREhESEBAP8AAQABAP8AAQD/AAEAAQABAP8A/gABAAIAAQAAAAADAAAAAAIABAAAAwAHAA0AADEhESERIREhASEZASERAQD/AAEA/wABAAEA/wABAAIAAQD9AAEAAQD/AAADAAADAAMABgAAAwANABEAABEhESERIREhESERKQIBIREhAQD/AAEAAQABAP8A/wD/AAIAAQD/AAMAAQABAP8AAQABAP0AAQAAAAAAAQAAAAADAAMAAAsAABEhESERIREhESERIQEAAQABAP8A/wD/AAEA/wABAAEAAQD/AAAAAAIAAP8AAgABAAADAAcAABEhESkCESEBAP8AAQABAP8A/wABAAEAAAABAAABAAMAAgAABwAAESkCESkCAQABAAEA/wD/AP8AAQABAAABAQAAAAIAAQAAAwAAKQERIQEAAQD/AAEAAAAABAAAAAAEAAQAAAMABwALAA8AADEhESkCESkCESkCESEBAP8AAQABAP8AAQABAP8AAQABAP8AAQABAAEAAQAAAAQAAAAAAwAEAAAFAAkADQATAAARIRkBIREBIREhESERIQEhGQEhEQEA/wABAAEA/wABAP8AAQABAP8AAQABAAEA/wD+AAEAAgABAP0AAQABAP8AAAEAAAAAAgAEAAALAAARIRkBIRkDIREhAQABAP8A/wACAP8A/wABAAEAAQABAP8AAAMAAAAAAwAEAAAJAA8AEwAAMSkCESERKQEZASkBESkBASERIQEAAQABAP8A/wD/AAEAAQD/AP8AAgABAP8AAQABAP8AAgABAP4AAQAAAAAAAgAAAAADAAQAAAUAEQAAMSkBESkBESERIREhGQIpAgEAAQD/AP8AAQABAAEA/wD/AP8AAQACAP8A/wABAAEAAQAAAAABAAAAAAMABAAAEQAAESkBESEZAyEZASEZASEZAQEAAQABAP8A/wD/AAEA/wABAAEAAQABAP8A/wABAAEA/wD/AAAAAAIAAAAAAwAEAAAJABMAADEpAhkBIREpAREpAREhESkCEQEAAQABAP8A/wD/AAEAAQABAP8A/wD/AAEAAQD/AAEAAQABAP8AAAIAAAAAAwAEAAALABEAADEpAhkBKQERIRkBASkBESkBAQABAAEA/wD/AP8AAQABAAEA/wD/AAEAAQABAP8A/wACAAEAAAAAAAIAAAAAAwAEAAAJAA8AABEpAREhGQEpAgEhGQEhEQEAAQABAP8A/wD/AAEAAQD/AAMA/wABAAEA/AABAAEA/wAAAAAAAgAAAAADAAQAAA0AEQAAMSkCGQMpAhkCIREhEQEAAQABAP8A/wD/AAEAAQABAAEAAQABAP8A/wD/AAEA/wAAAAIAAAAAAwAEAAAFABEAADEpAREpAREpAREhGQIpAhEBAAEA/wD/AAEAAQABAP8A/wD/AAEAAQD/AAEAAQABAP8AAAAAAgEAAAACAAMAAAMABwAAKQERIREhESEBAAEA/wABAP8AAQABAAEAAAMAAP8AAgADAAADAAcACwAAESERKQIRIREhESEBAP8AAQABAP8AAQD/AP8AAQABAAEAAQAAAAAAAwAAAAACAAMAAAMABwALAAARIREhASERIREhESEBAP8AAQABAP8AAQD/AAEAAQD+AAEAAQABAAACAAAAAAMAAwAABwAPAAAxKQIRKQIRKQIRKQIBAAEAAQD/AP8A/wABAAEAAQD/AP8A/wABAAEAAQAAAAADAAAAAAIAAwAAAwAHAAsAADEhESERIREhASERIQEA/wABAP8AAQABAP8AAQABAAEA/gABAAAAAAIAAAAAAwAEAAAJAA0AABEhESkBGQEpAgEhESEBAAEAAQD/AP8A/wABAAEA/wADAP8AAQABAPwAAQAAAAUAAAAABQAFAAADAAcAFQAdACUAABEhESERIREhASkCESEZASkBESERIREpAhEpAgEhGQIhGQEBAP8AAQD/AAEAAQABAAEA/wD/AP8AAQD/AAEAAQABAP8A/wD/AAMAAQD/AAEAAQABAAEA/AABAAEAAQD/AP8AAwABAPwAAQABAAEA/wD/AAACAAAAAAMABAAADwATAAAxIREhESEZAiERIREhGQEBIREhAQABAAEA/wD/AP8AAQABAP8AAQD/AAEAAQABAP8AAQD/AP8AAgABAAAAAgAAAAADAAQAAA0AEQAAMSkCGQIhESkBGQIhESERAQABAAEA/wD/AP8AAQABAAEAAQABAAEA/wD/AP8AAQD/AAAAAAADAAAAAAMABAAABQALABEAABEhGQEhEQEpAREpAREpAREpAQEA/wABAAEAAQD/AP8AAQABAP8A/wABAAEAAQD/AP4AAQACAAEAAAAAAgAAAAADAAQAAA0AEwAAMSkBESEZASERKQEZAikBGQEhEQEAAQD/AAEA/wD/AAIAAQD/AAEAAQABAAEA/wD/AP8AAQABAP8AAAAAAAEAAAAAAwAEAAARAAAxKQIRKQERIREhESkCGQIBAAEAAQD/AP8AAQABAP8A/wD/AAEAAQABAAEA/wD/AP8AAAABAAAAAAMABAAADwAAMSERIREhESkBESkCGQIBAAEA/wABAAEA/wD/AP8AAQABAAEAAQD/AP8A/wAAAAADAAAAAAMABAAABQANABMAABEhGQEhEQEpARkBIREhESkBESkBAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQABAP8A/gABAAEA/wACAAEAAAEAAAAAAwAEAAATAAAxIREhESEZAyEZASEZASEZAgEAAQABAP8A/wD/AAEA/wABAAEAAQABAP8A/wABAAEA/wD/AP8AAAAAAAEAAAAAAQAEAAAJAAAxIRkDIRkCAQD/AAEAAQABAAEA/wD/AP8AAAACAAAAAAMABAAABQANAAAxKQERKQMZAiEZAQEAAQD/AP8AAgABAP8AAQABAAEAAQD/AP8AAAAAAAMAAAAAAwAEAAALAA8AFQAAMSERIREhGQEhGQIBIREhESEZASERAQABAP8A/wACAAEA/wABAP8AAQABAAEAAQD/AP8A/wD/AAEAAQABAAEA/wAAAAEAAAAAAwAEAAANAAAxKQIRKQEZAiEZAgEAAQABAP8A/wD/AAEAAQABAAEA/wD/AP8AAAADAAAAAAUABAAACwAPABsAADEhGQEhESERIRkCKQERKQIZASEZAyERIQEAAQD/AP8AAgABAP8AAQABAAEA/wD/AAEAAQABAAEA/wD/AP8AAQD/AP8AAQABAAEAAQD/AAACAAAAAAQABAAACwAXAAAxIRkBIREhESEZAikBESEZAyEZASEBAAEA/wD/AAIAAQABAP8A/wABAAEAAQABAP8A/wD/AP8AAQABAAEAAQD/AP8AAAAEAAAAAAQABAAABQALABEAFwAAESEZASERASkBESkBESkBESkBASEZASERAQD/AAEAAQABAP8A/wABAAEA/wD/AAIAAQD/AAEAAQABAP8A/gABAAIAAQD9AAEAAQD/AAACAAAAAAMABAAADQARAAAxIREhESERIREpARkCASERIQEAAQD/AAEA/wD/AAIAAQD/AAEAAQABAAEA/wD/AP8AAQABAAAAAAADAAAAAAQABAAABQARABcAABEhGQEhEQEpAhkCIREhESERKQERKQEBAP8AAQABAAEAAQD/AP8A/wABAAEA/wD/AAEAAQABAP8A/gABAAEAAQD/AP8AAgABAAAAAAMAAAAAAwAEAAANABEAFQAAMSERIREhESERKQEZAgEhESERIREhAQABAP8AAQD/AP8AAgABAP8AAQD/AAEAAQABAAEA/wD/AP8A/wABAAEAAQAAAAMAAAAAAwAEAAAJAA0AEwAAMSkCGQEpAREhESERKQMRKQEBAAEAAQD/AP8A/wABAP8AAQABAAEA/wD/AAEAAQD/AAEAAQABAAAAAAABAAAAAAMABAAADQAAESEZAiEZAiERKQIBAAEAAQD/AP8A/wADAP8A/wD/AAEAAQABAAEAAAAAAAEAAAAAAwAEAAATAAAxKQIZAyEZAiEZAiEZAgEAAQABAP8A/wD/AAEAAQABAAEA/wD/AP8AAQABAAEA/wD/AP8AAAAAAwAAAAADAAQAAAcACwATAAARIRkCIRkBASERKQIZAiEZAQEA/wABAAEA/wABAAEA/wABAAEAAQABAP8A/wD+AAEAAQABAAEA/wD/AAAAAAAFAAAAAAUABAAABwALABEAFQAdAAARIRkCIRkBASERKQIZASERASERKQIZAiEZAQEA/wABAAEA/wABAAEA/wABAAEA/wABAAEA/wABAAEAAQABAP8A/wD+AAEAAQABAP8A/gABAAEAAQABAP8A/wAABQAAAAADAAQAAAMABwANABEAFQAAMSERIREhESEBIRkBIREBIREhESERIQEA/wABAP8AAQABAP8AAQABAP8AAQD/AAEAAgABAP0AAQABAP8A/gABAAIAAQAAAAADAAAAAAMABAAABQALABEAABEhGQEhEQEhGQEhEQEhGQEhEQEA/wABAAEA/wABAAEA/wACAAEAAQD/AP0AAQABAP8AAQABAAEA/wAAAgAAAAADAAQAAAkAEwAAMSkCESERIREhESkBESEZASkCAQABAAEA/wD/AP8AAQABAAEA/wD/AP8AAQABAP8AAgD/AAEAAQAAAQAAAAACAAQAAA0AADEpAREhGQEhESkBGQIBAAEA/wABAP8A/wABAAEAAQABAP8A/wD/AAAAAAAEAAAAAAQABAAAAwAHAAsADwAAESERIQEhESEBIREhASERIQEA/wABAAEA/wABAAEA/wABAAEA/wADAAEA/gABAP4AAQD+AAEAAAAAAQAAAAACAAQAAA0AADEpARkDKQERIRkBIQEAAQD/AP8AAQD/AAEAAQABAAEA/wD/AP8AAAMAAAIAAwAEAAADAAcACwAAESERKQIRIQEhESEBAP8AAQABAP8AAQABAP8AAgABAAEA/gABAAAAAQAAAAADAAEAAAcAADEpAhEpAgEAAQABAP8A/wD/AAEAAAAAAgAAAgACAAQAAAMABwAAESERIQEhESEBAP8AAQABAP8AAwABAP4AAQAAAAACAAAAAAMAAwAAAwAPAAARIREhASkBGQIpAREhESEBAP8AAQABAAEA/wD/AAEA/wABAAEA/gABAAEAAQD/AP8AAAAAAAIAAAAAAwAEAAANABEAADEpAREhESERIREhGQIpAREhAQABAP8AAQD/AP8AAgABAP8AAQABAAEAAQD/AP8A/wABAAAAAwAAAAADAAMAAAMACQAPAAARIREhASkBESkBESkBESkBAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQD+AAEAAQABAAACAAAAAAMABAAAAwARAAARIREhASkBGQMhESERIREhAQD/AAEAAQABAP8A/wABAP8AAQABAP4AAQABAAEAAQD/AP8A/wAAAAABAAAAAAMAAwAADQAAMSkCESERIREpAhkBAQABAAEA/wABAP8A/wD/AAEAAQABAP8A/wAAAgAA/wADAAMAAAkADwAAESERIREhESEZAQEpAREpAQEAAQD/AP8AAQABAAEA/wD/AP8AAQABAAEA/wD/AAIAAQAAAAACAAD/AAMAAwAADwATAAARKQIZAykBESERIREhESERIQEAAQABAP8A/wABAP8A/wABAP8A/wABAAEAAQABAP8A/wD/AAEAAQAAAAAAAgAAAAADAAQAAAsAEQAAMSEZASERIREhGQIBIRkBIREBAAEA/wD/AAIAAQD/AAEAAQABAAEA/wD/AP8A/wABAAEA/wAAAAAAAQAAAAABAAMAAAcAADEhGQIhGQEBAP8AAQABAAEA/wD/AAAAAgAA/wACAAMAAAMACwAAESERKQIZAiEZAQEA/wABAAEA/wD/AAEAAQABAAEA/wD/AAAAAAMAAAAAAwAEAAALAA8AEwAAMSERIREhGQEhGQIBIREhESERIQEAAQD/AP8AAgABAP8AAQD/AAEAAQABAAEA/wD/AP8A/wABAAEAAQAAAAAAAQAAAAABAAQAAAkAADEhGQMhGQIBAP8AAQABAAEAAQD/AP8A/wAAAAQAAAAABQADAAAJAA8AEwAZAAAxIRkBIREpARkBASEZASERASERIQEhGQEhEQEAAQD/AP8AAgABAP8AAQABAP8AAQABAP8AAQABAAEA/wD/AP8AAQABAP8AAQABAP0AAQABAP8AAAAAAgAAAAADAAMAAAkADwAAMSEZASERKQEZAQEhGQEhEQEAAQD/AP8AAgABAP8AAQABAAEA/wD/AP8AAQABAP8AAAIAAAAAAwADAAALAA8AADEpAhkCKQIZASERIREBAAEAAQD/AP8A/wABAAEAAQABAAEA/wD/AAEA/wAAAAIAAP8AAwADAAANABEAABEhESERIREhESkBGQIBIREhAQABAP8AAQD/AP8AAgABAP8A/wABAAEAAQABAP8A/wD/AAEAAQAAAAIAAP8AAwADAAADABEAABEhESEBIREhGQMpAREhESEBAP8AAQABAAEA/wD/AAEA/wABAAEA/gD/AAEAAQABAAEA/wD/AAAAAAEAAAAAAwADAAALAAAxIRkBKQERKQIZAQEAAQABAP8A/wD/AAEAAQABAP8A/wAAAAEAAAAAAwADAAALAAAxKQEZASERKQEZASEBAAEAAQD/AP8A/wABAAEAAQD/AP8AAAEAAAAAAwAEAAAPAAARIRkBKQERIREhESERIREhAQABAAEA/wABAP8A/wD/AAIA/wD/AAEAAQABAAEA/wAAAAABAAAAAAMAAwAADwAAMSkCGQIhGQEhGQEhGQEBAAEAAQD/AP8A/wABAAEAAQD/AP8AAQABAP8A/wAAAAADAAAAAAMAAwAABQAJAA8AABEhGQEhEQEhESkCGQEhEQEA/wABAAEA/wABAAEA/wABAAEAAQD/AP4AAQABAAEA/wAAAAQAAAAABQADAAAJAA0AEQAXAAAxKQERIRkBIRkBKQERIQEhESkCGQEhEQEAAQD/AP8AAgABAP8AAQABAP8AAQABAP8AAQABAAEA/wD/AAEA/gABAAEAAQD/AAAABQAAAAADAAMAAAMABwALAA8AEwAAMSERIREhESEBIREhASERIREhESEBAP8AAQD/AAEAAQD/AAEAAQD/AAEA/wABAAEAAQD+AAEA/gABAAEAAQAAAgAA/wADAAMAAA0AEwAAESkCGQMhGQEhESERIRkBIREBAAEAAQD/AP8A/wABAP8A/wABAAEAAQABAP8A/wD/AAEAAQABAP8AAAAAAAEAAAAAAwADAAALAAARIRkBKQERIRkBKQEBAAEAAQD/AP8A/wACAP8A/wABAAEAAQAAAAADAAAAAAMABQAAAwALABMAABEhESEBKQERIREhGQEhESERKQERAQD/AAEAAQABAP8A/wABAAEA/wD/AAIAAQD9AAEAAQD/AAIAAQABAP8AAAEBAAAAAgAFAAALAAApARkEIRkDAQABAP8AAQABAAEAAQABAP8A/wD/AP8AAAAAAAMAAAAAAwAFAAAHAA8AEwAAMSkBGQEhESERIREhGQEpAQEhESEBAAEA/wD/AAEAAQD/AP8AAgABAP8AAQABAP8AAwD/AAEAAQD9AAEAAAAABAAAAQAEAAMAAAMABwALAA8AABEhESkCESEBIREpAhEhAQD/AAEAAQD/AAEAAQD/AAEAAQD/AAEAAQABAP4AAQABAAACAQD/AAIAAwAABQAJAAABIRkBIRkBIREhAQABAP8AAQD/AP8AAQABAP8AAgABAAADAAD/AAMABAAAAwALABMAABEhESEBIREhESkBGQEpAREhESERAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQD9AAEAAQD/AAIAAQABAP8AAAL/AAAABAAFAAATABkAAAEhGQEpAxEpAhEhESERIREhASkBESkB/wABAAEAAQABAAEA/wD/AP8AAQD/AP8A/wACAAEAAQD/AP8AAgD/AP8AAQABAAEAAQD/AAEAAQAAAAMAAAAAAwAEAAALAA8AEwAAESERIREhESERIREhESERIQEhESEBAAEAAQD/AP8A/wABAP8AAgABAP8AAQD/AAEAAQABAP8AAQABAP8AAQAAAgEAAAACAAUAAAUACwAAKQEZASEZASEZASERAQABAP8AAQD/AAEAAQD/AAIAAQABAP8AAAIAAAQAAwAFAAADAAcAABEhESEBIREhAQD/AAIAAQD/AAQAAQD/AAEAAAAACf8A/gAFAAUAAAcACwAPABUAIQAnACsALwA3AAApARkCIRkBASERIREhESEBKQERKQERKQERIREhESkBGQIpAREpAQEhESERIREhASEZAiEZAf8AAQD/AAEAAQD/AAEA/wABAAEAAQD/AP8AAQABAP8AAQD/AP8AAQABAP8A/wACAAEA/wABAP8AAQABAP8AAQABAAEA/wD/AP4AAQADAAEA+gABAAEAAQABAAEA/wD/AAMAAQD6AAEAAwABAPwAAQABAAEA/wD/AAAABgAAAAAEAAMAAAMABwALAA8AEwAXAAARIREhASERIREhESEBIREhASERIREhESEBAP8AAQABAP8AAQD/AAEAAQD/AAEAAQD/AAEA/wABAAEA/gABAAEAAQD+AAEA/gABAAEAAQAAAAABAAAAAAMAAgAACQAAESkBESEZASkCAQABAAEA/wD/AP8AAQD/AAEAAQAAAAn/AP4ABQAFAAAHAAsADwAVAB8AJQApAC0ANQAAKQEZAiEZAQEhESERIREhASkBESkBESEZASERKQEZAikBESkBASERIREhESEBIRkCIRkB/wABAP8AAQABAP8AAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQD/AP8AAgABAP8AAQD/AAEAAQD/AAEAAQABAP8A/wD+AAEAAwABAPoAAQABAAEAAQABAP8A/wADAAEA+gABAAMAAQD8AAEAAQABAP8A/wAAAAAAAQAABQADAAYAAAcAABEpAhEpAgEAAQABAP8A/wD/AAUAAQAAAQAAAwACAAUAAAcAABEpARkBKQERAQABAP8A/wADAAEAAQD/AAAAAAIAAAAAAwAFAAAHABMAADEpAhEpAhEhESERIREhESERIQEAAQABAP8A/wD/AAEAAQABAP8A/wD/AAEAAgD/AAEAAQABAP8AAAMAAAIAAwAGAAAJAA8AEwAAESkCESERKQEZASkBESkBASERIQEAAQABAP8A/wD/AAEAAQD/AP8AAgABAP8AAgABAAEA/wACAAEA/gABAAAAAgAAAgADAAYAAAUAEQAAESkBESkBESERIREhGQEhESkBAQABAP8A/wABAAEAAQD/AP8A/wACAAEAAgD/AP8AAQABAAEAAAAAAgAABAACAAYAAAMABwAAESERKQIRIQEA/wABAAEA/wAEAAEAAQAAAAEAAP8AAwADAAARAAARIREpARkCIRkBIRkBIRkCAQABAAEA/wD/AP8A/wABAAEAAQABAP8A/wABAAEA/wD/AP8AAAAAAQAAAQABAAIAAAMAABEhESEBAP8AAQABAAAAAAEAAAIAAgAGAAALAAARIRkCIRkDKQEBAAEA/wD/AAUA/wD/AP8AAQABAAEAAQAAAAYAAAAABAADAAADAAcACwAPABMAFwAAMSERIREhESEBIREhASERIREhESEBIREhAQD/AAEA/wABAAEA/wABAAEA/wABAP8AAQABAP8AAQABAAEA/gABAP4AAQABAAEA/gABAAACAAD/AAMAAwAACQANAAARKQIRIREpAREBIREhAQABAAEA/wD/AP8AAQABAP8A/wABAAEA/wACAAEAAAAEAAAAAAMABwAADwATABcAGwAAMSERIREhGQIhESERIRkCIREhASERIREhESEBAAEAAQD/AP8A/wABAP8AAQABAP8AAQD/AAEA/wABAAEAAQD/AAEA/wD/AAUAAQD8AAEAAQABAAAAAAQAAAAAAwAHAAAPABMAFwAbAAAxIREhESEZAiERIREhGQEBIREhESERKQIRIQEAAQABAP8A/wD/AAEAAQD/AAEA/wABAAEA/wABAP8AAQABAAEA/wABAP8A/wACAAEAAQABAAEAAAAABQAAAAADAAcAAA8AEwAXABsAHwAAMSERIREhGQIhESERIRkCIREhASERIREhESEBIREhAQABAAEA/wD/AP8AAQD/AAEAAQD/AAEA/wABAAEA/wABAP8AAQABAAEA/wABAP8A/wAEAAEA/QABAAIAAQD+AAEAAAAABgAAAAAEAAcAAA8AEwAXABsAHwAjAAAxIREhESEZAiERIREhGQIhESEBIREhESERIQEhESkCESEBAAEAAQD/AP8A/wABAP8AAQABAP8AAQD/AAEAAQD/AAEAAQD/AAEA/wABAAEAAQD/AAEA/wD/AAQAAQD9AAEAAgABAP4AAQABAAAABAAAAAADAAYAAA8AEwAXABsAADEhESERIRkCIREhESEZAiERIQEhESEBIREhAQABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQD/AAEA/wABAAEAAQD/AAEA/wD/AAQAAQD9AAEAAQABAAACAAAAAAMABQAADwAVAAAxIREhESEZAiERIREhGQEBIRkBIREBAAEAAQD/AP8A/wABAAEA/wABAP8AAQABAAEA/wABAP8A/wACAAEAAQD/AAAAAAACAAAAAAUABAAAGQAdAAAxIREhESkCESkBESERIREpAREhESERIRkBASERIQEAAQABAAEAAQD/AP8AAQABAP8A/wD/AP8A/wABAAEA/wABAP8AAQABAAEAAQD/AP8AAQD/AP8AAgABAAAAAAADAAD/AAMABAAABQANABMAABEhGQEhEQEhESERKQEZASkBESkBAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQABAP8A/QABAAEA/wADAAEAAAMAAAAAAwAHAAARABUAGQAAMSkCESkBESERIREpAhkDIREhASERIQEAAQABAP8A/wABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQABAAEA/wD/AP8ABQABAP4AAQAAAwAAAAADAAcAABEAFQAZAAAxKQIRKQERIREhESkCGQIBIREpAhEhAQABAAEA/wD/AAEAAQD/AP8A/wABAAEA/wABAAEA/wABAAEAAQABAP8A/wD/AAQAAQABAAAEAAAAAAMABwAAEQAVABkAHQAAMSkCESkBESERIREpAhkDIREpAhEhASERIQEAAQABAP8A/wABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQD/AAEAAQABAAEA/wD/AP8ABAABAAEA/gABAAAAAAADAAAAAAMABgAAEQAVABkAADEpAhEpAREhESERKQIZAyERIQEhESEBAAEAAQD/AP8AAQABAP8A/wD/AAEA/wACAAEA/wABAAEAAQABAP8A/wD/AAQAAQD/AAEAAAP/AAAAAQAHAAADAA0AEQAAASERIQEhGQMhGQMhESH/AAEA/wABAAEA/wABAP8ABgABAPkAAQABAAEAAQD/AP8A/wAEAAEAAAMAAAAAAgAHAAAJAA0AEQAAMSEZAyEZAyERKQIRIQEA/wABAP8AAQABAP8AAQABAAEAAQD/AP8A/wAEAAEAAQAAAAAABP8AAAACAAcAAAMADQARABUAAAEhESEBIRkDIRkDIREhASERIf8AAQD/AAEAAQD/AAEA/wABAAEA/wAFAAEA+gABAAEAAQABAP8A/wD/AAUAAQD+AAEAAAP/AAAAAgAGAAADAA0AEQAAASERIQEhGQMhGQIBIREh/wABAP8AAQABAP8AAQABAP8ABQABAPoAAQABAAEAAQD/AP8A/wAEAAEAAAAC/wAAAAMABAAADwAVAAABIRkBKQERIRkBIREpAREhASEZASER/wABAAEAAQD/AAEA/wD/AP8AAwABAP8AAgD/AP8AAQABAAEAAQD/AP4AAQABAP8AAAAABgAAAAAEAAcAAAsADwATAB8AIwAnAAAxIRkBIREhESEZAyERKQIRIQEhESEZAyEZASERIREpAhEhAQABAP8A/wABAP8AAQABAP8AAQABAAEA/wD/AAEA/wABAAEA/wABAAEAAQABAP8A/wD/AAQAAQABAPoA/wABAAEAAQABAP8A/wADAAEAAQAAAAAGAAAAAAQABwAABQALABEAFQAZAB8AABEhGQEhEQEpAREpAREpAREpAREhESEBIREhASEZASERAQD/AAEAAQABAP8A/wABAAEA/wD/AAEA/wABAAEA/wABAAEA/wABAAEAAQD/AP4AAQACAAEAAgABAP4AAQD7AAEAAQD/AAAAAAYAAAAABAAHAAAFAAsAEQAVABkAHwAAESEZASERASkBESkBESkBESkBESERKQIRIQEhGQEhEQEA/wABAAEAAQD/AP8AAQABAP8A/wABAP8AAQABAP8AAQABAP8AAQABAAEA/wD+AAEAAgABAAEAAQABAPoAAQABAP8AAAAHAAAAAAQABwAABQALABEAFQAZAB8AIwAAESEZASERASkBESkBESkBESkBESERKQIRIQEhGQEhGQEhESEBAP8AAQABAAEA/wD/AAEAAQD/AP8AAQD/AAEAAQD/AAEAAQD/AAEA/wABAAEAAQD/AP4AAQACAAEAAQABAAEA+gABAAEA/wADAAEAAAAAAAgAAAAABAAHAAAFAAkADwAVABkAHQAjACcAABEhGQEhGQEhESEBKQERKQERKQERKQERIREhASERIQEhGQEhGQEhESEBAP8AAQD/AAEAAQABAP8A/wABAAEA/wD/AAEA/wABAAEA/wABAAEA/wABAP8AAQABAAEA/wADAAEA+gABAAIAAQACAAEA/gABAPsAAQABAP8ABAABAAAAAAYAAAAABAAGAAAFAAsAEQAVABsAHwAAESEZASERASkBESkBESkBESkBESERIQEhGQEhGQEhESEBAP8AAQABAAEA/wD/AAEAAQD/AP8AAQD/AAIAAQD/AAEA/wABAAEAAQD/AP4AAQACAAEAAQABAPsAAQABAP8AAwABAAAFAAAAAAMAAwAAAwAHAAsADwATAAAxIREhESERIQEhESEBIREhESERIQEA/wABAP8AAQABAP8AAQABAP8AAQD/AAEAAQABAP4AAQD+AAEAAQABAAAE/wD/AAUABQAAAwAPABsAHwAAASERKQQRKQEZASEZAQEpARkBIRkCKQQRIf8AAQD/AAEAAQABAAEA/wD/AP8AAQABAAEAAQD/AP8A/wADAAEA/wD/AAEAAQABAAEA/wD/AAIA/wD/AAEAAQABAAEAAAAAAAMAAAAAAwAHAAATABcAGwAAMSkCGQMhGQIhGQIhGQMhESEBIREhAQABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQABAAEA/wD/AP8AAQABAAEA/wD/AP8ABQABAP4AAQAAAAMAAAAAAwAHAAATABcAGwAAMSkCGQMhGQIhGQIhGQIBIREpAhEhAQABAAEA/wD/AP8AAQABAP8AAQABAP8AAQABAAEAAQD/AP8A/wABAAEAAQD/AP8A/wAEAAEAAQAAAAQAAAAAAwAHAAATABcAGwAfAAAxKQIZAyEZAiEZAiEZAyERKQIRIQEhESEBAAEAAQD/AP8A/wABAP8AAQABAP8AAQABAP8AAQABAAEAAQD/AP8A/wABAAEAAQD/AP8A/wAEAAEAAQD+AAEAAAMAAAAAAwAGAAATABcAGwAAMSkCGQMhGQIhGQIhGQMhESEBIREhAQABAAEA/wD/AP8AAQD/AAIAAQD/AAEAAQABAAEA/wD/AP8AAQABAAEA/wD/AP8ABAABAP8AAQAAAAUAAAAAAwAHAAAFAAsADwAVABkAABEhGQEhEQEhGQEhGQEhESEBIRkBIRkBIREhAQD/AAEAAQD/AAEA/wABAAEA/wABAP8AAgABAAEA/wD9AAEAAQD/AAQAAQD8AAEAAQD/AAMAAQAAAgAAAAADAAUAAA8AEwAAMSERIREhESERIREhGQMBIREhAQABAP8AAQD/AP8AAgABAP8AAQABAAEAAQABAP8A/wD/AP8AAQABAAAAAAcAAAAABAAGAAAJAA0AEQAVABkAHQAjAAAxIRkDIRkCASERIQEhESERIREhESERIQEhESERIRkBIREBAP8AAQABAP8AAQABAP8AAQD/AAEA/wABAAEA/wABAP8AAQABAAEAAQD/AP8A/wADAAEA+wABAAEAAQACAAEA+wABAAEAAQABAP8AAAAEAAAAAAMABgAAAwAHABMAFwAAESERIREhESEBKQEZAikBESERIREhESEBAP8AAQD/AAEAAQABAP8A/wABAP8AAQD/AAEAAQADAAEA+gABAAEAAQD/AP8AAwABAAAAAAAEAAAAAAMABgAAAwAPABMAFwAAESERIQEpARkCKQERIREhESERKQIRIQEA/wABAAEAAQD/AP8AAQD/AAEA/wABAAEA/wABAAEA/gABAAEAAQD/AP8AAwABAAEAAAUAAAAAAwAGAAADAAcAEwAXABsAABEhESERIREhASkBGQIpAREhESERIREhASERIQEA/wABAP8AAQABAAEA/wD/AAEA/wABAP8AAQABAP8AAQABAAIAAQD7AAEAAQABAP8A/wAEAAEA/gABAAAAAAAGAAAAAAQABgAAAwAHABMAFwAbAB8AABEhESERIREhASkBGQIpAREhESERIREhASERKQIRIQEA/wABAP8AAQABAAEA/wD/AAEA/wABAP8AAQABAP8AAQABAP8AAQABAAIAAQD7AAEAAQABAP8A/wAEAAEA/gABAAEAAAAABAAAAAADAAUAAAMABwATABcAABEhESERIREhASkBGQIpAREhESEBIREhAQD/AAEA/wABAAEAAQD/AP8AAQD/AAEAAQD/AAEAAQACAAEA+wABAAEAAQD/AP8AAwABAAAAAwAAAAADAAUAAAMADwATAAARIREhASkBGQIpAREhESERIREhAQD/AAEAAQABAP8A/wABAP8AAQD/AAEAAQD+AAEAAQABAP8A/wADAAEAAAACAAAAAAUAAwAAAwAVAAARIREhASkDESERIREpAxEhESEBAP8AAQABAAEAAQABAP8AAQD/AP8A/wD/AAEA/wABAAEA/gABAAEAAQD/AP8AAAMAAP8AAwADAAADAAsAEQAAESERIQEhESERKQEZASkBESkBAQD/AAEAAQABAP8A/wABAAEA/wD/AAEAAQD9AAEAAQD/AAIAAQAAAAADAAAAAAMABgAADQARABUAADEpAhEhESERKQIZAiERIQEhESEBAAEAAQD/AAEA/wD/AP8AAQD/AAEAAQD/AAEAAQABAP8A/wAEAAEA/gABAAAAAAADAAAAAAMABgAADQARABUAADEpAhEhESERKQIZAQEhESkCESEBAAEAAQD/AAEA/wD/AP8AAQABAP8AAQABAP8AAQABAAEA/wD/AAMAAQABAAAAAAAEAAAAAAMABgAADQARABUAGQAAMSkCESERIREpAhkCIREpAhEhASERIQEAAQABAP8AAQD/AP8A/wABAP8AAQABAP8AAQABAP8AAQABAAEA/wD/AAMAAQABAP4AAQAAAAADAAAAAAMABQAADQARABUAADEpAhEhESERKQIZAiERIQEhESEBAAEAAQD/AAEA/wD/AP8AAQD/AAIAAQD/AAEAAQABAP8A/wADAAEA/wABAAAAAAAD/wAAAAEABgAAAwALAA8AAAEhESEBIRkCIRkCIREh/wABAP8AAQABAP8AAQD/AAUAAQD6AAEAAQABAP8A/wADAAEAAAMAAAAAAgAGAAAHAAsADwAAMSEZAiEZAiERKQIRIQEA/wABAP8AAQABAP8AAQABAAEA/wD/AAMAAQABAAAAAAAE/wAAAAIABgAAAwALAA8AEwAAASERIQEhGQIhGQIhESEBIREh/wABAP8AAQABAP8AAQD/AAEAAQD/AAQAAQD7AAEAAQABAP8A/wAEAAEA/gABAAAD/wAAAAIABQAAAwALAA8AAAEhESEBIRkCIRkBASERIf8AAQD/AAEAAQD/AAEAAQD/AAQAAQD7AAEAAQABAP8A/wADAAEAAAAGAAAAAAQABgAACQANABEAFwAbAB8AADEhGQEhESkBGQIhESkCESEBIRkBIRkBIREpAhEhAQABAP8A/wABAP8AAQABAP8AAQABAP8AAQD/AAEAAQD/AAEAAQABAP8A/wADAAEAAQD6AAEAAQD/AAMAAQABAAAAAAAEAAAAAAMABgAACwAPABMAFwAAMSkCGQIpAhkBIREhEQEhESEBIREhAQABAAEA/wD/AP8AAQABAP4AAQD/AAEAAQD/AAEAAQABAP8A/wABAP8ABAABAP4AAQAAAAQAAAAAAwAGAAALAA8AEwAXAAAxKQIZAikCGQEhESERASERKQIRIQEAAQABAP8A/wD/AAEAAQD/AAEA/wABAAEA/wABAAEAAQD/AP8AAQD/AAMAAQABAAAFAAAAAAMABgAACwAPABMAFwAbAAAxKQIZAikCGQEhESERASERKQIRIQEhESEBAAEAAQD/AP8A/wABAAEA/gABAP8AAQABAP8AAQABAP8AAQABAAEA/wD/AAEA/wADAAEAAQD+AAEAAAYAAAAABAAGAAALAA8AEwAXABsAHwAAMSkCGQIpAhkBIREhEQEhESkCESEBIREpAhEhAQABAAEA/wD/AP8AAQABAP4AAQD/AAEAAQD/AAEAAQD/AAEAAQD/AAEAAQABAP8A/wABAP8AAwABAAEA/gABAAEAAAAAAAQAAAAAAwAFAAALAA8AEwAXAAAxKQIZAikCGQEhESERASERIQEhESEBAAEAAQD/AP8A/wABAAEA/gABAP8AAgABAP8AAQABAAEA/wD/AAEA/wADAAEA/wABAAAAAwAA/wADAAQAAAcACwAPAAARKQIRKQIBIREhESERIQEAAQABAP8A/wD/AAEAAQD/AAEA/wABAAEA/QABAAMAAQAAAAAE/wD/AAQABAAAAwAPABMAFwAAASERKQQZAikCGQEhESERASERIf8AAQD/AAEAAQABAAEA/wD/AP8AAQABAAEAAQD/AP8AAQABAAEAAQD/AP8AAQD/AAIAAQAAAAMAAAAAAwAGAAAPABMAFwAAMSkCGQIhGQEhGQEhGQIhESEBIREhAQABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQABAP8A/wABAAEA/wD/AAQAAQD+AAEAAAADAAAAAAMABgAADwATABcAADEpAhkCIRkBIRkBIRkBASERKQIRIQEAAQABAP8A/wD/AAEAAQD/AAEAAQD/AAEAAQABAP8A/wABAAEA/wD/AAMAAQABAAAABAAAAAADAAYAAA8AEwAXABsAADEpAhkCIRkBIRkBIRkCIREpAhEhASERIQEAAQABAP8A/wD/AAEA/wABAAEA/wABAAEA/wABAAEAAQD/AP8AAQABAP8A/wADAAEAAQD+AAEAAAMAAAAAAwAFAAAPABMAFwAAMSkCGQIhGQEhGQEhGQIhESEBIREhAQABAAEA/wD/AP8AAQD/AAIAAQD/AAEAAQABAP8A/wABAAEA/wD/AAMAAQD/AAEAAAAEAAD/AAMABgAADQATABcAGwAAESkCGQMhGQEhESERIRkBIREBIREpAhEhAQABAAEA/wD/AP8AAQD/AAEAAQD/AAEAAQD/AP8AAQABAAEAAQD/AP8A/wABAAEAAQD/AAIAAQABAAAAAAEAAAAAAgAEAAALAAAxIREhGQEhESEZAgEAAQD/AP8AAQABAAEAAQD/AP8A/wAAAAQAAP8AAwAFAAANABMAFwAbAAARKQIZAyEZASERIREhGQEhGQEhESEBIREhAQABAAEA/wD/AP8AAQD/AAEA/wACAAEA/wD/AAEAAQABAAEA/wD/AP8AAQABAAEA/wACAAEA/wABAAAAAQAAAAABAAMAAAcAADEhGQIhGQEBAP8AAQABAAEA/wD/AAAAAgAAAAAGAAQAAAUAHwAAESEZASERASkEESkBESERIREpBBEpARkBKQEBAP8AAQABAAEAAQABAAEA/wD/AAEAAQD/AP8A/wD/AP8AAQABAP8A/wABAAEAAQD/AP4AAQABAAEAAQD/AP8A/wAAAgAAAAAFAAMAABEAFQAAMSkEESERIREpBBkBIREhEQEAAQABAAEAAQD/AAEA/wD/AP8A/wD/AAEAAQABAAEAAQD/AP8AAQD/AAAAAAYAAAAAAwAHAAAJAA0AEQAXABsAHwAAMSkCGQEpAREhESERIREhESEBKQERKQERIREpAhEhAQABAAEA/wD/AP8AAQD/AAEA/wABAAEAAQD/AP8AAQD/AAEAAQD/AAEAAQD/AAEAAQADAAEA/AABAAEAAQABAAAAAAQAAAAAAwAGAAALAA8AEwAXAAAxKQEZASERKQEZASERIREhASERKQIRIQEAAQABAP8A/wD/AAEA/wABAAEA/wABAAEA/wABAAEAAQD/AP8ABAABAP4AAQABAAAABQAAAAADAAYAAAUACQAPABUAGQAAESEZASEZASERIQEhGQEhEQEhGQEhGQEhESEBAP8AAQD/AAEAAQD/AAEAAQD/AAEA/wACAAEAAQD/AAIAAQD6AAEAAQD/AAEAAQABAP8AAgABAAAFAAAAAAMABwAACQATABcAGwAfAAAxKQIRIREhESERKQERIRkBKQIRIREhASERKQIRIQEAAQABAP8A/wD/AAEAAQABAP8A/wD/AAEA/wABAAEA/wABAAEA/wABAAEA/wACAP8AAQABAAIAAQD+AAEAAQAAAAQAAAAAAwAGAAALAA8AEwAXAAARIRkBKQERIRkBKQERIREhASERKQIRIQEAAQABAP8A/wD/AAEA/wABAAEA/wABAAEA/wACAP8A/wABAAEAAQACAAEA/gABAAEAAAAAAAP/AP4AAwADAAADAA0AEwAAASERKQIRIREhESEZAQEpAREpAf8AAQD/AAEAAQABAP8A/wABAAEAAQD/AP8A/gABAAEAAQABAP8A/wACAAEAAAAAAAMAAAUAAwAHAAADAAcACwAAESERKQIRIQEhESEBAP8AAQABAP8AAQABAP8ABQABAAEA/gABAAAAAwAABQADAAcAAAMABwALAAARIREhASERKQIRIQEA/wABAAEA/wABAAEA/wAGAAEA/gABAAEAAAADAAAFAAQABwAAAwAJAA0AABEhESEBKQERKQMRIQEA/wABAAEAAQD/AP8AAgABAP8ABgABAP4AAQABAAABAQAFAAIABgAAAwAAASERIQEAAQD/AAUAAQAAAQEABQACAAYAAAMAAAEhESEBAAEA/wAFAAEAAAQAAAUABAAHAAADAAcACwAPAAARIREpAhEhASERKQIRIQEA/wABAAEA/wABAAEA/wABAAEA/wAFAAEAAQD+AAEAAQAAAgAABQADAAcAAAUACwAAESEZASERASEZASERAQD/AAIAAQD/AAUAAQABAP8A/wABAAEA/wAAAAABAAABAAMAAgAABwAAESkCESkCAQABAAEA/wD/AP8AAQABAAABAAABAAQAAgAACQAAESkDESkDAQABAAEAAQD/AP8A/wD/AAEAAQAAAQAAAgABAAQAAAUAABEhGQEhEQEA/wACAAEAAQD/AAABAAACAAEABAAABQAAESEZASERAQD/AAIAAQABAP8AAAIAAP8AAgABAAADAAcAABEhESkCESEBAP8AAQABAP8A/wABAAEAAAACAAACAAMABAAABQALAAARIRkBIREBIRkBIREBAP8AAgABAP8AAgABAAEA/wD/AAEAAQD/AAAAAAIAAAIAAwAEAAAFAAsAABEhGQEhEQEhGQEhEQEA/wACAAEA/wACAAEAAQD/AP8AAQABAP8AAAAABAAA/wAEAAEAAAMABwALAA8AABEhESkCESEBIREpAhEhAQD/AAEAAQD/AAEAAQD/AAEAAQD/AP8AAQABAP4AAQABAAABAAABAAIAAwAABwAAESkBGQEpAREBAAEA/wD/AAEAAQABAP8AAAAAAwAAAAAFAAEAAAMABwALAAAxIREhASERIQEhESEBAP8AAgABAP8AAgABAP8AAQD/AAEA/wABAAAHAAAAAAYABAAAAwAHAAsADwATABcAGwAAMSERIREhESEBIREpAhEhASERIREhESEBIREhAQD/AAEA/wABAAEA/wABAAEA/wABAAEA/wABAP8AAgABAP8AAQACAAEA/QABAAEA/QABAAIAAQD8AAEAAAAAAAMAAAAAAgADAAADAAcACwAAESERIQEhESERIREhAQD/AAEAAQD/AAEA/wABAAEA/gABAAEAAQAAAwAAAAACAAMAAAMABwALAAAxIREhESERIQEhESEBAP8AAQD/AAEAAQD/AAEAAQABAP4AAQAAAAAEAAAAAAQABAAAAwAHAAsADwAAMSERKQIRKQIRKQIRIQEA/wABAAEA/wABAAEA/wABAAEA/wABAAEAAQABAAAAA/8AAAADAAUAAAsAEQAXAAABIREhESERIREhESEBKQERKQERKQERKQH/AAEAAQABAP8A/wD/AAIAAQABAP8A/wABAAEA/wD/AAIA/wABAAEAAQD/AP0AAQADAAEAAAAAAgAAAwAHAAUAAAkAFQAAESERIREhESkCASERIREhGQEpAhEBAAEAAQD/AP8A/wAEAAEAAQABAP8A/wD/AAQA/wABAAEA/gABAP8AAQABAP8AAAAAAQAAAQADAAIAAAcAABEpAhEpAgEAAQABAP8A/wD/AAEAAQAAAwAA/wAEAAMAAAkADQAVAAARIREhESERIRkBASERIQEhGQIhGQEBAAEA/wD/AAEAAQD/AAIAAQD/AP8AAQABAAEA/wD/AAIAAQD9AAEAAQABAP8A/wAAAAMAAP8ABAAEAAAJAA0AFwAAESERIREhESEZAQEhESEBIRkDIRkCAQABAP8A/wABAAEA/wACAAEA/wD/AAEAAQABAP8A/wACAAEA/QABAAEAAQABAP8A/wD/AAAAAQAAAAEAACElviFfDzz1AAIIAAAAAADin7wSAAAAAOKfvBj/AP4ABwAHAAAAAAgAAgAAAAAAAAABAAAHAP4AAQAIAP8AAQAHAAABAAAAAAAAAAAAAAAAAAAA2AEAAAABAAAAAgAAAAMAAQAEAAAABgAAAAQAAAAFAAAABgAAAAIAAAADAAAAAwAAAAQAAAAEAAAAAwAAAAQAAAADAAEABQAAAAQAAAADAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAADAAEAAwAAAAMAAAAEAAAAAwAAAAQAAAAGAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAACAAAABAAAAAQAAAAEAAAABgAAAAUAAAAFAAAABAAAAAUAAAAEAAAABAAAAAQAAAAEAAAABAAAAAYAAAAEAAAABAAAAAQAAAADAAAABQAAAAMAAAAEAAAABAAAAAMAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAIAAAADAAAABAAAAAIAAAAGAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABgAAAAQAAAAEAAAABAAAAAQAAAADAAEABAAAAAUAAAACAAAAAwABAAQAAAAFAP8ABAAAAAMAAQAEAAAABgD/AAUAAAAEAAAABgD/AAQAAAADAAAABAAAAAQAAAAEAAAAAwAAAAQAAAACAAAAAwAAAAUAAAAEAAAABAAAAAQAAAAEAAAABQAAAAQAAAAEAAAABgAAAAQAAAAEAAAABAAAAAQAAAAEAAAAAgD/AAMAAAADAP8AAwD/AAQA/wAFAAAABQAAAAUAAAAFAAAABQAAAAUAAAAEAAAABgD/AAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAUAAAAEAAAABAAAAAQAAAAFAAAABAAAAAQAAAAGAAAABAAAAAQAAAAEAAAABAAAAAQAAAACAP8AAwAAAAMA/wADAP8ABQAAAAQAAAAEAAAABAAAAAUAAAAEAAAABAAAAAUA/wAEAAAABAAAAAQAAAAEAAAABAAAAAMAAAAEAAAAAgAAAAcAAAAGAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAP8ABAAAAAQAAAAFAAAAAwABAAMAAQAFAAAABAAAAAQAAAAFAAAAAgAAAAIAAAADAAAABAAAAAQAAAAFAAAAAwAAAAYAAAAHAAAAAwAAAAMAAAAFAAAABAD/AAgAAAAEAAAABQAAAAAAAAAAAAAAAAAAAAAYADQAbACUAMYA9gEGASYBRAFqAYQBmAGqAbgB2AICAhoCQgJkAoYCqgLOAvADEAMyA0YDYgN+A5wDuAPWBBoEQARiBIgErgTOBOwFFAU4BUwFaAWSBawF3AYGBjYGWgaIBrIG2Ab0BxYHPgd2B6QHygfuCAoIMAhKCGYIeAiOCLAI0gj0CRgJMglUCXoJngmwCcoJ8goGCjoKWgp4CpwKwArYCvALEAsuC1ALfguoC84L6AwQDCgMUAxyDHIMigyyDOINCg0kDToNoA3UDeoOTg5gDnQOmA7ADuQO+A8aDygPQA9yD5APxA/4EDQQdhCqENQRChEyEWARjhHEEfISFhI4EmQSihK2EvwTPBN6E8AUDhRMFHYUsBTgFRAVRhV2FaoV0BYUFkQWchaqFugXGBdAF2gXjhe4F+IYEhg8GF4YfhioGMwZCBk2GWIZlhnSGgAaIhpQGnwaqBraGwYbOhtSG4YbmBvOG/QcMBxeHJIczBz8HSYdQh1eHXwdih2YHbod1h3oHfweDB4cHjAeTB5oHooenh66HvQfEB8sH0wffB+mH7gf5CASAAEAAADZADgACQAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAgAYYAAQAAAAAAAAAWAAAAAQAAAAAAAQAOABYAAQAAAAAAAgAHACQAAQAAAAAAAwAOACsAAQAAAAAABAAWADkAAQAAAAAABQALAE8AAQAAAAAABgAOAFoAAQAAAAAABwAAAGgAAQAAAAAACAAXAGgAAQAAAAAACQAHAH8AAQAAAAAACgArAIYAAQAAAAAACwAAALEAAQAAAAAADAAAALEAAQAAAAAADQAAALEAAQAAAAAADgAAALEAAQAAAAAAEwAjALEAAwABBAkAAAAsANQAAwABBAkAAQAcAQAAAwABBAkAAgAOARwAAwABBAkAAwAcASoAAwABBAkABAAsAUYAAwABBAkABQAWAXIAAwABBAkABgAcAYgAAwABBAkABwAAAaQAAwABBAkACAAuAaQAAwABBAkACQAOAdIAAwABBAkACgBWAeAAAwABBAkACwAAAjYAAwABBAkADAAAAjYAAwABBAkADQAAAjYAAwABBAkADgAAAjYAAwABBAkAEwBGAjZDb3B5cmlnaHQgRnJhbnVrYSAyMDIwRmFudGFzeVJQR3RleHRSZWd1bGFyRmFudGFzeVJQR3RleHRGYW50YXN5UlBHdGV4dCBSZWd1bGFyVmVyc2lvbiAxLjBGYW50YXN5UlBHdGV4dGh0dHBzOi8vcGl4ZWwtZm9yZ2UuY29tRnJhbnVrYUZhbnRhc3lSUEd0ZXh0IHdhcyBjcmVhdGVkIHVzaW5nIFBpeGVsRm9yZ2VTcGhpbnggb2YgYmxhY2sgcXVhcnR6IGp1ZGdlIG15IHZvdwBDAG8AcAB5AHIAaQBnAGgAdAAgAEYAcgBhAG4AdQBrAGEAIAAyADAAMgAwAEYAYQBuAHQAYQBzAHkAUgBQAEcAdABlAHgAdABSAGUAZwB1AGwAYQByAEYAYQBuAHQAYQBzAHkAUgBQAEcAdABlAHgAdABGAGEAbgB0AGEAcwB5AFIAUABHAHQAZQB4AHQAIABSAGUAZwB1AGwAYQByAFYAZQByAHMAaQBvAG4AIAAxAC4AMABGAGEAbgB0AGEAcwB5AFIAUABHAHQAZQB4AHQAaAB0AHQAcABzADoALwAvAHAAaQB4AGUAbAAtAGYAbwByAGcAZQAuAGMAbwBtAEYAcgBhAG4AdQBrAGEARgBhAG4AdABhAHMAeQBSAFAARwB0AGUAeAB0ACAAdwBhAHMAIABjAHIAZQBhAHQAZQBkACAAdQBzAGkAbgBnACAAUABpAHgAZQBsAEYAbwByAGcAZQBTAHAAaABpAG4AeAAgAG8AZgAgAGIAbABhAGMAawAgAHEAdQBhAHIAdAB6ACAAagB1AGQAZwBlACAAbQB5ACAAdgBvAHctLSBCeSBPVEZDQyAwLjEwLjQgLS0AAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAADZAAAAAAAAAAA='
  };
  var SKIN_KEY = 'dff.android.skin';
  var SKINS = [['classic', 'Classic', 'the old plain look'], ['rpg', 'Pixel RPG', 'Franuka pack'],
    ['kenney', 'Fantasy border', 'Kenney pack'], ['book', 'Travel book', 'Crusenho pack']];
  function skinSaved() {
    var s = null;
    try {
      // update 116: the new touch buttons replace the old ones - Pixel RPG once over no choice or Classic
      if (localStorage.getItem('dff.android.skinVer') !== '2') {
        localStorage.setItem('dff.android.skinVer', '2');
        if (!localStorage.getItem(SKIN_KEY) || localStorage.getItem(SKIN_KEY) === 'classic') localStorage.setItem(SKIN_KEY, 'rpg');
      }
      s = localStorage.getItem(SKIN_KEY);
    } catch (e) { }
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i][0] === s) return s;
    return 'rpg';
  }
  function skinCss() {
    var A = SKIN_ART;
    // nine-slice art on a button; the border width stays put between states so nothing jumps
    function art(u, slice, w) {
      return 'border-style:solid;border-width:' + w + ';border-color:transparent;border-image:url(' + u + ') ' +
        slice + ' fill / ' + w + ' stretch;border-radius:0;background:transparent;box-shadow:none;' +
        '-webkit-backdrop-filter:none;backdrop-filter:none;image-rendering:pixelated;outline:none}';
    }
    function sel(p, list) { return list.map(function (s) { return p + s; }).join(','); }
    var BTN = NET_BTN.concat(['#dff-fn', '#dff-custom button', '#dff-actbtn', '#dff-mysticbtn', '#dff-grid button', '#dff-tabs button', '#dff-editbar button',
      '#dff-savebar button', '#dff-tac button', '#dff-throw-bar button']);
    var HIT = NET_BTN.map(function (s) { return s + ':active'; }).concat(['#dff-fn[aria-expanded=true]', '#dff-custom button.hit', '#dff-custom button.latched',
      '#dff-actbtn.hit', '#dff-actbtn.open', '#dff-actbtn:active', '#dff-mysticbtn.hit', '#dff-mysticbtn.open', '#dff-mysticbtn:active',
      '#dff-grid button.hit', '#dff-grid button:active', '#dff-tabs button.on', '#dff-editbar button.main',
      '#dff-savebar button:active', '#dff-custom button:active', '#dff-tac button.main', '#dff-tac button:active',
      '#dff-throw-bar button:active']);
    var SMALL = ['#dff-custom button small', '#dff-grid button small'];
    var FIGHT = ['#dff-fight button'], FIGHT_HIT = ['#dff-fight button.hit', '#dff-fight button:active'];
    var GAME = ['#touch-ui .dftouch-btn'], GAME_HIT = ['#touch-ui .dftouch-btn[style*="120, 120, 120"]', '#touch-ui .dftouch-btn:active'];
    var R = 'html.dff-skin-rpg ', K = 'html.dff-skin-kenney ', B = 'html.dff-skin-book ';
    return [
      // update 116: the game's own touch buttons (#touch-ui .dftouch-btn, inline-styled, so !important) and its stick
      sel(R, GAME) + '{' + art(A.rpgBtn, '12', '12px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#4a2424 !important;font-family:DffRpgText,system-ui,sans-serif !important;font-size:16px !important;font-weight:400 !important;box-sizing:border-box !important;line-height:24px !important}',
      sel(R, GAME_HIT) + '{' + art(A.rpgBtnHit, '15', '12px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#3a1a08 !important}',
      sel(K, GAME) + '{' + art(A.keRect, '16', '12px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#f1dfb6 !important;box-sizing:border-box !important;line-height:24px !important}',
      sel(K, GAME_HIT) + '{' + art(A.keRectHit, '16', '12px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#0e1013 !important}',
      sel(B, GAME) + '{' + art(A.bkBtn, '12 12 14 12', '10px 10px 12px 10px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#f3dcc0 !important;box-sizing:border-box !important;line-height:26px !important}',
      sel(B, GAME_HIT) + '{' + art(A.bkBtnHit, '12 12 14 12', '10px 10px 12px 10px').split(';base64').join('~B64~').replace(/;/g, ' !important;').replace('}', ' !important;').split('~B64~').join(';base64') + 'color:#ffd27a !important;filter:brightness(1.3)}',
      R + '.dff-stick{border-color:#e8a0a0 !important;background:radial-gradient(circle,rgba(190,90,90,.25),rgba(190,90,90,0) 70%) !important}',
      R + '.dff-nub{background:#c86b6b !important;border:3px solid #4a2424;border-radius:20% !important;box-sizing:border-box}',
      K + '.dff-stick{border-color:#d9a548 !important;background:radial-gradient(circle,rgba(14,16,19,.45),rgba(14,16,19,0) 72%) !important}',
      K + '.dff-nub{background:rgba(192,138,62,.85) !important;border:3px solid #ffd678;box-sizing:border-box}',
      B + '.dff-stick{border-color:#8a5a44 !important;background:radial-gradient(circle,rgba(60,32,26,.4),rgba(60,32,26,0) 72%) !important}',
      B + '.dff-nub{background:#5a3328 !important;border:3px solid #c9a98a;box-sizing:border-box}',
      '@font-face{font-family:DffRpgText;src:url(' + A.rpgFont + ') format("truetype")}',
      // Pixel RPG: pink buttons, orange with a gold rim when pressed, the pack's pixel font
      sel(R, BTN) + '{' + art(A.rpgBtn, '12', '12px'),
      sel(R, BTN) + '{color:#4a2424;font-family:DffRpgText,system-ui,sans-serif;font-size:16px;font-weight:400}',
      sel(R, HIT) + '{' + art(A.rpgBtnHit, '15', '12px'),
      sel(R, HIT) + '{color:#3a1a08}',
      sel(R, SMALL) + '{color:#6b3a3a}',
      sel(R, FIGHT) + '{' + art(A.rpgSq, '12', '12px'),
      sel(R, FIGHT) + '{color:#4a2424;font-family:DffRpgText,system-ui,sans-serif;font-size:16px;font-weight:400}',
      sel(R, FIGHT_HIT) + '{' + art(A.rpgSqHit, '15', '12px'),
      sel(R, FIGHT_HIT) + '{color:#3a1a08}',
      // Fantasy border: gold frames on dark glass, filled gold when pressed
      sel(K, BTN.concat(FIGHT)) + '{' + art(A.keRect, '16', '12px'),
      sel(K, FIGHT) + '{' + art(A.keRound, '16', '14px'),
      sel(K, HIT) + '{' + art(A.keRectHit, '16', '12px'),
      sel(K, FIGHT_HIT) + '{' + art(A.keRoundHit, '16', '14px'),
      sel(K, HIT.concat(FIGHT_HIT)) + '{color:#0e1013}',
      sel(K, BTN.concat(FIGHT)) + '{color:#f1dfb6}',
      // Travel book: dark leather buttons that press in
      sel(B, BTN.concat(FIGHT)) + '{' + art(A.bkBtn, '12 12 14 12', '10px 10px 12px 10px'),
      sel(B, HIT.concat(FIGHT_HIT)) + '{' + art(A.bkBtnHit, '12 12 14 12', '10px 10px 12px 10px'),
      sel(B, BTN.concat(FIGHT)) + '{color:#f3dcc0}',
      sel(B, SMALL) + '{color:#c9a98a}',
      sel(B, HIT.concat(FIGHT_HIT)) + '{color:#ffd27a;filter:brightness(1.3)}',
      // tabs are short: a thinner rim so their words stay centred
      sel(R, ['#dff-tabs button', '#dff-editbar button']) + '{border-width:6px;border-image-width:6px;line-height:1;font-size:16px}',
      sel(K, ['#dff-tabs button', '#dff-editbar button']) + '{border-width:6px;border-image-width:8px}',
      sel(B, ['#dff-tabs button', '#dff-editbar button']) + '{border-width:5px 5px 6px 5px;border-image-width:5px 5px 6px 5px}'
    ].join('\n');
  }
  function applySkin(name) {
    var root = document.documentElement;
    for (var i = 0; i < SKINS.length; i++) root.classList.remove('dff-skin-' + SKINS[i][0]);
    if (name && name !== 'classic') {
      if (!document.getElementById('dff-skin-css')) {
        var st = document.createElement('style');
        st.id = 'dff-skin-css';
        st.textContent = skinCss();
        document.head.appendChild(st);
      }
      root.classList.add('dff-skin-' + name);
    }
  }
  // BUTTON ICONS (update 124): Crusenho's Travel Book icons (arrows, home, gear, star, energy, coin, heart, play,
  // pause, cross, tick) and icons drawn for the port in the same style (cream, one-pixel shade) - sword, shield, hand,
  // hook, speech, compass, console, magnifier, bag - each with a dark rim so it reads on any button style.
  var ICON_ART = {
    sword: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAA2CAYAAACMRWrdAAABRklEQVR4Xu2aMQ7CMAxFCeIOSByBY3Rg6MLKgHIFztIrVAysLAwMHIMjIHEKmIhcKZZs0qbxV97YqV9+imO3bmGQ7Wb9ib328/V2v+dLg7lEwAYLpSsdqt/j1kdft2l9eA5bMdhgq5IVlOjHAVsx2GDFqajV79qfozbCVgw2WBENOkW/7nIPKta7omVmU3EK/SiwhwdssKwqTq1fVdEyIhWpQrQJSsipX1XRMqyKnEJ0YcJpOZd+VUXLqCdoutNrWh9dNXN7PwqdfLnRIwXYKxVsMNGpeDrsghV7f/zbkKn1q6eiZdR3Ra2WOfWrKlpGraKk+XJI7pljAdvHYIOxd0XJ6MF96Uhp4mMBWzHYYAMVtfrRcaM0YCsGG8yl6CdZ5lC0O8kUYCsGG2xwKnINV7tsyakcB2zFYIMNxhbJL6lWgK0YbLAvdZifQ6u6llwAAAAASUVORK5CYII=',
    shield: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAA2CAYAAACMRWrdAAABNklEQVR4Xu2ZsQ3CMBBFCcoOSIzAGBQUNLQUKCswS1aIKNLSUKRgDEZAYgqosL4iTrrIduT73OtQJOzLPX7MpVoAm/XqjZ+t8Xi+qu+el9Y2r4W2sAr1u9867Q0pku2+Cfui7ZgXZg3vmDXq3Bu+dpefSxyaU9alXUVrZFex7QdXMSW0vzGVilKyxRDznZpEpe0YbWEqFTWtl/BUTMx/qIhJFaPfnEjpStsx2sJqnMW1/RDmilZUxNT1uaJlxAd0yQkpJSFCGx60hYW3E2NKHn3jKBuT0FW0jOpvSwkJqUlCV9EyYioimJDn4y5cyn2eRP2kM6EE7XOMtjCVinNqGaOfp6JlJquYQ8tU+rmKlolSMUbLHPq5ipZJpqJGS2Tq2W8qtEcq2sKyqChpiUhDmFTQdoy2sA8l5mvljG01IgAAAABJRU5ErkJggg==',
    hand: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAzCAYAAADciPtuAAABOklEQVR4Xu2asQ3CMBBFE+QdkBiBMSgoaGgpUFZglqwQUaSloUjBGIyAxBTQWWfJh8+6xNhffhUV1td/OnMJbbMA28364/va5+vdLnCcl1Wqg1IDGyxaDU4zyuM+eAvaHbpgcXPpCtsYbDATdKNpHP00mgl1tRNVoyVsY7DBRCr+C81FD9sYbLCsVfwxgYOTE7axGqw0amOlURsrDdjGnA1asx2nhG7i3GoD2xhsMEP1m2s7zgHYxmCDOWvLbbhai47d2X7mFM0Z2MZggxl6wfXj5H1LQrUsBdjGYIM5U5HTMgcV6cSWANsYbDDRc0Xu4k5JP072OMlbGNjGYIOxKuZwccdOQgpsY7DBVH+HuJz23jVHA9UvdhJWFUsmWkUKfRBEtdSg0a+qWDIqFTktNUh+B0qAvcdgg30BXRBl8eieG3oAAAAASUVORK5CYII=',
    hook: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAzCAYAAADciPtuAAABGklEQVR4Xu2asQ3CMBBFCfIOSIzAGCko0tBSoKzALFkhokhLQ5GCMRgBiSmgM5cols6yD/Kj/2orjnVPufNdipUxu+3mHbPF4/kqYtaHWOd4yBxZ7MGyhH2M1O9+a6MCWla1X5+i5WIjxoOhwYih4axf+Npe/BaH+jS5nVyTC6qIhkmClmiSda6kLKGKaDBiaDBiaDBiaARrxVATJuVW+0uoIhoDFZV1ne8TzllLqoiG0+iHCFVEQ9XMsWi2WEMV0VCp2HS9P9eckzKbOcioVJTDu7L61ooaYgd/ueBXEY2BiprJyL/UioUqouFkwm26fvIvmtDALgXr+pMqohEc/Mmb9fm4z34u6/qTKqKhmkGH2t0pWF9/qCIaH3CITC0nZChmAAAAAElFTkSuQmCC',
    bubble: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAtCAYAAADlVJiFAAABAElEQVR4Xu2ZPQrCQBCFXfEOgkfwGBYWNrYWkit4Fq8QUqS1sbDwGB5B8BSKTXgBHzvBv53HfF1gITu8j9lkNo0MzGfTu2HZz7hcbyn3snFugVdkC6ORon7nY11UcItV1e2HaSmbmGxhPRVL1o/BtJRNTLaw5FE/i5ayiUVh3ojEvBGJeSMS80Yk5o1IzBuyiU0wiUPddI/rausiJNwzIpuYbGF0mLPbLIvVEvXbt6eXM0bZxGQLM424UUvE0jlZ13oHpl90Rc9kL9CeWGaPTDnU5lPExZ8ipq6IF39DlbNo8w1kzzHZwnq/LQz2bYb8SzmGbGKyhQ0+oEtTLlRU4QEWD043DFtbpAAAAABJRU5ErkJggg==',
    compass: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAzCAYAAADciPtuAAABR0lEQVR4Xu2ZsQ3CQAxFCWIHJEZgDAoKGloKlBWYhRUiCloaCgrGYAQkpoAucqR84ZPPivzlVybK5az/9WNfmpkz69XyO/aK1/vTeL567rn4lNAW5mIHab/nvRsVbrNr++setqRVjLawalbU2A/hYUtaxbKwaKRi0TCloiUJvRMyrRiNBdowGjdKuXWX0Uf27fHvUpo9oD4zrRiNQSp6p5wEjTOloD4zrRiNxsN+UyFtmVaMRioWDVrFBr2i7Os0vZwGS6+oAa1PqxhtYbBXPB22Gif0IOvKj6amV0TWQpyvj/6WHGFoFaMtDB7maKZXjbVKQdZF5ATNAjzMQRJLpF0tH3eUhJo9IGjDg7Yw0xE3smXpQU3++CuA1oowFS1oEhIlYS1oFaMtrFoqooRE4w8aN2pBqxhtYS5WRLaUWPpADbSK0Rb2A48EbqP/GObcAAAAAElFTkSuQmCC',
    console: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAqCAYAAAD4Uag9AAAA+ElEQVR4Xu2asQ3CQAxFOcQOSIzAGJQ0LICyEytEFLQ0FBSMwQhITAGi4PQpHGyFS/in/7pIkWLnXuxzdGkCLBfzB16zcb3d0zvmKVvwXqpNLKF+l1PrfSF/yWrd5LiqXTElxoZWjI2ZJ+Bju/fcNhibZvv1WVKRDZeKu8M552U1cWyOpZGKNeJSEcEKiUqgoqgljhJ9iI5UqopshFXECol0aJmn8l9p6UEqshFW0dLPqpxItLL1QSqyEVbR2iti4/bsLaNE96JSkY2witY0bTXusaZvqciGfnGzoW+MDa0YGx8NeqxmWgKpyEY+PvBiyAm3BDoOwcwTX5tC5NSU9IAAAAAASUVORK5CYII=',
    magnify: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAzCAYAAADciPtuAAABQ0lEQVR4Xu2ZMQ6CQBBFxXgHE4/gMSgsaGwtDFfwLFyBWNDaWFB4DI9g4im0I6NhwgzsCr7watjk578sO0uycLLdrF/OV1q5P55JiHU0ljEXHxNsMJMOUr/btQxSRJrlzToxtMQ2hg2mqhhDP40YWmIbwwb7UNGr36U8q3q1sc+Pnc+H0hLbGDbYqtONL6R+RVV7X2+waDkEbGPYYG4VpX7eM15R1c3IM6vYE6yKc7B/A9uYe1eUE3Sa5a6LnVDTtwVsY9hgqoryTKh9TH+plhdsY9hgpsuc02H3s3FDMmSaxjaGDabuinIkkeNGKOaxpSdYFU1/WyShfvx5d1rvDoltDBvMrWIopNIxtMQ2hg02moraThtKS2xj2GDuy5wYWM6l3rMltjFssEmoKLFoaQHbGDbYJD7QFrRxSfv5iG0MG+wN7n5n+HAX2F4AAAAASUVORK5CYII=',
    bag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAtCAYAAADlVJiFAAABDElEQVR4Xu2asQkCQRBFPbEHwRIsw8DAxNRArgVrsYXDwNTEwMAyLEGwCg0E2QMHZm5nYO+xLz4WPv+xzO5eM3FiuZi/PZZ6PF+NxzpTj0VKBBssq/ZUv/u1cylutWl/6+RoiW0MG8ysoka/S3cyablt93+/z9ES2xg22MzkjJLj+ab88oukYg7YxrDBVLuiZieMxrpDYhvDBhNVLEE/CY2W2MawwXoqlqyfVUtsY9hgIbNiinSEiZgPU7CNYYOFqygdYaqKA6kqDsXrvtEKtrEabGzUxsZGbWxsYBsTZ8X0uBE911nRvOZgG8MGU90rHnZrqy2hpEch6Z0a2xg2mPm1pQQ0v0lgG8MG+wDGmUViVAyGJQAAAABJRU5ErkJggg==',
    up: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC0AAAA2CAYAAABTCxDCAAABIElEQVR4Xu2ZMQrCQBBFjXgHwSN4EFtbC/EKnsUrhBS2NhYWHsMjCJ5CuzABP/uHTYZ8mFeJhPj5+4I7m2YxEtvN+lu61ev9aUrXMCyZi+aGZOiq5bJKPO/t3wW5tV3//eX66D/XqCLZtGRotx6MEoixVJFsWjI0pUeNElOoItm0ZGioxxRKjKWKZNOSoQd6RCpRo4pk05Khmzko4VVFsukMHUU2HcXK/pCdLPanY1SGATYDIvWIAu49zoddMYNXIWbpLeicJPWIgppcEOgozLuXQKCjs9QjisGfiwUtDXN47sV7gpp6RJFNR5FNR5FNR5FNRyHZNNx7MDCDsHdaYZBsWjI09UoOYbepzCCcL/TVqNLDwkw03gkFIfkgSob+AU+fbVaHi9psAAAAAElFTkSuQmCC',
    down: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC0AAAA2CAYAAABTCxDCAAABJElEQVR4Xu2ZsQ3CMBBFMWIHJEZgDAoKGloKlBWYJSsgirS0GYQRkJgCOuuCOPksO2e+9F9tOafvJ9sXh0Ultpv1OzXV4/kKqTEWlpZB/wZk0UXLJZW4nPbJBemHMY4pUQUyaciiV8k1/cKixLE7J6fthzHuNrmqQCYNWXS2HhoWJeQYuZPkApk0i/aCSXvBpL1g0l4waS/Uu4elUa2F9i3tyko9vJjoYelKamFshH92N9TDi2BRwtKVzMH9eovTyk6HenihHi6tlJBojTD18IJJewGZ9OSnunbQtNpJdocuLp68pkImDVm0+ubSShVNCQlk0pBFm57k5lbFogT1aIFJD0ktVXKVoB4tyNajRJUSJahHC4r00FTRyH2414A8xiGL/gB4X1lAPRmQjwAAAABJRU5ErkJggg==',
    home: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABLElEQVR4Xu2asQkCQRBFPbEHwRIsw8DAxNRArgVrsYXDwNTEwMAyLEGwCs2WL9zgDDPr8GFf6rHn5z92zj27SRDLxfxtWerxfHWW6yWmEYtkQh/AVSNqc9itSxHbfv+zlNWmL9d4dKJvgD6AWSGPNhIenegboA+gUsiqDSohcb8Oox9ZdaJvgD6AqJBHG0kPBFXx6ETfAH2AL4Vqa6MZZFad6BugD9BlaROlE30D9AFmYpeAZuhEgbuQ5r70DdAHEBW6DKdihebZpgZ4X/w+CH0D9AFcz0L/RPqlRt8AfQDVILMi7RiI5vhRA30D9AGqKHQ830bbxxPsKOgbaAGyaQ1ko9qFcDBFDSANmoHYFMrGfDqtIWqQ4TrSq9imUDbmd2QapLpr/CGkKZTNB480dOIAXPczAAAAAElFTkSuQmCC',
    gear: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABOElEQVR4Xu1ZsQ3CMAAjiB+QOIEzGBhYWBlQX+AWXkAMrKwcwglIXAELqoxUS46S0BjFU4c2kWU3dpIwKYDlYv4aGvb+eIbc001zD/hr2BOQJFUsge8cduteiG23759Xm65/Rjsp4zPYK2BPgFoo1hLMNgxop1jLIewVsCfwZSHFNmOBrWD2CtgTmCmWuJ7Og8FUGjhvC7JakRRkDIr02JGUsGNV3P4ntieQLcjQNsfLbdAV2HkQKXayV8CeQMjVf1hXQZSYy14BewK0C43Vf2LD0V4BewJSkKWEDiJ248/CEXuRvQL2BIrU6VxQwtFeAXsC0iqk1N3SaOdCtSLpXIht3hXLKd+ydxD2P7E9geggQ+DmXdmws27DvsXx27lQrSh+zcos165ZP/jfVSgFKTfvsbBXwJ7AG3ZpnJmrV9xAAAAAAElFTkSuQmCC',
    star: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACoAAAAnCAYAAAB5XdqFAAABHUlEQVR4XmNkoBLQkhL/j82oa89eMlLDCiZqGEIPMGQcykJJaCBHt7ykDC6j4EmCkmQwZEJ0yDiU5KjHFd0rt5jCo/793VNwdkY+SpIgOxkMmRAdMg7FGfW4CnBqAVIriCETokPGoSj1MJEFOBzgyunI4NWbH3BuXTMnwZTz8PkTuBrkCmLIhOiQcSgjqQU4JQA5GeACyMkDORkMmRAdMg4lua6nBIiJcGDVTkySGDIhOmQcSlSBT0zBTirAVRGMFvj0Ajj73LSoCEiNbmQwZDLTqEOpDUZDlNqAorpeUNkM7p5wn9NY3dZU+x2rOKlgNOqpDYgaZCWm04dcRyMDXKN8uOp0XGA06qkNiMr1aAOwpI7Vk6oeKxiNemoDADTYbYgHmvEOAAAAAElFTkSuQmCC',
    energy: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACoAAAAwCAYAAABnjuimAAABDUlEQVR4Xu2ZMQ7CMAxFKerGARAIiZ0DsXI2Vg7UHQmBOAAzbJGL8sFObdCX/Pa21n8xcUI3C2C3Xj5rrx2u9671c/PWB38NTaG9VzJS93a1Qa8tS8K6DGgSpSl0knqk+7E/FvWL08FlddEkSlOoWb1GdwQ0idIUqlL/L90SmkRpCoXqo3WjUVAi5wGaRGkKHamP1v1h/Ps6FtIkSlNoF63bihwLz7dLeZwm0SzUm0zUG9j1VuSBzgrq9NzrI+nfrlaqt3CIhr27et6XP+zoqie73pvRmIdil2gmc4SmuxGp3hvVuX4KU3RLUr03Ieq9dKf6SMz/pKHDoESzd1vJrvfGrF6z72tmBiup3psXVP1gFxxnnZIAAAAASUVORK5CYII=',
    coin: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACcAAAAqCAYAAAAwPULrAAAA+klEQVR4Xu2YsQrCQAyGPenmJIjFUhAcfTmnPoVTX85REEpFEZyc7SJHCg2XxFP+Id9YehD+73rpJcyU7KvyrVwSOfW3oFk717z8b6CLKyRpUJXbTS1ZwhG3hEQxdHLQxbFaOZXHw8KstWlHWyKpGDo56OJGh6JW5f3xTCper5aT7zTtKz6/XLvJgxo6OejiglZlVe+igr47J7VS9VrF0MlBFyfqrVqVFKpSopgCnZwXZ8WTs+LJWfHkrHhyVkS9lf4aafustp96b83BVxccqpiD+1v2C84vYYd52ouPBIlK/1pzIJrR5hoecmMHDu+tVkRaKT7q/wC95wbpPFxgOptQrgAAAABJRU5ErkJggg==',
    heart: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC0AAAAkCAYAAAAdFbNSAAAA40lEQVR4Xu2YMQrDMAxF69ItBygNge65X07R+3UvlIYcIHNLFiMPQt8okSvQW2MU8f1AttMJYOyvX2nZ87Mkac1edc7Sj/4Rl01fuCTpVt5vAxJ4VoiqslcdisukXTZd6MFt5aPrRD2mUqGsClVLU4cq5zJpl00njRIc07rmT4gSSJ3X/M7LXCbtsml2uGjQKIHgMulo2opI2oritnHEoKmFDiY6UOLs0QL2MmqpCqJE3FxaIL5VbByhSq0SoUcLID0oGlU0SoQeLajWA1GFgztL1BJHUytUenCqcCAP7wihhxU/2xhaJO1YNw8AAAAASUVORK5CYII=',
    play: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACEAAAAtCAYAAAAgJgIUAAAA5UlEQVR4XmNkwAG0pMT/45KDgWvPXjISUkMMYCJGEa3BoHAESnAiR0F+hBs8APzjYrAGhpNXHFWiZlCExKBwBCOpUYALUBI1gyIkBoUjWHCGL4lg37ZFcB1OXnHwgo6YAm1QhMSgcATVogMZkBo1gyIkBoUjaBIdpEbNoAiJQeEImkcHMVEzKEJi1BEwMBoSMEDX3LFx0RKsDYTR6KBbdCBHwcQVu7D2U0ajg6bRQUwUIIPR6KB6dJAaBaPRgQ3grDuQgxfXIAklUTAaHdgAUWNWuACuuoBUMFpYwQDOEdnREd2BAACdwVSNTVMbMQAAAABJRU5ErkJggg==',
    cross: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABRUlEQVR4Xu2avQkCQRSEPbEHwRIs4wKDS0wN5FqwFls4DExNDAwswxIEq9DI4wk73Kz7FnZgv1S9ZW6G97PYzADr1fKNPvvyeL6aqe8wpJw1Zw4oGXkBPxGwVh52m/HFb/t90IS26/+Ok9dZ8g7IC2hirUQwccpxlrwD8gIWMBOR3K/D+Iu264NNkKlsscg7IC8ARugynCYbGcLGKeU5Fvsci7wD8gKoWciC5qIc2Ngcz7fg3CXvgLwAuFGhuSV3nJjY1CpUEtRSnjtOsbGpESqJpHHaq6nZ59iGxSDfB+QFRDcyr9gwMBcF8g7IC6DG6ZTYeG1kKE7yDsgLcLtaZBZwr1HcxkneAXkBSbMQig2aZ+zVold1kndAXgCsQkzFiN2kUjY7dJa8A/ICqFkIga77GJg4WerVYqlQGxmi/tnDAfkq9AF/35uJtMxQxQAAAABJRU5ErkJggg==',
    tick: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADMAAAAqCAYAAAAeeGN5AAABFUlEQVR4Xu2ZvQ3CMBCFMWIHJEZgDAoKGloKlBWYJStEFLQ0FBSMwQhITAFddEh+8lk+A/fkr4zy9/Q+JRcnTP6M5WL+St3S/fEMsX2mqQM9QRUmWte3kWodduvx8ttuH72V1aYbt0vlqJqhCvMzzXLVQkjlqJqhCjOD/VXASi0EVTNUYaBmJTOSpIZa5+EYNY2qGaowHy/NXCXQjJR7Hg1Srf50bbOZK4KVElI5zRivQaOWhOoBQBXGbDa7XQaNOUly1WqaeQBqJutGCwtWlKjVNPOAajaTWClnpVbTzANw3QzNbCXK1VCraeYB1fJsiXK11WqaeUClmUSjnAQtPtSA6uOMKky2Zkg5BPrNXQOqZqjCvAEK3XW6awEtwQAAAABJRU5ErkJggg==',
    people: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAnCAYAAABT7SsqAAAA7klEQVR42u2YsQ2DMBBFccQOkTJCxqCkyQKRd2IFlII2TQqKjJERImUKp4tcYOTDviDw+xUFfPN1T3B3phLqfDo6yf2v98es4RnSoSpMxQU2Uoyfj150QNPaSRQ1PKkwgWeQTkEuBkUNzxi8QZrABCbwplTH3HTvb7/ri72KDvCf1fakwgSeQdr/iXfD6JYe0A3j3zypMIEje+kUhZDL5S/dhIB0UUhrj4S+cvlLR0WQ3n3joYFxqNfVwDjk37TWTeEN0oyHib2uNsZSvEGawAQm8Ha/0inLMY2FGxUmcMbxMNfmQWOzkfI+IL13fQHkfnAVRBoDZAAAAABJRU5ErkJggg==',
    smile: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAqCAYAAAD1T9h6AAAA4ElEQVR42mNkoABoSYn/Z6ACuPbsJSO5epkYhjgY8h5gpCSp7Nu2iCqOcPKKIztpjSahQZuEkJMNtZIKJUkLV3IaTUKDKgkNhmRDanIaTUIDDVioFa2kJjlK9I6WQoMqCQ3mkgdXu8vJK+7/aBIaFqUQJUmOWsl1NAmNemDUA8OpFNq4aAmc7R8XQ9M2DKlmIrttNAkNmx4ZrvEcWlRqoz2yIdcWIqZEonXzG1fJM1oKDbmhxfwIN6xqcCUtaiWViSt2jQ4tDu8JDlxJi1SAnFQYRic4hmMSGp1mHU1CuAEA+fNb9lEdXCEAAAAASUVORK5CYII=',
    pause: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAtCAYAAADGD8lQAAAAw0lEQVR4Xu2YsQ3CMBBFMWKHSIzAGBQUNGkpUFZglqyAKGhpGYQRImUKEAXokO70bbnAxXulnbNO7yvNT4uAzbp7RncfHtOcvG9qZpfeg/+kuYV+lFvVp8PuK6ofjq607X5wz0tnbfTNGWpuoVQaU8TtfJERR9jomzPEQgoMKTCkwJACQwoMKTCkwJACQwoMKTCkwJACQwoMKVY1bYZtPCw5TUg0S2SKrI4xYrze3SvbMebM0jGW4Dbxb2ra+JpZ/jLFCxYSNaBkY1vsAAAAAElFTkSuQmCC'
  };
  var ICONS_KEY = 'dff.android.icons';
  var _iconsOn = (function () { try { return localStorage.getItem(ICONS_KEY) !== '0'; } catch (e) { return true; } })();
  function iconsOn() { return _iconsOn; }
  function setIconsOn(v) { _iconsOn = !!v; try { localStorage.setItem(ICONS_KEY, _iconsOn ? '1' : '0'); } catch (e) { } }
  // what each button means, by the game button's first face, the port button's key, or an added button's action
  var ICON_FACE = { '\u2191\u2191': 'up', 'Z': 'sword', '\u2694': 'sword', 'E': 'hand', 'Crouch': 'down', 'Rest': 'heart',
    'Pack': 'bag', 'Tech': 'star', 'Hook': 'hook', 'G': 'shield', '\u25c6': 'compass', '\u2261': 'home', '\u263a': 'smile' };
  var ICON_KEY = { fn: 'gear', tech: 'star', atk: 'sword', block: 'shield', mysticbtn: 'energy', n_chat: 'bubble', n_social: 'people' };
  var ICON_TARGET = { Crouch: 'down', Dodge: 'energy', dodge: 'energy', GrapplingHook: 'hook', Jump: 'up', Rest: 'heart', Guard: 'shield',
    BlockParry: 'shield', SwingWeapon: 'sword', ReadyWeapon: 'sword', Inventory: 'bag', ActivateCenterObject: 'hand',
    Interact: 'hand', QuickDial: 'compass', 'key:Escape': 'home', 'key:Backquote': 'console', WeaponTechnique: 'star',
    TacticalPause: 'pause', InspectTarget: 'magnify', 'game:social': 'smile' };
  var ICON_MODE = { steal: 'coin', grab: 'hand', info: 'magnify', talk: 'bubble', dialogue: 'bubble', build: 'home', tactical: 'pause', colony: 'home' };
  function setIcon(el, name) {
    var want = iconsOn() && name && ICON_ART[name] ? name : '';
    if ((el.dataset.dffIc || '') === want) return;
    el.dataset.dffIc = want;
    if (!want) { el.classList.remove('dff-ic'); el.style.removeProperty('--dff-ic'); return; }
    el.style.setProperty('--dff-ic', 'url(' + ICON_ART[want] + ')');
    el.classList.add('dff-ic');
    if (!/^dfchat/.test(el.className) && !el.getAttribute('aria-label')) el.setAttribute('aria-label', (el.textContent || '').trim());
  }
  function iconOf(key, el) {
    if (/^g_/.test(key)) {
      if (key === 'g_mode') return ICON_MODE[(el.textContent || '').trim().toLowerCase()] || '';
      return ICON_FACE[key.slice(2)] || '';
    }
    if (ICON_KEY[key]) return ICON_KEY[key];
    var c = customOf(key);
    return c ? ICON_TARGET[c.target] || '' : '';
  }
  var tacBtns = [];
  function applyIcons() {
    for (var k in movable) if (movable[k] && movable[k].isConnected) setIcon(movable[k], iconOf(k, movable[k]));
    for (var i = 0; i < tacBtns.length; i++) setIcon(tacBtns[i], i === 0 ? 'play' : 'magnify');
  }
  // ON-SCREEN CONTROLLER ART (update 125): Franuka's "UI asset pack Demo" controller glyphs (face buttons, d-pad
  // keys, shoulders and triggers, start), x4.
  var PAD_ART = {
    A: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAABEklEQVR4Xu2YIQxBYRDHfWbTzEZVJFGgS6JkI7LZXqcLOv2NjcgmiZJO0EgClaJJ5Ltve//dPHbhfu3bd7vd/e+/+96eSwBK1dobxUg473cuKj4pSfYPrCCEN0/umcW8gHKI6HRvJJ57ykaGUKeQQ54ZrJ6RTW1HIbmvD4PI+HErQ+65p9QpZAUhUiiAgzyD7hE2MoQ6hTwPTU9X1kRWtIcQfn76nKpTyApCiPcQh79dfA9JsZEh1CnkfQ+liznSRKV5R02JOKzzJP51eZCzOoWsIIS3h/hM+cy/hefn2MgQ6hRyx9mE/P9phxvURKwsg4btIRH6PcSJ21PcM7aHpOjzEO+A76VfU+71SQ3qFLKCEB9Er0QmZ52ZTwAAAABJRU5ErkJggg==',
    B: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAABEUlEQVR4XmNkIAD8ZX3+E1JDCtj4eAsjPvVMpBhGDzDqIEIAIz7R08yGnOeEzCAJBEyRRFGPnqZGo4wQGHQhxEgozaxbJoTiKY8Li/F6codBLF75oKh3KPLoaWrQhdCogwgBFkIKSAXoaYxQmkIHo1FGCAy6EMJIQ8/3sBHyBApATyOEyilC5g+6EBp1ECFAcTlEKM2QCkajjBAYdCGE0R7SZGBG8USexitCniIJTLohhqL+OsNfFP6gC6FRBxECGOUQepyixzmlAN380fYQqWDQJWrGC3P6UMZ/6hv3keopikBjvdNoOUQSGPxpCB1QO02hp5nRcohUMPjSELoP0MslWgODlCIUNwy6EBp1ECEAABG6PO9+nipcAAAAAElFTkSuQmCC',
    X: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAABCElEQVR4Xu2XMQrCUAyG35Pugri4CyJdvISDegRXL6Di4AkcBL2Aa49gHbq6Ci6leAIXEXoA0Tl54E9olQz5tkdDSP785L16B4jj4RvFSMjzzH+Lb0iS/QMrCBHxAO6Z7nqJcsjYOOJJ7ikbGUKdQhHyTJlkpKljuiLnyXgr+h54knlKnUJWECLYQwipZ6TYyBDqFAo89DpfUBOVQPnVKWQFIcR7qOpdhrCRIdQp5Pl7qNnukCZa/R5qSsSzuJH48nEnZ3UKWUGIYA/xmboCpZAR5GfYyBDqFPLXw478a0/3J9RErSTzke0hEfo9xKnbU9wztoek6PMQ74DvpV8zmC1IDeoUsoIQHz3SRa69wNFtAAAAAElFTkSuQmCC',
    Y: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAABAElEQVR4XmNkIACsFdT/E1JDCjj64CYjPvVMpBhGDzDqIEIAIz7R08yRczGEzCAJ2BgtQVGPnqZGo4wQGHQhxEIozVxoX4HiKbWuvSj8W2XOJMmjp0kboyUo5dygC6FRBxECoyFECIyGECHAgq7g4/F9ePWQWu6Qav5olBECoyFECIyGECEw6EKIEb09VGDIieIJ1xRBQp4iCeye8x5F/YTz31H4gy6ERh1ECGDUZehxyjCHkBGkAQzz0cBolBECgy6EGC/M6UPpF2W3zCTkCaqCqTXpo+UQSWDwpyF0QO00hZ5mRsshUsHgS0PoPkAvl2gNDFKKUNww6EJo1EGEAACodkEARrVEAwAAAABJRU5ErkJggg==',
    Start: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAABGklEQVR4XmNkIAC0tV3/E1JDCrh6dTcjPvVMpBhGDzDqIEKABV0BepqpqKklZAZJoKOFASVNoqep0SgjBAZdCDESSjM2lmoonhKTJ+RHVPDqISr/yPFbKAIdLc0o/EEXQqMOIgQwyiF0kJjZTcgMkkBynD9e9aNRRggMuhDCSENHT1xH8cT86aVULYc6+zeOpiGKwOBPQ7QuhzTUUOtGdDDoQmjUQYQARjl06cJRFD16BtaEzCAJoJs/moZIBYMuUWOkoY9vnqN4ilCckwrQzR9NQ6SCQZeGGC/M6UPpa0f3byfVUxSBpYWeKPoHXQiNOogQwEhD6IDaaQo9zYyWQ6SCQZeoMcaM0cslWgODlCIUNwy6EBp1ECEAAB6EPsTJxiSIAAAAAElFTkSuQmCC',
    Select: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAAA7UlEQVR4Xu2YMQrCQBBFs5LbBCS9tYVnsPUCWlloZ2GlF9BG8ABWFtYByxAIHsHGxhNoPTPgZ4jKFP/Vu8PM38cuScoARTF8oTUe2vaSPq3veYr9AzaEyPUC7cx8sUQ1XKxXmXBSO8UjQ4RLKEfO7A8nNJQL7aR2KlxCbAjBhBBMCGHesup6Q3s6gerzyBBMCMGEEOESMvdQU1diiH45QEO50PU14RJiQwjj0PNxF3vQmXvR9emQl3BSp3q3Ed/a4+3ZO1QnjtOR2B8uITaEMA5pvu2Udob3kJdwUpt/xvpe+jXlZCZ6CJcQG0K8ARX9NmIuMEY9AAAAAElFTkSuQmCC',
    Up: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAA+ElEQVR4XmNkIAC0tV3/E1JDCrh6dTcjPvVMpBhGDzDqIEKABV0BepqpqKnFa0ZQhBpe+XUrbqHId7QwoKRJ9DQ1GmWEwKALIUb0NCMqp4fiCQ011DTSO8GfkCfxAm+vbhT5148uofAHXQiNOogQwCiHCIHigo0oSgilKXT1hMBolBECoyFECIyGECEw6EKI5HIIHbx6SMjPpIFBF0KjDiIEMNpD/CKSKHrYuEQJmUES+PXtNYr6j2+ej7aHSAKDLlETLIfQ45zWYNCF0KiDCAGMNIReLtAbjEYZITDoQghjvO/CnD6qjikSAgYpRShuGHQhNOogQgAAVWYuBekFQpwAAAAASUVORK5CYII=',
    Left: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAA/UlEQVR4XmNkIAC0tV3/E1JDCrh6dTcjPvVMpBhGDzDqIEKABV0BepqpqKlFURIUoYbCX7fiFiE7UEBHCwNKmkRPU6NRRggMuhBiRE8zonJ6KJ7Yuq2UkKdIAt5e3SjqXz+6hMIfdCE06iBCAKMcQgevHqKKiMmj8tHlKQWjUUYIDLoQIpiGOvs3oniqvNAfhY8uTykYdCE06iBCgGAaQgfUTjPoYDTKCIFBF0IYaejXt9conrhBWpOZIEA3fzQNkQoGfxpCB4TinNpg0IXQqIMIAYxy6OOb54T00BSMRhkhMOhCCGO878KcPqqOKRICBilFKG4YdCE06iBCAAB3yjHWjiaxfgAAAABJRU5ErkJggg==',
    Down: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAA70lEQVR4XmNkIAC0tV3/E1JDCrh6dTcjPvVMpBhGDzDqIEKABV0BepqpqKklZAZJoKOFASVNoqep0SgjBAZdCLGgpxlROT0UTxw9cR2vp3on+OOVLy7YiCKPbr42A2qaGnQhNOogQmA0hAiB0RAiBEZDiBAYDSFCAKM9RAiUF+Kvu9ABuvrEzG68VoxGGSEw6EKIEb09xC8iieIJNi5RvJ6aP70Urzx6mvn17TWK+o9vnqPwB10IjTqIECCYhmgNRtMQqWDQJWqMugw9TukNBl0IjTqIEMAY77swp4+qY4qEgEFKEYobRqOMEBh0IQQATTUudsX7DHUAAAAASUVORK5CYII=',
    Right: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAA+ElEQVR4XmNkIAC0tV3/E1JDCrh6dTcjPvVMpBhGDzDqIEIAIz7R00xFTS0hM/CCoAg1FHkznVgUPnqaGo0yQmDQhRAjepoRldND8YSGGmoa6J3gT8iTJAH0NDXoQmjUQYQACyEF6ODVQ9J0iMmjqiekfzTKCIFBF0Ikp6HO/o2EPIkCygtRy63EzG68+gddCI06iBAgOQ2RCkhNc6NRRggMuhDCSEO/vr1G8cSNW4T8RBpANx8dDLoQGnUQIUCwHCIU59QGo1FGCAy6EMJIQx/fPCfkCZqCQRdCow4iBDDGhy7M6aPqmCIhYJBShOKG0SgjBAZdCAEArkoq40MBbq0AAAAASUVORK5CYII=',
    Console: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAAy0lEQVR4Xu2YIQ4CMRBFu2SvgOUCTQiX4CacAIUAh0BxAm6CJkFiNhAugACDWbEGdKfJvjRZyIj/9HQyffNF0yoAMc4/VFNC0xyrvvpRSbN/oIGI2hbYzKzWG+pRxG4bkkzaTGllhDtDtc3MeDJNLnE6X+lSRdj+MaSZcmdIAxEyRMgQIUOEDBEyRMgQkb2pu/aZnLndqUUZtr9FKyPcGcoyZKGdD407QxqIyDL0fj3ozE/Rygh3hrL/vsthP+ifIjFbLJMZ3BnSQMQX3I0ixt9wlp4AAAAASUVORK5CYII=',
    Abil: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAsCAYAAAANUxr1AAAA7UlEQVR4Xu2YMQrCQBBFs5LbBCS9tYVnsPUCWlloZ2GlF9BG8ABWFtYByxAIHsHGxhNoPTPgZ4jKFP/Vu8PM38cuScoARTF8oTUe2vaSPq3veYr9AzaEyPUC7cx8sUQ1XKxXmXBSO8UjQ4RLKEfO7A8nNJQL7aR2KlxCbAjBhBBMCGHesup6Q3s6gerzyBBMCMGEEOESMvdQU1diiH45QEO50PU14RJiQwjj0PNxF3vQmXvR9emQl3BSp3q3Ed/a4+3ZO1QnjtOR2B8uITaEMA5pvu2Udob3kJdwUpt/xvpe+jXlZCZ6CJcQG0K8ARX9NmIuMEY9AAAAAElFTkSuQmCC',
    LB: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADQAAAAsCAYAAAAq/ZsdAAABGklEQVR4XmNkIBFoa7v+J1ELTcHVq7sZkS1goqltAwBGPTTYAQshB6LnmYqaWkJa6Ao6WhhQ8vRokhvsYNjFEEYeIpRngiLUUCKpuGAjSZHWO8Efr3pSzUMHwy6GRj002AELoTxz9MR1FD+g5yFqA/Q8RmqeGk1ygx0MuxjCqIfQ8wytAXoeIVRPEQLDLoZGPTTYAcH+ECFAKM0TqkcI6ScVjCa5wQ6GXQwxorflbF1CBnskoIDDe9ag8IddDI16aLADjHro0oWjKG5m4xIdVH749e01XveMJrnBDoZdDBFsyxFKs4MNDLsYGvXQYAcYeejjm+eD3c2j9dCQBsOuUECZ4weBC3P6BtU6BELAIKVodJ3CkALDLg8BAK6OOJp/X29OAAAAAElFTkSuQmCC',
    RB: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADQAAAAsCAYAAAAq/ZsdAAABGklEQVR4Xu2aLQ7CQBCFW9Ig8JyihgvgQGM4AgcgYBDgEBgIB+AIGDQ40gTZkDQcAQEGg8CA3tmkL5sKXifzuf6lO33zdTdN40iQpv2v3PdPiuIYh9y/EXJyHbCC2EmkM7P5gmrMq2XkOI2cspZjR11CiXzi2eXm7FpvB6WhTMeH0uNVr5dOI6fUJWQFseM5hJDOSEeQUxJ0vXQaOWUtx466hIIdQj2PQA4ipFMSdQlZQewEO4QcQPMQWttVxVqOHXUJxfKbQrc3ZA/B4XzaO9vqErKC2PHmoWueOWNuttpUNXzej9LxWMuxoy4huJZDPcuGuoSsIHY8h17PO/uYbR6qNepeCt4/APluQ/WfAqIzmjg1qEvICmLnBzCZSaAMXeQoAAAAAElFTkSuQmCC',
    LT: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAA0CAYAAADxAdr3AAABHUlEQVR4Xu2aoQrCUBSGNxGD3YeQFaMgNs0WH8EHEC0GTRosig/gI1jM2mRgHMLwEQxaLAaL5nMu7DC2/8KB87XBds/Pz7dxLywMBKKo/5PuKZM0PYVZ61XKHOYDC4ymygdwZ2fzBToDYb0KyDvDnTYl0KhrOJScja93dGmETrvJnF6Sa3UNW2A0zneYO7vZDUiG6fiYKxN/XkJa35RAo65hx+Gy4U4WfSfUNWyB0VjDaKxhNLm/w9LeQNoLFMWUQKOuYedM1+0N0SXl4nI+2JnOK+octsBorGE0zl7ilsRkZq3eQGcgfD/PzHmmBBp1DYv7Yckp36hr2AKjcRx+vx7omYUwJdCoa9j5NyHZb73+HyHRGk1IRnUNW2A0fz9ZNyHi2vzLAAAAAElFTkSuQmCC',
    RT: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAA0CAYAAADxAdr3AAABJUlEQVR4Xu2aMQrCMBSGWxEHdw8hXRwFcdPZxSN4ANHFQScdXBQP4BG6OOsmBcciFI/goIuLg4vOeYE8gv0DD963lbbJz8/XkEDjiCFJ+l/umTIpimPsGq9S5mQh0MBoqnQC6uxsvkBnMFivIuOboU6rEmjENRxzzmaXG7o0g067SZxeGtfiGtbAaKx1mDq72Q2cGabjg/M+9z6FG0+VQCOuYcthDuoYdZTe932eQ1zDGhiNt8Ocs2hUCTTiGvZ2uOx11RdxDWtgNNaZrtsbouf04nxK9UwXFP3o0GjDaMQ1bO0lrnlmlFSrN9ClGXzeD+d84hrWwGjY/TDnVGhUCTTiGrYcfj3v6JL+QlzDGhiN9W9Cvt8G/T+CozWaGBlVCTTiGv4B+/1AS6rA294AAAAASUVORK5CYII='
  };
  // Update 125: the on-screen controller's buttons: id, width, height (px), default action (Skyrim-style).
  var PAD_KEY = 'dff.android.pad', PADMAP_KEY = 'dff.android.padmap', PAD_RTLT_KEY = 'dff.android.padRtLt';
  var PAD_RTLT_MODES = [
    ['auto', 'Combination (auto)'],
    ['Ability5', 'Combination 1 (rank 75)'],
    ['Ability6', 'Combination 2 (rank 100)'],
    ['', 'Off']
  ];
  function padRtLtMode() {
    try {
      var v = localStorage.getItem(PAD_RTLT_KEY);
      if (v === '' || v === 'Ability5' || v === 'Ability6' || v === 'auto') return v;
    } catch (e) { }
    return 'auto';
  }
  function setPadRtLtMode(v) {
    try { localStorage.setItem(PAD_RTLT_KEY, String(v)); } catch (e) { }
  }
  function padRtLtLabel(v) {
    for (var i = 0; i < PAD_RTLT_MODES.length; i++) if (PAD_RTLT_MODES[i][0] === v) return PAD_RTLT_MODES[i][1];
    return 'Combination (auto)';
  }
  var PAD_BTNS = [
    ['Y', 48, 58, 'Jump'], ['X', 48, 58, 'ReadyWeapon'], ['B', 48, 58, 'Crouch'], ['A', 48, 58, 'Interact'],   // PHONE-FIT: in units
    ['RB', 64, 54, 'SwingWeapon'], ['RT', 52, 61, 'WeaponTechnique'], ['LB', 64, 54, 'BlockParry'], ['LT', 52, 61, 'dodge'],
    ['Up', 44, 49, 'ThrowItem'], ['Down', 44, 49, 'Ability7'], ['Left', 44, 49, ''], ['Right', 44, 49, ''],
    ['Start', 38, 46, 'key:Escape'], ['Select', 38, 46, 'game:mode'],
    ['Console', 40, 44, 'pop:sys'], ['Abil', 46, 56, 'wheel:abil'],   // update 127
    ['Dial', 46, 56, 'rose:dial']   // update 130/131: the quick dial - the game's rose, slide to choose
  ];
  // PHONE-FIT: the word under a cap - short, so it never runs under the next one
  var CAP_WORD = { 'game:mode': 'Mode', 'key:Escape': 'Menu', 'rose:dial': 'Quick dial', 'wheel:abil': 'Abilities', 'wheel:dial': 'Quick dial', Ability7: 'Racial', ThrowItem: 'Throw',
    ReadyWeapon: 'Weapon', WeaponTechnique: 'Technique', 'pop:act': 'Actions', 'pop:ride': 'Horse', 'game:social': 'Player' };
  function capWord(t) {
    if (!t) return '';
    if (CAP_WORD[t]) return CAP_WORD[t];
    var n = actionName(t).replace(/\s*\(.*\)$/, '');
    return n.length > 11 ? n.slice(0, 10).replace(/\s+\S*$/, '') : n;
  }
  var _padOn = (function () { try { return localStorage.getItem(PAD_KEY) !== '0'; } catch (e) { return true; } })();
  function padOn() { return _padOn; }
  function setPadOn(v) { _padOn = !!v; try { localStorage.setItem(PAD_KEY, _padOn ? '1' : '0'); } catch (e) { } }
  function padMap() {
    var m = {};
    try { m = JSON.parse(localStorage.getItem(PADMAP_KEY) || '{}') || {}; } catch (e) { m = {}; }
    return m;
  }
  function padTarget(id) {
    var m = padMap();
    if (Object.prototype.hasOwnProperty.call(m, id)) return m[id];
    // CO-OP: the two arrows that did nothing are the friend before you (trade, party, a duel) and the spot you show them
    if (globalThis.__dffPrivateServer && (id === 'Right' || id === 'Left')) return id === 'Right' ? 'game:social' : 'PartyPing';
    for (var i = 0; i < PAD_BTNS.length; i++) if (PAD_BTNS[i][0] === id) return PAD_BTNS[i][3];
    return '';
  }
  function setPadTarget(id, t) {
    var m = padMap();
    m[id] = t;
    try { localStorage.setItem(PADMAP_KEY, JSON.stringify(m)); } catch (e) { }
  }
  try {
    if (localStorage.getItem('dff.android.rightThrowV1') !== '1') {
      localStorage.setItem('dff.android.rightThrowV1', '1');
      var pmRt = padMap();
      if (pmRt.Right === 'pop:ride') { pmRt.Right = 'ThrowItem'; localStorage.setItem(PADMAP_KEY, JSON.stringify(pmRt)); }
    }
    if (localStorage.getItem('dff.android.dpadLayoutV2') !== '1') {
      localStorage.setItem('dff.android.dpadLayoutV2', '1');
      var pmDp = padMap();
      var dpChanged = false;
      if (pmDp.Up === 'GrapplingHook') { pmDp.Up = 'ThrowItem'; dpChanged = true; }
      if (pmDp.Right === 'ThrowItem') { pmDp.Right = ''; dpChanged = true; }
      if (pmDp.Left === 'pop:act') { pmDp.Left = ''; dpChanged = true; }
      if (dpChanged) localStorage.setItem(PADMAP_KEY, JSON.stringify(pmDp));
    }
  } catch (e) { }
  // every action the panel knows, by target: [name, target]
  function allActions() {
    var seen = {}, out = [['Dodge', 'dodge'], ['Racial ability', 'Ability7'], ['Abilities wheel', 'wheel:abil'], ['Quick dial (slide)', 'rose:dial'], ['Actions', 'pop:act'], ['Horse & boat', 'pop:ride'], ['Tools', 'pop:sys'], ['Quick dial wheel', 'wheel:dial'], ['Interaction mode', 'game:mode'],
      ['Player menu', 'game:social'], ['Town hall', 'key:TownHall'], ['Perks', 'key:Perks'], ['Alchemy', 'key:Alchemy'], ['Console', 'key:Backquote']];
    out.forEach(function (o) { seen[o[1]] = 1; });
    TABS.forEach(function (tab) {
      if (!tab[2] || !tab[2].forEach) return;
      tab[2].forEach(function (it) { if (it && it[2] && !seen[it[2]]) { seen[it[2]] = 1; out.push([it[0], it[2]]); } });
    });
    return out;
  }
  function actionName(t) {
    if (t === 'dodge') return 'Dodge';
    var a = allActions();
    for (var i = 0; i < a.length; i++) if (a[i][1] === t) return a[i][0];
    if (t === 'ActivateCenterObject') return 'Action';
    return t.indexOf('key:') === 0 ? t.slice(4) : t;
  }
  // TIP-NAMES: the game's tips say which key does a thing ("[E]", "[F5]") - a phone has none. They say the button: the one
  // on the screen, as the layout names it, else the quick dial's arm, else where it stands in the Tools panel.
  var TIP_ROAD = { Inventory: 'Quick dial > Items', CharacterSheet: 'Quick dial > Skills', Rest: 'Quick dial > Rest',
    Transport: 'Menu > Actions > Transport', HorseMount: 'Menu > Actions > Transport', HorseSummon: 'Menu > Actions > Transport', LogBook: 'Menu > Quests', BoatToggleSail: 'Sail up', BoatSailUp: 'More sail', BoatSailDown: 'Less sail', BoatToggleLight: 'Light on', BoatDisembark: 'Leave helm', Escape: 'Menu', Tutorial: 'Menu > Tutorials',
    ModeWheel: 'Mode', ActivateCursor: 'Chat', SocialInteract: '\u263a', Run: 'stick all the way' };
  globalThis.__dffButtonName = function (action) {
    if (padOn()) {
      var same = { ActivateCenterObject: 'Interact', SocialInteract: 'game:social', ModeWheel: 'game:mode', Escape: 'key:Escape' }[action] || action;
      for (var i = 0; i < PAD_BTNS.length; i++) if (padTarget(PAD_BTNS[i][0]) === same) return capWord(same);
    }
    if (TIP_ROAD[action]) return TIP_ROAD[action];
    for (var t = 0; t < TABS.length; t++) for (var k = 0; TABS[t][2] && k < TABS[t][2].length; k++) if (TABS[t][2][k][2] === action) return 'Tools > All tools > ' + TABS[t][1] + ' > ' + TABS[t][2][k][0];
    return '';
  };
  var MENU_SIZE_KEY = 'dff.android.menuSize';
  function menuSizeSaved() {
    var v = parseFloat(localStorage.getItem(MENU_SIZE_KEY) || '');
    return v >= 0.5 && v <= 1.2 ? v : null;
  }
  function menuSizeAuto() { return Math.max(0.6, Math.min(1, (window.innerHeight || 390) / 520)); }
  // WINDOW-FIT: the windows of play - talk, trade, rest, tavern, spells, chronicle, level-up - kept a desk's size on a phone, as Menu
  // size is the pause menu's alone. Auto: 85% on a phone 360 high, whole from 424; or the size set in Tools > Layout.
  var WIN_SIZE_KEY = 'dff.android.winSize';
  function winSizeSaved() { var v = parseFloat(localStorage.getItem(WIN_SIZE_KEY) || ''); return v >= 0.6 && v <= 1.3 ? v : null; }
  function winSizeAuto() { return Math.max(0.85, Math.min(1, (window.innerHeight || 390) / 424)); }
  function applyMenuSize() {
    document.documentElement.style.setProperty('--dff-win-z', String(Math.round((winSizeSaved() || winSizeAuto()) * 100) / 100));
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
      // PHONE-FIT, once: the places saved before it are kept whole (Tools > Layout > My old places) and the controller's
      // buttons take the new ones; what else was set - see-through, added buttons, the classic buttons' places - stays
      if (saved && saved.fit === undefined) {
        if (!localStorage.getItem(LAYOUT_OLD_KEY)) localStorage.setItem(LAYOUT_OLD_KEY, JSON.stringify(saved));
        saved.fit = 1; saved.own = {}; saved.size = 1;
        if (saved.sz) for (var fz in saved.sz) if (FIT_KEY.test(fz)) delete saved.sz[fz];
        localStorage.setItem(LAYOUT_KEY, JSON.stringify(saved));
      }
      if (saved) {
        l.fit = saved.fit ? 1 : 0;
        if (saved.preset === 'thumb') l.preset = 'thumb';
        if (saved.own && typeof saved.own === 'object') for (var ok in saved.own) if (saved.own[ok] && okPos(saved.pos && saved.pos[ok])) l.own[ok] = 1;
        if (saved.opacity >= 0.1 && saved.opacity <= 1) l.opacity = saved.opacity;
        // update 123, once: the old 80% default becomes the new see-through 50% (a value the player chose stays)
        if (localStorage.getItem('dff.android.transp123') !== '1') {
          localStorage.setItem('dff.android.transp123', '1');
          if (!(saved.opacity >= 0.1) || Math.abs(saved.opacity - 0.8) < 0.001) l.opacity = 0.5;
        }
        if (saved.size >= 0.6 && saved.size <= 1.6) l.size = saved.size;
        for (var k in l.pos) {
          var p = saved.pos && saved.pos[k];
          if (okPos(p)) l.pos[k] = [p[0], p[1]];
        }
        if (saved.pos && typeof saved.pos === 'object') {   // update 122: the game's own buttons, moved (g_...)
          for (var gk in saved.pos) if (/^g_/.test(gk) && okPos(saved.pos[gk])) l.pos[gk] = [saved.pos[gk][0], saved.pos[gk][1]];
        }
        if (saved.sz && typeof saved.sz === 'object') {
          for (var zk in saved.sz) if (saved.sz[zk] >= 0.5 && saved.sz[zk] <= 2) l.sz[zk] = saved.sz[zk];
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
      // One-time migration: move Mystic button from old bottom-right default up next to R1 (keep custom positions)
      if (localStorage.getItem('dff.android.mysticTopV1') !== '1') {
        localStorage.setItem('dff.android.mysticTopV1', '1');
        if (Math.abs(l.pos.mysticbtn[0] - 0.64) < 0.005 && Math.abs(l.pos.mysticbtn[1] - 0.72) < 0.005) {
          l.pos.mysticbtn = LAYOUT_DEFAULT.pos.mysticbtn.slice();
          localStorage.setItem(LAYOUT_KEY, JSON.stringify(l));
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
    if (c) return c.pos;
    if (layout.fit && FIT_KEY.test(key) && !layout.own[key]) return (padOn() && fitPos(key)) || LAYOUT_DEFAULT.pos[key];
    return layout.pos[key];
  }
  function setPos(key, p) {
    var c = customOf(key);
    if (c) { c.pos = p; return; }
    layout.pos[key] = p;
    if (FIT_KEY.test(key)) layout.own[key] = 1;
  }
  var movable = {}; // key -> element
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sizeOf(key) {
    var k = layout.size * (layout.sz && layout.sz[key] ? layout.sz[key] : 1);
    if (!FIT_KEY.test(key)) return k;
    if (!fitted()) return k * (padOn() && OLD_SIZE[key] || 1);
    var d = fitSpot(key);
    return k * fitUnit() * (key === 'mystichud' ? 0.78 : 1) * (d && d[3] || 1);
  }
  // Update 122: a game button (#touch-ui .dftouch-btn) is the game's - it re-styles its own transform on every press,
  // so it is moved with left/top and the separate translate / scale properties, inline and !important (the port's
  // own CSS places some of them with !important). Never moved: the game's own place, at its size.
  function placeGame(key, el) {
    var p = /^g_/.test(key) ? layout.pos[key] : posOf(key);
    var st = el.style;
    if (p) {
      if (!el._dffOrig) el._dffOrig = { left: st.left, top: st.top, right: st.right, bottom: st.bottom };
      st.setProperty('left', (clamp(p[0], 0.02, 0.98) * 100) + 'vw', 'important');
      st.setProperty('top', (clamp(p[1], 0.03, 0.97) * 100) + 'vh', 'important');
      st.setProperty('right', 'auto', 'important');
      st.setProperty('bottom', 'auto', 'important');
      st.setProperty('translate', '-50% -50%', 'important');
    }
    st.setProperty('scale', String(sizeOf(key)), 'important');
    st.opacity = layout.op[key] != null ? String(layout.op[key]) : '';
  }
  function place(key) {
    var el = movable[key];
    if (el && /^n_/.test(key)) {   // NET-BTN: moved out of the chat box's own column
      (el._dffTwins || [el]).forEach(function (t) { t.style.setProperty('position', 'fixed', 'important'); placeGame(key, t); });
      return;
    }
    if (el && (/^g_/.test(key) || key === 'mystichud' || key === 'focushud')) { if (el.isConnected) { if (key === 'focushud') el.style.bottom = 'auto'; placeGame(key, el); } return; }
    var p = posOf(key);
    if (!el || !p) return;
    el.style.left = (clamp(p[0], 0.02, 0.98) * 100) + 'vw';
    el.style.top = (clamp(p[1], 0.03, 0.97) * 100) + 'vh';
    el.style.transform = 'translate(-50%,-50%) scale(' + sizeOf(key) + ')';
    el.style.opacity = layout.op[key] != null ? String(layout.op[key]) : '';
  }
  function applyLayout() {
    var root = document.documentElement, u = fitUnit(), W = window.innerWidth || 780;
    root.style.setProperty('--dff-op', String(layout.opacity));
    // PHONE-FIT: the unit, and the free middle column's width and edge - the HUD's own pieces stand in it
    root.style.setProperty('--dff-u', u.toFixed(4) + 'px');
    root.style.setProperty('--dff-side', Math.round(FIT_MID * u) + 'px');
    root.style.setProperty('--dff-mid', Math.max(160, Math.round(W - 2 * FIT_MID * u)) + 'px');
    // the hotbar and the bars are drawn no wider than the room between the buttons beside them (510 their own width)
    root.style.setProperty('--dff-hb', Math.max(0.4, (W - 2 * (layout.preset === 'thumb' ? 246 : 205) * u) / 510).toFixed(3));
    root.classList.toggle('dff-fit', fitted());
    root.classList.toggle('dff-nonames', recall(NAMES_KEY) === '0');   // PHONE-FIT: the words under the buttons (Tools > Layout)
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
  // BACKUP-KEEP: the chosen folder holds saves this phone does not have (a new install): nothing is written over them until
  // they are restored, or given up by a tap.
  var HOLD_KEY = 'dff.android.backupHold', giveUpAt = 0;
  function backupHeld() { return recall(HOLD_KEY) === '1'; }
  function holdBackup(on) { remember(HOLD_KEY, on ? '1' : '0'); }
  function onlyInBackup(o) {
    var here = localKeys();
    return o && o.keys ? countSaves(Object.keys(o.keys).filter(function (k) { return here.indexOf(k) < 0; })) : 0;
  }
  var backupTimer = null, backupNote = '';
  var savesListeners = [];
  function savesChanged() { savesListeners.forEach(function (f) { try { f(); } catch (e) { } }); }

  function keepKey(k) {
    if (!k || /^dagger\.(account|online)/.test(k)) return false;   // sign-in secrets stay out
    if (k === LAST_KEY || k === ASK_KEY || k === HOLD_KEY) return false;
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
    if (backupHeld()) {
      var gone = onlyInBackup(readBackup());
      if (gone && !(Date.now() - giveUpAt < 10000)) {
        giveUpAt = Date.now();
        return 'That folder has ' + gone + (gone === 1 ? ' save' : ' saves') + ' this phone does not have. Restore first, or tap again to write over ' + (gone === 1 ? 'it.' : 'them.');
      }
      holdBackup(false);
    }
    names.forEach(function (k) { try { keys[k] = localStorage.getItem(k); } catch (e) { } });
    var json = JSON.stringify({ app: 'Daggerfall Ultimate', kind: 'saves', version: 1,
      time: new Date().toISOString(), saves: n, keys: keys });
    return handOver(json, n);
  }
  // BACKUP-THREAD: the file is written on a thread of the app's, never the game's. An app without that door writes as before.
  var backupCount = 0;
  function handOver(json, n) {
    var r = '';
    backupCount = n;
    try { r = String(typeof BRIDGE.writeSavesLater === 'function' ? BRIDGE.writeSavesLater(json) : BRIDGE.writeSaves(json)); } catch (e) { r = 'error: ' + e; }
    if (r === 'started') return 'Backing up...';
    return backupSaid(r, n);
  }
  globalThis.__dffBackupDone = function (r) { backupSaid(String(r), backupCount); };
  function backupSaid(r, n) {
    if (r === 'ok') {
      remember(LAST_KEY, String(Date.now()));
      backupNote = 'Backed up ' + n + (n === 1 ? ' save' : ' saves') + ' at ' + new Date().toLocaleTimeString() + '.';
    } else {
      backupNote = 'Backup failed (' + r + '). Choose the folder again.';
    }
    savesChanged();
    return backupNote;
  }
  // The saves are read and written out as text one at a time, a pause between, so a phone with many never stops for them.
  var turns = null;
  function backupInTurns() {
    if (!canBackup || typeof BRIDGE.writeSavesLater !== 'function') { backupNow(); return; }
    var names = localKeys().filter(keepKey), n = countSaves(names), out = [], mine = turns = {};
    if (!n) { turns = null; return; }
    (function next() {
      if (turns !== mine) return;
      var t0 = performance.now();
      while (names.length && performance.now() - t0 < 3) {
        var k = names.shift(), v = null;
        try { v = localStorage.getItem(k); } catch (e) { }
        if (v !== null) out.push(JSON.stringify(k) + ':' + JSON.stringify(v));
      }
      if (names.length) { setTimeout(next, 30); return; }
      turns = null;
      handOver('{"app":"Daggerfall Ultimate","kind":"saves","version":1,"time":' + JSON.stringify(new Date().toISOString()) +
        ',"saves":' + n + ',"keys":{' + out.join(',') + '}}', n);
    })();
  }
  function scheduleBackup() {
    if (!canBackup || !autoBackup() || backupHeld()) return;
    clearTimeout(backupTimer);
    turns = null;   // a save written meanwhile: read them all again
    backupTimer = setTimeout(function () { backupTimer = null; if (saveFolder()) backupInTurns(); }, 3000);
  }
  function flushBackup() {
    if (backupTimer || turns) { clearTimeout(backupTimer); backupTimer = turns = null; if (saveFolder()) backupNow(); }   // the app is leaving the screen: at once
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushBackup(); });

  // Watch the game write settings (frame cap) and saves (backup).
  var rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) {
    rawSet.call(this, k, v);
    try {
      if (this === localStorage) {
        var ks = String(k);
        if (ks === SETTINGS) readCap();
        else if (canBackup && SAVE_RE.test(ks)) scheduleBackup();
      }
    } catch (e) { }
  };
  Storage.prototype.removeItem = function (k) {
    rawRemove.call(this, k);
    try {
      if (this === localStorage) {
        var ks = String(k);
        if (ks === SETTINGS) readCap();
        else if (canBackup && SAVE_RE.test(ks)) scheduleBackup();
      }
    } catch (e) { }
  };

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
    if (!failed) holdBackup(false);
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
    var o = readBackup();
    holdBackup(onlyInBackup(o) > 0);
    if (backupHeld()) { offerRestore(o, label); return; }
    if (localSaveCount()) { say('Folder: ' + label + '. ' + backupNow()); return; }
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
    var wasOpen = false, observedEl = null, elObs = null;
    function box() { return document.getElementById('df-debug-console'); }
    function field() { return document.getElementById('df-debug-input'); }
    function isOpen(c) {
      if (!c || !c.isConnected || c.style.display === 'none') return false;
      if (getComputedStyle(c).display === 'none') return false;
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
    function sync() {
      var c = box();
      if (c !== observedEl) {
        if (elObs) { elObs.disconnect(); elObs = null; }
        observedEl = c;
        if (c) {
          elObs = new MutationObserver(sync);
          elObs.observe(c, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        }
      }
      var open = isOpen(c);
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) {
        addBar(c);
        var f = field();
        if (f) { try { f.focus(); } catch (e) { } }
        kb(true);
      } else {
        kb(false);
      }
    }
    new MutationObserver(sync).observe(document.body, { childList: true });
    sync();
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
    try { applySkin(skinSaved()); } catch (e) { }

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
    // update 133: a close of its own - with the controller on there is no Tool button to close it with
    var panelX = document.createElement('button');
    panelX.type = 'button';
    panelX.id = 'dff-panel-x';
    panelX.textContent = '\u2715';
    panelX.addEventListener('click', function () { toggle(false); });
    panel.appendChild(panelX);

    if (LAN && !globalThis.__dffLan) {
      var lanBtn = document.createElement('button'), lanAt = lanMode();
      lanBtn.type = 'button';
      lanBtn.id = 'dff-lanbtn';
      lanBtn.textContent = !lanAt ? 'Play LAN' : lanAt.mode === 'host' ? 'LAN: your world is open' : 'LAN: ' + (lanAt.name || lanAt.host);
      lanBtn.addEventListener('click', function () { remember('dff.android.tab', 'coop'); toggle(true); });
      document.body.appendChild(lanBtn);
    }

    function toggle(open) {
      if (open === undefined) open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      document.documentElement.classList.toggle('dff-lan', open && !!LAN && !document.documentElement.classList.contains('dff-ingame'));
      fn.setAttribute('aria-expanded', String(open));
      menuUpNow = open || document.documentElement.classList.contains('dff-menu');
      if (!menuUpNow) wakeInput(true);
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
      toggleButton('Auto smooth', 'on: picture follows the phone', 'off: always full',
        function () { return autoSmooth; },
        function () { autoSmooth = !autoSmooth; remember('dff.android.autosmooth', autoSmooth ? '1' : '0'); governor.reset(); governTell(); });
      toggleButton('Skip hidden town', 'on: walls hide what is behind', 'off: all of it drawn',
        function () { return getItem('dff.android.sight') !== '0'; },
        function () { var on = getItem('dff.android.sight') === '0'; remember('dff.android.sight', on ? '1' : '0'); try { globalThis.__dffSight.on(on); } catch (e) { } });
      toggleButton('Small textures', 'on: a quarter of the memory', 'off: restart to apply',
        function () { return getItem('dff.android.squeeze') !== '0'; },
        function () { remember('dff.android.squeeze', getItem('dff.android.squeeze') === '0' ? '1' : '0'); });
      toggleButton('Auto cool-down', 'on: fewer effects from ' + WARM_C + ' C', 'off',
        function () { return autoCool; },
        function () { autoCool = !autoCool; remember('dff.android.autocool', autoCool ? '1' : '0'); });
      toggleButton('Show fps & temp', 'on screen', 'hidden',
        function () { return hudOn; },
        function () { setHud(!hudOn); });
      toggleButton('Echo (reverb)', 'on: restart to apply', 'off: less heat',
        function () { return reverbOn; },
        function () { reverbOn = !reverbOn; remember('dff.android.reverb', reverbOn ? '1' : '0'); });
      toggleButton('GL draw probe', 'on: draws & shaders in report', 'off: zero draw-call overhead',
        function () { return glProbeOn; },
        function () {
          glProbeOn = !glProbeOn;
          remember('dff.android.glprobe', glProbeOn ? '1' : '0');
          if (glProbeOn) { progByGl = new WeakMap(); progStats.clear(); curProg = null; progSeq = 0; glProbeFrames = 0; installGlProbe(); }
        });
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
      var lf = document.createElement('button');
      lf.type = 'button';
      lf.innerHTML = 'Find the lag<small>in a loaded game, 1 minute</small>';
      lf.addEventListener('click', function () { box.style.display = 'block'; lagFinder(function (t) { box.value = t; box.scrollTop = box.scrollHeight; }); });
      grid.appendChild(lf);
      var gt = document.createElement('button');
      gt.type = 'button';
      gt.innerHTML = 'GPU test<small>can this phone use WebGPU?</small>';
      gt.addEventListener('click', function () {
        if (gt.disabled) return;
        gt.disabled = true;
        box.style.display = 'block';
        gpuTest(function (t) { box.value = t; if (/^Done/m.test(t)) gt.disabled = false; });
      });
      grid.appendChild(gt);
      grid.appendChild(box);
    }

    // LAN play, as Minecraft PE has it: open your world, or tap a friend's in the list.
    var lanTimer = null;
    function lanButtons() {
      var now = lanMode();
      function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
      function button(label, sub, on, act) {
        var b = el('button', on ? 'on' : '');
        b.type = 'button';
        b.appendChild(document.createTextNode(label));
        b.appendChild(el('small', '', sub));
        b.addEventListener('click', act);
        return b;
      }
      function choose(mode, what) {
        if (!window.confirm(what + (document.documentElement.classList.contains('dff-ingame') ? '\n\nThe game restarts, so save first (F5).' : ''))) return;
        try {
          if (mode) { mode.once = true; localStorage.setItem(LAN_KEY, JSON.stringify(mode)); } else localStorage.removeItem(LAN_KEY);
          localStorage.removeItem(SERVER_KEY);
        } catch (e) { }
        try { LAN.lanFind(false); LAN.lanStop(); } catch (e) { }
        location.reload();
      }
      function join(host, port, name) { choose({ mode: 'join', host: host, port: port, name: name }, 'Join "' + name + '"?'); }

      var note = el('div', 'note');
      note.style.paddingRight = '56px';
      grid.appendChild(note);
      grid.appendChild(button(now && now.mode === 'host' ? 'World open' : 'Open to LAN', now && now.mode === 'host' ? now.name || '' : 'friends on your Wi-Fi can join', !!now && now.mode === 'host', function () {
        if (now && now.mode === 'host') return;
        var kept = null;
        try { kept = localStorage.getItem('dff.android.lanname'); } catch (e) { }
        var name = window.prompt('Name of your world', kept || LAN.phoneName() + ' world');
        if (name === null) return;
        name = name.trim().slice(0, 40) || 'Daggerfall world';
        try { localStorage.setItem('dff.android.lanname', name); } catch (e) { }
        choose({ mode: 'host', name: name }, 'Open "' + name + '" to everyone on this Wi-Fi?');
      }));
      grid.appendChild(button('Single player', now ? 'leave co-op' : 'now', !now, function () {
        if (now) choose(null, now.mode === 'host' ? 'Close your world to friends?' : 'Leave "' + (now.name || now.host) + '"?');
      }));
      grid.appendChild(button('Address', 'type it yourself', false, function () {
        var ip = window.prompt('Address of the host phone (shown there under Play LAN)', now && now.mode === 'join' ? now.host : '');
        if (!ip) return;
        var m = /^(?:wss?:\/\/)?([A-Za-z0-9.-]+)(?::(\d{1,5}))?\/?$/.exec(ip.trim());
        if (!m) { window.alert('That does not look like an address.'); return; }
        var port = Number(m[2]) || PORT, card = null;
        try { card = JSON.parse(LAN.lanAsk(m[1], port) || 'null'); } catch (e) { }
        if (!card && !window.confirm('No world answers at ' + m[1] + ' right now. Join anyway?')) return;
        join(m[1], port, card && card.name || m[1]);
      }));
      var head = el('div', 'note', 'Worlds on this Wi-Fi');
      var list = el('div');
      list.style.cssText = 'grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px';
      grid.appendChild(head);
      grid.appendChild(list);

      var shown = null, since = Date.now();
      function refresh() {
        if (!list.isConnected || !panel.classList.contains('open')) {   // the tab was left: the search ends with it
          clearInterval(lanTimer); lanTimer = null;
          try { LAN.lanFind(false); } catch (e) { }
          return;
        }
        var st = {}, worlds = [];
        try { st = JSON.parse(LAN.lanStatus()); } catch (e) { }
        try { worlds = JSON.parse(LAN.lanList()); } catch (e) { }
        if (now && now.mode === 'host') {
          note.textContent = st.error ? st.error
            : !st.ready ? 'Opening your world...'
            : 'Your world is open: ' + st.state.players + ' of ' + st.state.max + ' playing. Friends on the same Wi-Fi or on your hotspot tap Play LAN, then "' + st.name + '".'
              + (st.ips && st.ips.length ? ' Address: ' + st.ips.join(' or ') : ' No Wi-Fi yet: join one, or turn your hotspot on.');
        } else if (now) note.textContent = 'You joined "' + (now.name || now.host) + '" (' + now.host + ').';
        else note.textContent = 'Play together with no internet. Both phones need the same Wi-Fi, or one on the other\'s hotspot.';
        var key = JSON.stringify(worlds);
        if (key !== shown) {
          shown = key;
          list.innerHTML = '';
          worlds.forEach(function (w) {
            var c = w.card || {}, s = c.state || {}, here = !!now && now.mode === 'join' && now.host === w.host, full = s.players >= s.max;
            list.appendChild(button(String(c.name || w.host), (s.players || 0) + '/' + (s.max || 10) + (here ? ' - you are here' : full ? ' - full' : ' - tap to join'), here, function () {
              if (!here) join(w.host, Number(c.port) || PORT, String(c.name || w.host));
            }));
          });
        }
        head.textContent = worlds.length ? 'Worlds on this Wi-Fi' : Date.now() - since < 12000 ? 'Looking for worlds on this Wi-Fi...'
          : 'No worlds found. Check that both phones are on the same Wi-Fi and the host\'s game is open on screen. Guest Wi-Fi often blocks phones from each other: use a hotspot instead.';
      }
      try { LAN.lanFind(true); } catch (e) { }
      clearInterval(lanTimer);
      lanTimer = setInterval(refresh, 1000);
      setTimeout(refresh, 0);
    }

    function coopButtons() {
      if (LAN) { lanButtons(); return; }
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
        b.appendChild(document.createTextNode(String(label || '')));
      var subEl = document.createElement('small');
      subEl.textContent = String(sub || '');
      b.appendChild(subEl);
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
      head.textContent = (v.cls ? v.cls.cls : v.weapon || 'Weapon') + (v.afterimages ? '  -  afterimages: ' + v.afterimages : '');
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
        var state = !a.learned ? 'needs ' + a.skills + ' ' + a.rank : a.wait > 0 ? 'ready in ' + a.wait + 's' : a.lack ? a.lack : a.passive ? 'always on' : a.mode || (a.on ? 'on' : 'ready');
        b.innerHTML = 'A' + a.slot + ' ' + a.name + '<small>' + state + (v.cls && !a.cooldown ? '' : ' | ' + a.cooldown + 's') + (v.cls && !a.fatigue ? '' : ' | ' + a.fatigue + ' fatigue') + (a.magicka ? ' | ' + a.magicka + ' Magicka' : '') + (a.bow ? ' | bow' : '') + (a.beats > 1 ? ' | ' + a.beats + ' hits' : '') + '</small>';
        if (!a.learned) b.style.opacity = '0.5';
        b.addEventListener('click', function () { help.textContent = a.name + ': ' + (a.description || ''); });
        grid.appendChild(b);
      });
      help.textContent = 'Tap an ability to read it. Use it with A' + v.list.map(function (a) { return a.slot; }).join(' / A') + ' (or the Ability keys).';
      grid.appendChild(help);
      if (v.cls && v.cls.own) {   // a character of a class of its own: whose abilities it takes
        var oh = document.createElement('div'); oh.className = 'pickhead'; oh.textContent = 'Your class is your own. Abilities of';
        grid.appendChild(oh);
        v.cls.all.forEach(function (c) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = c.name;
          if (c.key === v.cls.key) b.style.borderColor = '#e0b050';
          b.addEventListener('click', function () { try { window.__dffClassPick(c.key); } catch (e) { } setTimeout(function () { show('abil'); }, 120); });
          grid.appendChild(b);
        });
      }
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
      var swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.innerHTML = 'Swap weapon<small>' + nice(keyFor('QuickSwap')) + '</small>';
      swapBtn.addEventListener('click', function () {
        tapKey(keyFor('QuickSwap'));
        setTimeout(function () { if (panel.classList.contains('open')) show('abil'); }, 180);
      });
      grid.appendChild(swapBtn);
      var again = document.createElement('button');
      again.type = 'button';
      again.innerHTML = 'Refresh<small>after switching weapon</small>';
      again.addEventListener('click', function () { show('abil'); });
      grid.appendChild(again);

      // Bunnyfall #33 live combat & movement feel toggles on Android
      var h33 = document.createElement('div');
      h33.className = 'pickhead';
      h33.textContent = 'Combat & movement feel (#33)';
      grid.appendChild(h33);
      var st33 = null;
      try { st33 = typeof globalThis.__dffBf33 === 'function' ? globalThis.__dffBf33() : null; } catch (e) { }
      var prefs33 = load(PREFS);
      var set33 = load(SETTINGS);
      var rows33 = [
        ['Heavy swings', 'bfHeavySwings', 'hold Attack/RB to charge', st33 ? st33.heavyOn : prefs33.bfHeavySwings !== false],
        ['Dodge i-frames', 'bfDodgeIframes', 'evade blows during dodge', st33 ? st33.dodgeOn : prefs33.bfDodgeIframes !== false],
        ['Landing & sprint FOV', 'bfMoveFeel', 'eye dip & sprint widen', st33 ? st33.moveFeelOn : prefs33.bfMoveFeel !== false],
        ['Quality melee hit', 'MeleeAttackDetection', '5-point touch melee reach', st33 ? st33.meleeQuality : String((set33.MeleeAttacks || {}).MeleeAttackDetection || '0') !== '0'],
      ];
      rows33.forEach(function (r) {
        var b33 = document.createElement('button');
        b33.type = 'button';
        b33.className = r[3] ? 'on' : '';
        b33.innerHTML = r[0] + '<small>' + (r[3] ? 'on - ' : 'off - ') + r[2] + '</small>';
        b33.addEventListener('click', function () {
          var next = !r[3];
          try {
            if (typeof globalThis.__dffSetBf33 === 'function') globalThis.__dffSetBf33(r[1], next);
            else if (r[1] === 'MeleeAttackDetection') {
              var s = load(SETTINGS); s.MeleeAttacks = s.MeleeAttacks || {}; s.MeleeAttacks.MeleeAttackDetection = next ? '1' : '0'; save(SETTINGS, s);
            } else {
              var p = load(PREFS); p[r[1]] = next; save(PREFS, p);
            }
          } catch (e) { }
          show('abil');
        });
        grid.appendChild(b33);
      });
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
        [['Restore', function () { showBar(restoreBackup(o), []); }, true]].concat(localSaveCount()
          ? [['Use this phone\'s', function () { giveUpAt = Date.now(); say(backupNow()); }]] : [], [['Not now', null]]));
    };
    function askLater() { remember(ASK_KEY, 'never'); }
    function checkBar() {
      if (!canBackup || document.documentElement.classList.contains('dff-ingame')) return;
      var f = saveFolder(), n = localSaveCount(), ask = recall(ASK_KEY);
      if (f && (!n || backupHeld())) {
        var o = readBackup();
        holdBackup(onlyInBackup(o) > 0);
        if (o && o.count && (!n || backupHeld())) offerRestore(o, f);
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
        var keep = layout.custom, op = layout.opacity, kind = layout.preset;
        layout = JSON.parse(JSON.stringify(LAYOUT_DEFAULT));
        layout.custom = keep; layout.opacity = op; layout.preset = kind;
        saveLayout();
        applyLayout();
        show('layout');
      });
      grid.appendChild(resetBtn);

      // PHONE-FIT: the ready-made places, and the ones from before them
      if (padOn()) {
        [['pad', 'Controller', 'shoulders in the corners'], ['thumb', 'Two thumbs', 'attack, dodge, block by the right thumb']].forEach(function (k) {
          var on = !!layout.fit && layout.preset === k[0];
          var pb = document.createElement('button');
          pb.type = 'button';
          if (on) pb.className = 'on';
          pb.innerHTML = k[1] + '<small>' + (on ? 'in use' : k[2]) + '</small>';
          pb.addEventListener('click', function () {
            layout.fit = 1; layout.preset = k[0]; layout.own = {}; layout.size = 1;
            Object.keys(layout.sz).forEach(function (z) { if (FIT_KEY.test(z)) delete layout.sz[z]; });
            saveLayout(); applyLayout(); show('layout');
          });
          grid.appendChild(pb);
        });
        var nb = document.createElement('button');
        nb.type = 'button';
        var named = recall(NAMES_KEY) !== '0';
        if (named) nb.className = 'on';
        nb.innerHTML = 'Button names<small>' + (named ? 'shown under each button' : 'hidden') + '</small>';
        nb.addEventListener('click', function () {
          try { localStorage.setItem(NAMES_KEY, named ? '0' : '1'); } catch (e) { }
          applyLayout(); show('layout');
        });
        grid.appendChild(nb);
        if (recall(LAYOUT_OLD_KEY)) {
          var ob = document.createElement('button');
          ob.type = 'button';
          if (!layout.fit) ob.className = 'on';
          ob.innerHTML = 'My old places<small>' + (layout.fit ? 'as they were before' : 'in use') + '</small>';
          ob.addEventListener('click', function () {
            var old = null;
            try { old = JSON.parse(recall(LAYOUT_OLD_KEY)); } catch (e) { }
            if (!old) return;
            old.fit = 0; old.own = {}; old.custom = layout.custom; old.opacity = layout.opacity;
            try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(old)); } catch (e) { }
            layout = loadLayout(); saveLayout(); applyLayout(); show('layout');
          });
          grid.appendChild(ob);
        }
      }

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
      slider('Opacity', 0.1, 1, 0.05, layout.opacity, pct, function (v) {
        layout.opacity = v; applyLayout();
      });
      slider('Size', 0.6, 1.6, 0.05, layout.size, pct, function (v) {
        layout.size = v; applyLayout();
      });
      slider('Menu size', 0.5, 1.2, 0.05, menuSizeSaved() || menuSizeAuto(), pct, function (v) {
        try { localStorage.setItem(MENU_SIZE_KEY, String(v)); } catch (e) { }
        applyMenuSize();
      });
      slider('Windows', 0.6, 1.3, 0.05, winSizeSaved() || winSizeAuto(), pct, function (v) {
        try { localStorage.setItem(WIN_SIZE_KEY, String(v)); } catch (e) { }
        applyMenuSize();
      });
      var autoBtn = document.createElement('button');
      autoBtn.type = 'button';
      autoBtn.innerHTML = 'Menus & windows: auto<small>fit the screen</small>';
      autoBtn.addEventListener('click', function () {
        try { localStorage.removeItem(MENU_SIZE_KEY); localStorage.removeItem(WIN_SIZE_KEY); } catch (e) { }
        applyMenuSize(); show('layout');
      });
      grid.appendChild(autoBtn);
      var skinHead = document.createElement('div');
      skinHead.className = 'note';
      skinHead.textContent = 'Button style - the look of every on-screen and menu button. Pixel RPG art by ' +
        'Franuka (franuka.itch.io), Fantasy border by Kenney (kenney.nl), Travel book by Crusenho (crusenho.itch.io).';
      grid.appendChild(skinHead);
      var cur = skinSaved();
      SKINS.forEach(function (k) {
        var sb = document.createElement('button');
        sb.type = 'button';
        if (k[0] === cur) sb.className = 'on';
        sb.innerHTML = k[1] + '<small>' + (k[0] === cur ? 'in use' : k[2]) + '</small>';
        sb.addEventListener('click', function () {
          try { localStorage.setItem(SKIN_KEY, k[0]); } catch (e) { }
          applySkin(k[0]); show('layout');
        });
        grid.appendChild(sb);
      });
      var icBtn = document.createElement('button');
      icBtn.type = 'button';
      icBtn.className = iconsOn() ? 'on' : '';
      icBtn.innerHTML = 'Icons on buttons<small>' + (iconsOn() ? 'on - pictures for Jump, Attack, Block...' : 'off - words') + '</small>';
      icBtn.addEventListener('click', function () {
        setIconsOn(!iconsOn());
        applyIcons(); show('layout');
      });
      grid.appendChild(icBtn);
      titleMusicButtons();
    }

    // TITLE-MUSIC: the player's own music on the title screen. A list kept in this app alone (IndexedDB), read by
    // src/systems/ownTitleTheme.js. Nothing picked is the game's original theme.
    var TITLE_PICK = 'dff.android.titlePick', TITLE_OLD = 'dff.android.titleMusic';
    function titlePicked() { return getItem(TITLE_PICK) || (getItem(TITLE_OLD) ? 'theme' : 'original'); }
    function titleMusicStore(mode, act, done) {
      var open;
      try { open = indexedDB.open('dff-title-music', 1); } catch (e) { done(e); return; }
      open.onupgradeneeded = function () { open.result.createObjectStore('file'); };
      open.onerror = function () { done(open.error || new Error('storage')); };
      open.onsuccess = function () {
        var db = open.result, tx, out;
        try { tx = db.transaction('file', mode); out = act(tx.objectStore('file')); } catch (e) { db.close(); done(e); return; }
        tx.oncomplete = function () { db.close(); done(null, out); };
        tx.onabort = tx.onerror = function () { db.close(); done(tx.error || new Error('storage')); };
      };
    }
    function titleMusicButtons() {
      var head = document.createElement('div');
      head.className = 'note';
      head.textContent = 'Title music - tap the one to play. Add your own music files; they stay on this phone. ' +
        'A change plays the next time you open the game.';
      grid.appendChild(head);
      var box = document.createElement('div');
      box.style.display = 'contents';
      grid.appendChild(box);
      function button(text, small, on, act) {
        var b = document.createElement('button');
        b.type = 'button';
        if (on) b.className = 'on';
        b.textContent = text;
        var s = document.createElement('small'); s.textContent = small; b.appendChild(s);
        b.addEventListener('click', act);
        box.appendChild(b);
        return s;
      }
      function choose(id) { setItem(TITLE_PICK, id); draw(); }
      function draw() {
        titleMusicStore('readonly', function (st) {
          var list = [];
          st.openCursor().onsuccess = function (e) {
            var c = e.target.result;
            if (!c) return;
            list.push({ id: String(c.key), name: (c.value && c.value.name) || getItem(TITLE_OLD) || 'My music' });
            c.continue();
          };
          return list;
        }, function (err, list) {
          list = list || [];
          var cur = titlePicked();
          var known = cur === 'morrowind' || list.some(function (x) { return x.id === cur; });
          if (!known) cur = 'original';
          box.innerHTML = '';
          button('Original theme', cur === 'original' ? 'in use' : 'the game\'s own', cur === 'original', function () { choose('original'); });
          button('Morrowind title', cur === 'morrowind' ? 'in use' : 'needs attached Morrowind music', cur === 'morrowind', function () { choose('morrowind'); });
          list.forEach(function (x) {
            button(x.name, cur === x.id ? 'in use' : 'your music', cur === x.id, function () { choose(x.id); });
          });
          var input = document.createElement('input');
          input.type = 'file'; input.accept = 'audio/*'; input.multiple = true; input.style.display = 'none';
          var say = button('Add music', err ? 'storage is not available' : 'music files, 20 MB each at most', false, function () { input.value = ''; input.click(); });
          input.addEventListener('change', function () { addFiles([].slice.call(input.files || []), say); });
          box.appendChild(input);
          if (known && cur !== 'morrowind') {
            button('Remove music', 'the one in use', false, function () {
              if (!window.confirm('Remove this music from the game? The file on your phone is kept.')) return;
              titleMusicStore('readwrite', function (st) { st.delete(cur); }, function (bad) {
                if (bad) return;
                if (cur === 'theme') { try { localStorage.removeItem(TITLE_OLD); } catch (e) { } }
                choose('original');
              });
            });
          }
        });
      }
      function addFiles(files, say) {
        var added = 0, failed = [];
        function next() {
          var f = files.shift();
          if (!f) {
            if (added) draw();
            if (failed.length) window.alert('Not added: ' + failed.join(', '));
            if (!added) say.textContent = 'nothing was added';
            return;
          }
          say.textContent = 'adding ' + f.name;
          if (f.size > 20 * 1024 * 1024) { failed.push(f.name + ' (over 20 MB)'); next(); return; }
          f.arrayBuffer().then(function (bytes) {
            var Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
            return new Ctx(1, 1, 44100).decodeAudioData(bytes.slice(0)).then(function () { return bytes; });
          }).then(function (bytes) {
            var id = 't' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
            titleMusicStore('readwrite', function (st) { st.put({ name: f.name.replace(/\.[^.]+$/, ''), bytes: bytes }, id); }, function (bad) {
              if (bad) failed.push(f.name + ' (no room)'); else added++;
              next();
            });
          }, function () { failed.push(f.name + ' (cannot be played)'); next(); });
        }
        next();
      }
      draw();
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
            applyIcons();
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
        if (t.dataset.id === id) setTimeout(function () { tabs.scrollLeft = t.offsetLeft - (tabs.clientWidth - t.offsetWidth) / 2; }, 0);   // PANEL-TABS: the open one in sight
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
        if (tab[0] === 'pad') { padButtons(); return; }
        if (!tab[2]) { heatButtons(); return; }
        var shown = onScreenTargets();
        tab[2].forEach(function (item) { if (!shown[item[2]]) grid.appendChild(actionButton(item)); });
      });
    }
    // Update 125: Tool > Controller - switch the controller on or off, and bind each button.
    var padPick = null;
    function padButtons() {
      if (padPick) {
        var id = padPick;
        var head = document.createElement('div');
        head.className = 'note';
        head.textContent = 'Choose what ' + id + ' does (now: ' + (padTarget(id) ? actionName(padTarget(id)) : 'nothing') + ').';
        grid.appendChild(head);
        var opts = [['Nothing', '']].concat(allActions());
        opts.forEach(function (o) {
          var ob = document.createElement('button');
          ob.type = 'button';
          if (o[1] === padTarget(id)) ob.className = 'on';
          ob.innerHTML = o[0] + '<small>' + (o[1] === 'dodge' ? 'dodge' : o[1] ? nice(o[1].indexOf('key:') === 0 ? o[1].slice(4) : keyFor(o[1])) : '') + '</small>';
          ob.addEventListener('click', function () { setPadTarget(id, o[1]); padPick = null; paintPad(); show('pad'); });
          grid.appendChild(ob);
        });
        var back = document.createElement('button');
        back.type = 'button';
        back.innerHTML = 'Back<small>keep ' + id + ' as it is</small>';
        back.addEventListener('click', function () { padPick = null; show('pad'); });
        grid.insertBefore(back, head.nextSibling);
        return;
      }
      var tog = document.createElement('button');
      tog.type = 'button';
      tog.className = padOn() ? 'on' : '';
      tog.innerHTML = 'Controller<small>' + (padOn() ? 'on - tap to bring the old buttons back' : 'off - tap for the controller') + '</small>';
      tog.addEventListener('click', function () {
        setPadOn(!padOn());
        paintPad(); show('pad');
      });
      grid.appendChild(tog);
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Tap a button to choose the key it presses. Move or size them in Layout > Move buttons.';
      grid.appendChild(note);
      PAD_BTNS.forEach(function (d) {
        var pb = document.createElement('button');
        pb.type = 'button';
        var t = padTarget(d[0]);
        pb.innerHTML = d[0] + '<small>' + (t ? actionName(t) : 'nothing') + '</small>';
        pb.addEventListener('click', function () { padPick = d[0]; show('pad'); });
        grid.appendChild(pb);
      });
      var rtlt = document.createElement('button');
      rtlt.type = 'button';
      var curRtLt = padRtLtMode();
      if (curRtLt) rtlt.className = 'on';
      rtlt.innerHTML = 'RT + LT<small>' + padRtLtLabel(curRtLt) + '</small>';
      rtlt.addEventListener('click', function () {
        var idx = 0;
        for (var i = 0; i < PAD_RTLT_MODES.length; i++) if (PAD_RTLT_MODES[i][0] === curRtLt) { idx = i; break; }
        setPadRtLtMode(PAD_RTLT_MODES[(idx + 1) % PAD_RTLT_MODES.length][0]);
        show('pad');
      });
      grid.appendChild(rtlt);
      var rs = document.createElement('button');
      rs.type = 'button';
      rs.innerHTML = 'Reset keys<small>Skyrim-style defaults</small>';
      rs.addEventListener('click', function () {
        try { localStorage.removeItem(PADMAP_KEY); localStorage.removeItem(PAD_RTLT_KEY); } catch (e) { }
        paintPad(); show('pad');
      });
      grid.appendChild(rs);
    }
    // Update 120: a button already on the screen is left out of the Tool panel - the compass rose's doors, the
    // combat buttons, the game's own corner buttons, and every button the player added (Layout > Add button still
    // offers them all).
    var ON_SCREEN = {
      CharacterSheet: 1, Inventory: 1, AutoMap: 1, CastSpell: 1, Rest: 1, TravelView: 1,
      WeaponTechnique: 1, SwingWeapon: 1, BlockParry: 1,                // Tech / Attack / Block
      QuickDial: 1, 'key:Escape': 1, Jump: 1, ReadyWeapon: 1, ActivateCenterObject: 1   // the game's own buttons
    };
    function onScreenTargets() {
      var m = {};
      if (padOn()) {   // update 125: the rose's doors and whatever the controller presses
        ['CharacterSheet', 'Inventory', 'Rest'].forEach(function (t) { m[t] = 1; });
        PAD_BTNS.forEach(function (d) { var t = padTarget(d[0]); if (t) m[t] = 1; });
        return m;
      }
      for (var k in ON_SCREEN) m[k] = 1;
      try { (layout.custom || []).forEach(function (c) { if (c && c.target) m[c.target] = 1; }); } catch (e) { }
      return m;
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

    // DRAW-FIRST: Attack with the weapon put away did nothing at all and said nothing. That press now draws it, through the game's own key.
    function drawFirst(b, wanted) {
      b.addEventListener('pointerdown', function (e) {
        if (editing || !wanted()) return;
        var st = null, code = keyFor('ReadyWeapon');
        try { st = typeof globalThis.__dffBf33 === 'function' ? globalThis.__dffBf33() : null; } catch (err) { }
        if (!code || !st || !st.sheathed || st.spell) return;   // a readied spell keeps the press: it is what casts it
        e.preventDefault(); e.stopImmediatePropagation();
        b.classList.add('hit');
        setTimeout(function () { b.classList.remove('hit'); }, 150);
        down(code); up(code);
      }, true);
    }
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

    // SETTINGS-ACTS: the Action button is gone (Menu > Actions > Town, Transport; the helm bar at a wheel; Minions: Tools). What those tabs press.
    globalThis.__dffPress = function (target) {
      var code = target.indexOf('key:') === 0 ? target.slice(4) : keyFor(target);
      if (!code) return false;
      down(code);
      setTimeout(function () { up(code); }, 90);
      return true;
    };

    function syncThrowBar() {
      var tt = globalThis.__dffThrowTouch;
      var aiming = !!(tt && typeof tt.isAiming === 'function' && tt.isAiming());
      if ((!inGame || document.documentElement.classList.contains('dff-menu')) && aiming) {
        try { tt.setHeld(false); } catch (e) { }
        aiming = false;
      }
      if (document.documentElement.classList.contains('dff-throwing') !== aiming) document.documentElement.classList.toggle('dff-throwing', aiming);   // UI-LIGHT: written on a change
    }

    // Floating aim controls while holding Throw: switch pack item or cancel without lifting Throw thumb.
    var throwBar = document.createElement('div');
    throwBar.id = 'dff-throw-bar';
    [['\u2039 Prev', '', function () { try { globalThis.__dffThrowTouch && globalThis.__dffThrowTouch.cycle(-1); } catch (e) { } }],
     ['Next \u203a', '', function () { try { globalThis.__dffThrowTouch && globalThis.__dffThrowTouch.cycle(1); } catch (e) { } }],
     ['\u2715 Cancel', 'cancel', function () { try { globalThis.__dffThrowTouch && globalThis.__dffThrowTouch.cancel(); } catch (e) { } syncThrowBar(); }]
    ].forEach(function (d) {
      var tb = document.createElement('button');
      tb.type = 'button';
      if (d[1]) tb.className = d[1];
      tb.textContent = d[0];
      tb.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { }
        d[2]();
      });
      throwBar.appendChild(tb);
    });
    shield(throwBar);
    document.body.appendChild(throwBar);

    // Dedicated on-screen Mystic button: opens compact WWM Mystic Arts panel (Akaviri Art + Celestial Seize)
    // and supports holding any skill button (or holding the Mystic button itself) to aim in 3D and release to cast.
    var mysticBtn = document.createElement('button');
    mysticBtn.id = 'dff-mysticbtn';
    mysticBtn.className = 'dftouch-btn';
    mysticBtn.type = 'button';
    mysticBtn.setAttribute('aria-label', 'Mystic Arts: Akaviri Art and Celestial Seize');
    mysticBtn.innerHTML = '<span>Mystic</span>';
    mysticBtn.style.setProperty('--dff-pad-bg', 'url(' + ICON_ART.energy + '), url(' + PAD_ART.Abil + ')');
    makeMovable('mysticbtn', mysticBtn);

    var mysticPop = document.createElement('div');
    mysticPop.id = 'dff-mystic-pop';
    shield(mysticPop);
    document.body.appendChild(mysticPop);
    var mysticPopOpen = false, mysticAimingTouch = false;

    function closeMysticPop() {
      if (!mysticPopOpen) return;
      mysticPopOpen = false;
      mysticBtn.classList.remove('open');
      document.documentElement.classList.remove('dff-mystic-pop-open');
    }
    function setMysticTouchAim(on) {
      mysticAimingTouch = !!on;
      document.documentElement.classList.toggle('dff-mystic-aiming', mysticAimingTouch);
      var ma = globalThis.__dffMysticArts;
      if (ma && typeof ma.setCastHeld === 'function') {
        try { ma.setCastHeld(mysticAimingTouch); } catch (e) { }
      } else {
        var mk = keyFor('MysticArt') || 'F8';
        if (mysticAimingTouch) down(mk); else up(mk);
      }
    }
    function positionMysticPop() {
      var ar = mysticBtn.getBoundingClientRect();
      var dr = mysticPop.getBoundingClientRect();
      var W = window.innerWidth, H = window.innerHeight;
      var x = ar.left - 10 - dr.width;
      if (x < 8) x = ar.right + 10;
      if (x + dr.width > W - 8) x = Math.max(8, W - dr.width - 8);
      var y = Math.max(8, Math.min(H - dr.height - 8, ar.top + ar.height / 2 - dr.height / 2));
      mysticPop.style.left = Math.round(x) + 'px';
      mysticPop.style.top = Math.round(y) + 'px';
    }
    function makeMysticHoldBtn(label, sub, artId, acuId, wide) {
      var b = document.createElement('button');
      b.type = 'button';
      if (wide) b.className = 'wide';
      b.appendChild(document.createTextNode(String(label || '')));
      var subEl = document.createElement('small');
      subEl.textContent = String(sub || '');
      b.appendChild(subEl);
      var lookAt = null;
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        try { b.setPointerCapture(e.pointerId); } catch (err) { }
        b.classList.add('hit');
        try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { }
        var ma = globalThis.__dffMysticArts;
        if (ma && typeof ma.selectArt === 'function') {
          try { ma.selectArt(artId, acuId || null); } catch (err) { }
        }
        lookAt = { id: e.pointerId, x: e.clientX, y: e.clientY };
        setMysticTouchAim(true);
      });
      b.addEventListener('pointermove', function (e) {
        if (!lookAt || e.pointerId !== lookAt.id) return;
        var dx = e.clientX - lookAt.x, dy = e.clientY - lookAt.y;
        lookAt.x = e.clientX; lookAt.y = e.clientY;
        if (!dx && !dy) return;
        try { if (typeof globalThis.__dffTouchLook === 'function') globalThis.__dffTouchLook(dx, dy); } catch (err) { }
      });
      var rel = function () {
        lookAt = null;
        if (!b.classList.contains('hit')) return;
        b.classList.remove('hit');
        setMysticTouchAim(false);
        closeMysticPop();
      };
      b.addEventListener('pointerup', rel);
      b.addEventListener('pointercancel', rel);
      b.addEventListener('lostpointercapture', rel);
      return b;
    }
    function renderMysticPop() {
      mysticPop.innerHTML = '';
      var hd = document.createElement('div');
      hd.className = 'hd';
      var sp = document.createElement('span');
      sp.textContent = 'Mystic Arts';
      var cx = document.createElement('button');
      cx.type = 'button'; cx.className = 'x'; cx.textContent = '\u2715';
      cx.setAttribute('aria-label', 'Close');
      cx.addEventListener('pointerup', function (e) { e.stopPropagation(); closeMysticPop(); });
      hd.appendChild(sp); hd.appendChild(cx);
      mysticPop.appendChild(hd);

      var ma = globalThis.__dffMysticArts;
      var arts = null;
      try { if (ma && typeof ma.arts === 'function') arts = ma.arts(); } catch (e) { }
      var body = document.createElement('div');
      body.className = 'body';
      var grid = document.createElement('div');
      grid.className = 'g';
      (arts || []).forEach(function (it, idx) {
        var sub = it.cd > 0.05 ? (it.tag + ' \u00b7 ' + Math.ceil(it.cd) + 's') : it.tag;
        grid.appendChild(makeMysticHoldBtn(it.name, sub, it.artId, it.acuId, arts.length % 2 === 1 && idx === arts.length - 1));
      });
      var wb = document.createElement('button');
      wb.type = 'button'; wb.className = 'wide';
      wb.innerHTML = 'All Akaviri arts<small>open the menu</small>';
      wb.addEventListener('pointerup', function (e) {
        e.stopPropagation();
        closeMysticPop();
        if (ma && typeof ma.openWheel === 'function') {
          try { ma.openWheel(); } catch (err) { }
        } else {
          var wk = keyFor('MysticWheel') || 'ControlRight';
          down(wk); setTimeout(function () { up(wk); }, 280);
        }
      });
      grid.appendChild(wb);
      body.appendChild(grid);
      mysticPop.appendChild(body);

      var hint = document.createElement('div');
      hint.className = 'hint';
      hint.textContent = 'Hold a skill & drag to aim, release to cast.';
      mysticPop.appendChild(hint);
    }
    function openMysticPop() {
     
      closePop();
      mysticPopOpen = true;
      renderMysticPop();
      mysticBtn.classList.add('open');
      document.documentElement.classList.add('dff-mystic-pop-open');
      positionMysticPop();
    }
    // Dedicated on-screen Mystic button: direct touch-and-hold to aim in 3D (drag thumb to turn camera) and release to cast.
    // No popup drawer; switch acupoints / Celestial Seize via the Akaviri Art HUD widget or radial wheel.
    var mysticLookAt = null;
    mysticBtn.addEventListener('pointerdown', function (e) {
      if (editing) return;
      e.preventDefault();
      try { mysticBtn.setPointerCapture(e.pointerId); } catch (err) { }
     
      closePop();
      closeMysticPop();
      mysticBtn.classList.add('hit');
      mysticLookAt = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { }
      setMysticTouchAim(true);
    });
    mysticBtn.addEventListener('pointermove', function (e) {
      if (editing || !mysticAimingTouch || !mysticLookAt || e.pointerId !== mysticLookAt.id) return;
      var dx = e.clientX - mysticLookAt.x, dy = e.clientY - mysticLookAt.y;
      mysticLookAt.x = e.clientX; mysticLookAt.y = e.clientY;
      if (!dx && !dy) return;
      try { if (typeof globalThis.__dffTouchLook === 'function') globalThis.__dffTouchLook(dx, dy); } catch (err) { }
    });
    var releaseMysticBtn = function () {
      mysticLookAt = null;
      if (!mysticBtn.classList.contains('hit')) return;
      mysticBtn.classList.remove('hit');
      if (editing) return;
      if (mysticAimingTouch) setMysticTouchAim(false);
    };
    mysticBtn.addEventListener('pointerup', releaseMysticBtn);
    mysticBtn.addEventListener('pointercancel', releaseMysticBtn);
    mysticBtn.addEventListener('lostpointercapture', releaseMysticBtn);
    shield(mysticBtn);
    document.body.appendChild(mysticBtn);

    // Update 127/129: THE ABILITIES WHEEL - hold the controller's Abilities button and a small ring opens round the
    // finger, in the compass rose's language (brass gem, caps, gold on the chosen one): the weapon's A1-A4, U the
    // picked utility, and Swap weapon. Combinations use the RT + LT chord; the racial sits on its own button. Slide
    // toward one and let go to use it; let go without sliding and it stays open to tap; a tap outside closes it.
    var WHEEL_R = 92;
    var wheel = document.createElement('div');
    wheel.id = 'dff-wheel';
    shield(wheel);
    document.body.appendChild(wheel);
    var wheelItems = [], wheelSel = -1, wheelFrom = null;
    function abilityEntries() {
      var v = null, out = [];
      try { v = typeof window.__dffAbilities === 'function' ? window.__dffAbilities() : null; } catch (e) { v = null; }
      var state = function (learned, wait, need) { return !learned ? need : wait > 0 ? wait + 's' : 'ready'; };
      if (v && v.list && v.on !== false) {
        v.list.forEach(function (a) {
          // CLASS ARTS: the class's own three - one always at work says so, one that is on says that, Focus Aim is held for the finger
          out.push({ tag: 'A' + a.slot, name: a.name, act: 'Ability' + a.slot, note: a.wait > 0 || !v.cls ? state(a.learned, a.wait, 'needs ' + a.rank) : a.lack ? a.lack : a.passive ? 'always on' : a.mode ? a.mode : a.on ? 'on' : 'ready',
            dim: !a.learned || a.wait > 0 || !!a.lack, on: !!a.on, hold: /focus-aim$/.test(a.id || '') ? 2400 : 0 });
        });
      } else {
        ['A1', 'A2', 'A3', 'A4'].forEach(function (t, i) { out.push({ tag: t, name: '', act: 'Ability' + (i + 1), note: '', dim: false }); });
      }
      var u = null;
      try { u = typeof window.__dffUtilities === 'function' ? window.__dffUtilities() : null; } catch (e) { u = null; }
      var picked = u && u.filter ? u.filter(function (x) { return x.picked; })[0] : null;
      var trail = v && v.cls && u && u.filter ? u.filter(function (x) { return x.id === 'utility.trailblazer'; })[0] : null;   // beside a class's three: Trailblazer alone
      if (trail) out.push({ tag: 'U', name: trail.name, act: null, run: function () { try { window.__dffUseUtility('utility.trailblazer'); } catch (e) { } }, note: !trail.learned ? 'needs ' + trail.rank : trail.wait > 0 ? trail.wait + 's' : 'ready', dim: !trail.learned || trail.wait > 0 });
      else out.push({ tag: 'U', name: picked ? picked.name : 'Utility', act: 'Ability8', note: picked ? (picked.wait > 0 ? picked.wait + 's' : 'ready') : '', dim: !!(picked && picked.wait > 0) });
      out.push({ tag: 'Swap', name: 'Swap weapon', act: 'QuickSwap', note: '', dim: false });
      return out;
    }
    // update 130: the quick dial's doors on the same wheel - the three of the compass rose
    function dialEntries() {
      return [['Char', 'Character', 'CharacterSheet'], ['Items', 'Inventory', 'Inventory'], ['Map', 'Map', 'TravelMap'], ['Rest', 'Rest', 'Rest']].map(function (d) {
        return { tag: d[0], name: d[1], act: d[2], note: '', dim: false, small: true };
      });
    }
    function wheelTitle() { var v = null; try { v = window.__dffAbilities(); } catch (e) { } return v && v.cls ? v.cls.cls : 'Abilities'; }
    function openWheel(x, y, kind) {
      var list = kind === 'dial' ? dialEntries() : abilityEntries(), n = list.length, pad = 58;
      WHEEL_R = kind === 'dial' ? 112 : 92;
      var cx = Math.max(WHEEL_R + pad, Math.min(window.innerWidth - WHEEL_R - pad, x));
      var cy = Math.max(WHEEL_R + 30, Math.min(window.innerHeight - WHEEL_R - 30, y));
      var html = '<div class="box" style="left:' + cx + 'px;top:' + cy + 'px;width:' + (WHEEL_R * 2 + pad * 2) + 'px;height:' + (WHEEL_R * 2 + pad * 2) + 'px">' +
        '<div class="ring" style="width:' + WHEEL_R * 2 + 'px;height:' + WHEEL_R * 2 + 'px"></div><div class="gem"></div><div class="title">' + (kind === 'dial' ? 'Quick dial' : wheelTitle()) + '</div></div>';
      wheel.innerHTML = html;
      var box = wheel.firstChild;
      wheelItems = list.map(function (a, i) {
        var ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'item' + (a.dim ? ' dim' : '') + (a.on ? ' live' : '') + (a.small ? ' short' : '');
        el.innerHTML = a.small ? '<i></i><b>' + a.tag + '</b>' : '<i></i><b>' + a.tag + '</b><span>' + (a.name || '') + '</span><small>' + (a.note || '') + '</small>';
        el.style.left = 'calc(50% + ' + Math.round(Math.cos(ang) * WHEEL_R) + 'px)';
        el.style.top = 'calc(50% + ' + Math.round(Math.sin(ang) * WHEEL_R) + 'px)';
        el.addEventListener('pointerup', function (e) { e.stopPropagation(); useWheel(i); });
        box.appendChild(el);
        return { el: el, ang: ang, act: a.act, combo: a.combo || null, run: a.run || null, hold: a.hold || 0 };
      });
      wheelSel = -1;
      wheelFrom = { x: cx, y: cy };
      document.documentElement.classList.add('dff-wheel-open');
    }
    function pickWheel(x, y) {
      if (!wheelFrom) return;
      var dx = x - wheelFrom.x, dy = y - wheelFrom.y, sel = -1;
      if (Math.hypot(dx, dy) > 22) {
        var a = Math.atan2(dy, dx), best = 9;
        wheelItems.forEach(function (it, i) {
          var d = Math.abs(Math.atan2(Math.sin(a - it.ang), Math.cos(a - it.ang)));
          if (d < best) { best = d; sel = i; }
        });
      }
      if (sel === wheelSel) return;
      wheelSel = sel;
      wheelItems.forEach(function (it, i) { it.el.classList.toggle('on', i === sel); });
      try { if (navigator.vibrate && sel >= 0) navigator.vibrate(8); } catch (e) { }
    }
    function closeWheel() {
      wheelFrom = null;
      document.documentElement.classList.remove('dff-wheel-open');
    }
    function useWheel(i) {
      var it = wheelItems[i];
      closeWheel();
      if (!it) return;
      if (it.combo) { try { if (typeof window.__dffComboPick === 'function') window.__dffComboPick(it.combo); } catch (e) { } }
      if (it.run) { it.run(); return; }
      var code = keyFor(it.act);
      if (!code) return;
      down(code);
      setTimeout(function () { up(code); }, it.hold || 90);
    }
    wheel.addEventListener('pointerup', function (e) { if (e.target === wheel || (e.target.className || '').indexOf('box') >= 0) closeWheel(); });
    function wheelDown(e, kind) { openWheel(e.clientX, e.clientY, kind); }
    function wheelMove(e) { pickWheel(e.clientX, e.clientY); }
    function wheelUp() { if (wheelSel >= 0) useWheel(wheelSel); }

    // Update 131: THE QUICK DIAL BUTTON DRIVES THE GAME'S OWN ROSE (the old look - Skills, Items, Map, Magic and the
    // port's Rest, Travel, Transport, Free mouse, Tactical, Cursor). Hold the button: the rose opens (the QuickDial
    // key); slide - the finger's path, scaled up to the rose, lights the door it points at; let go to open it. Let go
    // without sliding and the rose stays open for taps, as before. A classic-skin game (no rose) gets the port's wheel.
    var roseFrom = null, roseHot = null, roseWheel = false;
    function roseDoors() {
      var root = document.querySelector('.px-dial');
      return root ? Array.prototype.slice.call(root.querySelectorAll('.px-arm, .px-extra')) : [];
    }
    function roseDown(e) {
      roseFrom = { x: e.clientX, y: e.clientY };
      roseHot = null; roseWheel = false;
      document.documentElement.classList.add('dff-dialhold');
      tapKey(keyFor('QuickDial') || 'Tab');
      setTimeout(function () {   // no rose (classic skin, or the game refused): the port's wheel instead
        if (roseFrom && !document.querySelector('.px-dial')) { roseWheel = true; openWheel(roseFrom.x, roseFrom.y, 'dial'); }
      }, 220);
    }
    function roseMove(e) {
      if (!roseFrom) return;
      if (roseWheel) { pickWheel(e.clientX, e.clientY); return; }
      var rose = document.querySelector('.px-dial .px-rose');
      if (!rose) return;
      var r = rose.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - roseFrom.x, dy = e.clientY - roseFrom.y, hot = null;
      if (Math.hypot(dx, dy) > 24) {
        var k = 3.2, tx = cx + dx * k, ty = cy + dy * k, best = Infinity;
        roseDoors().forEach(function (d) {
          var q = d.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2;
          var dist = Math.hypot(qx - tx, qy - ty);
          if (dist < best) { best = dist; hot = d; }
        });
      }
      if (hot === roseHot) return;
      roseDoors().forEach(function (d) { d.classList.toggle('on', d === hot); });
      roseHot = hot;
      try { if (navigator.vibrate && hot) navigator.vibrate(8); } catch (err) { }
    }
    function roseUp() {
      document.documentElement.classList.remove('dff-dialhold');
      if (roseWheel) { roseFrom = null; wheelUp(); return; }
      var hot = roseHot;
      roseFrom = null; roseHot = null;
      if (hot && hot.isConnected) hot.click();
    }

    // Update 131: THE HOTBAR PICKER on the d-pad's Left / Right. Double-tap either one and a box of slots 1-8 opens;
    // each tap of Left or Right then moves through them; hold Left or Right to use the lit slot (its Hotbar key). A
    // single tap still does the button's own action (a beat later, once it is clear no second tap is coming). The box
    // closes after 4 s untouched.
    var slotBox = document.createElement('div');
    slotBox.id = 'dff-slots';
    for (var sn = 1; sn <= 8; sn++) {
      var sc = document.createElement('div');
      sc.className = 'slot';
      sc.textContent = String(sn);
      slotBox.appendChild(sc);
    }
    document.body.appendChild(slotBox);
    var slotSel = 0, slotOpen = false, slotIdle = 0;
    function paintSlots() {
      Array.prototype.forEach.call(slotBox.children, function (c, i) { c.classList.toggle('on', i === slotSel); });
      clearTimeout(slotIdle);
      slotIdle = setTimeout(closeSlots, 4000);
    }
    function openSlots() { slotOpen = true; document.documentElement.classList.add('dff-slots-open'); paintSlots(); }
    function closeSlots() { slotOpen = false; clearTimeout(slotIdle); document.documentElement.classList.remove('dff-slots-open'); }
    function useSlot() {
      var n = slotSel + 1;
      closeSlots();
      tapKey(keyFor('Hotbar' + n) || 'Digit' + n);
    }

    // Update 132: DEDICATED BOXES on the d-pad's Left / Right - a small panel in the compass rose's look. Left: the
    // hands' actions (Activate, Loot all, Open loot, Hold free mouse, the torch's three) and Status. Right: the horse
    // and the boat, and the minions. Press a button to use it (held while held, so Hold free mouse works); the
    // actions box closes after a use, the horse/boat/minions one stays for the next order; ✕ or a tap outside closes.
    var pop = document.createElement('div');
    pop.id = 'dff-pop';
    shield(pop);
    document.body.appendChild(pop);
    var popKind = null;
    function tabItems(id) {
      for (var i = 0; i < TABS.length; i++) if (TABS[i][0] === id && TABS[i][2]) return TABS[i][2];
      return [];
    }
    function popSections(kind) {
      if (kind === 'sys') {   // update 133: the Console button's box - the tools the Tool button used to open
        return [['Tools', [['Perks', 'trees', 'key:Perks'], ['Alchemy', 'brew', 'key:Alchemy'], ['Town hall', '', 'key:TownHall'], ['Console', 'the game\'s', 'key:Backquote'], ['Commands', 'Cmd', 'tab:cmd'], ['Co-op', '', 'tab:coop'],
          ['Layout', '', 'tab:layout'], ['Heat', 'settings', 'tab:heat'], ['Controller', 'keys', 'tab:pad'], ['Saves', '', 'tab:saves'],
          ['All tools', 'every tab', 'tab:menu']]]];
      }
      if (kind === 'act') {
        var want = ['ActivateCenterObject', 'QuickLootAll', 'QuickLootOpen', 'HoldFreeMouse', 'ThrowItem', 'TorchToggleLight', 'TorchDrop', 'TorchThrow'];
        var acts = tabItems('act').filter(function (it) { return want.indexOf(it[2]) >= 0; });
        acts.push(['Status', '', 'Status']);
        return [['Actions', acts]];
      }
      return [['Horse & boat', tabItems('ride')], ['Minions', tabItems('undead')]];
    }
    function openPop(kind, anchor) {
      popKind = kind;
      pop.innerHTML = '';
      pop.className = 'k-' + kind;
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'x'; x.textContent = '\u2715';
      x.addEventListener('pointerup', function (e) { e.stopPropagation(); closePop(); });
      pop.appendChild(x);
      popSections(kind).forEach(function (sec) {
        var h = document.createElement('div');
        h.className = 'h';
        h.textContent = sec[0];
        pop.appendChild(h);
        var g = document.createElement('div');
        g.className = 'g';
        sec[1].forEach(function (it) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = it[0];
          var code = null;
          b.addEventListener('pointerdown', function (e) {
            e.stopPropagation();
            if (it[2].indexOf('tab:') === 0) { b.classList.add('hit'); return; }
            try { b.setPointerCapture(e.pointerId); } catch (err) { }
            code = it[2].indexOf('key:') === 0 ? it[2].slice(4) : keyFor(it[2]);
            if (!code) return;
            b.classList.add('hit');
            down(code);
          });
          var rel = function () {
            if (!b.classList.contains('hit')) return;
            b.classList.remove('hit');
            if (it[2].indexOf('tab:') === 0) { closePop(); openTab(it[2].slice(4)); return; }
            up(code);
            if (popKind === 'act' || popKind === 'sys') closePop();
          };
          b.addEventListener('pointerup', rel);
          b.addEventListener('pointercancel', rel);
          b.addEventListener('lostpointercapture', rel);
          g.appendChild(b);
        });
        pop.appendChild(g);
      });
      document.documentElement.classList.add('dff-pop-open');
      // update 134: beside the button that opened it, kept on screen
      pop.style.left = pop.style.top = '';
      if (anchor && anchor.getBoundingClientRect) {
        var ar = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
        var x = ar.right + 10;
        if (x + pr.width > W - 8) x = Math.max(8, ar.left - 10 - pr.width);
        var y = Math.max(8, Math.min(H - pr.height - 8, ar.top + ar.height / 2 - pr.height / 2));
        pop.style.left = x + 'px';
        pop.style.top = y + 'px';
      }
    }
    function closePop() { popKind = null; document.documentElement.classList.remove('dff-pop-open'); }
    document.addEventListener('pointerdown', function (e) {
      if (popKind && !pop.contains(e.target) && !(e.target.closest && e.target.closest('#dff-pad'))) closePop();
    }, true);

    // Update 127: a game button the controller hides, pressed as the finger would (its touch handlers).
    function gameButton(key) {
      var el = document.querySelector('#touch-ui .dftouch-btn[data-dff-key="' + key + '"]');
      if (!el) return false;
      try {
        var t = new Touch({ identifier: Date.now(), target: el, clientX: 0, clientY: 0 });
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] }));
      } catch (e) { return false; }
      return true;
    }
    // Update 131: Left / Right - a double tap opens the slot box; with it open a tap moves, a hold (0.45 s) uses.
    // True: this press is the picker's (the button's own action waits or is skipped).
    var lrLast = { id: null, at: 0 }, lrPending = 0;
    function toolArrow(id) { var m = padMap(); return !m[id]; }
    function toolsReady() { var k = globalThis.__dffTools; try { return !!(k && k.ready()); } catch (e) { return false; } }
    function padLR(id, b, e, t) {
      var now = Date.now(), step = id === 'Right' ? 1 : -1;
      if (slotOpen) {
        var fired = false;
        var hold = setTimeout(function () { fired = true; useSlot(); }, 450);
        b._lrUp = function () { clearTimeout(hold); if (!fired) { slotSel = (slotSel + step + 8) % 8; paintSlots(); } };
        return true;
      }
      if (!t && toolArrow(id) && toolsReady()) {
        if (lrLast.id && now - lrLast.at < 400) {   // double-touch Left or Right: use the selected tool/ability
          clearTimeout(lrPending);
          lrLast = { id: null, at: 0 };
          try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { }
          globalThis.__dffTools.use();
          return true;
        }
        lrLast = { id: id, at: now };
        clearTimeout(lrPending);
        lrPending = setTimeout(function () { lrLast = { id: null, at: 0 }; }, 400);
        return true;
      }
      if (lrLast.id && now - lrLast.at < 300) {   // the second tap: the box, not the action
        clearTimeout(lrPending);
        lrLast = { id: null, at: 0 };
        closePop();
        slotSel = id === 'Right' ? 0 : 7;
        openSlots();
        return true;
      }
      lrLast = { id: id, at: now };
      if (!t) return true;
      if (t.indexOf('pop:') === 0) {   // update 132: a dedicated box opens at once (a second press closes it)
        if (popKind === t.slice(4)) closePop(); else openPop(t.slice(4), b);
        return true;
      }
      // the first tap: the button's own action once no second tap has come
      clearTimeout(lrPending);
      lrPending = setTimeout(function () {
        lrLast = { id: null, at: 0 };
        if (t === 'dodge') { doDodge(); return; }
        if (t.indexOf('game:') === 0) { gameButton(t === 'game:mode' ? 'g_mode' : 'g_\u263a'); return; }
        if (t === 'wheel:abil' || t === 'wheel:dial' || t === 'rose:dial') return;
        if (t.indexOf('tab:') === 0) { openTab(t.slice(4)); return; }
        tapKey(t.indexOf('key:') === 0 ? t.slice(4) : keyFor(t));
      }, 300);
      return true;
    }
    // Update 125: THE ON-SCREEN CONTROLLER (the user: "Remove all button then add ingame controller button on screen
    // and the bind the key"). With "Controller" on (Tool > Controller), every button - the port's and the game's
    // corner ones - steps aside for a game pad drawn in Franuka's controller art: A B X Y, LB RB LT RT, a d-pad,
    // Start and Select. Each presses the action bound to it (Tool > Controller, tap a button to change it), held
    // while held; the game's stick, the Tool button, the menus' arrow row and the tactical bar stay. Each pad button
    // is moved, sized and faded in Layout like any other (keys p_A ...).
    var pad = document.createElement('div');
    pad.id = 'dff-pad';
    var padEls = {};
    // RT + LT chord: pressing both on-screen triggers together fires the active Combination skill (Ability5 / Ability6).
    // A short grace window lets two thumbs land together without firing LT/RT's single actions; quick taps fire on release.
    var TRIG_CHORD_MS = 120;
    var trigChord = {
      RT: { down: false, timer: 0, fired: false, cancel: null },
      LT: { down: false, timer: 0, fired: false, cancel: null },
      active: false,
      code: null,
      consumed: { RT: false, LT: false }
    };
    function pickRtLtComboAction() {
      var mode = padRtLtMode();
      if (!mode) return null;
      if (mode === 'Ability5' || mode === 'Ability6') return mode;
      var v = null;
      try { v = typeof window.__dffAbilities === 'function' ? window.__dffAbilities() : null; } catch (e) { v = null; }
      var combos = v && v.on !== false && Array.isArray(v.combos) ? v.combos : [];
      var activeOf = function (slot) {
        var list = combos.filter(function (c) { return c && c.slot === slot; });
        return list.filter(function (c) { return c.active; })[0] || list[0] || null;
      };
      var c5 = activeOf(5), c6 = activeOf(6);
      var markCombo = v && v.mark ? v.mark.combo : null;
      var readyNow = function (c) {
        if (!c || !c.learned || c.wait > 0) return false;
        if (c.link === 'follow' && (!markCombo || markCombo !== c.combo)) return false;
        return true;
      };
      if (markCombo) {
        if (c6 && c6.learned && c6.link === 'follow' && c6.combo === markCombo && !(c6.wait > 0)) return 'Ability6';
        if (c5 && c5.learned && c5.link === 'follow' && c5.combo === markCombo && !(c5.wait > 0)) return 'Ability5';
      }
      if (readyNow(c6)) return 'Ability6';
      if (readyNow(c5)) return 'Ability5';
      var learned = [c6, c5].filter(function (c) { return c && c.learned; });
      if (learned.length) {
        learned.sort(function (a, b) { return (a.wait || 0) - (b.wait || 0); });
        return 'Ability' + learned[0].slot;
      }
      return 'Ability5';
    }
    function setChordGlow(on) {
      ['RT', 'LT'].forEach(function (tid) {
        if (padEls[tid] && padEls[tid].b) padEls[tid].b.classList.toggle('dff-combo-chord', !!on);
      });
    }
    function endTrigChord() {
      if (trigChord.code) { up(trigChord.code); trigChord.code = null; }
      trigChord.active = false;
      setChordGlow(false);
    }
    function startTrigChord() {
      ['RT', 'LT'].forEach(function (tid) {
        var st = trigChord[tid];
        if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
        if (st.fired && typeof st.cancel === 'function') st.cancel();
        st.fired = false;
        trigChord.consumed[tid] = true;
      });
      var act = pickRtLtComboAction();
      var comboCode = act ? keyFor(act) : null;
      trigChord.active = true;
      setChordGlow(true);
      try { if (navigator.vibrate) navigator.vibrate([12, 24, 16]); } catch (err) { }
      if (comboCode) {
        trigChord.code = comboCode;
        down(comboCode);
      }
    }
    function resetTrigChord() {
      ['RT', 'LT'].forEach(function (tid) {
        var st = trigChord[tid];
        if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
        if (st.fired && typeof st.cancel === 'function') st.cancel();
        st.down = false;
        st.fired = false;
        trigChord.consumed[tid] = false;
      });
      endTrigChord();
    }
    window.addEventListener('blur', resetTrigChord);
    // While holding RT + LT, keep camera movement locked (block right-half canvas look drags and gyro look).
    window.addEventListener('touchmove', function (e) {
      if (!trigChord.active || !e.target || e.target.id !== 'c') return;
      var r = e.target.getBoundingClientRect();
      var mid = r.left + r.width * 0.5;
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].clientX >= mid) { e.stopImmediatePropagation(); return; }
      }
    }, true);
    window.addEventListener('devicemotion', function (e) {
      if (trigChord.active) e.stopImmediatePropagation();
    }, true);

    // COMMAND MODE: the arrows and A X B Y are the horse's or the soldiers' commands while its bar is up (ui/commandBar.js)
    function cmdActs() { var c = globalThis.__dffCmd; return (c && c.acts) || {}; }
    globalThis.__dffPadOn = function () { return padOn(); };
    function capPad(id) {
      var e = padEls[id], a = cmdActs()[id], t = padTarget(id);
      e.cap.textContent = a ? a.label : capWord(t);
      e.b.classList.toggle('dff-cmdkey', !!a);
      e.b.classList.toggle('dff-cmdon', !!(a && a.on));
      e.b.setAttribute('aria-label', id + (a ? ': ' + a.label : t ? ': ' + actionName(t) : ''));
    }
    window.addEventListener('dff-cmd-pad', function () { for (var k in padEls) capPad(k); });
    PAD_BTNS.forEach(function (d) {
      var id = d[0], key = 'p_' + id;
      var isTrig = (id === 'RT' || id === 'LT');
      var otherTrig = id === 'RT' ? 'LT' : 'RT';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dftouch-btn';   // PHONE-FIT: a touch button by the game's own word, so its buffs, event board and portraits keep clear of it
      b.style.width = d[1] + 'px';
      b.style.height = d[2] + 'px';
      b.style.backgroundImage = 'url(' + (PAD_ART[id] || PAD_ART.Abil) + ')';
      if (id === 'Console' || id === 'Abil' || id === 'Dial') {   // update 127: the blank cap wears the port's icon
        b.style.backgroundImage = 'url(' + ICON_ART[id === 'Console' ? 'console' : id === 'Dial' ? 'compass' : 'star'] + '), url(' + PAD_ART[id === 'Dial' ? 'Abil' : id] + ')';
        b.style.backgroundSize = '56% auto, 100% 100%';
        b.style.backgroundPosition = 'center 42%, center';
      }
      var cap = document.createElement('span');
      b.appendChild(cap);
      makeMovable(key, b);
      drawFirst(b, function () { return padTarget(id) === 'SwingWeapon' && !(isTrig && padRtLtMode()); });
      // Prevent WebView multi-touch gestures / compat mouse events from cancelling pad buttons while moving the stick.
      ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (ev) {
        b.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });
      });
      var code = null, lookAt = null, held = null, activePid = null;
      function startSingle(e, t, isTap) {
        held = t;
        if (slotOpen && (id === 'Left' || id === 'Right') && padLR(id, b, e, t)) { held = null; return; }
        if (!t) {
          if ((id === 'Left' || id === 'Right') && padLR(id, b, e, t)) return;
          return;
        }
        if (t === 'dodge') { doDodge(); return; }
        if (t.indexOf('tab:') === 0) { if (isTap) openTab(t.slice(4)); return; }
        if (t.indexOf('pop:') === 0) { if (popKind === t.slice(4)) closePop(); else openPop(t.slice(4), b); return; }
        if (t === 'rose:dial') {
          if (!isTap) { try { b.setPointerCapture(e.pointerId); } catch (err) { } b.classList.add('dff-holding'); }
          roseDown(e);
          if (isTap) roseUp();
          return;
        }
        if (t === 'ThrowItem') {
          if (!isTap) {
            try { b.setPointerCapture(e.pointerId); } catch (err) { }
            try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { }
            lookAt = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }
          if (globalThis.__dffThrowTouch && typeof globalThis.__dffThrowTouch.setHeld === 'function') {
            globalThis.__dffThrowTouch.setHeld(true);
            code = null;
            if (isTap) globalThis.__dffThrowTouch.setHeld(false);
          } else {
            code = keyFor('ThrowItem') || 'KeyX';
            down(code);
            if (isTap) { up(code); code = null; }
          }
          setTimeout(syncThrowBar, 30);
          return;
        }
        if ((id === 'Left' || id === 'Right') && padLR(id, b, e, t)) return;
        if (t === 'wheel:abil' || t === 'wheel:dial') {
          if (!isTap) { try { b.setPointerCapture(e.pointerId); } catch (err) { } }
          wheelDown(e, t === 'wheel:dial' ? 'dial' : 'abil');
          return;
        }
        if (t.indexOf('game:') === 0) { gameButton(t === 'game:mode' ? 'g_mode' : 'g_\u263a'); return; }
        if (!isTap) { try { b.setPointerCapture(e.pointerId); } catch (err) { } }
        code = t.indexOf('key:') === 0 ? t.slice(4) : keyFor(t);
        if (!code) return;
        down(code);
        if (isTap) { up(code); code = null; }
      }
      function stopSingle(fromCancel) {
        lookAt = null;
        if (held && held.indexOf('tab:') === 0 && !editing && !fromCancel) openTab(held.slice(4));
        if ((held === 'wheel:abil' || held === 'wheel:dial') && !editing) { if (fromCancel) closeWheel(); else wheelUp(); }
        if (held === 'rose:dial' && !editing) { b.classList.remove('dff-holding'); roseUp(); }
        if (b._lrUp) { var f = b._lrUp; b._lrUp = null; f(); }
        if (held === 'ThrowItem') {
          try { if (globalThis.__dffThrowTouch) globalThis.__dffThrowTouch.setHeld(false); } catch (err) { }
          setTimeout(syncThrowBar, 30);
        }
        if (code) { up(code); code = null; }
        held = null;
      }
      if (isTrig) {
        trigChord[id].cancel = function () { stopSingle(true); };
      }
      b.addEventListener('pointerdown', function (e) {
        if (editing) return;
        e.preventDefault();
        if (b.classList.contains('hit') && activePid !== null && activePid !== e.pointerId) return;
        activePid = e.pointerId;
        var t = padTarget(id);
        b.classList.add('hit');
        if (cmdActs()[id]) { try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { } globalThis.__dffCmd.press(id); return; }
        if (isTrig && padRtLtMode()) {
          try { b.setPointerCapture(e.pointerId); } catch (err) { }
          var st = trigChord[id];
          if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
          st.down = true;
          st.fired = false;
          trigChord.consumed[id] = false;
          lookAt = { id: e.pointerId, x: e.clientX, y: e.clientY };
          if (trigChord[otherTrig].down) {
            startTrigChord();
            return;
          }
          var snap = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY };
          st.timer = setTimeout(function () {
            st.timer = 0;
            if (!st.down || trigChord.consumed[id] || editing) return;
            st.fired = true;
            startSingle(snap, t, false);
          }, TRIG_CHORD_MS);
          return;
        }
        // THE TOOL ROW: Left or Right held brings up the tools (ui/toolStrip.js), a slide chooses, letting go uses; a quick press stays its own.
        // An arrow the player gave work of their own keeps it.
        if ((id === 'Left' || id === 'Right') && !slotOpen && toolArrow(id) && toolsReady()) {
          var tool = b._tool = { x: e.clientX, slid: false, up: false, t: t, ev: { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }, timer: 0 };
          try { b.setPointerCapture(e.pointerId); } catch (err) { }
          tool.timer = setTimeout(function () {
            tool.timer = 0;
            if (b._tool !== tool || editing) return;
            clearTimeout(lrPending);
            lrLast = { id: null, at: 0 };
            tool.up = !!globalThis.__dffTools.open();
            if (tool.up) { try { if (navigator.vibrate) navigator.vibrate(14); } catch (err) { } }
          }, 260);
          return;
        }
        startSingle(e, t, false);
      });
      b.addEventListener('pointermove', function (e) {
        if (b._tool && e.pointerId === activePid) {
          if (!b._tool.up) return;
          while (Math.abs(e.clientX - b._tool.x) >= 30) { var by = e.clientX > b._tool.x ? 1 : -1; b._tool.x += by * 30; b._tool.slid = true; globalThis.__dffTools.step(by); try { if (navigator.vibrate) navigator.vibrate(6); } catch (err) { } }
          return;
        }
        if (!editing && (held === 'wheel:abil' || held === 'wheel:dial')) { wheelMove(e); return; }
        if (!editing && held === 'rose:dial') { roseMove(e); return; }
        if (editing || !lookAt || e.pointerId !== lookAt.id) return;
        var dx = e.clientX - lookAt.x, dy = e.clientY - lookAt.y;
        lookAt.x = e.clientX; lookAt.y = e.clientY;
        if (trigChord.active || (isTrig && held !== 'ThrowItem')) return;
        if (!dx && !dy) return;
        try { if (typeof globalThis.__dffTouchLook === 'function') globalThis.__dffTouchLook(dx, dy); } catch (err) { }
      });
      var release = function (e) {
        if (e && activePid !== null && e.pointerId != null && e.pointerId !== activePid) return;
        if (e && e.type === 'lostpointercapture' && activePid === null) return;
        activePid = null;
        var wasHit = b.classList.contains('hit');
        var fromCancel = !e || e.type !== 'pointerup';
        if (b._tool) {
          var tl = b._tool; b._tool = null;
          b.classList.remove('hit');
          if (tl.timer) {   // a quick press
            clearTimeout(tl.timer);
            if (!fromCancel) { startSingle(tl.ev, tl.t, true); stopSingle(false); }
          } else if (tl.up) globalThis.__dffTools.close(!fromCancel);
          return;
        }
        if (isTrig) {
          var st = trigChord[id];
          var wasDown = st.down;
          st.down = false;
          var hadTimer = !!st.timer;
          if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
          if (wasHit) b.classList.remove('hit');
          if (trigChord.active) endTrigChord();
          if (trigChord.consumed[id]) {
            trigChord.consumed[id] = false;
            st.fired = false;
            lookAt = null;
            held = null;
            if (code) { up(code); code = null; }
            return;
          }
          if (wasDown && hadTimer && !st.fired && !editing) {
            lookAt = null;
            var curTarget = padTarget(id);
            if (!fromCancel || (e && e.type === 'lostpointercapture' && curTarget === 'dodge')) {
              var snap = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY };
              startSingle(snap, curTarget, true);
            }
            held = null;
            return;
          }
          st.fired = false;
          if (!wasHit) return;
          stopSingle(fromCancel);
          return;
        }
        if (!wasHit) return;
        b.classList.remove('hit');
        stopSingle(fromCancel);
      };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      padEls[id] = { b: b, cap: cap };
      pad.appendChild(b);
    });
    var padForCoop = !!globalThis.__dffPrivateServer;
    function paintPad() {
      PAD_BTNS.forEach(function (d) {
        capPad(d[0]);
      });
      document.documentElement.classList.toggle('dff-pad', padOn());
      applyLayout();   // PHONE-FIT: the shared buttons have a place of their own beside the controller
      if (typeof refreshFight === 'function') refreshFight();
    }
    shield(pad);
    document.body.appendChild(pad);
    paintPad();

    // Update 121: TACTICAL PAUSE ON TOUCH. While the game's tactical pause is up (its banner, .hud-tacpause.on): a
    // Resume button (the TacticalPause key), an Inspect button (InspectTarget - the targeted or centred foe's
    // bestiary page) and the hint that a tap on an enemy targets it (the game's own pointer pick). The combat and
    // added buttons step aside and the banner moves to the top, out from under the game's corner buttons.
    var tac = document.createElement('div');
    tac.id = 'dff-tac';
    tacBtns = [];
    [['Resume', 'TacticalPause', 'main'], ['Inspect', 'InspectTarget', '']].forEach(function (d) {
      var tb = document.createElement('button');
      tb.type = 'button';
      tb.className = d[2];
      tb.textContent = d[0];
      tb.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });
      tb.addEventListener('pointerup', function (e) {
        e.preventDefault(); e.stopPropagation();
        tapKey(keyFor(d[1]));
      });
      tacBtns.push(tb);
      tac.appendChild(tb);
    });
    var tacHint = document.createElement('span');
    tacHint.textContent = 'Tap an enemy to target it';
    tac.appendChild(tacHint);
    shield(tac);
    document.body.appendChild(tac);
    var tacBanners = document.getElementsByClassName('hud-tacpause');
    function refreshTactical() {
      var b = tacBanners[0];
      var on = !!(b && b.classList.contains('on'));
      if (document.documentElement.classList.contains('dff-tactical') !== on) document.documentElement.classList.toggle('dff-tactical', on);
    }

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
      if (c.target === 'SwingWeapon' && !c.toggle) drawFirst(b, function () { return true; });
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
    editbar.innerHTML = '<span>Drag any button to move it (the game\'s too). Tap one to size or fade it.</span>';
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
    // update 122: each button's own size, and a Reset (back to its first place and size)
    var selSz = document.createElement('input');
    selSz.type = 'range';
    selSz.min = '0.5'; selSz.max = '2'; selSz.step = '0.05';
    var selReset = document.createElement('button');
    selReset.type = 'button';
    selReset.textContent = 'Reset';
    var opLab = document.createElement('small'); opLab.textContent = 'Fade';
    var szLab = document.createElement('small'); szLab.textContent = 'Size';
    sel.appendChild(selName); sel.appendChild(opLab); sel.appendChild(selOp); sel.appendChild(szLab); sel.appendChild(selSz);
    sel.appendChild(selReset); sel.appendChild(selDel);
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
    var NAMES = { fn: 'Tool', tech: 'Tech', atk: 'Attack', block: 'Block', n_chat: 'Chat', n_social: 'Social', n_here: 'Play here', mysticbtn: 'Mystic', mystichud: 'Akaviri Art', focushud: 'Greet HUD' };
    function select(key) {
      if (selected && movable[selected]) movable[selected].classList.remove('dff-sel');
      selected = key && movable[key] ? key : null;
      sel.classList.toggle('on', !!selected);
      if (!selected) return;
      movable[selected].classList.add('dff-sel');
      var c = customOf(selected);
      selName.textContent = c ? c.label : NAMES[selected] || (/^g_/.test(selected) ? (movable[selected].textContent || '').trim() || selected.slice(2) : selected);
      selOp.value = String(layout.op[selected] != null ? layout.op[selected] : layout.opacity);
      selSz.value = String(layout.sz[selected] || 1);
      selDel.style.display = c ? '' : 'none';
    }
    onSelect = function (key, tapped) { if (tapped) select(key); };
    selOp.addEventListener('input', function () {
      if (!selected) return;
      layout.op[selected] = parseFloat(selOp.value);
      place(selected);
    });
    selOp.addEventListener('change', saveLayout);
    selSz.addEventListener('input', function () {
      if (!selected) return;
      layout.sz[selected] = parseFloat(selSz.value);
      place(selected);
    });
    selSz.addEventListener('change', saveLayout);
    selReset.addEventListener('click', function () {
      if (!selected) return;
      var key = selected, el = movable[key];
      delete layout.sz[key]; delete layout.op[key];
      if (/^g_/.test(key)) {
        delete layout.pos[key];
        ['left', 'top', 'right', 'bottom', 'translate', 'scale'].forEach(function (pr) { el.style.removeProperty(pr); });
        var o = el._dffOrig;   // the game's own place, kept when it was first moved
        if (o) { el.style.left = o.left; el.style.top = o.top; el.style.right = o.right; el.style.bottom = o.bottom; el._dffOrig = null; }
      } else if (!customOf(key) && LAYOUT_DEFAULT.pos[key]) {
        layout.pos[key] = LAYOUT_DEFAULT.pos[key].slice();
        delete layout.own[key];
      }
      saveLayout(); place(key); select(key);
    });
    selDel.addEventListener('click', function () {
      if (!selected || !customOf(selected)) return;
      var key = selected;
      select(null);
      removeCustom(key);
    });

    function bindMysticHud(force) {
      if (!force && movable.mystichud && movable.mystichud.isConnected) return;
      var mh = document.getElementById('dff-mystic-hud');
      if (!mh) return;
      if (movable.mystichud !== mh) {
        makeMovable('mystichud', mh);
        shield(mh);
        mh.style.touchAction = 'none';
        place('mystichud');
      }
    }

    function bindFocusHud(force) {
      if (!force && movable.focushud && movable.focushud.isConnected) return;
      var fh = document.getElementById('dff-focus-hud');
      if (!fh) return;
      if (movable.focushud !== fh) {
        makeMovable('focushud', fh);
        shield(fh);
        fh.style.touchAction = 'none';
        if (layout.pos.focushud) place('focushud');
      }
    }

    function setEditing(on) {
      editing = on;
      document.documentElement.classList.toggle('dff-editing', on);
      if (on) { resetTrigChord(); bindMysticHud(true); bindFocusHud(true); toggle(false); closeMysticPop(); }
      else { select(null); saveLayout(); probePt = null; }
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
        hudTimer = setInterval(function () { if (!document.hidden) hud.textContent = statusText(); }, 1000);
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
    // NET-BTN: the chat box's buttons join the layout editor as the game's own do. Built anew with each scene.
    var cachedChat = null, cachedTravel = null, stackDirty = true;
    window.addEventListener('resize', function () { stackDirty = true; }, { passive: true });
    function getChatEl(dirty) {
      if (cachedChat && cachedChat.isConnected) return cachedChat;
      if (!dirty && cachedChat === null) return null;
      cachedChat = document.querySelector('.dfchat');
      return cachedChat;
    }
    function tuneNetButtons(dirty) {
      var chat = getChatEl(dirty);
      if (!chat) return;
      var open = chat.querySelector('.dfchat-open'), show = chat.querySelector('.dfchat-show');
      [['n_chat', open && show ? [open, show] : [open || show]], ['n_social', [chat.querySelector('.dfchat-social-out')]], ['n_here', [chat.querySelector('.dfchat-here')]]].forEach(function (n) {
        var key = n[0], twins = n[1];
        if (!twins[0]) return;
        if (twins[0]._dffTwins == null) {
          twins.forEach(function (b) { b._dffTwins = twins; makeMovable(key, b); });
          movable[key] = twins[0];
          place(key);
          twins.forEach(function (b) {
            b.dataset.dffName = key === 'n_chat' ? 'Chat' : 'Social';
            if (key !== 'n_here') b.style.setProperty('--dff-pad-bg', 'url(' + ICON_ART[iconOf(key, b)] + '), url(' + PAD_ART.Abil + ')');
            setIcon(b, iconOf(key, b));
          });
        }
        var live = twins[1] && chat.dataset.hidden === '1' ? twins[1] : twins[0];
        if (movable[key] !== live) movable[key] = live;
        if (key !== 'n_here') {
          var badge = live.querySelector('.dfchat-badge');
          var unread = !!(badge && badge.textContent);
          if (live.classList.contains('dff-unread') !== unread) live.classList.toggle('dff-unread', unread);   // UI-LIGHT
        }
      });
    }
    document.addEventListener('click', function (e) {   // while the layout is edited, a tap picks the button and does not press it
      if (editing && e.target && e.target.closest && e.target.closest(NET_BTN.join(','))) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    function tuneGameTouch(root) {
      // Update 122: every game button gets a lasting key from its first face (before the relabels below) and joins
      // the layout editor - moved, sized and faded like the port's own; a button the game builds anew rejoins.
      if (!root.dataset.dffEditGuard) {
        root.dataset.dffEditGuard = '1';
        var guard = function (e) {
          if (editing && e.target && e.target.closest && e.target.closest('.dftouch-btn')) e.stopPropagation();   // a drag is no press
        };
        ['touchstart', 'touchend', 'touchcancel'].forEach(function (t) { root.addEventListener(t, guard, true); });
      }
      var all = root.querySelectorAll('.dftouch-btn');
      for (var gi = 0; gi < all.length; gi++) {
        var gb = all[gi];
        if (!gb.dataset.dffKey) {
          var face = (gb.textContent || '').trim();
          gb.dataset.dffKey = /^(steal|grab|info|dialogue|talk|build|tactical|command|dwemer|colony)$/i.test(face) ? 'g_mode' : 'g_' + face;
        }
        var gkey = gb.dataset.dffKey;
        if (movable[gkey] !== gb) { makeMovable(gkey, gb); gb.style.touchAction = 'none'; }
        if (layout.pos[gkey] || (layout.sz && layout.sz[gkey]) || layout.op[gkey] != null || layout.size !== 1) placeGame(gkey, gb);
      }
      var btns = root.querySelectorAll('.dftouch-btn:not([data-dff])');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        // Update 84: the game's interaction-mode button (its label is the live mode: steal / grab / info / dialogue)
        // goes to the lower-left corner, off the Fatigue bar (CSS .dff-modebtn wins over the game's own placing).
        if (/^(steal|grab|info|dialogue|talk|build|tactical|command|dwemer|colony)$/i.test((b.textContent || '').trim())) {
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
    // the game reports an active overlay (__dffMenuOpen from touch.js), or in
    // fallback mode (when dist/ is older) when something covers the Action
    // button's cached screen spot. Cached coordinates avoid mutating probe.style
    // and forcing a synchronous layout reflow every 300 ms.
    var watchedTouchUi = null, touchUiObs = null, touchUiDirty = true;
    var cachedProbe = null, probePt = null, modeBtnEl = null, lastModeTxt = '';
    function invalidateProbePt() { probePt = null; }
    window.addEventListener('resize', invalidateProbePt);

    function measureProbePt(touchUi, probe) {
      var padHid = padOn() && probe.parentElement === touchUi, saved = null;
      if (padHid) {
        if (probe.style.display === 'none') return null;
        saved = probe.style.cssText;
        probe.style.setProperty('display', 'block', 'important');
        probe.style.setProperty('opacity', '0', 'important');
      }
      try {
        var r = probe.getBoundingClientRect();
        if (!r.width || !r.height) return null;
        return [r.left + r.width / 2, r.top + r.height / 2];
      } finally {
        if (padHid) probe.style.cssText = saved;
      }
    }

    // MENU-FIT: the window of the game's new skin that is up, by kind ('' none: one of its old screens, or no window)
    var lastWin = '', prevMenuForWin = false;
    function shownNode(n) { return !!n && n.isConnected && n.style.display !== 'none' && !n.hidden && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden'; }
    function windowUp() {
      if (shownNode(document.getElementById('enhanced-travelmap'))) return 'map';
      if (shownNode(document.getElementById('enhanced-pause'))) return 'pause';
      var up = document.querySelectorAll('body > [id^="enhanced-"] > .px-over,body > .port-host > .px-over,body > [id^="enhanced-"] > .shell');
      for (var i = 0; i < up.length; i++) if (shownNode(up[i])) return 'win';
      if (shownNode(document.querySelector('.dlg-shell:not(.dlg-covered)'))) return 'dlg';
      var hint = document.querySelector('.notice-stack > .notice:not(.notice-toast):not(.notice-out) > .notice-hint');
      if (hint && /^(click|tap)/i.test(hint.textContent) && shownNode(hint)) return 'box';   // a tap anywhere puts it away
      return '';
    }
    function gameMenuOpen(touchUi) {
      if (typeof globalThis.__dffMenuOpen === 'function') {
        try { return !!globalThis.__dffMenuOpen(); } catch (e) { }
      }
      var probe = cachedProbe && cachedProbe.isConnected ? cachedProbe : null;
      if (!probe) {
        var list = touchUi.querySelectorAll('.dftouch-btn[data-dff]');
        for (var i = 0; i < list.length; i++) {
          if (list[i].textContent === 'Action' || list[i].textContent === 'Atk') { probe = list[i]; break; }
        }
        cachedProbe = probe;
      }
      if (!probe) return false;
      if (probe.style.display === 'none') return true; // hidden by the game
      if (!probePt) {
        probePt = measureProbePt(touchUi, probe);
        if (!probePt) return true;
      }
      var hit = document.elementFromPoint(probePt[0], probePt[1]);
      if (!hit) return false;
      if (probe === hit || probe.contains(hit)) return false;
      if (padOn() && (hit.tagName === 'CANVAS' || hit === touchUi || hit === document.body || hit === document.documentElement)) return false;
      // Our own panels and buttons do not count as a game menu.
      return !(hit.closest && hit.closest('#dff-panel,#dff-custom,#dff-fight,#dff-actbtn,#dff-drawer,#dff-mysticbtn,#dff-mystic-pop,#dff-mystic-hud,#dff-mystic-wheel,#dff-mystic-overlay,#dff-throw-bar,#dff-fn,#dff-editbar,#dff-hud,#dff-pad,#dff-tac,#dff-pop,#dff-slots,#dff-wheel'));
    }

    // The open chat box and the Social panel are menus too: the controls under them stand aside, so taps reach them.
    // PHONE-FIT: the chat's last lines stand under what stands over them in the middle column's left
    var chatTop = '';
    function fitStack(dirty) {
      if (!dirty && !stackDirty) return;
      if (!layout.fit || !padOn() || !getChatEl(dirty)) { stackDirty = false; return; }
      stackDirty = false;
      var y = 46 * fitUnit();
      ['.dfparty', '.evhud'].forEach(function (q) {
        var e = document.querySelector(q);
        if (!e || e.hasAttribute('data-hm-moved')) return;
        var r = e.getBoundingClientRect();
        if (r.height) y = Math.max(y, r.bottom + 4);
      });
      var t = Math.round(y) + 'px';
      if (t !== chatTop) { chatTop = t; document.documentElement.style.setProperty('--dff-chat-top', t); }
    }
    function chatUp(dirty) {
      var chat = getChatEl(dirty);
      if (chat && chat.dataset.state === 'open' && chat.dataset.hidden !== '1' && chat.querySelector('.dfchat-box')) return true;
      return !!document.querySelector('.dfsocial[data-open="1"]');
    }
    // ANDROID-UI: a card table's panel or the lock-picking window is up: the screen is the game's, its frame rate kept.
    var atTable = false;
    var travelling = false;
    function refreshTravel(dirty) {
      if (!cachedTravel || !cachedTravel.isConnected) {
        if (!dirty) { if (travelling) { travelling = false; globalThis.__dffTravel = false; document.documentElement.classList.remove('dff-travel'); } return; }
        cachedTravel = document.getElementById('enhanced-travel');
      }
      var bar = cachedTravel ? cachedTravel.querySelector(':scope > .travelpanel-bar') : null;
      var on = !!bar && !/ hidden/.test(bar.className) && bar.style.display !== 'none';
      if (on === travelling) return;
      travelling = on;
      globalThis.__dffTravel = on;
      document.documentElement.classList.toggle('dff-travel', on);
      if (on) { closeMysticPop(); if (mysticAimingTouch) setMysticTouchAim(false); latchers.forEach(function (f) { f(); }); }
    }
    function refreshTable(on) {
      if (on === atTable) return;
      atTable = playingNow = on;
      document.documentElement.classList.toggle('dff-table', on);
      if (on) { closeMysticPop(); latchers.forEach(function (f) { f(); }); }
    }
    var inGame = false, bodyDirty = true;
    function gameUp() { return !!document.getElementById('touch-ui') && !!document.querySelector('.dfcards,.dfiliac,.dfgambit,#lockpick-host'); }
    // each of them stands on the body: hidden as it opens, not at the next 300 ms look
    new MutationObserver(function () { bodyDirty = true; stackDirty = true; refreshTable(gameUp()); }).observe(document.body, { childList: true });
    function refreshInGame() {
      if (document.hidden) return;
      var dirty = bodyDirty;
      var touchUi = dirty || !watchedTouchUi || !watchedTouchUi.isConnected ? document.getElementById('touch-ui') : watchedTouchUi;
      bodyDirty = false;
      if (touchUi !== watchedTouchUi) {
        if (touchUiObs) { touchUiObs.disconnect(); touchUiObs = null; }
        watchedTouchUi = touchUi;
        touchUiDirty = true;
        cachedProbe = null; probePt = null; modeBtnEl = null; lastModeTxt = '';
        if (touchUi) {
          touchUiObs = new MutationObserver(function () { touchUiDirty = true; cachedProbe = null; probePt = null; });
          touchUiObs.observe(touchUi, { childList: true });
        }
      }
      if (touchUi) { tuneNetButtons(dirty); fitStack(dirty); }
      if (touchUi && touchUiDirty) {
        touchUiDirty = false;
        tuneGameTouch(touchUi);
        if (!touchUi.querySelector('.dff-stick')) {
          for (var si = 0; si < touchUi.children.length; si++) {
            var sc = touchUi.children[si];
            if (sc.tagName === 'DIV' && sc.style.borderRadius === '50%' && sc.firstElementChild) {
              sc.classList.add('dff-stick'); sc.firstElementChild.classList.add('dff-nub'); break;
            }
          }
        }
        modeBtnEl = movable.g_mode && movable.g_mode.isConnected ? movable.g_mode : null;
        lastModeTxt = modeBtnEl ? (modeBtnEl.textContent || '') : '';
        applyIcons();
      } else if (modeBtnEl && modeBtnEl.isConnected) {
        var mt = modeBtnEl.textContent || '';
        if (mt !== lastModeTxt) { lastModeTxt = mt; setIcon(modeBtnEl, iconOf('g_mode', modeBtnEl)); }
      }
      if (dirty || editing) { bindMysticHud(false); bindFocusHud(false); }
      refreshTactical();
      if (padForCoop !== !!globalThis.__dffPrivateServer) { padForCoop = !padForCoop; paintPad(); }
      var loading = document.body.classList.contains('ld-up') || (dirty && !!document.getElementById('enhanced-loading'));
      if (document.documentElement.classList.contains('dff-loading') !== loading) {
        document.documentElement.classList.toggle('dff-loading', loading);
        if (loading) {
          closeMysticPop();
          if (mysticAimingTouch) setMysticTouchAim(false);
          latchers.forEach(function (f) { f(); });
        }
      }
      var menu = !!touchUi && !editing && !panel.classList.contains('open') && (gameMenuOpen(touchUi) || chatUp(dirty));
      var win = menu ? (dirty || !prevMenuForWin ? windowUp() : lastWin) : '';
      prevMenuForWin = menu;
      if (win !== lastWin) {
        lastWin = win;
        if (win) document.documentElement.setAttribute('data-dff-win', win); else document.documentElement.removeAttribute('data-dff-win');
      }
      if (document.documentElement.classList.contains('dff-menu') !== menu) {
        document.documentElement.classList.toggle('dff-menu', menu);
        if (menu) { closeMysticPop(); latchers.forEach(function (f) { f(); }); }
      }
      if (dirty) refreshTable(gameUp());
      refreshTravel(dirty);
      var prevMenuUp = menuUpNow;
      menuUpNow = menu || panel.classList.contains('open');
      if (menuUpNow) { closeMysticPop(); }
      if (prevMenuUp && !menuUpNow) wakeInput(true);
      var now = !!touchUi;
      inGameNow = now;
      if (now === inGame) return;
      inGame = now;
      document.documentElement.classList.toggle('dff-ingame', inGame);
      if (!inGame && !editing) toggle(false);
      if (!inGame) { closeMysticPop(); if (mysticAimingTouch) setMysticTouchAim(false); latchers.forEach(function (f) { f(); }); }
    }
    applyIcons();
    refreshInGame();
    everyMs(400, refreshInGame);

    // Magicka regeneration. The game only restores magicka by resting; this
    // adds a steady trickle. Every 2 s it reads magicka and tops it up through
    // the game's own __dffPlayerMp (systems/consoleCommands.js), never through the
    // console: with the Developer Console switched off that refused, and the
    // magicka stood still without a word. Half speed in combat. Paused while a menu or the Tool
    // panel is open. Rate is a share of max magicka per second.
    var REGEN_RATES = { off: 0, slow: 0.005, normal: 0.01, fast: 0.025 };
    var REGEN_NAMES = { off: 'Off', slow: 'Slow', normal: 'Normal', fast: 'Fast' };
    var regenMode = recall('dff.android.regen') || 'normal';
    if (!(regenMode in REGEN_RATES)) regenMode = 'normal';
    // once: a refill left off comes back on (the player: "Magicka do not auto regen"); switched off after this it stays off
    if (!recall('dff.android.regen.back')) { remember('dff.android.regen.back', '1'); if (regenMode === 'off') { regenMode = 'normal'; remember('dff.android.regen', regenMode); } }
    var regenCarry = 0, regenLast = 0;
    function regenTick() {
      if (document.hidden) return;
      var rate = REGEN_RATES[regenMode];
      var now = Date.now();
      var dt = regenLast ? Math.min(5, (now - regenLast) / 1000) : 0;
      regenLast = now;
      var hasMpApi = typeof globalThis.__dffPlayerMp === 'function';
      var hasConsole = typeof globalThis.__console === 'function';
      if (!rate || !dt || !inGame || editing || panel.classList.contains('open') ||
          document.documentElement.classList.contains('dff-menu') ||
          typeof globalThis.__dffPlayerMp !== 'function') { regenCarry = 0; return; }
      var m = null;
      try { m = globalThis.__dffPlayerMp(0); } catch (e) { return; }
      if (!m || m.length < 2) return;
      var cur = parseFloat(m[0]), max = parseFloat(m[1]);
      if (!(max > 0) || cur >= max) { regenCarry = 0; return; }
      var fighting = false;
      try { fighting = typeof globalThis.__dffIsInCombat === 'function' && !!globalThis.__dffIsInCombat(); } catch (e) { }
      regenCarry += max * rate * dt * (fighting ? 0.5 : 1);
      var add = Math.floor(regenCarry);
      if (add < 1) return;
      regenCarry -= add;
      try { globalThis.__dffPlayerMp(add); } catch (e) { }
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
      if (document.hidden) return;
      syncThrowBar();
      if (padOn() && !editing) {
        if (fight.classList.contains('show')) fight.classList.remove('show');
        return;
      }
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
    everyMs(200, refreshFight);

    // Update 57: the weapon kit meter (Edge, Fury, Daze, Focus, Momentum, Seals) under the crosshair. Read 3 times a
    // second and written only when it changes, so it costs nothing while it shows nothing.
    var kitStrip = document.createElement('div');
    kitStrip.style.cssText = 'position:fixed;left:50%;top:58%;transform:translateX(-50%);z-index:5;pointer-events:none;contain:layout style paint;' +
      'font:bold 12px sans-serif;color:#f0d890;text-shadow:0 0 3px #000,0 0 2px #000;white-space:nowrap;display:none';
    document.body.appendChild(kitStrip);
    var kitLast = '';
    everyMs(330, function () {
      if (document.hidden) return;
      var t = '';
      try { t = inGame && typeof window.__dffKitLine === 'function' ? window.__dffKitLine() || '' : ''; } catch (e) { t = ''; }
      if (t === kitLast) return;
      kitLast = t;
      kitStrip.textContent = t;
      kitStrip.style.display = t ? '' : 'none';
    });

    // Bunnyfall #33 live Android feedback: heavy-swing charge bar under crosshair, button glow,
    // dodge i-frame shimmer, and crisp haptic ticks at charge ready / full / dodge evade.
    var chargeEl = document.createElement('div');
    chargeEl.id = 'dff-charge';
    var chargeFill = document.createElement('i');
    chargeEl.appendChild(chargeFill);
    document.body.appendChild(chargeEl);
    var bf33PrevReady = false, bf33PrevFull = false, bf33PrevEvaded = -1, bf33WasShown = false, bf33WasIframe = false, bf33LastCharge = '';
    function bf33ButtonsFor(target) {
      var out = [];
      if (target === 'SwingWeapon' && movable.atk) out.push(movable.atk);
      if (target === 'dodge') {
        layout.custom.forEach(function (c) { if (c.target === 'dodge' && movable['c_' + c.id]) out.push(movable['c_' + c.id]); });
      }
      PAD_BTNS.forEach(function (d) { if (padTarget(d[0]) === target && padEls[d[0]]) out.push(padEls[d[0]].b); });
      return out;
    }
    everyMs(60, function () {
      if (document.hidden || !inGame || menuUpNow) {
        if (bf33WasShown) { bf33WasShown = false; bf33LastCharge = ''; chargeEl.style.display = 'none'; }
        if (bf33PrevReady || bf33PrevFull) {
          bf33PrevReady = bf33PrevFull = false;
          bf33ButtonsFor('SwingWeapon').forEach(function (el) { el.classList.remove('dff-heavy-ready', 'dff-heavy-full'); });
        }
        if (bf33WasIframe) {
          bf33WasIframe = false;
          bf33ButtonsFor('dodge').forEach(function (el) { el.classList.remove('dff-iframe'); });
        }
        return;
      }
      var st = null;
      try { st = typeof globalThis.__dffBf33 === 'function' ? globalThis.__dffBf33() : null; } catch (e) { st = null; }
      if (!st) return;
      var showCharge = st.charge > 0.02;
      if (showCharge) {
        if (!bf33WasShown) { bf33WasShown = true; chargeEl.style.display = 'block'; }
        var scaleVal = Math.max(0.02, Math.min(1, st.charge)).toFixed(3);
        if (scaleVal !== bf33LastCharge) {
          bf33LastCharge = scaleVal;
          chargeFill.style.transform = 'scaleX(' + scaleVal + ')';
        }
        chargeEl.classList.toggle('ready', !!st.heavyReady);
        chargeEl.classList.toggle('full', !!st.heavyFull);
      } else if (bf33WasShown) {
        bf33WasShown = false;
        bf33LastCharge = '';
        chargeEl.style.display = 'none';
        chargeEl.classList.remove('ready', 'full');
      }
      if (st.heavyReady !== bf33PrevReady || st.heavyFull !== bf33PrevFull) {
        if (st.heavyReady && !bf33PrevReady) { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } }
        if (st.heavyFull && !bf33PrevFull) { try { if (navigator.vibrate) navigator.vibrate([14, 30, 22]); } catch (e) { } }
        bf33PrevReady = !!st.heavyReady;
        bf33PrevFull = !!st.heavyFull;
        bf33ButtonsFor('SwingWeapon').forEach(function (el) {
          el.classList.toggle('dff-heavy-ready', bf33PrevReady && !bf33PrevFull);
          el.classList.toggle('dff-heavy-full', bf33PrevFull);
        });
      }
      var iframeNow = st.iframeLeft > 0;
      if (iframeNow !== bf33WasIframe) {
        bf33WasIframe = iframeNow;
        bf33ButtonsFor('dodge').forEach(function (el) { el.classList.toggle('dff-iframe', iframeNow); });
      }
      if (bf33PrevEvaded >= 0 && st.evaded > bf33PrevEvaded) {
        try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
      }
      bf33PrevEvaded = st.evaded;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
