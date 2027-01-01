// @ts-check
// One conversation in the player's own words, as the talk window holds it (ui/enhanced/enhancedTalk.js).
import { getPref } from '../uiPrefs.js';
import { t } from '../textManager.js';
import { LIMITS, messagesFor, plain, readReply } from './aiTalkLaw.js';
import { remember, remembered } from './aiTalkMemory.js';
import { AiTalkError, aiChoice, askAi } from './aiTalkClient.js';

export const aiTalkOn = () => getPref('dffAiTalk') === true;

/**
 * @param {{ id: string, name: string, day: () => number, facts: () => import('./aiTalkLaw.js').Facts, taken?: (taste: number) => void, ask?: typeof askAi, choice?: typeof aiChoice }} o
 *   `taken` how the person took what was said: 1 kindly, -1 ill
 */
export function createAiTalk({ id, name, day, facts, taken, ask = askAi, choice = aiChoice }) {
  /** @type {import('./aiTalkLaw.js').Turn[]} */
  const now = [];
  const before = [...(remembered(id)?.t ?? [])], metDay = remembered(id)?.d ?? null;
  /** @type {AbortController|null} */
  let going = null;
  let closed = false;
  return {
    get busy() { return !!going; },
    /** The line under the field: where the words go, or what is still to be set. */
    note() {
      const c = choice();
      return !c ? t('talk.ai.setup', 'Choose the AI service, its model and your key in Options first.') : c.local ? t('talk.ai.local', 'Answered by the AI on this computer.') : t('talk.ai.goes', 'What you type goes to {host}.', { host: c.host });
    },
    ready: () => !!choice(),
    /** Say something. Answers `{ said, text }`, `{ said, failed }` (words for the player), or null when nothing was sent or the window has closed. @param {string} words */
    async say(words) {
      const said = plain(words, LIMITS.said), c = choice();
      if (!said || !c || going || closed) return null;
      const mine = (going = new globalThis.AbortController());
      const failed = (/** @type {string} */ why) => ({ said, failed: t('talk.ai.failed', 'No answer came from the AI ({why}). You can still ask about the topics.', { why }) });
      try {
        const got = readReply(await ask(c, messagesFor({ ...facts(), metDaysAgo: metDay == null ? null : Math.max(0, day() - metDay) }, [...before, ...now.slice(-LIMITS.live)], said), { signal: mine.signal }), name);
        if (closed) return null;
        if (!got.text) return failed('…');
        now.push({ q: said, a: got.text });
        remember(id, day(), said, got.text);
        if (got.taste) taken?.(got.taste);
        return { said, text: got.text };
      } catch (e) {
        return closed ? null : failed(e instanceof AiTalkError ? e.why : 'reach');
      } finally { going = null; }
    },
    close() { closed = true; going?.abort(); },
  };
}
