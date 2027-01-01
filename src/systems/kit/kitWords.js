// @ts-check
// THE CREATION KIT, THE WORDS (Daggerfall Ultimate): every kind, question, act, goal and fault said for the maker, in one place.
import { t } from '../textManager.js';

export const KIND_WORD = /** @type {Record<string, () => string>} */ ({
  quests: () => t('dff.kit.quests', 'Quests'), people: () => t('dff.kit.people', 'People'), talks: () => t('dff.kit.talks', 'Dialogue'), chatter: () => t('dff.kit.chatter', 'Street talk'), items: () => t('dff.kit.items', 'Items'), spells: () => t('dff.kit.spells', 'Spells'),
  creatures: () => t('dff.kit.creatures', 'Creatures'), dungeons: () => t('dff.kit.dungeons', 'Dungeons'), builds: () => t('dff.kit.builds', 'World builds'), events: () => t('dff.kit.events', 'Events'), vars: () => t('dff.kit.vars', 'Counters'),
});
export const ONE_WORD = /** @type {Record<string, () => string>} */ ({
  quests: () => t('dff.kit.quest1', 'quest'), people: () => t('dff.kit.person1', 'person'), talks: () => t('dff.kit.talk1', 'dialogue'), chatter: () => t('dff.kit.chatter1', 'street talk'), items: () => t('dff.kit.item1', 'item'), spells: () => t('dff.kit.spell1', 'spell'),
  creatures: () => t('dff.kit.creature1', 'creature'), dungeons: () => t('dff.kit.dungeon1', 'dungeon'), builds: () => t('dff.kit.build1', 'world build'), events: () => t('dff.kit.event1', 'event'), vars: () => t('dff.kit.var1', 'counter'),
});
export const KIND_HELP = /** @type {Record<string, () => string>} */ ({
  quests: () => t('dff.kit.questsHelp', 'A quest is a list of steps. Each step has a goal and a journal line.'), people: () => t('dff.kit.peopleHelp', 'People stand in towns or in your dungeons. Give them something to say, or a dialogue.'),
  talks: () => t('dff.kit.talksHelp', 'A dialogue is a tree: a line, the answers the player may give, and the line each answer leads to.'), items: () => t('dff.kit.itemsHelp', 'Weapons, armor and things, with their own name, strength and magic.'),
  chatter: () => t('dff.kit.chatterHelp', 'Lines two people say to each other when they meet, by themselves.'),
  spells: () => t('dff.kit.spellsHelp', 'Spells with up to three effects. Teach them by dialogue, quest or event.'), creatures: () => t('dff.kit.creaturesHelp', 'Start from one of the game\u2019s enemies and change its name, strength, size, colour and loot.'),
  dungeons: () => t('dff.kit.dungeonsHelp', 'Build with the game\u2019s own pieces, or start from an original room block.'), builds: () => t('dff.kit.buildsHelp', 'What you build outdoors with the Creator, kept in this mod. Press Test, build, then choose Keep in my mod.'),
  events: () => t('dff.kit.eventsHelp', 'When something happens, do this.'), vars: () => t('dff.kit.varsHelp', 'A number your mod remembers, for its own rules.'),
});
export const ASK_WORD = /** @type {Record<string, () => string>} */ ({
  level: () => t('dff.kit.aLevel', 'Level is at least'), have: () => t('dff.kit.aHave', 'Player carries'), gold: () => t('dff.kit.aGold', 'Gold is at least'), on: () => t('dff.kit.aOn', 'Quest is running'), stage: () => t('dff.kit.aStage', 'Quest is at step'),
  past: () => t('dff.kit.aPast', 'Quest is past step'), done: () => t('dff.kit.aDone', 'Quest is complete'), fresh: () => t('dff.kit.aFresh', 'Quest was never started'), var: () => t('dff.kit.aVar', 'Counter'), rep: () => t('dff.kit.aRep', 'Reputation here is at least'),
  liked: () => t('dff.kit.aLiked', 'This person likes the player at least'), night: () => t('dff.kit.aNight', 'It is night'), sex: () => t('dff.kit.aSex', 'Player is a'), luck: () => t('dff.kit.aLuck', 'By chance, percent'),
});
export const DO_WORD = /** @type {Record<string, () => string>} */ ({
  say: () => t('dff.kit.dSay', 'Show a line'), box: () => t('dff.kit.dBox', 'Show a message box'), start: () => t('dff.kit.dStart', 'Start a quest'), stage: () => t('dff.kit.dStage', 'Go to a quest step'), finish: () => t('dff.kit.dFinish', 'Complete a quest'),
  fail: () => t('dff.kit.dFail', 'Fail a quest'), give: () => t('dff.kit.dGive', 'Give an item'), take: () => t('dff.kit.dTake', 'Take an item'), gold: () => t('dff.kit.dGold', 'Give gold (below 0 takes it)'), spell: () => t('dff.kit.dSpell', 'Teach a spell'),
  spawn: () => t('dff.kit.dSpawn', 'Bring enemies'), talk: () => t('dff.kit.dTalk', 'Open a dialogue'), set: () => t('dff.kit.dSet', 'Set a counter to'), add: () => t('dff.kit.dAdd', 'Add to a counter'), rep: () => t('dff.kit.dRep', 'Change reputation here'),
  heal: () => t('dff.kit.dHeal', 'Heal the player'), hurt: () => t('dff.kit.dHurt', 'Hurt the player'), follow: () => t('dff.kit.dFollow', 'A person follows the player'), leave: () => t('dff.kit.dLeave', 'A person stops following'), gone: () => t('dff.kit.dGone', 'A person goes away'), like: () => t('dff.kit.dLike', 'A person likes the player more (below 0: less)'),
  fight: () => t('dff.kit.dFight', 'A person attacks the player'), enter: () => t('dff.kit.dEnter', 'Send the player into a dungeon'), out: () => t('dff.kit.dOut', 'Send the player out of the dungeon'), wait: () => t('dff.kit.dWait', 'Let hours pass'), sound: () => t('dff.kit.dSound', 'Play sound number'),
});
export const GOAL_WORD = /** @type {Record<string, () => string>} */ ({
  talk: () => t('dff.kit.gTalk', 'Talk to a person'), fetch: () => t('dff.kit.gFetch', 'Get an item'), bring: () => t('dff.kit.gBring', 'Bring an item to a person'), kill: () => t('dff.kit.gKill', 'Kill enemies'), reach: () => t('dff.kit.gReach', 'Reach a place'),
  escort: () => t('dff.kit.gEscort', 'Escort a person to a place'), wait: () => t('dff.kit.gWait', 'Wait hours'), own: () => t('dff.kit.gOwn', 'A dialogue or event moves it on'),
});
export const WHEN_WORD = /** @type {Record<string, () => string>} */ ({
  begin: () => t('dff.kit.wBegin', 'The mod begins'), reach: () => t('dff.kit.wReach', 'The player reaches a place'), enter: () => t('dff.kit.wEnter', 'The player enters a dungeon'), touch: () => t('dff.kit.wTouch', 'The player steps on a spot in a dungeon'),
  kill: () => t('dff.kit.wKill', 'The player kills an enemy'), hour: () => t('dff.kit.wHour', 'The clock reaches hour'), done: () => t('dff.kit.wDone', 'A quest is completed'), got: () => t('dff.kit.wGot', 'The player picks up an item'),
});
export const OP_WORD = /** @type {Record<string, () => string>} */ ({ is: () => t('dff.kit.opIs', 'is'), least: () => t('dff.kit.opLeast', 'is at least'), most: () => t('dff.kit.opMost', 'is at most'), not: () => t('dff.kit.opNot', 'is not') });
export const FAULT_WORD = /** @type {Record<string, (p: any) => string>} */ ({
  missing: (p) => t('dff.kit.fMissing', 'points to a {what} that is not chosen or was removed', { what: ONE_WORD[p.what]?.() ?? p.what }), noStage: () => t('dff.kit.fNoStage', 'points to a step that does not exist'), noSteps: () => t('dff.kit.fNoSteps', 'has no steps'),
  noStart: () => t('dff.kit.fNoStart', 'never starts: start it from a dialogue or an event, or turn on Starts by itself'), noLog: () => t('dff.kit.fNoLog', 'has a step with no journal line'), mute: () => t('dff.kit.fMute', 'has nothing to say'), unused: () => t('dff.kit.fUnused', 'is not used by anyone'),
  emptyLine: () => t('dff.kit.fEmpty', 'has an empty line'), noLine: () => t('dff.kit.fNoLine', 'has an answer that leads nowhere'), idle: () => t('dff.kit.fIdle', 'does nothing yet'), noSpot: () => t('dff.kit.fNoSpot', 'needs a spot placed in a dungeon'), still: () => t('dff.kit.fStill', 'has a day to live but stands still: choose Walking townsperson or Fighter as the look'), short: () => t('dff.kit.fShort', 'needs at least two lines'), noEffect: () => t('dff.kit.fNoEffect', 'has no effect'),
  empty: () => t('dff.kit.fBare', 'has no pieces'), noArrive: () => t('dff.kit.fNoArrive', 'needs a Way in'), noExit: () => t('dff.kit.fNoExit', 'needs a Way out'),
});
export const ELEMENT = () => [t('dff.kit.fire', 'Fire'), t('dff.kit.frost', 'Frost'), t('dff.kit.poison', 'Poison'), t('dff.kit.shock', 'Shock'), t('dff.kit.magic', 'Magic')];
export const RANGE = () => [t('dff.kit.rSelf', 'On the caster'), t('dff.kit.rTouch', 'By touch'), t('dff.kit.rOne', 'One target at range'), t('dff.kit.rAround', 'Around the caster'), t('dff.kit.rArea', 'An area at range')];
