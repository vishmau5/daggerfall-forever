// ANY-TALK: a conversation with anyone the Interact press meets - a foe that means to kill, a boss, a guard, a beast,
// and the animals that stand in a town. It is words alone: what can be talked down, traded with or recruited is still
// Parley's own law (parleyCore.js). Offline and online alike it changes nothing but the one Parley attempt it offers.
import { t } from '../textManager.js';
import { mobileTeamOf } from '../../characters/enemy/enemyTargets.js';
import { calculateEnemyPacification } from '../../combat/formulas.js';
import { SOUND } from '../soundClips.js';
import { parleyMaxAttempts, PARLEY_TALK_REACH } from './parleyConfig.js';
import {
  activePacifyBonus, attemptActivePacify, canActivePacify, ensureParleyState, parleyArchetype, parleyFoeName, parleyLanguageSkill,
} from './parleyCore.js';

/** [hostile greeting, calm greeting, who are you, why are you here, any news] */
const WORDS = Object.freeze({
  humanoid: [
    '"Save your breath. You will need it."', '"Speak, then. I have time for a few words."',
    '"Someone who made a few wrong turns and lived through all of them."',
    '"Coin, mostly. Nobody sleeps out here for the view."',
    '"The roads are worse than they were. Travel by day, and never alone."'],
  guard: [
    '"Halt! You can talk to the magistrate."', '"Keep it short, citizen. I am on duty."',
    '"The one who gets shouted at when things go missing."',
    '"I walk these streets so that others can sleep in them."',
    '"Quiet, so far. Keep it that way."'],
  orc: [
    '"Good. I like the ones who talk before they fall."', '"You came without shouting. That is rare. Speak."',
    '"I carry my clan on my back. That is all the name you need."',
    '"Strong ground is worth holding. This is strong ground."',
    '"Your cities grow walls. Walls mean you are afraid. Good."'],
  sylvan: [
    'The air stirs with warning. "You step where you were not asked."', 'A voice like wind in leaves. "We are listening."',
    '"Older than the path you walked in on."',
    '"The roots are here. Where else would we be?"',
    '"The birds are restless. Something large has moved in the hills."'],
  daedra: [
    '"Beg, if you like. I enjoy the sound."', '"A mortal with manners. How amusing."',
    '"You could not pronounce it, and it would hurt to try."',
    '"I was called. I was not dismissed. Draw your own conclusions."',
    '"Princes quarrel, and your little world shakes. As ever."'],
  giant: [
    'A growl you feel in your ribs. "SMALL THING. TOO CLOSE."', 'It lowers its great head. "Small thing talks. Good."',
    '"Big. You see big. That is who."',
    '"Food here. Quiet here. Before you."',
    '"Ground shakes in the north. Not me. Something else."'],
  beast: [
    'It bares its teeth, and a low growl answers every word you say.', 'Its ears turn toward your voice, and it holds quite still.',
    'It sniffs the air between you. That is all the introduction it needs.',
    'It glances back the way it came. Its den must be close by.',
    'It lifts its head and listens to something far away that you cannot hear.'],
  undead: [
    'A dry whisper. "Join... us..."', 'Hollow eyes find yours. "You... are warm..."',
    '"I had... a name. It was... carved somewhere."',
    '"I was... laid here. I was not... left alone."',
    '"The dead talk... among themselves. They say... more are coming."'],
  mindless: [
    'It does not answer. It only turns toward your voice.', 'It stands motionless, as if waiting for an order.',
    'There is no name in it, only the will of whoever made it.',
    'It keeps to its place. Someone told it to, perhaps very long ago.',
    'It has nothing to tell you, though you notice fresh dust on its shoulders.'],
  fish: [
    'It snaps at the ripples your voice makes.', 'It circles slowly, watching you with one round eye.',
    'It is a fish. It seems quite sure of that.',
    'It is here because the water is.',
    'A single bubble rises to the surface.'],
});
const TOPICS = Object.freeze([
  ['who', 'Who are you?'], ['why', 'Why are you here?'], ['news', 'Any news?'],
]);

/** Whose words a foe speaks. */
export function anyTalkVoice(foe) {
  const e = foe?.entity;
  const team = mobileTeamOf(e);
  if (team === 'CityWatch' || e?.team === 'CityWatch') return 'guard';
  if (e?.isClass) return 'humanoid';
  if (e?.careerIndex === 11) return 'fish';
  if (/atronach|golem|gargoyle|homunculus|centurion/i.test(parleyFoeName(foe))) return 'mindless';
  return parleyArchetype(e);
}

/** Anyone alive who is not a companion's (his own menu answers) or on its knees (its own window). */
export const canAnyTalk = (foe) =>
  !!foe && !foe.dead && !!foe.entity && !!foe.ai && foe.companion == null && foe.shipmate !== true && !foe.yielded;

const line = (voice, at) => t(`anytalk.${voice}.${at}`, WORDS[voice][at]);

/** The odds, in percent, that this foe is talked down now - Parley's own roll, asked at every hundredth. */
export function standDownChance(foe, player, sheathed) {
  const lang = parleyLanguageSkill(foe.entity);
  const bonus = activePacifyBonus(player, foe, lang);
  let n = 0;
  for (let i = 0; i < 100; i++) if (calculateEnemyPacification(player, lang, sheathed, i / 100, bonus)) n++;
  return n;
}

export function buildAnyTalkSpec(ctx, reply = null) {
  const { foe, playerEntity, sheathed = false, distance = 0, regionIndex = null, showChoice, say, onCalmed = null, back = null } = ctx;
  const voice = anyTalkVoice(foe);
  const hostile = foe.ai.isHostile === true;
  const again = (text) => Promise.resolve().then(() => { if (!foe.dead) showChoice(buildAnyTalkSpec(ctx, text)); });
  const options = TOPICS.map(([id, label], i) => ({
    code: String(i + 1),
    label: `${i + 1} - ${t(`anytalk.ask.${id}`, label)}`,
    action: () => again(line(voice, i + 2)),
  }));
  if (hostile && canActivePacify(foe) && ensureParleyState(foe, playerEntity).attemptsUsed < parleyMaxAttempts()) {
    options.push({
      code: '4',
      label: `4 - ${t('anytalk.standDown', 'Ask for peace [{chance}%]', { chance: standDownChance(foe, playerEntity, sheathed) })}`,
      action: () => {
        const res = attemptActivePacify(foe, playerEntity, { distance, sheathed, regionIndex });
        if (res.message) say(res.message);
        if (res.pacified) onCalmed?.();
      },
    });
  }
  options.push(back
    ? { code: '0', label: `0 - ${t('parley.opt.back', 'Back')}`, action: () => { Promise.resolve().then(back); } }
    : { code: '0', label: `0 - ${t('parley.opt.leave', 'Leave')}`, action: () => {} });
  return { lines: [parleyFoeName(foe), reply ?? line(voice, hostile ? 0 : 1)], options };
}

/** One press on anyone Parley's own menu does not answer. True when it was taken. */
export function openAnyTalk(ctx) {
  const { foe, distance = 0, showChoice, say } = ctx;
  if (!canAnyTalk(foe) || !(distance <= PARLEY_TALK_REACH)) return false;
  const hostile = foe.ai.isHostile === true;
  const quest = !!(foe.questBehaviour || foe.isQuestFoe || foe.src?.questSpawn);
  // CO-OP: a friend's foe (and a shared dungeon's, where the friend runs it) is theirs to calm - with me it only talks
  const theirs = !!foe.puppet || ctx.guest === true;
  // ...and online no window stops the fight, so a hostile foe is answered on the spot: the plea for peace, else a word
  if (ctx.live && hostile && !quest && !theirs && canActivePacify(foe) && ensureParleyState(foe, ctx.playerEntity).attemptsUsed < parleyMaxAttempts()) {
    const res = attemptActivePacify(foe, ctx.playerEntity, { distance, sheathed: ctx.sheathed === true, regionIndex: ctx.regionIndex ?? null });
    if (res.handled) {
      if (res.message) say(res.message);
      if (res.pacified) ctx.onCalmed?.();
      return true;
    }
  }
  // a quest's own foe answers in the HUD's line: a window here could stand over the quest's message
  if (quest || theirs || (ctx.live && hostile)) {
    const n = foe._anyTalkN = ((foe._anyTalkN ?? -1) + 1) % 4;
    say(`${parleyFoeName(foe)}: ${line(anyTalkVoice(foe), n === 0 ? (hostile ? 0 : 1) : n + 1)}`);
    return true;
  }
  showChoice(buildAnyTalkSpec(ctx));
  return true;
}

// ---- the animals that stand in a town ----
const ANIMALS = new Map([
  [SOUND.AnimalHorse, ['Horse', 'It nudges your shoulder and huffs, warm and smelling of hay.', 'It leans into your hand and lets out a long breath.', 'Its ears swivel. It has opinions about the weather, all of them poor.']],
  [SOUND.AnimalCow, ['Cow', 'It looks up, still chewing, and considers you at length.', 'It allows this. Its tail swings once.', 'It lows. You are fairly sure that was about grass.']],
  [SOUND.AnimalPig, ['Pig', 'It snorts and checks your boots for anything edible.', 'It grunts happily and flops against your leg.', 'It squeals. The matter is clearly urgent, and clearly supper.']],
  [SOUND.AnimalCat, ['Cat', 'It blinks at you slowly, as though you were expected.', 'It purrs for exactly as long as it wishes to, then stops.', 'It says one word. You have the feeling you are being judged.']],
  [SOUND.AnimalDog, ['Dog', 'Its tail begins to thump the moment you speak.', 'It rolls over. You have made a friend for life.', 'It tells you everything it has smelled today. It was a good day.']],
]);
export const ANIMAL_TALK_REACH = 4;

/** The nearest standing animal the look ray passes over, inside reach and before `nearerThan`. */
export function pickTownAnimal(eye, dir, animals, nearerThan = Infinity) {
  const flat = Math.hypot(dir[0], dir[2]);
  if (flat < 0.05) return null;
  let best = null;
  for (const a of animals ?? []) {
    if (!ANIMALS.has(a.sound)) continue;
    const dx = a.pos[0] - eye[0], dz = a.pos[2] - eye[2];
    const along = (dx * dir[0] + dz * dir[2]) / flat;
    if (!(along > 0) || along > ANIMAL_TALK_REACH || Math.abs(a.pos[1] - eye[1]) > 2.5) continue;
    const beside = Math.abs(dx * dir[2] - dz * dir[0]) / flat;
    if (beside > (a.sound === SOUND.AnimalHorse || a.sound === SOUND.AnimalCow ? 1 : 0.6)) continue;
    const at = eye[1] + (dir[1] / flat) * along;   // where the look crosses it: from its feet to a little over its head
    if (at < a.pos[1] - 1.5 || at > a.pos[1] + 2.2) continue;
    if (along < nearerThan && (!best || along < best.distance)) best = { animal: a, distance: along };
  }
  return best;
}

export function buildAnimalSpec(animal, { showChoice, playSound = () => {} }, reply = null) {
  const [name, greet, pet, speak] = ANIMALS.get(animal.sound);
  const k = name.toLowerCase();
  const answer = (id, text) => () => {
    playSound(animal.sound);
    Promise.resolve().then(() => showChoice(buildAnimalSpec(animal, { showChoice, playSound }, t(`anytalk.${k}.${id}`, text))));
  };
  return {
    lines: [t(`anytalk.${k}.name`, name), reply ?? t(`anytalk.${k}.greet`, greet)],
    options: [
      { code: '1', label: `1 - ${t('anytalk.speak', 'Speak to it')}`, action: answer('speak', speak) },
      { code: '2', label: `2 - ${t('anytalk.pet', 'Pet it')}`, action: answer('pet', pet) },
      { code: '0', label: `0 - ${t('parley.opt.leave', 'Leave')}`, action: () => {} },
    ],
  };
}
