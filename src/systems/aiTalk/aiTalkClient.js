// @ts-check
// The player's choice of AI, and the one request made to it. The key lives in a slot of its own on this computer: never in the settings, a save
// or a log, and it is sent to the chosen service alone.
import { appStorage } from '../appStorage.js';
import { getPref } from '../uiPrefs.js';
import { LIMITS, endpointOf } from './aiTalkLaw.js';

const KEY_SLOT = 'dff.aiTalk.key';
export const aiKey = () => { try { return appStorage()?.getItem(KEY_SLOT) ?? ''; } catch { return ''; } };
/** @param {string} v */
export function setAiKey(v) {
  const k = String(v ?? '').trim();
  try { if (k) appStorage()?.setItem(KEY_SLOT, k); else appStorage()?.removeItem(KEY_SLOT); } catch { /* no store: no key */ }
}
/** What stands chosen, or null while something needed is missing. */
export function aiChoice() {
  const at = endpointOf(String(getPref('aiTalkServer') ?? ''), String(getPref('aiTalkAddress') ?? '')), model = String(getPref('aiTalkModel') ?? '').trim(), key = aiKey();
  if (!at || !model || (!key && ['openrouter', 'openai'].includes(String(getPref('aiTalkServer'))))) return null;
  return { ...at, model, key };
}

/** Why an asking failed, in a word the window can show: a status, 'time' or 'reach'. */
export class AiTalkError extends Error {
  /** @param {string} why */
  constructor(why) { super(`ai talk: ${why}`); this.why = why; }
}

/**
 * One asking. Answers the model's own words; throws an AiTalkError. `signal` ends it early (the window closed).
 * @param {{ url: string, model: string, key: string }} at @param {{ role: string, content: string }[]} messages
 * @param {{ signal?: AbortSignal, fetchFn?: typeof fetch, waitMs?: number }} [o]
 */
export async function askAi(at, messages, { signal, fetchFn = globalThis.fetch, waitMs = LIMITS.waitMs } = {}) {
  const stop = new globalThis.AbortController();
  let late = false;
  const timer = setTimeout(() => { late = true; stop.abort(); }, waitMs), end = () => stop.abort();
  if (signal?.aborted) end(); else signal?.addEventListener('abort', end, { once: true });
  const post = (/** @type {object} */ body) => fetchFn(at.url, {
    method: 'POST', signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(at.key ? { Authorization: `Bearer ${at.key}` } : {}) }, body: JSON.stringify(body),
  });
  try {
    let r = await post({ model: at.model, messages, max_tokens: LIMITS.tokens, temperature: 0.8 });
    if (r.status === 400) r = await post({ model: at.model, messages });   // some models take neither limit nor temperature
    if (!r.ok) throw new AiTalkError(String(r.status));
    const c = (await r.json())?.choices?.[0]?.message?.content;
    return typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => p?.text ?? '').join('') : '';
  } catch (e) {
    if (e instanceof AiTalkError) throw e;
    throw new AiTalkError(signal?.aborted ? 'closed' : late ? 'time' : 'reach');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', end); }
}
