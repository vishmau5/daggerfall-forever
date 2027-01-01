// @ts-check
// TALK IN YOUR OWN WORDS (Daggerfall Ultimate, 2026-12-31): what the player types to a townsperson, answered in that person's voice by an AI
// the player chose: an online service with their own key, or one running on their own computer. Off by default.
// The AI only ever writes words. It can give, take or change nothing: all the game reads of an answer is whether the person was pleased or
// offended, and that counts as a tone of word does (livingWorld/relations.js EVENTS `polite`, `insulted` - one point, once a day).
// Pure: no page, no network, no store.

/** @typedef {{ q: string, a: string }} Turn */
/** @typedef {{ name: string, sex?: string, race?: string, job?: string, town?: string, region?: string, regard?: string, kin?: string[], purse?: string, hungry?: boolean,
 *   hour?: number, weather?: string|null, deeds?: string[], memory?: string|null, player?: string, playerRace?: string, tone?: number, metDaysAgo?: number|null }} Facts */

export const LIMITS = Object.freeze({ said: 300, reply: 600, keepSaid: 160, keepReply: 240, turns: 4, people: 40, live: 6, tokens: 220, waitMs: 45000 });

export const SERVICES = Object.freeze({
  openrouter: Object.freeze({ name: 'OpenRouter', url: 'https://openrouter.ai/api/v1' }),
  openai: Object.freeze({ name: 'OpenAI', url: 'https://api.openai.com/v1' }),
  ollama: Object.freeze({ name: 'Ollama', url: 'http://localhost:11434/v1' }),
  lmstudio: Object.freeze({ name: 'LM Studio', url: 'http://localhost:1234/v1' }),
  own: Object.freeze({ name: '', url: '' }),
});

/** This computer itself. @param {string} host */
export const isThisComputer = (host) => /^(localhost|127(\.\d{1,3}){3}|\[::1\])$/i.test(host);
/** A computer of the player's own network, where plain http is let through. @param {string} host */
const isHomeNetwork = (host) => /^(10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[a-z0-9-]+\.local)$/i.test(host);

/**
 * Where the words go: `{ url, host, local }`, or null when nothing usable is chosen. A key or a word never crosses the internet unencrypted:
 * plain http is for this computer and the home network alone.
 * @param {string} service @param {string} [address]
 */
export function endpointOf(service, address = '') {
  const s = SERVICES[/** @type {keyof typeof SERVICES} */ (service)] ?? null;
  const raw = (s?.url || String(address ?? '')).trim();
  if (!s || !raw) return null;
  let u;
  try { u = new URL(raw); } catch { return null; }
  const local = isThisComputer(u.hostname);
  if (u.username || u.password || !(u.protocol === 'https:' || (u.protocol === 'http:' && (local || isHomeNetwork(u.hostname))))) return null;
  const path = u.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  return { url: `${u.origin}${path}/chat/completions`, host: u.host, local };
}

/** Text safe to show and to keep: one line, no control characters, none of the marks the game's own text grammar reads. @param {unknown} v @param {number} most */
export function plain(v, most) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/g, ' ').replace(/[{}<>[\]%|\\]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length <= most) return s;
  const cut = s.slice(0, most), end = Math.max(...['. ', '! ', '? ', '。', '！', '？'].map((m) => cut.lastIndexOf(m)));
  return end > most * 0.5 ? cut.slice(0, end + 1).trim() : `${cut.slice(0, cut.lastIndexOf(' ') > most * 0.5 ? cut.lastIndexOf(' ') : most - 1).trim()}…`;
}

const TONES = ['politely', 'plainly', 'bluntly'];
const partOfDay = (/** @type {number} */ h) => (h < 5 ? 'the dead of night' : h < 9 ? 'early morning' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night');

/** What the person is and knows, a line each: only what the game itself holds of them. @param {Facts} f */
export function factLines(f) {
  const where = [f.town, f.region].filter(Boolean).join(', ');
  return [
    `Name: ${f.name}.`,
    f.sex || f.race ? `You are a ${[f.sex, f.race].filter(Boolean).join(' ')}.` : '',
    f.job ? `Work: ${f.job}.` : '',
    where ? `You live in ${where}.` : '',
    f.kin?.length ? `Your household: ${f.kin.slice(0, 4).join(', ')}.` : '',
    f.purse ? `Your purse: ${f.purse}.` : '',
    f.hungry ? 'You have gone hungry lately, and it weighs on you.' : '',
    Number.isFinite(f.hour) ? `It is ${partOfDay(Number(f.hour))}${f.weather ? `, the weather: ${f.weather}` : ''}.` : '',
    f.player ? `The one speaking to you is ${f.player}${f.playerRace ? `, a ${f.playerRace}` : ''}.` : '',
    f.regard ? `What you feel for them: ${f.regard}.` : '',
    f.metDaysAgo == null ? '' : f.metDaysAgo > 0 ? `You last spoke with them ${f.metDaysAgo} day(s) ago.` : 'You have spoken with them today already.',
    f.memory ? `The town remembers of them: ${f.memory}` : '',
    ...(f.deeds ?? []).slice(0, 4).map((d) => `Talk of the town: ${d}`),
  ].filter(Boolean).map((l) => plain(l, 300));
}

/**
 * The messages of one asking, for any service that speaks the chat-completions form.
 * @param {Facts} facts @param {Turn[]} turns what was said between them before, oldest first @param {string} said
 */
export function messagesFor(facts, turns, said) {
  const rules = [
    'You play one ordinary townsperson in The Elder Scrolls II: Daggerfall, in the Iliac Bay around the year 3E 405. Stay this person whatever is said to you; you know nothing of games, computers or AI.',
    'Answer in one to three short spoken sentences, in the language the other person uses. No stage directions, no lists, no quotation marks.',
    'Know only what is written below and what any townsperson of this world would know. When you do not know a thing, say so, or send them to an inn, a guild or a temple.',
    'You cannot give, sell, lend or promise gold, goods, work, quests or company, and you never say that you did. You never state that something has just happened in the street.',
    'After your answer write exactly one mark: [pleased] if their words were kind or welcome to you, [offended] if they insulted or threatened you, else [neutral].',
    '',
    ...factLines(facts),
    facts.tone != null && TONES[facts.tone] ? `They speak ${TONES[facts.tone]}.` : '',
  ];
  return [
    { role: 'system', content: rules.join('\n').trim() },
    ...turns.slice(-(LIMITS.turns + LIMITS.live)).flatMap((x) => [{ role: 'user', content: x.q }, { role: 'assistant', content: x.a }]),
    { role: 'user', content: plain(said, LIMITS.said) },
  ];
}

/** An answer as the game takes it: the words, and how the person took what was said (1 kindly, -1 ill, 0 neither). @param {unknown} raw @param {string} [name] */
export function readReply(raw, name = '') {
  let s = String(raw ?? '').replace(/<think(ing)?>[\s\S]*?<\/think(ing)?>/gi, ' ').replace(/^[\s\S]*<\/think(ing)?>/i, ' ');
  if (/<think(ing)?>/i.test(s)) return { text: '', taste: 0 };   // cut off while still thinking: no answer in it
  const marks = [...s.matchAll(/\[\s*(pleased|offended|neutral)\s*\]/gi)], mark = marks.at(-1)?.[1]?.toLowerCase();
  s = s.replace(/\[\s*(pleased|offended|neutral)\s*\]?/gi, ' ').replace(/\*[^*\n]{1,120}\*/g, ' ');
  s = plain(s, LIMITS.reply);
  if (name && s.toLowerCase().startsWith(`${name.toLowerCase()}:`)) s = s.slice(name.length + 1).trim();
  s = s.replace(/^["“„«]+|["”»]+$/g, '').trim();
  return { text: s, taste: mark === 'pleased' ? 1 : mark === 'offended' ? -1 : 0 };
}
