// CO-OP BUS: what the players of a private server tell each other that the relay has no word for - a pause, a slowed
// moment, a home's furniture, a small dungeon, the fallen star. It rides the hub's link, where everyone on the server
// is, and only where the relay says it carries it (`coop` in its welcome): the public servers never see a word of it.
const PIECE = 6000;      // characters of a long word sent in one frame (a frame holds 16 KiB, and quotes double in it)
const PIECES_MAX = 100;
const GAP_MS = 110;      // between frames - under the relay's rate
const HI_MS = 4000;
const GONE_MS = 14000;
const QUEUE_MAX = 400;

let _link = null;
let _id = '';
let _name = '';
let _hiAt = -Infinity;
let _sentAt = -Infinity;
let _seq = 0;
let _upAt = null;
const _run = Math.random().toString(36).slice(2, 10);   // this page's own: the id outlives a reload, what the page heard does not
const _queue = [], _now = [];
const _on = new Map();
const _joins = new Set();
const _peers = new Map();
const _parts = new Map();

/** Whether this page plays co-op on a private server whose relay carries these words. */
export const coopOn = () => !!_link && _link.coopOk === true;
/** Whether this page plays on a private server at all, whatever its relay carries: its pauses are its own to have. */
export const coopGame = () => !!_link;
/** The server answered, and it is one from before these words: the host has not restarted it since the update. */
export const coopStale = () => !!_link && _link.coopOk === false && _link.status === 'open';
export const coopId = () => _id;
export const coopPeers = () => [..._peers.keys()];
export const coopHas = (id) => _peers.has(id);
export const coopNameOf = (id) => _peers.get(id)?.name || 'Your friend';
/** How long this page has been on the bus, ms. */
export const coopUpFor = (now) => (_upAt == null ? 0 : now - _upAt);
/** Whether of everyone here my id is the lowest - who does a job that one alone may do. */
export const coopLowest = () => coopPeers().every((p) => _id < p);

export function coopOnWord(kind, fn) {
  _on.set(kind, fn);
}
/** Told of each player come: say what you hold again. */
export function coopOnJoin(fn) {
  _joins.add(fn);
}

export function coopSend(kind, data) {
  if (!coopOn()) return false;
  const word = JSON.stringify({ k: kind, d: data ?? null });
  if (word.length <= PIECE) {
    _queue.push({ w: word });
  } else {
    const n = Math.ceil(word.length / PIECE);
    if (n > PIECES_MAX) return false;
    const m = ++_seq;
    for (let i = 0; i < n; i++) _queue.push({ m, i, n, w: word.slice(i * PIECE, (i + 1) * PIECE) });
  }
  if (_queue.length > QUEUE_MAX) _queue.splice(0, _queue.length - QUEUE_MAX);
  return true;
}
/** A word that cannot wait behind a home's furniture. */
export function coopSendNow(kind, data) {
  if (!coopOn()) return false;
  _now.push({ w: JSON.stringify({ k: kind, d: data ?? null }) });
  if (_now.length > QUEUE_MAX) _now.shift();
  return true;
}

function met(id, now, name = null, run = null) {
  const was = _peers.get(id);
  _peers.set(id, { at: now, name: name || was?.name || '', run: run ?? was?.run ?? null });
  if (was && (run == null || was.run == null || was.run === run)) return;
  _parts.delete(id);   // come, or come back by a reload before they were missed: they know nothing yet
  _hiAt = -Infinity;   // so they hear of me at once
  for (const fn of _joins) {
    try {
      fn(id);
    } catch (e) {
      console.warn('[coop] join', e?.message ?? e);
    }
  }
}
function word(id, text) {
  let m = null;
  try {
    m = JSON.parse(text);
  } catch {
    return;
  }
  const fn = _on.get(m?.k);
  if (!fn) return;
  try {
    fn(id, m.d);
  } catch (e) {
    console.warn('[coop]', m.k, e?.message ?? e);
  }
}
export function coopHear(id, d, now = performance.now()) {
  if (typeof id !== 'string' || !id || id === _id || !d || typeof d.w !== 'string') return;
  let hi = null;
  if (d.m == null && d.w.startsWith('{"k":"hi"')) {
    try {
      hi = JSON.parse(d.w).d;
    } catch {
      return;
    }
  }
  met(id, now, typeof hi?.n === 'string' ? hi.n.slice(0, 40) : null, typeof hi?.r === 'string' ? hi.r.slice(0, 16) : null);
  if (hi) return;
  if (d.m == null) {
    word(id, d.w);
    return;
  }
  const { m, i, n } = d;
  if (![m, i, n].every(Number.isSafeInteger) || n < 2 || n > PIECES_MAX || i < 0 || i >= n) return;
  let mine = _parts.get(id);
  if (!mine) _parts.set(id, (mine = new Map()));
  let p = mine.get(m);
  if (!p) {
    mine.set(m, (p = { got: 0, w: new Array(n).fill(null) }));
    if (mine.size > 8) mine.delete(mine.keys().next().value);
  }
  if (p.w.length !== n || p.w[i] != null) return;
  p.w[i] = d.w;
  if (++p.got < n) return;
  mine.delete(m);
  word(id, p.w.join(''));
}

export function coopAttach(link, { id, name = '' }) {
  _link = link;
  _id = id;
  _name = name;
  link.onCoop = (from, d) => coopHear(from, d);
}
/** Each frame: the hello, the queue, and who has gone. */
export function coopPump(now = performance.now()) {
  if (!coopOn()) {
    _upAt = null;
    _queue.length = _now.length = 0;
    return;
  }
  _upAt ??= now;
  for (const [id, p] of _peers) {
    if (now - p.at > GONE_MS) {
      _peers.delete(id);
      _parts.delete(id);
    }
  }
  if (now - _hiAt >= HI_MS) {
    _hiAt = now;
    coopSendNow('hi', { n: _name, r: _run });
  }
  const q = _now.length ? _now : _queue;
  if (!q.length || now - _sentAt < GAP_MS) return;
  _sentAt = now;
  if (_link.sendCoop(q[0])) q.shift();
}
export function _resetCoopBusForTests() {
  _link = null;
  _id = '';
  _upAt = null;
  _hiAt = _sentAt = -Infinity;
  _queue.length = _now.length = 0;
  _on.clear();
  _joins.clear();
  _peers.clear();
  _parts.clear();
}
