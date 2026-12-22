// THE LAN HOST (Daggerfall Ultimate, Android): the game's own relay (server/src/index.js, unchanged) run inside the app,
// so a phone opens its world to the Wi-Fi with no Termux and no server program - as Minecraft PE does. LanServer.java
// holds the port and the sockets and passes every word through one loopback socket to this worker, which stands in for the
// runtime the relay was written for: its rooms, their storage (kept in IndexedDB), their alarms and their sockets.
import relay, { Room } from '../../server/src/index.js';
import { mintToken, claimsValid, _b64url } from '../../src/net/identityToken.js';

const TOKEN_TTL_S = 300;   // app/lib/privateHost.mjs's own
const IDLE_MS = 5 * 60_000;
const FLUSH_MS = 1500;
const subtle = globalThis.crypto?.subtle;
const args = new URLSearchParams(globalThis.name || '');
const PORT = Number(args.get('port')) || 7777;
const MAX = Math.max(2, Math.min(10, Number(args.get('max')) || 10));
const NAME = args.get('name') || 'Daggerfall world';

// ── what the runtime gives the relay that a browser does not ──
const PlainResponse = globalThis.Response;
/** An answer may be a socket's (101), which a browser's own Response refuses to be. */
class LanResponse extends PlainResponse {
  constructor(body, init = {}) {
    const up = init?.status === 101;
    super(up ? null : body, up ? { status: 200 } : init);
    if (up) { Object.defineProperty(this, 'status', { value: 101 }); this.webSocket = init.webSocket ?? null; }
  }
}
/** A request that keeps every header it was given - a browser's drops `Upgrade`. */
class LanRequest {
  constructor(from, init = {}) {
    const was = from instanceof LanRequest ? from : null;
    this.url = was ? was.url : String(from);
    this.method = (init.method ?? was?.method ?? 'GET').toUpperCase();
    this.headers = new Headers(init.headers ?? was?.headers ?? {});
    this.signal = init.signal ?? was?.signal ?? null;
    this._body = init.body ?? was?._body ?? null;
  }
  async text() { return this._body == null ? '' : String(this._body); }
  async json() { return JSON.parse(await this.text()); }
  clone() { return new LanRequest(this); }
}
globalThis.Response = LanResponse;
globalThis.Request = LanRequest;
globalThis.WebSocketRequestResponsePair = class { constructor(request, response) { this.request = request; this.response = response; } };

/** The room's end of a player's socket. */
class RoomSocket {
  constructor() { this.readyState = 1; this._att = null; this._id = null; this._room = null; this._early = []; }
  accept() { /* the room's own sockets need none */ }
  serializeAttachment(a) { this._att = structuredClone(a); }
  deserializeAttachment() { return this._att == null ? null : structuredClone(this._att); }
  send(data) {
    if (this.readyState !== 1) throw new Error('the socket is closed');
    if (this._id == null) this._early.push(data); else say(`M${this._id}\n${data}`);
  }
  close(code = 1000, reason = '') {
    if (this.readyState !== 1) return;
    this.readyState = 3;
    this._room?.sockets.delete(this);
    if (this._id != null) { players.delete(this._id); live.delete(this._id); say(`X${this._id}\n${code} ${reason}`); } else this._gone = [code, reason];
  }
}
globalThis.WebSocketPair = class { constructor() { const server = new RoomSocket(); this[0] = { _server: server }; this[1] = server; } };

// ── the storage: read whole into memory, written behind ──
let db = null;
const store = new Map();      // room -> Map(key -> value)
const alarms = new Map();     // room -> when
const dirty = new Map();
const cut = '\u0000';
const openDb = () => new Promise((done) => {
  try {
    const q = indexedDB.open('dfu-lan-world', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => done(q.result);
    q.onerror = q.onblocked = () => done(null);
  } catch { done(null); }   // no storage: the world lasts as long as it is open
});
const loadDb = () => new Promise((done) => {
  if (!db) { done(); return; }
  const q = db.transaction('kv').objectStore('kv').openCursor();
  q.onerror = () => done();
  q.onsuccess = () => {
    const c = q.result;
    if (!c) { done(); return; }
    const at = String(c.key).indexOf(cut);
    if (at > 0) {
      const room = c.key.slice(1, at), key = c.key.slice(at + 1);
      if (c.key[0] === 'a') alarms.set(room, c.value);
      else { let m = store.get(room); if (!m) store.set(room, (m = new Map())); m.set(key, c.value); }
    }
    c.continue();
  };
});
const mark = (kind, room, key, value) => { if (db) dirty.set(kind + room + cut + key, value); };
function flush() {
  if (!db || !dirty.size) return;
  const batch = [...dirty];
  dirty.clear();
  try {
    const tx = db.transaction('kv', 'readwrite'), kv = tx.objectStore('kv');
    for (const [k, v] of batch) { if (v === undefined) kv.delete(k); else kv.put(v, k); }
    tx.onabort = () => console.warn('[lan] the world was not written:', tx.error?.message);
  } catch (e) { console.warn('[lan] the world was not written:', e?.message ?? e); }
}
const ownKv = { get: (k) => store.get('*')?.get(k), put: (k, v) => { let m = store.get('*'); if (!m) store.set('*', (m = new Map())); m.set(k, v); mark('v', '*', k, v); flush(); } };

// ── the rooms ──
const objects = new Map();
function storageOf(name) {
  let m = store.get(name);
  if (!m) store.set(name, (m = new Map()));
  const put1 = (k, v) => { const kept = structuredClone(v); m.set(k, kept); mark('v', name, k, kept); };
  const del1 = (k) => { const had = m.delete(k); if (had) mark('v', name, k, undefined); return had; };
  return {
    async get(k) {
      if (!Array.isArray(k)) return structuredClone(m.get(k));
      return new Map(k.filter((x) => m.has(x)).map((x) => [x, structuredClone(m.get(x))]));
    },
    async put(k, v) { if (k && typeof k === 'object') for (const [a, b] of Object.entries(k)) put1(a, b); else put1(k, v); },
    async delete(k) { if (!Array.isArray(k)) return del1(k); let n = 0; for (const x of k) if (del1(x)) n++; return n; },
    async deleteAll() { for (const k of [...m.keys()]) del1(k); },
    async list({ prefix = '', limit = Infinity, startAfter = null, start = null, end = null, reverse = false } = {}) {
      const keys = [...m.keys()].filter((k) => k.startsWith(prefix) && (startAfter == null || k > startAfter) && (start == null || k >= start) && (end == null || k < end)).sort();
      if (reverse) keys.reverse();
      return new Map(keys.slice(0, limit).map((k) => [k, structuredClone(m.get(k))]));
    },
    async getAlarm() { return alarms.get(name) ?? null; },
    async setAlarm(at) { armAlarm(name, Number(at)); },
    async deleteAlarm() { armAlarm(name, null); },
    async sync() { flush(); },
  };
}
function armAlarm(name, at) {
  const o = objectOf(name);
  clearTimeout(o.timer);
  o.timer = null;
  if (at == null || !Number.isFinite(at)) { if (alarms.delete(name)) mark('a', name, '', undefined); return; }
  alarms.set(name, at);
  mark('a', name, '', at);
  o.timer = setTimeout(() => ring(name), Math.max(0, Math.min(2 ** 31 - 1, at - Date.now())));
}
async function ring(name, tries = 0) {
  const o = objectOf(name), at = alarms.get(name);
  if (at == null) return;
  if (at > Date.now() + 5) { armAlarm(name, at); return; }
  alarms.delete(name);
  mark('a', name, '', undefined);
  o.at = Date.now();
  try { await o.room.alarm?.(); } catch (e) {
    console.warn('[lan] alarm', name, e?.message ?? e);
    if (tries < 5 && !alarms.has(name)) { alarms.set(name, Date.now()); o.timer = setTimeout(() => ring(name, tries + 1), 2000 * (tries + 1)); }
  }
}
function objectOf(name) {
  let o = objects.get(name);
  if (o) return o;
  o = { name, sockets: new Set(), timer: null, at: Date.now(), auto: null, room: null };
  objects.set(name, o);
  const state = {
    id: { name, toString: () => name, equals: (x) => x?.name === name },
    storage: storageOf(name),
    acceptWebSocket(ws) { ws._room = o; o.sockets.add(ws); },
    getWebSockets: () => [...o.sockets],
    setWebSocketAutoResponse(p) { o.auto = p ? [String(p.request), String(p.response)] : null; },
    waitUntil(p) { Promise.resolve(p).catch((e) => console.warn('[lan]', name, e?.message ?? e)); },
    blockConcurrencyWhile: (fn) => fn(),
  };
  o.room = new Room(state, env);
  return o;
}
const env = {
  IDENTITY_MAX_TTL_S: String(TOKEN_TTL_S),
  ROOMS: {
    idFromName: (name) => ({ name: String(name), toString: () => String(name), equals: (x) => x?.name === String(name) }),
    get: (id) => ({ id, fetch: async (request, init) => { const o = objectOf(id.name); o.at = Date.now(); return o.room.fetch(request instanceof LanRequest && !init ? request : new LanRequest(request, init)); } }),
  },
};
/** A room nobody stands in for a while is let go; what it stored stays. */
function sweep() {
  const now = Date.now();
  for (const [name, o] of objects) if (!o.sockets.size && !alarms.has(name) && now - o.at > IDLE_MS) { clearTimeout(o.timer); objects.delete(name); }
}

// ── who plays: an address with a socket open, or a token taken lately (privateHost.mjs frontServer's law) ──
const live = new Map();       // connection -> its room socket
const players = new Map();    // connection -> address
const minted = new Map();
function who() {
  const now = Date.now(), open = new Set(players.values());
  for (const [a, at] of minted) if (now - at > TOKEN_TTL_S * 1000 && !open.has(a)) minted.delete(a);
  return new Set([...open, ...minted.keys()]);
}
const admits = (addr) => { const p = who(); return p.has(addr) || p.size < MAX; };

let mint = null;
async function keys() {
  let pair = ownKv.get('identity');
  if (!pair?.privateKey) {
    pair = await subtle.generateKey({ name: 'Ed25519' }, false, ['sign', 'verify']);
    ownKv.put('identity', { privateKey: pair.privateKey, publicKey: pair.publicKey });
  }
  env.IDENTITY_PUBLIC_KEY = _b64url.encode(new Uint8Array(await subtle.exportKey('raw', pair.publicKey)));
  const lastI = new Map();   // never the same bytes twice: the relay spends a signature once a room
  mint = async ({ s, n }) => {
    const nowS = Math.floor(Date.now() / 1000), last = lastI.get(s);
    let i = nowS;
    if (last !== undefined && i >= last) i = last - 1;
    if (i < nowS - 60) i = nowS;
    lastI.set(s, i);
    const claims = { s, n, k: 'guest' };
    return claimsValid({ ...claims, i, e: i + TOKEN_TTL_S }) ? mintToken(claims, pair.privateKey, { subtle, nowS: i, ttlS: TOKEN_TTL_S }) : null;
  };
}

// ── the words with LanServer.java ──
let line = null;
const say = (s) => { try { line?.send(s); } catch { /* the line is down: its sockets go with it */ } };
const answer = (id, status, body) => say(`P${id}\n${status}\n${JSON.stringify(body)}`);

async function ask(id, m) {
  if (m.path.startsWith('/private/info')) { answer(id, 200, { ok: true, name: NAME, players: who().size, max: MAX }); return; }
  if (m.method === 'POST' && m.path.startsWith('/private/token')) {
    if (!admits(m.addr)) { answer(id, 503, { error: 'full' }); return; }
    let b = null;
    try { b = JSON.parse(m.body); } catch { /* refused below */ }
    const tok = b && typeof b.s === 'string' && typeof b.n === 'string' ? await mint({ s: b.s, n: b.n }).catch(() => null) : null;
    if (!tok) { answer(id, 400, { error: 'bad name' }); return; }
    minted.set(m.addr, Date.now());
    answer(id, 200, { tok });
    return;
  }
  answer(id, 404, { error: 'no such path' });
}
async function open(id, m) {
  if (!admits(m.addr)) { say(`R${id}\n503\n{"error":"full"}`); return; }
  players.set(id, m.addr);
  let res = null;
  try { res = await relay.fetch(new LanRequest(`http://lan${m.path}`, { headers: { Upgrade: 'websocket' } }), env); } catch (e) { console.warn('[lan] open', e?.message ?? e); }
  const ws = res?.webSocket?._server;
  if (!ws) { players.delete(id); say(`R${id}\n${res?.status ?? 500}\n${res ? await res.text().catch(() => '') : ''}`); return; }
  if (!players.has(id)) { leave(id, ws, 1006, ''); return; }   // gone while its room was being found
  live.set(id, ws);
  ws._id = id;
  say(`A${id}\n`);
  for (const d of ws._early) say(`M${id}\n${d}`);
  ws._early.length = 0;
  if (ws._gone) say(`X${id}\n${ws._gone.join(' ')}`);
}
function leave(id, ws, code, reason) {
  players.delete(id);
  live.delete(id);
  if (!ws || ws.readyState !== 1) return;
  ws.readyState = 3;
  const o = ws._room;
  o?.sockets.delete(ws);
  if (o) { o.at = Date.now(); Promise.resolve(o.room.webSocketClose(ws, code, reason, code === 1000)).catch((e) => console.warn('[lan] close', e?.message ?? e)); }
}
function hear(text) {
  const at = text.indexOf('\n'), kind = text[0], id = text.slice(1, at), body = text.slice(at + 1);
  if (kind === 'M') {
    const ws = live.get(id), o = ws?._room;
    if (!o || ws.readyState !== 1) return;
    if (o.auto && body === o.auto[0]) { ws.send(o.auto[1]); return; }
    o.at = Date.now();
    Promise.resolve(o.room.webSocketMessage(ws, body)).catch((e) => console.warn('[lan] message', e?.message ?? e));
  } else if (kind === 'O') open(id, JSON.parse(body));
  else if (kind === 'H') ask(id, JSON.parse(body)).catch(() => answer(id, 500, { error: 'failed' }));
  else if (kind === 'C') { const sp = body.indexOf(' '); leave(id, live.get(id), Number(body.slice(0, sp)) || 1006, body.slice(sp + 1)); }
}
function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/lan/host?k=${args.get('k') ?? ''}`);
  ws.onopen = () => { line = ws; tell(true); };
  ws.onmessage = (e) => hear(e.data);
  ws.onclose = () => {
    if (line === ws) line = null;
    for (const [id, s] of [...live]) leave(id, s, 1006, '');
    players.clear();
    setTimeout(connect, 1000);
  };
}
let told = '';
function tell(again = false) {
  const s = JSON.stringify({ players: who().size, max: MAX });
  if (line && (again || s !== told)) { told = s; say(`S0\n${s}`); }
}
(async () => {
  try {
    db = await openDb();
    await loadDb();
    await keys();
  } catch (e) {
    const why = subtle ? `This phone's Android System WebView is too old to host. Update it in the Play Store. (${e?.message ?? e})` : 'Hosting needs a newer Android System WebView.';
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/lan/host?k=${args.get('k') ?? ''}`);
    ws.onopen = () => ws.send(`E0\n${why}`);
    return;
  }
  for (const name of alarms.keys()) armAlarm(name, alarms.get(name));   // what the rooms were waiting for when the world closed
  setInterval(flush, FLUSH_MS);
  setInterval(sweep, 30_000);
  setInterval(tell, 1000);
  connect();
})();
