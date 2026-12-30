// PLAY LAN (Daggerfall Ultimate, Android): the front door's own page to open this phone's world to the Wi-Fi or walk into a
// friend's, as Minecraft PE has it - then a character is picked and the game starts there, with no restart between. The
// app does the work (android/web/android.js __dffLan over LanServer.java); on any other device there is no such door.
import { t } from '../systems/textManager.js';

const lan = () => /** @type {any} */ (globalThis).__dffLan ?? null;
/** Whether this device plays over a LAN - its front door drawn, its styles stand. */
export const lanDoorOn = () => { if (!lan()) return false; styled(); return true; };
export const lanDoorWord = () => (lan()?.mode() ? t('menu.rail.lanOn', 'LAN: on') : t('menu.rail.lan', 'Play LAN'));   // a small screen hides the line under it
/** What the front door says under the word: where this phone plays now. */
export const lanDoorSub = () => {
  const m = lan()?.mode();
  return !m ? t('menu.lan.sub', 'Host or join on the same Wi-Fi') : m.mode === 'host' ? t('menu.lan.subHost', 'Your world is open: {name}', { name: m.name ?? '' }) : t('menu.lan.subJoin', 'Joined: {name}', { name: m.name || m.host });
};

const CSS = `
.lan-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; align-items: start; }
.lan-two .card { margin: 0; }
.lan-in { display: flex; gap: 8px; margin: 0 0 12px; }
.lan-in input { flex: 1 1 0; min-width: 0; min-height: 44px; box-sizing: border-box; padding: 8px 12px; font: inherit; font-size: 16px; color: inherit; background: rgba(0,0,0,.28); border: 1px solid currentColor; border-radius: 4px; }
.lan-world { display: flex; width: 100%; min-height: 52px; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 8px; text-align: left; }
.lan-world span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lan-world span:last-child { flex: none; opacity: .75; font-size: .85em; }
.lan-say { min-height: 1.2em; }
`;
// a phone held sideways: five doors in two rows and the foot in one, so nothing on the front door waits under a scroll
const DOOR_CSS = `
@media (max-height: 500px) and (min-width: 600px) {
  .px-home:not(.px-over) .px-menu[data-level="offline"] { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; width: min(860px, 94vw); max-width: none; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] .doorbtn { width: auto; min-width: 0; min-height: 46px; margin: 0; padding: 4px 8px; grid-column: span 2; justify-content: center; text-align: center; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] .door-continue, .px-home:not(.px-over) .px-menu[data-level="offline"] .door-lan { grid-column: span 3; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] .door-lan { order: -1; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] .door-continue { order: -2; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] .door-name { font-size: 20px; letter-spacing: .1em; white-space: nowrap; }
  .px-home:not(.px-over) .px-menu[data-level="offline"] :is(.door-sub, .px-c) { display: none; }
  .px-home:not(.px-over):not(.px-title) .px-wordmark .brand-text { font-size: 42px; }
  .px-home:not(.px-over):not(.px-title) .px-stage { padding-top: 12px; gap: 8px; }
  .px-home:not(.px-over) .px-foot { flex-wrap: nowrap; gap: 6px; padding: 8px 10px; }
  .px-home:not(.px-over) .px-foot .px-about { padding: 6px 9px; font-size: 13px; letter-spacing: .06em; text-indent: 0; white-space: nowrap; }
  .px-home:not(.px-over) .px-foot .px-build { display: none; }
  .px-home:not(.px-over) :is(.px-footleft, .px-footright) { flex-wrap: nowrap; gap: 6px; max-width: none; }
}
`;
function styled() {
  if (typeof document === 'undefined' || !document.head || document.getElementById('lan-pane-css')) return;
  const s = document.createElement('style');
  s.id = 'lan-pane-css';
  s.textContent = CSS + DOOR_CSS;
  document.head.append(s);
}
let timer = null, said = '';

/**
 * @param {HTMLElement} body
 * @param {{ el: Function, acts: Function, go: (id: string) => void, render: () => void, isCurrent: () => boolean, saved: () => any }} door
 */
export function drawLanPane(body, { el, acts, go, render, isCurrent, saved }) {
  const L = lan();
  if (!L) return;
  styled();
  const now = L.mode();
  const say = el('p', 'meta lan-say', said);
  said = '';
  const field = (value, hint, word, act) => {
    const row = el('div', 'lan-in'), input = el('input'), b = el('button', 'act primary', word);
    input.type = 'text'; input.value = value; input.placeholder = hint; input.maxLength = 60; input.autocapitalize = 'off'; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('aria-label', hint);
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') act(input.value.trim()); });   // typed here, never the menu's keys
    b.onclick = () => act(input.value.trim());
    row.append(input, b);
    return row;
  };
  let joining = false;
  const join = async (host, port, name) => {
    if (joining) return;
    joining = true;
    try {
      const ok = await L.join(host, port, name);
      if (!ok) said = t('menu.lan.noWay', 'Could not reach that world. Try again.');
    } catch {
      said = t('menu.lan.noWay', 'Could not reach that world. Try again.');
    } finally {
      joining = false;
      render();
    }
  };

  let tick = () => {};
  if (now) {
    // in a world: who plays, and the character to play there
    const c = el('div', 'card'), line = el('p', 'meta', '');
    c.append(el('h3', null, now.name || now.host || ''), line);
    c.append(el('p', 'meta', t('menu.lan.pick', 'Now choose your character:')));
    c.append(acts([
      ...(saved() ? [{ label: t('menu.rail.continue', 'Continue'), primary: true, onClick: () => go('continue') }] : []),
      { label: t('menu.rail.load', 'Load Game'), onClick: () => go('load') },
      { label: t('menu.rail.new', 'New Game'), primary: !saved(), onClick: () => go('new') },
      { label: now.mode === 'host' ? t('menu.lan.close', 'Close world') : t('menu.lan.leave', 'Leave'), onClick: () => { L.leave(); render(); } },
    ]));
    body.append(c, say);
    tick = () => {
      if (now.mode !== 'host') {
        const w = L.list().find((x) => x.host === now.host);
        line.textContent = w ? t('menu.lan.seen', 'The world is open: {n} of {max} playing.', { n: w.card?.state?.players ?? 0, max: w.card?.state?.max ?? 10 })
          : t('menu.lan.unseen', 'Joined. If the host closed the game, you wait until they open it again.');
        return;
      }
      const s = L.status();
      line.textContent = s.error ? s.error : !s.ready ? t('menu.lan.opening', 'Opening your world...')
        : `${t('menu.lan.open', 'Your world is open: {n} of {max} playing.', { n: s.state?.players ?? 0, max: s.state?.max ?? 10 })} ${s.ips?.length ? t('menu.lan.how', 'Friends tap Play LAN, then your world. Address: {ip}', { ip: s.ips.join(', ') }) : t('menu.lan.noWifi', 'No Wi-Fi yet: join one, or turn on your hotspot.')}`;
    };
  } else {
    const two = el('div', 'lan-two');
    const h = el('div', 'card');
    h.append(el('h3', null, t('menu.lan.host', 'Host')), el('p', 'meta', t('menu.lan.hostNote', 'Open your world to friends on the same Wi-Fi or on your hotspot.')));
    h.append(field(L.keptName(), t('menu.lan.name', 'Name of your world'), t('menu.lan.openIt', 'Open'), (name) => {
      const s = L.host(name.slice(0, 40) || L.keptName());
      if (s?.error) { L.leave(); said = s.error; }
      render();
    }));
    const j = el('div', 'card'), list = el('div'), note = el('p', 'meta', '');
    j.append(el('h3', null, t('menu.lan.join', 'Join')), note, list);
    j.append(field('', t('menu.lan.address', 'Or type an address'), t('menu.lan.join', 'Join'), async (text) => {
      const cleaned = text.replace(/^(?:wss?|https?):\/\//, '').replace(/\/.*$/, '');
      const m = /^\[([0-9a-fA-F:.]+)\](?::(\d{1,5}))?$/.exec(cleaned) ?? /^([A-Za-z0-9.-]+)(?::(\d{1,5}))?$/.exec(cleaned);
      if (!m) { say.textContent = t('menu.lan.badAddress', 'That does not look like an address, such as 192.168.43.1.'); return; }
      const port = m[2] ? Number(m[2]) : 7777;
      if (!(port >= 1 && port <= 65535)) { say.textContent = t('menu.lan.badAddress', 'That does not look like an address, such as 192.168.43.1.'); return; }
      say.textContent = t('menu.lan.looking', 'Looking for worlds on this Wi-Fi...');
      const card = await L.ask(m[1], port);
      if (!card) { say.textContent = t('menu.lan.noAnswer', 'No world answers at {ip}. Is the host\'s game open on screen, on the same Wi-Fi?', { ip: m[1] }); return; }
      await join(m[1], port, card.name || m[1]);
    }));
    two.append(j, h);
    body.append(two, say);
    let shown = null;
    const since = Date.now();
    tick = () => {
      const worlds = L.list(), key = JSON.stringify(worlds);
      note.textContent = worlds.length ? t('menu.lan.found', 'Worlds on this Wi-Fi:') : Date.now() - since < 12000 ? t('menu.lan.looking', 'Looking for worlds on this Wi-Fi...')
        : t('menu.lan.none', 'No worlds found. Use the same Wi-Fi, and keep the host\'s game open on screen. If the Wi-Fi blocks it, use a hotspot.');
      if (key === shown) return;
      shown = key;
      list.replaceChildren(...worlds.map((w) => {
        const s = w.card?.state ?? {}, name = String(w.card?.name || w.host), full = s.players >= s.max;
        const b = el('button', 'act lan-world');
        b.append(el('span', null, name), el('span', null, full ? t('menu.lan.full', 'full') : `${s.players ?? 0}/${s.max ?? 10}`));
        b.disabled = full;
        b.onclick = () => join(w.host, Number(w.card?.port) || 7777, name);
        return b;
      }));
    };
  }
  clearInterval(timer);
  L.find(true);
  tick();
  timer = setInterval(() => {
    if (body.isConnected && isCurrent()) { tick(); return; }
    clearInterval(timer);
    timer = null;
    L.find(false);   // the page was left: the search ends with it
  }, 1000);
}
