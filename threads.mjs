// Daggerfall Ultimate: more of the work on the phone's other cores. A town's geometry is merged on a worker, enemies' routes are searched on
// the nav worker, and the save backup is written on a thread of the app's. Run in the game folder:  node threads.mjs   (safe to run again)
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const files = new Map();
const EDITS = [
 [
  "src/render/staticBatch.js",
  "thread = null }",
  "  constructor({ shadowCell = 0, pieces = false, windows = null } = {}) {\n    this.pieces = !!pieces;\n",
  "  constructor({ shadowCell = 0, pieces = false, windows = null, thread = null } = {}) {\n    /** MERGE-THREAD (mergeClient.js): the models held as they came, for finishSliced to hand to the worker; null: each is turned as it is added.\n     *  @type {any} */\n    this.thread = thread?.on ? thread : null;\n    /** @type {any[]} */\n    this.parts = [];\n    this.pieces = !!pieces;\n"
 ],
 [
  "src/render/staticBatch.js",
  "this.parts.push(",
  "  add(cpu, local, resolveKey, normalMatrix = null) {\n",
  "  add(cpu, local, resolveKey, normalMatrix = null) {\n    if (this.thread) {\n      if (!cpu.positions.length || !cpu.subMeshes?.length) return;\n      const keys = [];\n      for (const sm of cpu.subMeshes) if (sm.primitiveCount * 3) keys.push(resolveKey(sm.textureArchive, sm.textureRecord));\n      this.parts.push({ cpu, local, nm: normalMatrix, keys });\n      return;\n    }\n"
 ],
 [
  "src/render/staticBatch.js",
  "for (const _ of this._turnParts());\n",
  "  finish() {\n    const it",
  "  finish() {\n    if (this.thread) for (const _ of this._turnParts());\n    const it"
 ],
 [
  "src/render/staticBatch.js",
  "await this.thread.merge(this, breathe)",
  "  async finishSliced(breathe) {\n",
  "  async finishSliced(breathe) {\n    if (this.thread) {\n      if (!this.parts.length) return null;\n      const merged = await this.thread.merge(this, breathe);\n      if (merged !== undefined) {\n        this._spend();\n        return merged;\n      }\n      for (const _ of this._turnParts()) await breathe(); // no worker: this thread, a model a breath\n    }\n"
 ],
 [
  "src/render/staticBatch.js",
  "/** MERGE-THREAD: the held models",
  "  /** PERF4's merge, once: a generator",
  "  /** MERGE-THREAD: the held models turned here after all, in their order, a yield each. */\n  *_turnParts() {\n    const parts = this.parts;\n    this.thread = null;\n    this.parts = [];\n    for (const p of parts) {\n      let k = 0;\n      this.add(p.cpu, p.local, () => p.keys[k++], p.nm);\n      yield;\n    }\n  }\n\n  /** PERF4's merge, once: a generator"
 ],
 [
  "src/render/staticBatch.js",
  "    this.parts = [];\n    this.chunks = [];\n    this.groups",
  "    this.chunks = [];\n    this.groups = new Map();\n",
  "    this.parts = [];\n    this.chunks = [];\n    this.groups = new Map();\n"
 ],
 [
  "src/scenes/pixelBuild.js",
  "import { mergeClient }",
  "import { keyResolver, StaticBatchBuilder } from '../render/staticBatch.js';",
  "import { mergeClient } from '../render/mergeClient.js';   // MERGE-THREAD: a pixel's merge on the worker\nimport { keyResolver, StaticBatchBuilder } from '../render/staticBatch.js';"
 ],
 [
  "src/scenes/pixelBuild.js",
  "staticBuilder.onThread(",
  "    const resolveTexKey = keyResolver(texRemap);\n",
  "    const resolveTexKey = keyResolver(texRemap);\n    staticBuilder.onThread(mergeClient());   // MERGE-THREAD\n"
 ],
 [
  "src/render/staticBatch.js",
  "  onThread(client)",
  "  /**\n   * One model into the batch.\n",
  "  /** MERGE-THREAD: the merge given to the worker, asked before the first model. @param {any} client */\n  onThread(client) {\n    if (client?.on && !this.models) this.thread = client;\n  }\n\n  /**\n   * One model into the batch.\n"
 ],
 [
  "src/scenes/pixelBuild.js",
  "const merge = new StaticBatchBuilder({ windows: windowKeys(renderer), thread",
  "const merge = new StaticBatchBuilder({ windows: windowKeys(renderer) })",
  "const merge = new StaticBatchBuilder({ windows: windowKeys(renderer), thread: mergeClient() })"
 ],
 [
  "src/ai/nav/navWorker.js",
  "ROUTE-THREAD",
  "globalThis.onmessage = (ev) => {\n  const m = ev.data ?? {};\n  try {\n    if (m.t === 'bake') {\n",
  "// ROUTE-THREAD: the meshes baked or named here, by their job's id - a route is asked of the one its foes walk. No boxes: they\n// give a corner its height alone, and the motor walks a route by its x and z (enhancedMotor.js _getDestination).\nconst meshes = new Map();\nconst keepMesh = (id, baked) => {\n  meshes.set(id, hydrateBakedNav(baked, null));\n  if (meshes.size > 2) meshes.delete(meshes.keys().next().value); // the one walked and the one a new bake replaces it with\n};\n\nglobalThis.onmessage = (ev) => {\n  const m = ev.data ?? {};\n  try {\n    if (m.t === 'route') {\n      const chf = meshes.get(m.mesh);\n      globalThis.postMessage(chf ? { t: 'route', id: m.id, points: findPath(chf, m.from, m.to) } : { t: 'error', id: m.id, message: 'no such mesh' });\n    } else if (m.t === 'bake') {\n"
 ],
 [
  "src/ai/nav/navWorker.js",
  "import { bakeNavData, hydrateBakedNav",
  "import { bakeNavData } from",
  "import { bakeNavData, hydrateBakedNav, findPath } from"
 ],
 [
  "src/ai/nav/navWorker.js",
  "const baked = bakeNavData(r.chf);",
  "      globalThis.postMessage(\n        { t: 'baked', id: m.id, baked: bakeNavData(r.chf), cs",
  "      const baked = bakeNavData(r.chf);\n      globalThis.postMessage(\n        { t: 'baked', id: m.id, baked, cs"
 ],
 [
  "src/ai/nav/navWorker.js",
  "      keepMesh(m.id, baked);",
  "        [cols.box.buffer, cols.noNavTop.buffer],\n      );\n",
  "        [cols.box.buffer, cols.noNavTop.buffer],\n      );\n      keepMesh(m.id, baked); // after the answer: the bake waits for nothing\n"
 ],
 [
  "src/ai/nav/navWorker.js",
  "if (m.baked) keepMesh",
  "      globalThis.postMessage({ t: 'cols', id: m.id, cols }, [cols.box.buffer, cols.noNavTop.buffer]);\n",
  "      globalThis.postMessage({ t: 'cols', id: m.id, cols }, [cols.box.buffer, cols.noNavTop.buffer]);\n      if (m.baked) keepMesh(m.id, m.baked);\n"
 ],
 [
  "src/ai/nav/navClient.js",
  "  _routes(chf, mesh)",
  "  /** A cached bake's boxes, cut",
  "  /** ROUTE-THREAD: the routes of a mesh the worker keeps, asked there: `chf.askRoute(from, to, done)` - `done(points)`, null for no\n   *  route, undefined when the worker did not answer (the asker solves it itself). */\n  _routes(chf, mesh) {\n    if (!this._worker || mesh == null) return chf;\n    chf.askRoute = (from, to, done) => {\n      if (!this._worker) return false;\n      const id = this._nextId++;\n      this._pending.set(id, { resolve: (m) => done(m.points), reject: () => done(undefined) });\n      this._worker.postMessage({ t: 'route', id, mesh, from: [from[0], from[1], from[2]], to: [to[0], to[1], to[2]] });\n      return true;\n    };\n    return chf;\n  }\n\n  /** A cached bake's boxes, cut"
 ],
 [
  "src/ai/nav/navClient.js",
  "async _cols(input, cs, agent, baked",
  "  async _cols(input, cs, agent) {",
  "  async _cols(input, cs, agent, baked = null) {"
 ],
 [
  "src/ai/nav/navClient.js",
  "maxSlope: agent.maxSlope, baked }",
  "this._ask({ t: 'cols', cs, maxSlope: agent.maxSlope }, input)",
  "this._ask({ t: 'cols', cs, maxSlope: agent.maxSlope, baked }, input)"
 ],
 [
  "src/ai/nav/navClient.js",
  "if (m) this._colsJob = m.id;",
  "    if (m) return m.cols; //",
  "    if (m) this._colsJob = m.id;\n    if (m) return m.cols; //"
 ],
 [
  "src/ai/nav/navClient.js",
  "this._colsJob = null;",
  "        const cols = await this._cols(input, hit.cs, agent);\n",
  "        this._colsJob = null;\n        const cols = await this._cols(input, hit.cs, agent, hit.baked);\n"
 ],
 [
  "src/ai/nav/navClient.js",
  "this._routes(hydrateHere(hit.baked",
  "{ chf: hydrateHere(hit.baked, cols, input), stats",
  "{ chf: this._routes(hydrateHere(hit.baked, cols, input), this._colsJob), stats"
 ],
 [
  "src/ai/nav/navClient.js",
  "this._routes(hydrateHere(result.baked",
  "      chf: hydrateHere(result.baked, result.cols, input),",
  "      chf: this._routes(hydrateHere(result.baked, result.cols, input), result.id),"
 ],
 [
  "src/ai/enhancedMotor.js",
  "export const ROUTE_WAIT",
  "/** How far past stopDistance",
  "/** ROUTE-THREAD: s a route asked of the worker is waited for (it may be at a bake); past it the foe solves its own, as before. */\nexport const ROUTE_WAIT = 0.25;\n\n/** How far past stopDistance"
 ],
 [
  "src/ai/enhancedMotor.js",
  "this._asked = null;",
  "    this.pathEpoch = undefined;\n    this.stuckT = 0;\n    this.lastX = feet[0];",
  "    this.pathEpoch = undefined;\n    /** ROUTE-THREAD: the ask out on the worker - { goal, epoch, t, on } - or null. @type {any} */\n    this._asked = null;\n    this.stuckT = 0;\n    this.lastX = feet[0];"
 ],
 [
  "src/ai/enhancedMotor.js",
  "if (this._asked) {",
  "    if ((this.repathT -= dt) > 0) return false;\n    if (world.pathBudget-- <= 0) return false;\n    const np = findPath(chf, this.feet, goal) ?? this._routeOffMesh(chf, goal);",
  "    if (this._asked) {\n      if (this._asked.chf === chf && (this._asked.t += dt) < ROUTE_WAIT) return false; // the held route is walked meanwhile\n      this._asked = null;\n      this.repathT = 0;\n    } else if ((this.repathT -= dt) > 0) return false;\n    else if (chf.askRoute && this._askRoute(chf, goal)) return false;\n    if (world.pathBudget-- <= 0) return false;\n    const np = findPath(chf, this.feet, goal) ?? this._routeOffMesh(chf, goal);"
 ],
 [
  "src/ai/enhancedMotor.js",
  "    this._takeRoute(np, world.navEpoch);",
  "    this.navStats.repaths++;\n    if (np) {\n      this.path = np;\n      this.pathI = 1;\n      this.repathT = REPATH_INT;\n      this.pathEpoch = world.navEpoch;\n    } else {\n      this.path = null;\n      this.repathT = REPATH_FAIL;\n      this.navStats.fails++;\n    }\n    return true;\n  }\n",
  "    this._takeRoute(np, world.navEpoch);\n    return true;\n  }\n\n  /** A solved route held, or none: the retry's timer either way. */\n  _takeRoute(np, epoch) {\n    this.navStats.repaths++;\n    if (np) {\n      this.path = np;\n      this.pathI = 1;\n      this.repathT = REPATH_INT;\n      this.pathEpoch = epoch;\n    } else {\n      this.path = null;\n      this.repathT = REPATH_FAIL;\n      this.navStats.fails++;\n    }\n  }\n\n  /** ROUTE-THREAD: the same question put to the nav worker, which holds the same mesh - the search costs this thread nothing, and the\n   *  answer lands a frame or two on. A goal off the mesh is asked again at the point `navGoal` names (_routeOffMesh). */\n  _askRoute(chf, goal) {\n    const to = [goal[0], goal[1], goal[2]];\n    const ask = { chf, t: 0 };\n    const epoch = this.navWorld.navEpoch;\n    const land = (points, tail) => {\n      if (this._asked !== ask) return; // waited out, or the pursuit went elsewhere\n      if (points === undefined) {\n        ask.t = ROUTE_WAIT; // the worker is gone: the next step solves it here\n        chf.askRoute = null;\n        return;\n      }\n      if (!points && !tail) {\n        const on = this.navGoal?.(to);\n        if (on && chf.askRoute?.(this.feet, on, (p) => land(p, true))) return;\n      }\n      if (points && tail) {\n        this.navStats.offMesh++;\n        points.push(to);\n      }\n      this._asked = null;\n      this._takeRoute(points, epoch);\n    };\n    this._asked = ask;\n    if (chf.askRoute(this.feet, to, (p) => land(p, false))) return true;\n    this._asked = null;\n    return false;\n  }\n"
 ],
 [
  "src/ai/enhancedMotor.js",
  "this._asked = null; // ROUTE-THREAD: the other goal",
  "      if (this._following !== this._wasFollowing) {\n",
  "      if (this._following !== this._wasFollowing) this._asked = null; // ROUTE-THREAD: the other goal's answer is no route to this one\n      if (this._following !== this._wasFollowing) {\n"
 ],
 [
  "src/ai/enhancedMotor.js",
  "      if (!pursuing) {\n        this._asked = null;",
  "      if (!pursuing) {\n",
  "      if (!pursuing) {\n        this._asked = null;\n"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "public String writeSavesLater(",
  "        /** Writes the backup; the file it replaces",
  "        /** BACKUP-THREAD: the same write on a thread of its own - the page plays on. The answer comes back in __dffBackupDone. */\n        @JavascriptInterface\n        public String writeSavesLater(String json) {\n            if (saveTree() == null) return \"no folder\";\n            synchronized (backupLock) {\n                backupNext = json;   // a newer one takes the place of one still waiting\n                if (backupRunning) return \"started\";\n                backupRunning = true;\n            }\n            new Thread(new BackupJob(this), \"save-backup\").start();\n            return \"started\";\n        }\n\n        /** Writes the backup; the file it replaces"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "public synchronized String writeSaves(",
  "        public String writeSaves(String json) {",
  "        public synchronized String writeSaves(String json) {"
 ],
 [
  "android/app/src/main/java/com/daggerfallforever/app/MainActivity.java",
  "class BackupJob implements Runnable",
  "    class PickFolder implements Runnable {",
  "    private final Object backupLock = new Object();\n    private String backupNext;\n    private boolean backupRunning;\n\n    /** BACKUP-THREAD: writes the newest backup handed over, and any that comes while it writes. */\n    class BackupJob implements Runnable {\n        private final DffBridge bridge;\n        BackupJob(DffBridge b) { bridge = b; }\n        @Override\n        public void run() {\n            while (true) {\n                String json;\n                synchronized (backupLock) {\n                    json = backupNext;\n                    backupNext = null;\n                    if (json == null) { backupRunning = false; return; }\n                }\n                runOnUiThread(new BackupSaid(bridge.writeSaves(json)));\n            }\n        }\n    }\n\n    class BackupSaid implements Runnable {\n        private final String result;\n        BackupSaid(String r) { result = r == null ? \"error\" : r; }\n        @Override\n        public void run() {\n            if (web != null) web.evaluateJavascript(\"window.__dffBackupDone&&__dffBackupDone(\" + org.json.JSONObject.quote(result) + \")\", null);\n        }\n    }\n\n    class PickFolder implements Runnable {"
 ],
 [
  "android/web/android.js",
  "globalThis.__dffBackupDone =",
  "    var json = JSON.stringify({ app: 'Daggerfall Ultimate', kind: 'saves', version: 1,\n      time: new Date().toISOString(), saves: n, keys: keys });\n    var r = '';\n    try { r = String(BRIDGE.writeSaves(json)); } catch (e) { r = 'error: ' + e; }\n    if (r === 'ok') {",
  "    var json = JSON.stringify({ app: 'Daggerfall Ultimate', kind: 'saves', version: 1,\n      time: new Date().toISOString(), saves: n, keys: keys });\n    return handOver(json, n);\n  }\n  // BACKUP-THREAD: the file is written on a thread of the app's, never the game's. An app without that door writes as before.\n  var backupCount = 0;\n  function handOver(json, n) {\n    var r = '';\n    backupCount = n;\n    try { r = String(typeof BRIDGE.writeSavesLater === 'function' ? BRIDGE.writeSavesLater(json) : BRIDGE.writeSaves(json)); } catch (e) { r = 'error: ' + e; }\n    if (r === 'started') return 'Backing up...';\n    return backupSaid(r, n);\n  }\n  globalThis.__dffBackupDone = function (r) { backupSaid(String(r), backupCount); };\n  function backupSaid(r, n) {\n    if (r === 'ok') {"
 ],
 [
  "android/web/android.js",
  "function backupInTurns(",
  "  function scheduleBackup() {\n",
  "  // The saves are read and written out as text one at a time, a pause between, so a phone with many never stops for them.\n  var turns = null;\n  function backupInTurns() {\n    if (!canBackup || typeof BRIDGE.writeSavesLater !== 'function') { backupNow(); return; }\n    var names = localKeys().filter(keepKey), n = countSaves(names), out = [], mine = turns = {};\n    if (!n) { turns = null; return; }\n    (function next() {\n      if (turns !== mine) return;\n      var t0 = performance.now();\n      while (names.length && performance.now() - t0 < 3) {\n        var k = names.shift(), v = null;\n        try { v = localStorage.getItem(k); } catch (e) { }\n        if (v !== null) out.push(JSON.stringify(k) + ':' + JSON.stringify(v));\n      }\n      if (names.length) { setTimeout(next, 30); return; }\n      turns = null;\n      handOver('{\"app\":\"Daggerfall Ultimate\",\"kind\":\"saves\",\"version\":1,\"time\":' + JSON.stringify(new Date().toISOString()) +\n        ',\"saves\":' + n + ',\"keys\":{' + out.join(',') + '}}', n);\n    })();\n  }\n  function scheduleBackup() {\n"
 ],
 [
  "android/web/android.js",
  "backupTimer = null; if (saveFolder()) backupInTurns(); }, 3000);",
  "backupTimer = null; if (saveFolder()) backupNow(); }, 3000);",
  "backupTimer = null; if (saveFolder()) backupInTurns(); }, 3000);"
 ],
 [
  "android/web/android.js",
  "turns = null;   // a save written meanwhile",
  "    clearTimeout(backupTimer);\n    backupTimer = setTimeout(",
  "    clearTimeout(backupTimer);\n    turns = null;   // a save written meanwhile: read them all again\n    backupTimer = setTimeout("
 ],
 [
  "android/web/android.js",
  "if (backupTimer || turns) {",
  "    if (backupTimer) { clearTimeout(backupTimer); backupTimer = null; if (saveFolder()) backupNow(); }\n  }",
  "    if (backupTimer || turns) { clearTimeout(backupTimer); backupTimer = turns = null; if (saveFolder()) backupNow(); }   // the app is leaving the screen: at once\n  }"
 ]
];
const FRESH = [["src/render/mergeWorker.js", "// MERGE-THREAD: a pixel's static merge (staticBatch.js), off the frame. The page sends each model once and the list of its\n// placements; this adds them in the page's own order through the same builder and hands the merged arrays back, moved, not copied.\nimport { StaticBatchBuilder } from './staticBatch.js';\n\n/** job id -> its models, as they arrive */\nconst jobs = new Map();\n\n/** The merge a job's messages describe - exported whole, so node can hold it against the page's own. @param {any} m @param {any[]} models */\nexport function mergeJob(m, models) {\n  const glass = new Set(m.glass);\n  const b = new StaticBatchBuilder({\n    shadowCell: m.shadowCell,\n    pieces: m.pieces,\n    windows: glass.size ? (archive, record) => glass.has(`${archive}_${record}`) : null,\n  });\n  let k = 0;\n  const key = () => m.keys[m.keyOf[k++]];\n  for (let i = 0; i < m.count; i++) {\n    const nm = m.normalAt[i];\n    b.add(models[m.modelAt[i]], m.locals.subarray(i * 16, i * 16 + 16), key, nm < 0 ? null : m.normals.subarray(nm * 16, nm * 16 + 16));\n  }\n  const it = b._merge(true);\n  let r = it.next();\n  while (!r.done) r = it.next();\n  return r.value;\n}\n\n/** Every buffer of a merged mesh that moves. @param {any} merged @returns {ArrayBuffer[]} */\nexport const mergedBuffers = (merged) =>\n  merged ? [merged.positions, merged.normals, merged.uvs, merged.indices, merged.shadowIndices].filter(Boolean).map((a) => a.buffer) : [];\n\nif (typeof globalThis.document === 'undefined' && typeof globalThis.postMessage === 'function') {\n  globalThis.onmessage = (ev) => {\n    const m = ev.data ?? {};\n    try {\n      if (m.t === 'model') {\n        if (!jobs.has(m.id)) jobs.set(m.id, []);\n        jobs.get(m.id)[m.at] = m.cpu;\n      } else if (m.t === 'merge') {\n        const models = jobs.get(m.id) ?? [];\n        jobs.delete(m.id);\n        const merged = mergeJob(m, models);\n        globalThis.postMessage({ id: m.id, merged }, /** @type {any} */ (mergedBuffers(merged)));\n      }\n    } catch (e) {\n      jobs.delete(m.id);\n      globalThis.postMessage({ id: m.id, error: /** @type {any} */ (e)?.message ?? String(e) });\n    }\n  };\n}\n"], ["src/render/mergeClient.js", "// MERGE-THREAD: THE CLIENT of mergeWorker.js. A town's merge is every vertex of its houses turned, copied and measured - sliced\n// (PERF-EXT23) it froze no frame, but all of it was the main thread's, frames on end, as a town streamed in. The worker is\n// made for the first town and let go when none has come for a while: a phone's memory is short. No Worker, one that failed or one that\n// does not answer: the page merges as it always did.\n\nconst IDLE_MS = 20000;\nconst ANSWER_MS = 20000;\n/** How much of the models is copied between two breaths. */\nconst COPY_BYTES = 384 * 1024;\n\n/** The escape hatch, the terrain worker's shape. */\nconst off = () => {\n  try {\n    return /[?&]mergethread=off\\b/.test(globalThis.location?.search ?? '');\n  } catch {\n    return false;\n  }\n};\n\nfunction defaultWorkerFactory() {\n  return new Worker(new URL('./mergeWorker.js', import.meta.url), { type: 'module' });\n}\n\n/** The messages of a merge: the models, each once, and the placements. @param {any} b a deferred StaticBatchBuilder */\nexport function mergeMessages(b) {\n  const parts = b.parts;\n  const n = parts.length;\n  const models = [];\n  const at = new Map();\n  const modelAt = new Uint32Array(n);\n  const normalAt = new Int32Array(n).fill(-1);\n  const locals = new Float64Array(n * 16);\n  const normals = [];\n  const keys = [];\n  const keyAt = new Map();\n  const keyOf = [];\n  for (let i = 0; i < n; i++) {\n    const p = parts[i];\n    let m = at.get(p.cpu);\n    if (m === undefined) {\n      m = models.length;\n      at.set(p.cpu, m);\n      models.push(p.cpu);\n    }\n    modelAt[i] = m;\n    locals.set(p.local, i * 16);\n    if (p.nm) {\n      normalAt[i] = normals.length;\n      normals.push(p.nm);\n    }\n    for (const key of p.keys) {\n      let k = keyAt.get(key);\n      if (k === undefined) {\n        k = keys.length;\n        keyAt.set(key, k);\n        keys.push(key);\n      }\n      keyOf.push(k);\n    }\n  }\n  const nms = new Float64Array(normals.length * 16);\n  normals.forEach((m, i) => nms.set(m, i * 16));\n  const glass = b.windows ? keys.filter((k) => /** @type {any} */ (b.windows)(...k.split('_').map(Number))) : [];\n  return { models, job: { count: n, modelAt, normalAt, locals, normals: nms, keys, keyOf: Uint32Array.from(keyOf), glass, pieces: b.pieces, shadowCell: b.shadowCell } };\n}\n\n/** A model as it crosses: its arrays copied (never a view's whole buffer), its sub-meshes the four numbers the merge reads. */\nexport function modelMessage(cpu) {\n  return {\n    positions: Float32Array.from(cpu.positions),\n    normals: Float32Array.from(cpu.normals),\n    uvs: Float32Array.from(cpu.uvs),\n    indices: Uint32Array.from(cpu.indices),\n    subMeshes: cpu.subMeshes.map((s) => ({ textureArchive: s.textureArchive, textureRecord: s.textureRecord, startIndex: s.startIndex, primitiveCount: s.primitiveCount })),\n  };\n}\n\nexport class MergeClient {\n  /** @param {{ workerFactory?: (() => any) | null }} [opts] */\n  constructor({ workerFactory = null } = {}) {\n    this._factory = workerFactory ?? (off() || typeof Worker === 'undefined' ? null : defaultWorkerFactory);\n    /** @type {any} */\n    this._worker = null;\n    this._waits = new Map();\n    this._id = 0;\n    /** @type {any} */\n    this._idle = null;\n  }\n\n  /** Whether a merge would leave this thread. */\n  get on() {\n    return !!this._factory;\n  }\n\n  _down(why) {\n    if (this._factory) console.warn(`[merge] the merge worker is gone (${why}) - towns are merged on the page`);\n    this._factory = null;\n    this._stop();\n    const waits = [...this._waits.values()];\n    this._waits.clear();\n    for (const done of waits) done(undefined);\n  }\n\n  _stop() {\n    clearTimeout(this._idle);\n    try {\n      this._worker?.terminate?.();\n    } catch {\n      /* gone */\n    }\n    this._worker = null;\n  }\n\n  _start() {\n    clearTimeout(this._idle);\n    if (this._worker) return true;\n    if (!this._factory) return false;\n    try {\n      const w = this._factory();\n      w.onerror = (e) => this._down(e?.message ?? 'failed');\n      w.onmessage = (ev) => {\n        const m = ev.data ?? {};\n        const done = this._waits.get(m.id);\n        if (!done) return;\n        this._waits.delete(m.id);\n        if (m.error) console.warn('[merge] the worker could not merge:', m.error);\n        done(m.error ? undefined : m.merged);\n        if (!this._waits.size) this._idle = setTimeout(() => this._stop(), IDLE_MS);\n      };\n      this._worker = w;\n      return true;\n    } catch (e) {\n      this._down(/** @type {any} */ (e)?.message ?? e);\n      return false;\n    }\n  }\n\n  /** The merged mesh of a deferred builder, or undefined when this thread must make it. @param {any} b @param {() => Promise<void>} breathe */\n  async merge(b, breathe) {\n    if (!this._start()) return undefined;\n    const id = ++this._id;\n    /** @type {any} */\n    let timer = null;\n    const answer = new Promise((done) => this._waits.set(id, done));   // waiting from now: the worker is not idle while the models cross\n    const { models, job } = mergeMessages(b);\n    let bytes = 0;\n    for (let at = 0; at < models.length; at++) {\n      const cpu = modelMessage(models[at]);\n      if (!this._worker) return undefined;   // it fell while a model crossed: _down has answered\n      this._worker.postMessage({ t: 'model', id, at, cpu }, [cpu.positions.buffer, cpu.normals.buffer, cpu.uvs.buffer, cpu.indices.buffer]);\n      bytes += cpu.positions.byteLength + cpu.normals.byteLength + cpu.uvs.byteLength + cpu.indices.byteLength;\n      if (bytes >= COPY_BYTES) {\n        bytes = 0;\n        await breathe();\n      }\n    }\n    if (!this._worker) return undefined;\n    this._worker.postMessage({ t: 'merge', id, ...job }, [job.modelAt.buffer, job.normalAt.buffer, job.locals.buffer, job.normals.buffer, job.keyOf.buffer]);\n    timer = setTimeout(() => this._down('no answer'), ANSWER_MS);\n    try {\n      return await answer;\n    } finally {\n      clearTimeout(timer);\n    }\n  }\n}\n\n/** @type {MergeClient | null} */\nlet _client = null;\n/** The page's one client. */\nexport const mergeClient = () => (_client ??= new MergeClient());\n"]];
for (const [file, done, find, put] of EDITS) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder: cd ~/daggerfall-forever`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  if (s.includes(done)) continue;
  const n = s.split(find).length - 1;
  if (n !== 1) stop(`${file} is not the version I expected (${n} matches for: ${find.slice(0, 60).trim()})`);
  files.set(file, s.replace(find, () => put));
}
for (const [file, text] of FRESH) if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) files.set(file, text);
for (const [f, s] of files) fs.writeFileSync(f, s);
console.log(files.size ? `Done: ${files.size} files updated. Now run: bash rebuild.sh` : 'Already up to date.');
