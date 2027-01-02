// @ts-check
// CREATION KIT PRO — LIVE PLAYTEST DEBUG BAR (Daggerfall Ultimate):
// Collapsible RPG Maker F9 / Unity Inspector bar shown during `▶ Test` mode:
//   - Live Variable Inspector & Editor
//   - Live Quest Stage Inspector
//   - Live Event Trace Log
//   - 1-Click Quick Return to Creation Kit

const STYLE_ID = 'dff-kit-debug-style';

function ensureStyles(/** @type {Document} */ doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    #dff-kit-dbg {
      position: fixed; top: 8px; left: 8px; z-index: 35; max-width: 340px;
      background: rgba(16, 18, 22, 0.92); border: 1px solid rgba(206, 166, 86, 0.65);
      border-radius: 6px; color: #f0e4cd; font: 12px/1.35 sans-serif;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
    }
    #dff-kit-dbg header {
      display: flex; align-items: center; gap: 6px; padding: 5px 8px;
      border-bottom: 1px solid rgba(206, 166, 86, 0.3); cursor: pointer;
    }
    #dff-kit-dbg header b { color: #ffe28a; flex: 1; font-size: 12px; }
    #dff-kit-dbg button {
      background: #272c35; border: 1px solid rgba(206, 166, 86, 0.45); color: #f4e6ca;
      border-radius: 4px; padding: 2px 7px; font-size: 11px; cursor: pointer;
    }
    #dff-kit-dbg button:hover { border-color: #ffe28a; }
    #dff-kit-dbg .kd-body { padding: 6px 8px; max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
    #dff-kit-dbg .kd-sec { border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 5px; }
    #dff-kit-dbg .kd-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 2px 0; }
    #dff-kit-dbg .kd-log { font-family: monospace; font-size: 10.5px; color: #a8e6a3; max-height: 80px; overflow-y: auto; }
  `;
  doc.head.appendChild(s);
}

/**
 * Create the collapsible Live Playtest Debug Bar.
 * @param {{
 *   modName: string,
 *   vars: () => Array<{ id: string, name: string, value: number }>,
 *   setVar: (id: string, val: number) => void,
 *   quests: () => Array<{ id: string, name: string, state: string }>,
 *   onReturn: () => void,
 *   doc?: Document,
 * }} o
 */
export function createKitDebugBar(o) {
  const doc = o.doc ?? globalThis.document;
  if (!doc) return { trace() {}, refresh() {}, dispose() {} };
  ensureStyles(doc);
  let open = false;
  const traces = /** @type {string[]} */ ([]);
  const root = doc.createElement('aside');
  root.id = 'dff-kit-dbg';
  doc.body.appendChild(root);

  function render() {
    root.innerHTML = '';
    const head = doc.createElement('header');
    const title = doc.createElement('b');
    title.textContent = `Kit Debug: ${o.modName}`;
    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.textContent = open ? 'Hide' : 'Inspect';
    toggleBtn.onclick = (e) => { e.stopPropagation(); open = !open; render(); };
    const backBtn = doc.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = 'Back to Kit';
    backBtn.onclick = (e) => { e.stopPropagation(); o.onReturn(); };
    head.append(title, toggleBtn, backBtn);
    root.appendChild(head);
    if (!open) return;

    const body = doc.createElement('div');
    body.className = 'kd-body';

    const vars = o.vars();
    if (vars.length) {
      const sec = doc.createElement('div');
      sec.className = 'kd-sec';
      sec.innerHTML = '<b>Variables</b>';
      for (const v of vars) {
        const row = doc.createElement('div');
        row.className = 'kd-row';
        const lbl = doc.createElement('span');
        lbl.textContent = `${v.name}: ${v.value}`;
        const minus = doc.createElement('button'); minus.type = 'button'; minus.textContent = '-1';
        minus.onclick = () => { o.setVar(v.id, v.value - 1); render(); };
        const plus = doc.createElement('button'); plus.type = 'button'; plus.textContent = '+1';
        plus.onclick = () => { o.setVar(v.id, v.value + 1); render(); };
        row.append(lbl, minus, plus);
        sec.appendChild(row);
      }
      body.appendChild(sec);
    }

    const qs = o.quests();
    if (qs.length) {
      const sec = doc.createElement('div');
      sec.className = 'kd-sec';
      sec.innerHTML = '<b>Quests</b>';
      for (const q of qs) {
        const row = doc.createElement('div');
        row.className = 'kd-row';
        row.textContent = `${q.name} [${q.state}]`;
        sec.appendChild(row);
      }
      body.appendChild(sec);
    }

    const logSec = doc.createElement('div');
    logSec.className = 'kd-sec';
    logSec.innerHTML = '<b>Event Trace</b>';
    const logBox = doc.createElement('div');
    logBox.className = 'kd-log';
    logBox.textContent = traces.length ? traces.slice(-8).join('\n') : '(no events yet)';
    logSec.appendChild(logBox);
    body.appendChild(logSec);

    root.appendChild(body);
  }

  render();
  return {
    trace(/** @type {string} */ msg) {
      traces.push(msg);
      if (traces.length > 40) traces.shift();
      if (open) render();
    },
    refresh: render,
    dispose() { root.remove(); },
  };
}
