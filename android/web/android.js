/* Daggerfall Forever - Android additions.
 * Loaded by play/index.html before the game starts (injected by build-apk.sh).
 *  1. Heat presets (Cool / Balanced / Full) for the game's graphics options.
 *  2. A frame limiter so the whole game loop, not just drawing, runs at the cap.
 *  3. A "Tool" button that opens the key panel, Cmd, Co-op, Layout and Heat.
 */
(function () {
  'use strict';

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
    surfaceDetail: false, floraSway: false
  };
  function withPrefs(base, over) {
    var o = {};
    for (var k in base) o[k] = base[k];
    for (var j in over) o[j] = over[j];
    return o;
  }
  var PRESETS = {
    saver: {
      label: 'Battery saver', note: '20 fps, low pixels, effects off', fps: '30', afps: 20, dpr: 1,
      prefs: withPrefs(COOL_PREFS, { renderScale: 0.67, landViewDistance: 2 })
    },
    cool: {
      label: 'Cool', note: '30 fps, low pixels, effects off', fps: '30', afps: 0, dpr: 1,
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
  var PRESET_VER = '2';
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

  var HOT_C = 41, COOLED_C = 38, HOT_FPS = 20;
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
  }
  readTemp();
  setInterval(readTemp, 10000);

  function effectiveCap() {
    var c = cap;
    if (androidCap > 0) c = c > 0 ? Math.min(c, androidCap) : androidCap;
    if (autoCool && hot) c = c > 0 ? Math.min(c, HOT_FPS) : HOT_FPS;
    return c;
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
    for (var i = 0; i < run.length; i++) {
      try { run[i](ts); } catch (e) { setTimeout(function (err) { throw err; }, 0, e); }
    }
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
      ['Jump', '', 'Jump'], ['Crouch', '', 'Crouch'], ['Run', '', 'Run'],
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
      ['HUD layout', 'move HUD pieces', 'key:AltLeft+KeyU']
    ]],
    ['bar', 'Hotbar', [
      ['Quick use 1', '', 'QuickUse1'], ['Quick use 2', '', 'QuickUse2'],
      ['Quick spell', '', 'QuickSpell'], ['Off hand', '', 'QuickOffHand'],
      ['Slot 5', '', 'Hotbar5'], ['Slot 6', '', 'Hotbar6'], ['Slot 7', '', 'Hotbar7'],
      ['Slot 8', '', 'Hotbar8'], ['Slot 9', '', 'Hotbar9'], ['Slot 10', '', 'Hotbar10'],
      ['Quick dial', '', 'QuickDial']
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
    TacticalPause: 'F1', InspectTarget: 'F6'
  };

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
    '#dff-panel.open~#dff-custom{display:none}',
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

  function remember(key, val) { try { localStorage.setItem(key, val); } catch (e) { } }
  function recall(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  function build() {
    if (document.getElementById('dff-fn')) return;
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

    function actionButton(item) {
      var label = item[0], target = item[2];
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
    function cmdButtons() {
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = 'Game console. Type a command (try "help"), or tap a quick one. ' +
        'The ` key (Tool > Actions > Cancel spell) opens the full console.';
      grid.appendChild(note);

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
      b.addEventListener('pointerdown', function (e) {
        if (editing) return;
        try { b.setPointerCapture(e.pointerId); } catch (err) { }
        code = keyFor(f[2]);
        if (!code) return;
        b.classList.add('hit');
        down(code);
      });
      function release() {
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
    function addCustom(c) {
      var key = 'c_' + c.id;
      var b = document.createElement('button');
      b.type = 'button';
      var code0 = c.target.indexOf('key:') === 0 ? c.target.slice(4) : keyFor(c.target);
      b.innerHTML = c.label + '<small>' + nice(code0) + '</small>';
      makeMovable(key, b);
      var code = null;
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

    function refreshFight() {
      var show = editing || (inGame && weaponOut() && !panel.classList.contains('open'));
      if (fight.classList.contains('show') !== show) {
        fight.classList.toggle('show', show);
        if (!show) Object.keys(held).forEach(function (c) { if (/^Mouse/.test(c)) up(c); });
      }
    }
    setInterval(refreshFight, 200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
