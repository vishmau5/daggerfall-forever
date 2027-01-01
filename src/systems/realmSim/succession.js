// @ts-check
// THE REALM SIMULATION, WHO COMES AFTER (Daggerfall Ultimate): Primogeniture vs. Partition, Electoral Vote, and Succession Crises. Pure.
import { ADULT, ageOf, alive, childrenOf, isPlayer, siblingsOf, strangerAfter } from './characters.js';
import { vacateCharacter } from './council.js';
import { opinion, remember } from './opinions.js';
import { pass } from './state.js';
import { claim, heldBy, index, rankOf, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Character} Character @typedef {import('./types.d.ts').Event} Event */

/** Those of the blood who may come after, the nearest first. */
export function heirsOf(/** @type {RealmState} */ s, /** @type {Character} */ c) {
  const l = childrenOf(s, c.id);
  return l.length ? l : siblingsOf(s, c).filter((x) => !x.kept);
}

/** Who would take the chief title by its law today; null: nobody of the blood. */
export function heirNow(/** @type {RealmState} */ s, /** @type {Character} */ c) {
  const l = heirsOf(s, c), top = heldBy(s, c.id)[0];
  if (!l.length || !top) return null;
  if (top.law !== 'vote' || l.length < 2) return l[0];
  const voters = vassalsOf(s, c.id).filter((v) => !isPlayer(v));
  const liked = (/** @type {Character} */ x) => voters.reduce((n, v) => n + opinion(s, v, x.id), 0);
  const grown = l.filter((x) => ageOf(s, x) >= ADULT); // nobody votes for a child while there is anyone else
  return [...(grown.length ? grown : l)].sort((a, b) => liked(b) - liked(a) || a.born - b.born)[0];
}

/**
 * Somebody dies: their titles pass by their law (`primogeniture`/`eldest`, `partition`, or `vote`),
 * passed-over heirs receive blood claims, and high-tier successions with adult rivals can ignite a Succession Crisis.
 */
export function die(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {string} */ cause, /** @type {string|undefined} */ by, /** @type {Event[]} */ out) {
  if (!alive(c) || c.kept) return null;
  const mine = [...heldBy(s, c.id)], top = mine[0] ?? null, serve = vassalsOf(s, c.id);
  const heir = top ? heirNow(s, c) ?? strangerAfter(s, c) : null;
  const rest = top ? heirsOf(s, c).filter((x) => x !== heir) : [];
  c.died = { day: s.day, cause, ...(by ? { by } : {}) };
  const mate = c.spouse ? s.chars[c.spouse] : null;
  if (mate?.spouse === c.id) delete mate.spouse;
  vacateCharacter(s, c.id);
  s.schemes = s.schemes.filter((x) => x.by !== c.id && x.on !== c.id);
  s.hooks = s.hooks.filter((h) => h.on !== c.id && h.by !== c.id);
  for (const f of s.factions) f.members = f.members.filter((m) => m !== c.id);
  s.factions = s.factions.filter((f) => f.members.length && f.against !== c.id);
  if (s.coalitions) {
    for (const co of s.coalitions) co.members = co.members.filter((m) => m !== c.id);
    s.coalitions = s.coalitions.filter((co) => co.members.length && co.target !== c.id);
  }
  if (!top || !heir) return null;

  // Inherit houseId if heir is a stranger taking over without one
  if (!heir.houseId && c.houseId && (heir.father === c.id || heir.mother === c.id)) heir.houseId = c.houseId;

  // The chief title and the seats it is ruled from stay together; under partition what else there is splits among the other heirs
  const chief = new Set(mine.filter((t) => t.place === top.place).map((t) => t.id));
  const loose = mine.filter((t) => !chief.has(t.id) && !(t.tier === 'county' && mine.some((m) => m.tier !== 'county' && m.place === t.place)));
  for (const t of mine) if (chief.has(t.id)) pass(s, t, heir.id, out);
  const round = top.law === 'partition' && rest.length ? [...rest, heir] : [heir];
  loose.sort((a, b) => rankOf(b) - rankOf(a)).forEach((t, i) => {
    const to = round[i % round.length];
    pass(s, t, to.id, out);
    if (to !== heir && !t.liege) t.liege = top.id === t.id ? null : t.deJure ?? null;
  });
  index(s);

  for (const x of rest) {
    claim(top, x.id, 'blood', s.day);
    remember(s, x.id, heir.id, 'heir', -15);
  }
  const green = ageOf(s, heir) < ADULT;
  for (const v of serve) if (!isPlayer(v) && v !== heir.id) remember(s, v, heir.id, 'heir', green ? -18 : -6);
  if (by && s.chars[by] && by !== heir.id) remember(s, heir.id, by, 'murder', -80);

  const adultRivals = rest.filter((x) => ageOf(s, x) >= ADULT);
  // Succession Crisis: high-tier title passes to a child heir, or an ambitious adult rival has dissatisfied vassal backing
  if (top.tier !== 'county' && adultRivals.length > 0 && s.factions.length < 60) {
    const claimant = adultRivals.find((x) => x.traits.includes(10)) ?? adultRivals[0];
    const backers = serve.filter((v) => !isPlayer(v) && v !== heir.id && alive(s.chars[v]) && (green || opinion(s, v, heir.id) < -5));
    if (claimant && (green || claimant.traits.includes(10) || backers.length >= 2) && backers.length >= 1) {
      const members = [...new Set([claimant.id, ...backers].filter((id) => id !== heir.id && alive(s.chars[id])))];
      if (members.length >= 2 && !s.factions.some((f) => f.against === heir.id && f.aim === 'claim')) {
        s.factions.push({
          id: s.next++,
          against: heir.id,
          title: top.id,
          aim: 'claim',
          claimant: claimant.id,
          members,
          since: s.day,
          hot: s.day,
        });
        out.push({
          t: 'successionCrisis',
          day: s.day,
          region: top.region,
          title: top.id,
          heir: heir.seed,
          claimant: claimant.seed,
          green,
          backers: members.length,
        });
      }
    }
  }

  out.push({
    t: 'succession',
    day: s.day,
    title: top.id,
    tier: top.tier,
    region: top.region,
    k: top.place,
    was: c.seed,
    wasName: c.name,
    heir: heir.seed,
    cause,
    by: by ? s.chars[by]?.seed : undefined,
    green,
    rivals: adultRivals.map((x) => x.seed),
  });
  return heir;
}
