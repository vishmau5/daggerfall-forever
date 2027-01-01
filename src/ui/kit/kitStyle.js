// @ts-check
// THE CREATION KIT, THE LOOK (Daggerfall Ultimate): an editor's four panes - objects, the render window, properties, console - sized for
// a phone held sideways first, and roomier where there is room.
import { PIXEL_STACK } from '../pixelifyFive.js';
export const KIT_CSS = `
#kit { position: fixed; inset: 0; z-index: 60; font-family: ${PIXEL_STACK}; font-size: 14px; color: #d8d2c0; -webkit-font-smoothing: none; pointer-events: none; --b: #3a3d44; --p: #1b1d22; --gold: #e0b03a; user-select: none; -webkit-user-select: none; }
#kit * { box-sizing: border-box; }
#kit canvas.k-over { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; pointer-events: auto; }
#kit button, #kit input, #kit textarea, #kit select { font: inherit; color: inherit; }
#kit .k-top, #kit .k-left, #kit .k-right, #kit .k-main, #kit .k-foot, #kit .k-sheet, #kit .k-tools, #kit .k-step { pointer-events: auto; }
#kit .k-top { position: absolute; left: 0; right: 0; top: 0; height: 42px; display: flex; align-items: center; gap: 4px; padding: 3px max(6px, env(safe-area-inset-right, 0px)) 3px max(6px, env(safe-area-inset-left, 0px)); background: #24272e; border-bottom: 1px solid #000; }
#kit .k-name { flex: 1; min-width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--gold); padding: 0 6px; }
#kit .k-b { min-height: 36px; min-width: 36px; padding: 4px 10px; background: #30343c; border: 1px solid #454a55; border-radius: 3px; cursor: pointer; white-space: nowrap; }
#kit .k-b:disabled { opacity: .4; } #kit .k-b.on { background: #4b4430; border-color: var(--gold); color: #ffe9a8; } #kit .k-b.main { background: #2f5a3a; border-color: #58b84a; color: #e6ffe0; } #kit .k-b.bad { border-color: #a04838; color: #f0a898; }
#kit .k-b:focus-visible, #kit .k-row:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }
#kit .k-left, #kit .k-right { position: absolute; top: 42px; bottom: 30px; background: var(--p); display: flex; flex-direction: column; min-height: 0; }
#kit .k-left { left: 0; width: var(--lw); border-right: 1px solid #000; padding-left: env(safe-area-inset-left, 0px); } #kit .k-right { right: 0; width: var(--rw); border-left: 1px solid #000; padding-right: env(safe-area-inset-right, 0px); }
#kit .k-main { position: absolute; top: 42px; bottom: 30px; left: var(--lw); right: var(--mr, 0px); background: #15171b; overflow: auto; padding: 10px 12px 30px; overscroll-behavior: contain; }
#kit .k-foot { position: absolute; left: 0; right: 0; bottom: 0; height: 30px; background: #24272e; border-top: 1px solid #000; display: flex; align-items: center; gap: 10px; padding: 0 12px; font-size: 13px; cursor: pointer; overflow: hidden; white-space: nowrap; }
#kit .k-foot.open { height: min(190px, 45%); display: block; overflow: auto; white-space: normal; padding: 6px 12px; cursor: default; }
#kit .k-msg { display: flex; gap: 8px; padding: 5px 0; border-bottom: 1px solid #2c2f36; width: 100%; background: none; border-width: 0 0 1px; text-align: left; cursor: pointer; } #kit .k-bad { color: #f0907c; } #kit .k-warn { color: #e8c76a; } #kit .k-ok { color: #8fd08a; }
#kit .k-tabs { display: flex; flex: none; } #kit .k-tabs button { flex: 1; min-height: 36px; background: #22252b; border: 0; border-bottom: 2px solid transparent; cursor: pointer; padding: 2px; } #kit .k-tabs button.on { border-color: var(--gold); color: #ffe9a8; background: var(--p); }
#kit .k-find { flex: none; margin: 6px; width: auto !important; min-height: 34px; padding: 4px 8px; }
#kit input, #kit textarea, #kit select { background: #0f1114; border: 1px solid #454a55; border-radius: 3px; min-height: 36px; padding: 5px 8px; width: 100%; user-select: text; -webkit-user-select: text; }
#kit textarea { min-height: 58px; resize: vertical; line-height: 1.35; } #kit input[type=checkbox] { width: 20px; min-height: 20px; height: 20px; accent-color: var(--gold); flex: none; } #kit input[type=range] { padding: 0; accent-color: var(--gold); }
#kit .k-list { flex: 1; overflow: auto; min-height: 0; overscroll-behavior: contain; }
#kit .k-row { display: flex; align-items: center; width: 100%; min-height: 34px; gap: 6px; padding: 3px 8px; background: none; border: 0; border-bottom: 1px solid #24272d; text-align: left; cursor: pointer; } #kit .k-row.in { padding-left: 22px; } #kit .k-row.on { background: #3a3526; color: #ffe9a8; } #kit .k-row.head { background: #22252b; font-weight: bold; }
#kit .k-row span:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #kit .k-row i { font-style: normal; opacity: .6; font-size: 12px; }
#kit h3 { margin: 0 0 6px; font-size: 16px; color: var(--gold); font-weight: bold; } #kit h4 { margin: 14px 0 6px; font-size: 14px; color: #c9b88a; font-weight: bold; } #kit p { margin: 4px 0 8px; line-height: 1.4; opacity: .8; }
#kit .k-f { display: grid; grid-template-columns: minmax(84px, 34%) 1fr; gap: 6px 8px; align-items: center; margin: 5px 0; } #kit .k-f.wide { grid-template-columns: 1fr; gap: 3px; } #kit .k-f > label { opacity: .85; }
#kit .k-two { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; } #kit .k-two > * { flex: 1 1 48px; min-width: 0; } #kit .k-right input[type=number] { padding: 4px 5px; } #kit .k-two > .k-b { flex: 0 1 auto; } #kit .k-two > .k-pick { flex: 1 1 60px; width: auto; }
#kit .k-pick { text-align: left; overflow: hidden; text-overflow: ellipsis; width: 100%; background: #0f1114; } #kit .k-pick.none { color: #f0907c; }
#kit .k-card { background: #1f2228; border: 1px solid var(--b); border-left: 3px solid #6d6138; border-radius: 3px; padding: 8px 10px; margin: 8px 0; } #kit .k-card > header { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; } #kit .k-card > header b { flex: 1; color: #ffe9a8; }
#kit .k-card .k-card { border-left-color: #3f6f8a; background: #1a1d22; } #kit .k-word { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 4px 0; padding: 4px 6px; background: #15171b; border-radius: 3px; } #kit .k-word > .k-say { flex: 1 1 120px; } #kit .k-word > * { flex: 1 1 110px; min-width: 0; } #kit .k-word > .k-x { flex: none; }
#kit .k-tree { border-left: 2px solid #3f6f8a; margin-left: 8px; padding-left: 10px; }
#kit .k-tools { position: absolute; left: calc(var(--lw) + 6px); top: 48px; display: flex; flex-wrap: wrap; gap: 4px; max-width: calc(100% - var(--lw) - var(--rw) - 12px); } #kit .k-tools .k-b { background: rgba(36,39,46,.88); min-width: 40px; }
#kit .k-step { position: absolute; left: calc(var(--lw) + 6px); bottom: 36px; display: flex; flex-wrap: wrap; gap: 4px; max-width: calc(100% - var(--lw) - var(--rw) - 12px); } #kit .k-step .k-b { background: rgba(36,39,46,.88); }
#kit .k-hint { position: absolute; left: calc(var(--lw) + 12px); right: calc(var(--rw) + 12px); top: 46%; text-align: center; text-shadow: 0 1px 3px #000; } #kit .k-body { overflow: auto; flex: 1; min-height: 0; padding: 8px 10px 20px; overscroll-behavior: contain; }
#kit .k-veil { position: absolute; inset: 0; background: rgba(0,0,0,.55); pointer-events: auto; } #kit .k-sheet { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, calc(100% - 24px)); max-height: calc(100% - 16px); background: #1b1d22; border: 1px solid #6d6138; border-radius: 4px; display: flex; flex-direction: column; }
#kit .k-sheet > header { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid #000; } #kit .k-sheet > header b { flex: 1; color: var(--gold); font-size: 15px; } #kit .k-sheet .k-list { max-height: 60vh; } #kit .k-acts { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; }
#kit .k-sw { display: flex; gap: 5px; flex-wrap: wrap; } #kit .k-sw button { width: 36px; height: 36px; border-radius: 3px; border: 2px solid #454a55; cursor: pointer; } #kit .k-sw button.on { border-color: #fff; }
@media (max-height: 360px) { #kit .k-sheet .k-list { max-height: 50vh; } }
`;
