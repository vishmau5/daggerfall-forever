// @ts-check
// PC DESKTOP PORT FIT (Daggerfall Ultimate): applied only inside the desktop Electron shell (`window.daggerShell`).
// Hard-removes any in-game touch overlay (`#touch-ui`), keeps desktop cursor/hover ergonomics crisp across
// Build Mode, Aetherium Circuits, Command/Dwemer bars, Tool Strip, and HUD buttons, and avoids mobile touch bloat.
// Pure leaf module (zero imports) so boot1.test.js static graph remains untouched.

const STYLE_ID = 'dff-pc-desktop-fit';

const PC_DESKTOP_CSS = `
html.dff-pc #touch-ui { display: none !important; pointer-events: none !important; visibility: hidden !important; }
html.dff-pc #dff-build-bar,
html.dff-pc #dff-place-bar { font-size: 13px; padding: 7px 10px; box-shadow: 0 6px 22px rgba(0,0,0,.62); }
html.dff-pc #dff-build-bar button,
html.dff-pc #dff-place-bar button { cursor: pointer; min-height: 30px; padding: 4px 10px; transition: border-color 100ms, background-color 100ms, color 100ms; }
html.dff-pc #dff-build-bar button:hover,
html.dff-pc #dff-place-bar button:hover { border-color: #f0cf85 !important; filter: brightness(1.14); }
html.dff-pc .cmdbar { width: min(440px, calc(100vw - 32px)); padding: 5px 6px 6px; }
html.dff-pc .cmdbar button { min-height: 32px; padding: 3px 6px; font-size: 12.5px; cursor: pointer; }
html.dff-pc .cmdbar button:not([disabled]):hover { border-color: #e6c07b; color: #f6e7b8; background: rgba(54,60,72,.92); }
html.dff-pc .toolrow button { cursor: pointer; transition: transform 80ms, border-color 80ms; }
html.dff-pc .toolrow button:hover { border-color: #e6c07b; transform: translateY(-2px); }
html.dff-pc .town-open { min-height: 36px; padding: 4px 12px; cursor: pointer; }
html.dff-pc .town-open:hover { border-color: #f0cf85; color: #f6e7b8; }
`;

/**
 * Attach the PC desktop cross-platform LAN bridge (`window.__dffLan`) backed by `daggerShell.lan`
 * so the in-game Main Menu `Play LAN` screen works identically on PC and Android with zero restarts.
 * @param {any} [win=globalThis.window]
 * @returns {boolean}
 */
export function installPcLanBridge(win = globalThis.window) {
  const api = win?.daggerShell?.lan;
  if (!api || win?.DffAndroid) return false;
  const NAME_KEY = 'dff.pc.lanname';
  const readState = () => {
    try { return api.state?.() ?? null; } catch { return null; }
  };
  const syncUrl = () => {
    try {
      const url = typeof api.serverUrl === 'function' ? api.serverUrl() : (readState()?.serverUrl ?? null);
      win.__dffPrivateServer = url || null;
    } catch { /* ignore */ }
  };
  syncUrl();
  if (!win.__dffLan) {
    win.__dffLan = {
      mode: () => readState()?.mode ?? null,
      status: () => {
        const st = readState();
        if (st?.serverUrl) win.__dffPrivateServer = st.serverUrl;
        return st?.status ?? { open: false, ready: false, name: '', port: 7777, error: '', ips: [], state: { players: 0, max: 10 } };
      },
      list: () => readState()?.worlds ?? [],
      find: (on) => { try { api.find?.(!!on); } catch { /* ignore */ } },
      ask: (host, port) => api.ask?.(host, port) ?? null,
      keptName: () => {
        try {
          const kept = win.localStorage?.getItem?.(NAME_KEY);
          if (kept) return kept;
        } catch { /* ignore */ }
        const hn = readState()?.hostName || 'PC';
        return `${hn} world`;
      },
      host: (name) => {
        const clean = String(name || '').trim().slice(0, 48);
        try { if (clean) win.localStorage?.setItem?.(NAME_KEY, clean); } catch { /* ignore */ }
        const res = api.host?.(clean) ?? { error: 'LAN host unavailable.' };
        syncUrl();
        return res;
      },
      join: async (host, port, name) => {
        const res = await api.join?.(host, port, name);
        syncUrl();
        return !!(res && (res === true || res.ok));
      },
      leave: () => {
        try { api.leave?.(); } catch { /* ignore */ }
        win.__dffPrivateServer = null;
      },
    };
  }
  return true;
}

/**
 * Tag `document.documentElement` with `dff-pc`, inject desktop-fit CSS, and attach the PC LAN bridge
 * when running in the PC desktop shell. No-op on Android (`DffAndroid`) or mobile web browsers.
 * @param {any} [win=globalThis.window]
 * @param {Document | null} [doc=globalThis.document]
 * @returns {boolean}
 */
export function installPcDesktopFit(win = globalThis.window, doc = globalThis.document) {
  if (!win?.daggerShell || win?.DffAndroid || !doc?.documentElement) return false;
  installPcLanBridge(win);
  doc.documentElement.classList.add('dff-pc');
  if (doc.getElementById?.(STYLE_ID)) return true;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = PC_DESKTOP_CSS;
  (doc.head ?? doc.body ?? doc.documentElement).append(style);
  return true;
}

export const PC_FIT_STYLE_ID = STYLE_ID;
