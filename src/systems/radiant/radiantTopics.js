// @ts-check
// RADIANT MINDS, WHAT IS TALKED OF (Daggerfall Ultimate): topics for two people who happen to stand together - the weather, the hour, the
// town and its lord, prices, the roads, and the player, by how the town takes them - each a line and its answers, one after the other. A
// mod's own street talk (the Creation Kit) is dealt among them.
import { t } from '../textManager.js';

/** `{ place, weather, hour, player, level, liked, lord, made }` -> [[line, answer, ...]]. @param {any} c */
export function radiantTopics(c) {
  const p = { place: c.place || t('dff.talk.here', 'this town'), name: c.player || t('dff.mind.friend', 'friend'), lord: c.lord }, out = /** @type {string[][]} */ ([...(c.made ?? [])]);
  out.push(
    [t('dff.talk.bread1', 'Have you seen what they ask for a loaf now?'), t('dff.talk.bread2', 'I have. I put it back.'), t('dff.talk.bread3', 'My mother would have struck the baker.')],
    [t('dff.talk.road1', 'My cousin came in by the west road. Two wolves, he says.'), t('dff.talk.road2', 'Last week it was one.'), t('dff.talk.road3', 'He counts better with an audience.')],
    [t('dff.talk.sleep1', 'You look tired.'), t('dff.talk.sleep2', 'The neighbour has taken up the lute.'), t('dff.talk.sleep3', 'Gods keep you.')],
    [t('dff.talk.debt1', 'About that silver you owe me.'), t('dff.talk.debt2', 'Is that the time? I must be off.')],
    [t('dff.talk.dog1', 'A dog followed me from the well.'), t('dff.talk.dog2', 'And what did you call it?'), t('dff.talk.dog3', 'I have not decided to keep it.'), t('dff.talk.dog4', 'So, what did you call it?')],
    [t('dff.talk.ghost1', 'They say something walks in the old crypt.'), t('dff.talk.ghost2', 'They say that of every crypt.'), t('dff.talk.ghost3', 'And are they ever wrong?')]);
  if (/rain|storm|thunder/i.test(c.weather)) out.push([t('dff.talk.rain1', 'Good for the fields, this.'), t('dff.talk.rain2', 'Then let the fields stand in it.')]);
  if (/snow/i.test(c.weather)) out.push([t('dff.talk.snow1', 'My fingers have gone the colour of slate.'), t('dff.talk.snow2', 'Come in by the fire before they fall off.')]);
  if (c.hour >= 19 || c.hour < 5) out.push([t('dff.talk.late1', 'Late to be out.'), t('dff.talk.late2', 'I could say the same to you.'), t('dff.talk.late3', 'Then let us both say nothing.')]);
  if (c.lord) out.push([t('dff.talk.lord1', 'What do you make of {lord}?', p), t('dff.talk.lord2', 'I have known worse.'), t('dff.talk.lord3', 'So have I, and I never said so in the street.')]);
  if (c.liked >= 25) out.push([t('dff.talk.good1', 'That is {name}, over there.', p), t('dff.talk.good2', 'The one who stood up for {place}?', p), t('dff.talk.good3', 'The same. Do not stare.')]);
  else if (c.liked <= -15) out.push([t('dff.talk.bad1', 'Is that who I think it is?'), t('dff.talk.bad2', '{name}. Count your purse.', p)]);
  else if (c.level >= 10) out.push([t('dff.talk.new1', 'You see that one? Scars like that are earned.'), t('dff.talk.new2', 'Or bought, from a very careless barber.')]);
  return out;
}
