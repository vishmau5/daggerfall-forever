// @ts-check
// THE CREATOR'S DESK (Daggerfall Ultimate): the window's words and presses, the bar's, the talk of the people made, and the
// followers' party (scenes/crewAshore.js stands it in every place, as it stands the crew and the sworn). The world's side is
// scenes/creatorHost.js, the record creatorLaw.js. The window itself is the Town hall's (ui/enhanced/enhancedTownHall.js).
import { t } from '../textManager.js';
import * as L from './creatorLaw.js';
import { creatorWorld } from '../../scenes/creatorHost.js';
import { enemyDisplayName, ENEMY_BASICS } from '../../characters/enemy/enemyBasics.js';
import { MOBILE_TYPES as M } from '../../characters/mobile/mobileTypes.js';
import { COMPANION_SLOTS, companionsWithYou, registerCompanionCount, registerCompanionRoster } from '../companionSlots.js';
import { coopHas, coopOnJoin, coopOnWord, coopSend } from '../online/coopBus.js';
import { createCreatorBar } from '../../ui/creatorBar.js';
import { SQUAD_SLOTS } from '../squad/squadLaw.js';

export const CREW_KEY = 'made:', FOLK_KEY = 'madefolk:';
export const isMadeKey = (/** @type {any} */ k) => typeof k === 'string' && (k.startsWith(CREW_KEY) || k.startsWith(FOLK_KEY) || k.startsWith('madekit:'));
/** Who may be made: every human class, and the creatures that walk on land, each from the level its kind is met at. */
export const CLASSES = Object.freeze([M.Warrior, M.Knight, M.Barbarian, M.Archer, M.Ranger, M.Monk, M.Rogue, M.Thief, M.Burglar, M.Acrobat, M.Assassin, M.Nightblade, M.Bard, M.Spellsword, M.Battlemage, M.Mage, M.Sorcerer, M.Healer]);
export const BEASTS = Object.freeze([M.Rat, M.GrizzlyBear, M.SabertoothTiger, M.Spider, M.GiantScorpion, M.Orc, M.Centaur, M.SkeletalWarrior, M.Zombie, M.Mummy, M.OrcSergeant, M.OrcShaman, M.Giant, M.Gargoyle, M.FleshAtronach, M.IronAtronach, M.FireAtronach, M.IceAtronach]);
export const beastLevel = (/** @type {number} */ c) => (c < 128 ? Number(/** @type {any} */ (ENEMY_BASICS)[c]?.level) || 1 : 1);
const SNAPS = Object.freeze([0, 0.5, 1.6]);
const POWER = () => [t('dff.make.weaker', 'Weaker'), t('dff.make.equal', 'Equal to me'), t('dff.make.stronger', 'Stronger')];
const DOES = () => ({ stand: t('dff.make.stands', 'Stands'), walk: t('dff.make.walks', 'Walks about'), guard: t('dff.make.guards', 'Guards') });
const seed = () => Math.floor(Math.random() * 0xffffffff) >>> 0;

/**
 * `outside()` the player in the street; `window(ctrl)` stands the window; `choose(lines, options)`; `say(text)`; `catalogue`
 * (creatorCatalogue.js); `randomName(seed, female)`; `level()`; `minutes()`; `on()`; `className(c)`.
 * @param {any} o
 */
export function createCreatorDesk(o) {
  const cat = o.catalogue, W = () => L.creation();
  let win = /** @type {any} */ (null), kind = /** @type {string|null} */ (null), talkAt = new Map();
  let tellIn = -1, told = '';
  const person = /** @type {any} */ ({ name: '', look: 'folk', c: M.Warrior, g: 0, p: seed(), do: 'stand', say: ['', ''] });
  const recruit = /** @type {any} */ ({ name: '', c: M.Warrior, g: 0, p: seed(), pow: 0, say: [''] });
  const nameOfClass = (/** @type {number} */ c) => o.className?.(c) || enemyDisplayName(c) || t('dff.make.person', 'Person');
  const classes = () => CLASSES.concat(BEASTS.filter((c) => beastLevel(c) <= o.level() + 1));
  const world = () => creatorWorld();
  /** A made fighter's picture for the hand: its own first standing frame. */
  const faceOf = (/** @type {any} */ p) => { const b = /** @type {any} */ (ENEMY_BASICS)[p.c]; return [p.g ? b?.femaleTexture ?? b?.maleTexture ?? 475 : b?.maleTexture ?? 475, 0]; };
  const nameThing = (/** @type {any} */ p) => p.name ?? cat.nameOf(p) ?? (p.m != null ? t('dff.make.piece', 'Piece {id}', { id: p.m }) : t('dff.make.picture', 'Picture'));
  const say = (/** @type {string} */ text) => { if (win && !win.done) win.say(text); else o.say(text); };
  const close = () => { const w = win; win = null; w?.close?.(); };
  const outside = () => { if (o.outside() && world()) return true; say(t('dff.make.outside', 'Go outside first. In here, the Build page edits the room.')); return false; };
  const changed = () => { L.touched(); tellIn = 1.2; };

  // ---- the hand
  const bar = createCreatorBar({ press });
  function begin(/** @type {any} */ it, /** @type {any} */ opts = {}) { if (!outside()) return; close(); world().take(it, { snap: opts.snap ?? 0, ...opts }); }
  const inHand = () => world()?.hand ?? null;
  function finish() { const w = world(), h = w?.hand; if (!h) return; L.holding(null); if (h.was) { if (h.was.person) W().folk.push(h.was.p); else W().pieces.push(h.was.p); changed(); } w.letGo(); }
  function press(/** @type {string} */ what) {
    const w = world(), h = w?.hand;
    if (!h) return;
    const fine = h.r < 1.5 ? 0.05 : 0.2, push = fine * 2, turn = h.snap ? 90 : h.r > 4 ? 5 : 15;
    if (what === 'prev') w.swap(-1); else if (what === 'next') w.swap(1); else if (what === 'prev10') w.swap(-10); else if (what === 'next10') w.swap(10);
    else if (what === 'turnL') w.nudge('turn', -turn); else if (what === 'turnR') w.nudge('turn', turn);
    else if (what === 'up') w.nudge('up', fine); else if (what === 'down') w.nudge('up', -fine);
    else if (what === 'smaller') w.nudge('size', -1); else if (what === 'bigger') w.nudge('size', 1);
    else if (what === 'snap') w.nudge('snap', SNAPS[(SNAPS.indexOf(h.snap) + 1) % SNAPS.length]);
    else if (what === 'hold') w.nudge('hold', 1);
    else if (what === 'left') w.nudge('side', -push); else if (what === 'right') w.nudge('side', push); else if (what === 'ahead') w.nudge('ahead', push); else if (what === 'back') w.nudge('ahead', -push);
    else if (what === 'done') finish();
    else if (what === 'place') place();
  }
  function place() {
    const w = world(), h = w?.hand;
    if (!h?.ready || !h.n) return;
    const parts = w.parts(), mine = h.was?.p ?? null;
    if (!mine) L.remember();
    if (h.person) {
      const { f, n, y } = parts[0], p = { ...h.person, n, y, ...(h.person.c == null ? { f } : {}) };
      const made = mine ? L.cleanPerson({ ...p, i: mine.i }) : L.addPerson(p);
      if (mine && made) W().folk.push(made);
      if (!made) { o.say(t('dff.make.folkFull', 'That is as many people as you can make ({n}).', { n: L.FOLK_MAX })); return; }
      h.was = null; L.holding(null); w.letGo(); changed();
      o.say(t('dff.make.stood', '{name} is here.', { name: made.name }));
      return;
    }
    if (W().pieces.length + parts.length > L.PIECES_MAX) { o.say(t('dff.make.full', 'That is as many pieces as this world can hold ({n}). Take some away first.', { n: L.PIECES_MAX })); return; }
    if (h.was) { W().pieces.push({ ...h.was.p, ...parts[0], i: mine.i }); h.was = null; L.holding(null); w.letGo(); } else { for (const p of parts) L.addPiece(p); if (h.held) h.held = false; h.off = [0, h.off[1], 0]; }
    changed();
  }
  function move(/** @type {any} */ p, /** @type {boolean} */ isPerson) {
    if (!outside()) return;
    L.remember();
    L.dropThing(p.i); changed();
    const it = p.m != null ? { m: p.m, k: p.k } : { f: p.f ?? faceOf(p) };
    begin(it, { y: p.y, s: p.s ?? 1, person: isPerson ? p : null, was: { p, person: isPerson } });
    if (inHand()) L.holding({ p, person: isPerson });
  }

  // ---- the people's talk
  function pressed(/** @type {any} */ p, /** @type {boolean} */ mine, /** @type {boolean} */ editing) {
    if (!mine && (p.kit || p.kitDoor)) { o.kit?.pressed(p); return; }   // THE CREATION KIT: a mod's own people and doors
    if (p.name == null || (editing && mine)) { open(p.name != null ? 'folk' : 'here', `x${p.i}`); return; }
    talk(p, mine);
  }
  function talk(/** @type {any} */ p, mine = true) {
    const said = p.say?.length ? p.say : [t('dff.make.hello', 'Good day to you.')], at = (talkAt.get(p.name) ?? -1) + 1;
    talkAt.set(p.name, at);
    const more = said.length > 1 ? [{ label: t('dff.make.more', 'Go on.'), onPick: () => later(() => talk(p, mine)) }] : [];
    o.choose([p.name, said[at % said.length]], [...more,
      ...(mine && p.c != null ? [{ label: t('dff.make.comeWithMe', 'Come with me.'), onPick: () => hire(p) }] : []),
      ...(mine ? [{ label: t('dff.make.change', 'Change them'), onPick: () => later(() => open('folk', `x${p.i}`)) }] : []),
      { label: t('dff.make.bye', 'Goodbye.'), onPick: () => {} }]);
  }
  const later = (/** @type {() => void} */ fn) => setTimeout(fn, 0);   // a box closes before the next one opens
  function hire(/** @type {any} */ p) {
    const c = L.addFollower({ ...p, pow: 0, st: 'home' });
    if (!c) { say(t('dff.make.crewFull', 'You can keep {n} followers. Send one away for good first.', { n: L.CREW_MAX })); return false; }
    L.dropThing(p.i); L.forgetUndo(); call(c); changed();
    return true;
  }

  // ---- the followers
  const withMe = () => W().crew.filter((/** @type {any} */ c) => c.st === 'with' || c.st === 'wait');
  function call(/** @type {any} */ c) {
    if (c.st === 'with' || c.st === 'wait') return true;
    if (c.st === 'rest') { say(t('dff.make.resting', '{name} is still recovering.', { name: c.name })); return false; }
    if (withMe().length >= SQUAD_SLOTS || companionsWithYou('made') >= COMPANION_SLOTS) { say(t('dff.make.slots', '{n} companions already walk with you. Send one home first.', { n: withMe().length || COMPANION_SLOTS })); return false; }   // THE SQUAD: five of the player's own
    c.st = 'with'; changed();
    say(t('dff.make.joins', '{name} walks with you.', { name: c.name }));
    return true;
  }
  registerCompanionCount('made', () => (o.on() ? withMe().length : 0));
  registerCompanionRoster('made', () => (o.on() ? withMe().map((/** @type {any} */ c) => ({ name: c.name, role: nameOfClass(c.c) })) : []));
  const members = new Map();
  const memberOf = (/** @type {any} */ c) => {
    let m = members.get(c.i);
    if (!m) members.set(c.i, m = { key: `${CREW_KEY}${c.i}`, boat: 'made', name: String(c.i) });
    Object.assign(m, { title: c.name, mobile: c.c, gender: c.g ? 'female' : 'male', person: c.p, health: c.hp ?? c.max, maxHealth: c.max, made: c });
    return m;
  };
  const crewOf = (/** @type {any} */ id) => L.followerOf(Number(id));
  const party = {
    get party() { return withMe().map(memberOf); },
    wake(/** @type {number} */ now) { for (const c of W().crew) if (c.st === 'rest' && now >= (c.until ?? 0)) { c.st = 'home'; delete c.until; delete c.hp; o.say(t('dff.make.recovered', '{name} has recovered and waits for your call.', { name: c.name })); } },
    knock(/** @type {any} */ _b, /** @type {any} */ id, /** @type {number} */ now) { const c = crewOf(id); if (!c || (c.st !== 'with' && c.st !== 'wait')) return false; c.st = 'rest'; c.until = now + L.REST_MINUTES / (o.healPace?.() ?? 1); delete c.hp; return true; },
    hurt(/** @type {any} */ _b, /** @type {any} */ id, /** @type {number} */ hp, /** @type {number} */ max) { const c = crewOf(id); if (!c) return; if (max > 0) c.max = Math.round(max); if (hp > 0) c.hp = Math.min(c.max ?? hp, Math.round(hp)); },
    isAshore: (/** @type {any} */ _b, /** @type {any} */ id) => { const c = crewOf(id); return !!c && (c.st === 'with' || c.st === 'wait'); },
  };
  /** A follower stood in a place: its strength once, the first time its body is rolled. */
  function onStood(/** @type {any} */ m, /** @type {any} */ rec) {
    const c = m.made, e = rec.entity;
    if (!e) return;
    e.level = Math.max(1, o.level() + c.pow * 3);
    if (o.stood) { try { o.stood(c, rec, !(c.max > 0)); } catch (x) { console.warn('[squad] stand', /** @type {any} */ (x)?.message ?? x); } }   // THE SQUAD: their mettle and their arms
    if (!(c.max > 0) && c.pow) { e.maxHealth = Math.max(5, Math.round(e.maxHealth * (c.pow > 0 ? 1.35 : 0.7))); e.health = e.maxHealth; }
  }
  /** A follower spoken to, wherever they stand. */
  function followerMenu(/** @type {any} */ c) {
    const line = c.say?.length ? c.say[Math.floor(Math.random() * c.say.length)] : t('dff.make.ready', 'I am with you.');
    o.choose([c.name, line], [
      c.st === 'wait' ? { label: t('dff.make.follow', 'Follow me.'), onPick: () => { c.st = 'with'; changed(); } } : { label: t('dff.make.wait', 'Wait here.'), onPick: () => { c.st = 'wait'; changed(); } },
      { label: t('dff.make.home', 'Go home until I call.'), onPick: () => { c.st = 'home'; changed(); } },
      { label: t('dff.make.bye', 'Goodbye.'), onPick: () => {} }]);
  }

  // ---- THE WINDOW
  const act = (/** @type {string} */ label, /** @type {() => void} */ fn, /** @type {string} */ k = '') => ({ label, act: fn, kind: k });
  const field = (/** @type {string} */ label, /** @type {any} */ at, /** @type {string|number} */ key, max = 32) => ({ label, value: at[key] ?? '', max, set: (/** @type {string} */ v) => { at[key] = v; } });
  const sexRow = (/** @type {any} */ p) => ({ label: t('dff.make.sex', 'Man or woman'), value: p.g ? t('dff.make.woman', 'Woman') : t('dff.make.man', 'Man'), act: () => { p.g = p.g ? 0 : 1; } });
  const classRow = (/** @type {any} */ p) => ({ label: t('dff.make.class', 'Kind'), value: nameOfClass(p.c), act: () => pickClass(p) });
  function pickClass(/** @type {any} */ p) { win?.ask([t('dff.make.whichClass', 'What are they?')], classes().map((c) => [nameOfClass(c), () => { p.c = c; }])); }
  const rename = (/** @type {any} */ p) => { p.name = o.randomName(seed(), p.g === 1) || p.name; };

  /** EDIT A ROOM: inside a building the Creator hands the player the home decorator's tools (scenes/worldModes.js). */
  function roomView() {
    const r = o.room?.();
    if (!r) return null;
    return [{ type: 'text', wide: true, lines: [t('dff.room.help', 'Furnish this building as you like: place furniture, lights and people, take out what stands here, and move or turn what you placed. It costs nothing and stays in your save.')] },
      { type: 'acts', wide: true, items: [act(r.on ? t('dff.room.more', 'Open the decorator') : t('dff.room.edit', 'Edit this room'), () => { close(); later(() => o.editRoom(true)); }, 'main'),
        ...(r.on ? [act(t('dff.room.stop', 'Stop editing'), () => { o.editRoom(false); say(t('dff.room.kept', 'The room stays as you made it.')); })] : [])] }];
  }
  function buildView() {
    const room = roomView();
    if (room) return room;
    if (!cat.read(refresh)) return [{ type: 'text', wide: true, lines: [t('dff.make.reading', 'Reading every building and piece in your game files: {n}%', { n: Math.round(cat.share() * 100) })] }];
    const groups = cat.groups(), g = groups.find((/** @type {any} */ x) => x.id === kind);
    if (g) return [
      { type: 'acts', wide: true, items: [act(t('dff.make.allKinds', 'All kinds'), () => { kind = null; }), act(t('dff.make.tryAll', 'Try them in the world'), () => start(g, 0), 'main')] },
      { type: 'rows', wide: true, items: g.items.slice(0, 400).map((/** @type {any} */ x, /** @type {number} */ i) => ({ name: x.name, meta: '', act: () => start(g, i) })) }];
    return [
      { type: 'text', wide: true, lines: [t('dff.make.buildHelp', 'Pick a kind, then a piece. It appears where you look, and the arrows step through the rest.')] },
      { type: 'rows', wide: true, items: groups.map((/** @type {any} */ x) => ({ name: x.name, meta: String(x.items.length), act: () => { kind = x.id; } })) }];
  }
  const start = (/** @type {any} */ g, /** @type {number} */ i) => begin(g.items[i], { list: g.items, i, snap: g.id === 'kit' ? 1.6 : 0 });

  function folkView(/** @type {string|null} */ picked) {
    const id = Number(/^x(\d+)$/.exec(picked ?? '')?.[1]), one = L.personOf(id);
    if (one) {
      one.say[0] ??= ''; one.say[1] ??= '';
      return [
        { type: 'fields', h: one.name, items: [field(t('dff.make.name', 'Name'), one, 'name'), field(t('dff.make.words1', 'Says'), one.say, 0, 160), field(t('dff.make.words2', 'Then says'), one.say, 1, 160)] },
        { type: 'group', items: [
          ...(one.c != null ? [{ type: 'laws', one: true, items: [classRow(one), sexRow(one), { label: t('dff.make.does', 'What they do'), value: /** @type {any} */ (DOES())[one.do], act: () => { one.do = L.DOES[(L.DOES.indexOf(one.do) + 1) % 3]; changed(); } }] }] : []),
          { type: 'acts', items: [act(t('dff.make.keep', 'Keep changes'), () => { settle(one); say(t('dff.make.kept', 'Kept.')); }, 'main'), act(t('dff.make.move', 'Move'), () => { settle(one); move(one, true); }),
            ...(one.c != null ? [act(t('dff.make.newFace', 'New face'), () => { one.p = seed(); changed(); }), act(t('dff.make.asFollower', 'Make a follower'), () => { settle(one); hire(one); })] : []),
            act(t('dff.make.remove', 'Remove'), () => { L.remember(); L.dropThing(one.i); changed(); }, 'danger')] }] }];
    }
    const reading = !cat.read(refresh);
    return [
      { type: 'fields', h: t('dff.make.newPerson', 'A new person'), items: [field(t('dff.make.name', 'Name'), person, 'name'), field(t('dff.make.words1', 'Says'), person.say, 0, 160), field(t('dff.make.words2', 'Then says'), person.say, 1, 160)] },
      { type: 'group', items: [
        { type: 'laws', one: true, items: [{ label: t('dff.make.look', 'Look'), value: person.look === 'folk' ? t('dff.make.lookFolk', 'Townsperson') : t('dff.make.lookClass', 'Fighter or creature'), act: () => { person.look = person.look === 'folk' ? 'class' : 'folk'; } },
          ...(person.look === 'class' ? [classRow(person), sexRow(person), { label: t('dff.make.does', 'What they do'), value: /** @type {any} */ (DOES())[person.do], act: () => { person.do = L.DOES[(L.DOES.indexOf(person.do) + 1) % 3]; } }] : [])] },
        { type: 'acts', items: [act(t('dff.make.anyName', 'Any name'), () => rename(person)), act(reading ? t('dff.make.wait2', 'Reading...') : t('dff.make.putIn', 'Put them in the world'), placePerson, 'main')] },
        { type: 'text', lines: [person.look === 'folk' ? t('dff.make.folkHelp', 'A townsperson stands and talks. The arrows change their look while you place them.') : t('dff.make.classHelp', 'A fighter moves, fights monsters as a guard, and can become your follower.')] }] },
      ...(W().folk.length ? [{ type: 'rows', wide: true, h: t('dff.make.yourPeople', 'Your people ({n} of {most})', { n: W().folk.length, most: L.FOLK_MAX }), items: W().folk.map((/** @type {any} */ p) => ({ name: p.name, meta: p.c != null ? nameOfClass(p.c) : t('dff.make.lookFolk', 'Townsperson'), key: `x${p.i}` })) }] : [])];
  }
  const settle = (/** @type {any} */ p) => { const c = p.st ? L.cleanFollower(p) : L.cleanPerson(p); if (c) { p.name = c.name; p.say = c.say; } changed(); };
  function placePerson() {
    if (person.look === 'folk' && !cat.people().length) { say(t('dff.make.noPeople', 'The people are still being read from your game files.')); return; }
    if (!person.name.trim()) rename(person);
    const p = { name: person.name, say: [...person.say], do: person.do, ...(person.look === 'class' ? { c: person.c, g: person.g, p: person.p } : {}) };
    if (person.look === 'class') begin({ f: faceOf(person) }, { person: p }); else begin(cat.people()[0], { person: p, list: cat.people(), i: 0 });
    if (inHand()) { person.name = ''; person.p = seed(); person.say = ['', '']; }
  }

  function crewView(/** @type {string|null} */ picked) {
    const one = L.followerOf(Number(/^x(\d+)$/.exec(picked ?? '')?.[1])), word = /** @type {any} */ ({ with: t('dff.make.stWith', 'With you'), wait: t('dff.make.stWait', 'Waiting'), home: t('dff.make.stHome', 'At home'), rest: t('dff.make.stRest', 'Recovering') });
    const rows = { type: 'rows', wide: true, h: t('dff.make.yourCrew', 'Your followers ({n} of {most})', { n: W().crew.length, most: L.CREW_MAX }), items: W().crew.map((/** @type {any} */ c) => ({ name: c.name, meta: `${nameOfClass(c.c)}, ${word[c.st]}`, key: `x${c.i}`, on: c === one })) };
    const p = one ?? recruit;
    p.say[0] ??= '';
    const strength = { label: t('dff.make.strength', 'Strength'), value: POWER()[p.pow + 1], act: () => { p.pow = p.pow >= 1 ? -1 : p.pow + 1; if (one) { delete one.max; delete one.hp; restand(one); } } };
    return [
      { type: 'fields', h: one ? one.name : t('dff.make.newFollower', 'A new follower'), items: [field(t('dff.make.name', 'Name'), p, 'name'), field(t('dff.make.words1', 'Says'), p.say, 0, 160)] },
      { type: 'group', items: [
        { type: 'laws', one: true, items: one ? [strength] : [classRow(p), sexRow(p), strength] },
        { type: 'acts', items: one ? [
          ...(one.st === 'home' ? [act(t('dff.make.call', 'Call'), () => call(one), 'main')] : one.st === 'with' ? [act(t('dff.make.wait', 'Wait here.'), () => { one.st = 'wait'; changed(); }), act(t('dff.make.sendHome', 'Send home'), () => { one.st = 'home'; changed(); })] : one.st === 'wait' ? [act(t('dff.make.follow', 'Follow me.'), () => { one.st = 'with'; changed(); }, 'main'), act(t('dff.make.sendHome', 'Send home'), () => { one.st = 'home'; changed(); })] : []),
          act(t('dff.make.keep', 'Keep changes'), () => { settle(one); say(t('dff.make.kept', 'Kept.')); }), act(t('dff.make.newFace', 'New face'), () => { one.p = seed(); restand(one); }),
          act(t('dff.make.another', 'Make another'), () => { win?.pick(null); }), act(t('dff.make.sendAway', 'Send away for good'), () => { L.dropThing(one.i); changed(); }, 'danger')]
          : [act(t('dff.make.anyName', 'Any name'), () => rename(recruit)), act(t('dff.make.makeThem', 'Make this follower'), makeFollower, 'main')] },
        { type: 'text', lines: [t('dff.make.crewHelp', 'Up to {n} companions walk with you at once. They follow you through doors, dungeons and travel, and recover if they fall.', { n: COMPANION_SLOTS })] }] },
      ...(W().crew.length ? [rows] : [])];
  }
  /** A follower changed in the body: sent off and stood anew by the layer. */
  function restand(/** @type {any} */ c) { const st = c.st; delete c.max; delete c.hp; if (st === 'with' || st === 'wait') { c.st = 'home'; setTimeout(() => { if (c.st === 'home') { c.st = st; changed(); } }, 1200); } changed(); }
  function makeFollower() {
    if (!recruit.name.trim()) rename(recruit);
    const c = L.addFollower({ ...recruit, st: 'home' });
    if (!c) { say(t('dff.make.crewFull', 'You can keep {n} followers. Send one away for good first.', { n: L.CREW_MAX })); return; }
    recruit.name = ''; recruit.p = seed(); recruit.say = [''];
    changed(); call(c);
  }

  function hereView(/** @type {string|null} */ picked) {
    const w = world(), list = o.outside() && w ? w.nearby() : [], one = L.pieceOf(Number(/^x(\d+)$/.exec(picked ?? '')?.[1]));
    const tools = { type: 'acts', wide: true, items: [act(w?.editing ? t('dff.make.touchOn', 'Touch to edit: on') : t('dff.make.touchOff', 'Touch to edit: off'), () => { if (w) w.editing = !w.editing; }, w?.editing ? 'main' : ''), ...(L.undoCount() ? [act(t('dff.make.undo', 'Undo'), () => { L.undo(); tellIn = 0.2; })] : [])] };
    const rows = list.length ? { type: 'rows', wide: !one, h: t('dff.make.placed', 'Placed near you ({n} of {most} pieces)', { n: W().pieces.length, most: L.PIECES_MAX }), items: list.map((/** @type {any} */ x) => ({ name: nameThing(x.p), meta: t('dff.make.metres', '{n} m', { n: Math.round(x.d) }), ...(x.person ? { act: () => { win?.go('folk', `x${x.p.i}`); } } : { key: `x${x.p.i}`, on: x.p === one }) })) }
      : { type: 'text', wide: true, lines: [t('dff.make.nothing', 'Nothing of yours stands near here yet.')] };
    if (!one) return [tools, { type: 'text', wide: true, lines: [t('dff.make.touchHelp', 'With "Touch to edit" on, press Interact on anything you made to change it.')] }, rows];
    return [tools, rows, { type: 'stick', items: [{ type: 'text', h: nameThing(one), lines: [t('dff.make.about', 'Turned {y}\u00b0, size {s}', { y: Math.round(one.y), s: one.s })] },
      { type: 'acts', items: [act(t('dff.make.move', 'Move'), () => move(one, false), 'main'), act(t('dff.make.copy', 'Copy'), () => begin({ design: { parts: [{ ...one, o: [0, 0, 0], y: 0, s: 1 }] } }, { y: one.y, s: one.s })),
        act(one.k === 0 ? t('dff.make.ghostly', 'You walk through it') : t('dff.make.solid', 'It is solid'), () => { if (one.k === 0) delete one.k; else one.k = 0; changed(); }),
        act(t('dff.make.remove', 'Remove'), () => { L.remember(); L.dropThing(one.i); changed(); }, 'danger')] }] }];
  }
  function designView() {
    const near = o.outside() && world() ? world().nearby(400).filter((/** @type {any} */ x) => !x.person) : [];
    const save = (/** @type {number} */ r) => { const ps = near.filter((/** @type {any} */ x) => x.d <= r).map((/** @type {any} */ x) => x.p); if (W().designs.length >= L.DESIGNS_MAX) { say(t('dff.make.designsFull', 'You can keep {n} designs. Remove one first.', { n: L.DESIGNS_MAX })); return; } if (ps.length > L.DESIGN_PARTS) { say(t('dff.make.designBig', 'A design holds {n} pieces. Try a smaller circle.', { n: L.DESIGN_PARTS })); return; } const d = L.designOf(t('dff.make.designName', 'Design {n}', { n: W().designs.length + 1 }), ps); if (d) { W().designs.push(d); changed(); say(t('dff.make.designKept', 'Kept as "{name}".', { name: d.name })); } };
    const within2 = (/** @type {number} */ r) => near.filter((/** @type {any} */ x) => x.d <= r).map((/** @type {any} */ x) => x.p);
    const within = (/** @type {number} */ r) => near.filter((/** @type {any} */ x) => x.d <= r).length;
    return [
      ...(o.kit?.blocks?.({ act, say, near: within2, drop: (/** @type {any[]} */ ps) => { L.remember(); for (const p of ps) L.dropThing(p.i); changed(); } }) ?? []),   // THE CREATION KIT: a mod's own places, set out here
      { type: 'text', wide: true, lines: [t('dff.make.designHelp', 'Keep what you built as one design, then place the whole of it again anywhere.')] },
      ...(within(60) ? [{ type: 'acts', wide: true, h: t('dff.make.designSave', 'Keep what stands around me'), items: [10, 25, 60].filter((r) => within(r)).map((r) => act(t('dff.make.within', 'Within {r} m ({n} pieces)', { r, n: within(r) }), () => save(r))) }] : []),
      ...W().designs.map((/** @type {any} */ d) => ({ type: 'group', items: [{ type: 'fields', items: [field(t('dff.make.pieces', '{n} pieces', { n: d.parts.length }), d, 'name')] }, { type: 'acts', items: [act(t('dff.make.place', 'Place'), () => begin({ design: d, name: d.name }), 'main'), act(t('dff.make.remove', 'Remove'), () => { W().designs.splice(W().designs.indexOf(d), 1); changed(); }, 'danger')] }] }))];
  }
  const TABS = () => [{ id: 'build', label: t('dff.make.tabBuild', 'Build') }, { id: 'folk', label: t('dff.make.tabFolk', 'People') }, { id: 'crew', label: t('dff.make.tabCrew', 'Followers') }, { id: 'here', label: t('dff.make.tabHere', 'Placed') }, { id: 'design', label: t('dff.make.tabDesign', 'Designs') }];
  const refresh = () => { if (win && !win.done) win.refresh(); };
  function open(tab = 'build', picked = /** @type {string|null} */ (null)) {
    if (!o.on()) { o.say(t('dff.make.off', 'The Creator is off. Turn it on in Settings, under World.')); return; }
    if (inHand()) finish();
    win = o.window({
      tabs: TABS, tab, picked, name: t('dff.make.title', 'Creator'),
      view: (/** @type {string} */ id, /** @type {string|null} */ at) => ({ title: t('dff.make.title', 'Creator'), sub: '', picked: at, blocks: id === 'folk' ? folkView(at) : id === 'crew' ? crewView(at) : id === 'here' ? hereView(at) : id === 'design' ? designView() : buildView() }),
      closed: () => { for (const p of [...W().folk, ...W().crew]) p.say = (p.say ?? []).map((/** @type {string} */ x) => String(x).trim()).filter(Boolean); win = null; },
    });
    if (!win) o.say(t('dff.make.noWindow', 'The Creator needs the enhanced interface.'));
  }

  // ---- co-op
  const tell = (force = false) => { const text = JSON.stringify(L.wordOf()); if (!force && text === told) return; told = text; coopSend('made', JSON.parse(text)); };
  coopOnWord('made', (/** @type {string} */ from, /** @type {any} */ d) => { friendsMade.set(from, L.readWord(d)); lent = null; });
  coopOnJoin(() => { if (o.on() && (W().pieces.length || W().folk.length)) tell(true); });
  const friendsMade = new Map();
  let lent = /** @type {any} */ (null);
  L.onCreation((loaded) => { if (loaded) { members.clear(); tellIn = 1; const w = world(); if (w?.hand) { w.hand.was = null; w.letGo(); } } });

  return {
    /** THE SQUAD (systems/squad/squadDesk.js): the followers, for the page that hires, arms and works them. */
    squad: { crew: () => W().crew, call, changed, restand, className: nameOfClass, drop: (/** @type {number} */ i) => { L.dropThing(i); changed(); },
      add: (/** @type {any} */ p) => { const c = L.addFollower(p); if (!c) say(t('dff.make.crewFull', 'You can keep {n} followers. Send one away for good first.', { n: L.CREW_MAX })); else changed(); return c; } },
    open, party, onStood, pressed,
    allow: (/** @type {any} */ m) => m.made?.st !== 'wait',
    follow: (/** @type {any} */ m, /** @type {any} */ _r, /** @type {number} */ _i, /** @type {any} */ go) => (m.made?.st === 'wait' ? null : go),
    /** A press on a body of mine: a follower, or a made fighter. */
    pressBody(/** @type {any} */ key) {
      if (String(key).startsWith('madekit:')) return o.kit?.pressBody(key) ?? false;   // THE CREATION KIT
      const id = Number(String(key).split(':')[1]), c = String(key).startsWith(CREW_KEY) ? L.followerOf(id) : null, p = c ? null : L.personOf(id);
      if (c) followerMenu(c); else if (p) pressed(p, true, !!world()?.editing);
      return !!(c || p);
    },
    /** The followers' cards, for the party panel. */
    cards: (/** @type {any[]} */ bodies) => (o.on() ? withMe() : []).map((/** @type {any} */ c) => { const key = `${CREW_KEY}${c.i}`, e = bodies.find((b) => b.companion === key && !b.dead)?.entity ?? null, hm = e?.maxHealth ?? c.max ?? 100; return { key, name: c.name, role: nameOfClass(c.c), h: e ? e.health : c.hp ?? hm, hm, fx: [] }; }),
    /** Each frame, in every mode. */
    frame(/** @type {number} */ dt) {
      const w = world(), h = w?.hand ?? null;
      if (w && lent !== w) { for (const id of w.friendIds()) w.friend(id, null); for (const [id, d] of friendsMade) if (coopHas(id)) w.friend(id, d); w.pressed = pressed; w.titleOf = nameThing; lent = w; }
      for (const id of [...friendsMade.keys()]) if (!coopHas(id)) { friendsMade.delete(id); w?.friend(id, null); }
      if (tellIn > 0 && (tellIn -= dt) <= 0) tell();
      if (h && (!o.outside() || !o.on())) finish();
      const now = w?.hand ?? null;
      bar.draw(now && !o.busy?.() ? { name: `${now.person?.name ?? now.it.name ?? nameThing(now.design.parts[0])}${now.list ? `  ${now.i + 1}/${now.list.length}` : ''}${now.none ? ` ${t('dff.make.missing', '(not in your game files)')}` : now.ready ? '' : ' ...'}`, list: !!now.list, snap: now.snap ? t('dff.make.grid', 'Grid {n}', { n: now.snap }) : t('dff.make.free', 'Free'), held: now.held, ready: now.ready && !!now.n, sized: !now.person } : null);
    },
    placing: () => !!inHand(), finish,
  };
}
