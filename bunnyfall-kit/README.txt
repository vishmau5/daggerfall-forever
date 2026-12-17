Bunnyfall features for Daggerfall Forever (dff-update-43)
==========================================================

Install (Termux, in ~/daggerfall-forever):
  unzip -o ~/downloads/dff-update-40.zip
  node bunnyfall-kit/patch-bunnyfall.mjs
  bash rebuild.sh

rebuild.sh and update-game.sh now run the kit by themselves, so a game update keeps these features.
The kit is safe to run again: it skips what is already done and stops with "!!" lines if the
game's code changed in a place it needs (send a screenshot then).

What it adds
- Dodge (from Bunnyfall): tap a direction twice quickly for a short dash. On the phone, flick the
  joystick the same way twice. Twice as far with a one-handed weapon drawn. Not while swimming,
  levitating, riding, climbing or knocked down. Switch: Settings > Controls > "Double-tap to dodge".
- Dodge button (update 42): on screen left of Block; dodges the way you push the stick, or back.
- Forts of Daggerfall, parts 1 + 2: 258 forts across 41 regions of High Rock and western
  Hammerfell: 144 walled dungeon keeps (cellar door down to the dungeon), 65 fort villages and
  49 fort hamlets, with curtain walls, towers, gates, wall walks and their furnishings.
  Bunnyfall holds 34 of them back for reasons that do not apply to Daggerfall Forever; all stand here.
  Switch: Mods menu > Forts of Daggerfall (on). Takes effect when the world next loads.
  A fort takes a moment to build when it first comes into view (a short stutter).
  Not yet: soldiers, archers, raiders, town soldiers, traps and the 40 quests.

Not in this kit yet: combat chains (need Bunnyfall's combat-skills system), Fishing NPCs,
Detailed Ships, Aquatic Sprites, Rox's New Argonians, spell icon pack.

Licences
- Bunnyfall (Killbow/bunnyfall) is AGPL-3.0: if you share an app built with this kit, share its
  source code too. Daggerfall Forever itself is MIT.
- Forts of Daggerfall ships no licence (Bunnyfall lists it as an open question). Fine on your own
  phone; check the mod's Nexus "Permissions" before sharing a build with it.

Kit 44 - Forts of Daggerfall, part 3: the people
  Raider keeps: raiders, a lord (drops his head), hounds, archers on the walls, prisoners in cages.
  Fort towns/hamlets: archers of the region on the walls (friendly), guards, a caged outlaw.
  The fallen stay fallen (kept in your save). Switch: Mods > Forts of Daggerfall > People.
  Not ported: ballistas, freeing prisoners by lever, Bounty Warden, town soldiers, fort quests, traps.

Kit 45 - Forts of Daggerfall, part 4: guild and noble quests
  11 quests from the Fighters, Mages, Dark Brotherhood, temples, knightly orders, nobles and merchants:
  bandit-lord and outlaw bounties (bring back the head), a caged pilgrim, cleanse undead or conjurer forts,
  orders and supplies for a fort's noble, raiders at the city fort.
  Town forts now have a noble to talk to; cage levers in raider keeps open (prisoners walk free).
  Switch: Mods > Forts of Daggerfall > Quests (needs People on).
  Not ported: the Marshal's quests, Duke Vocco's main quest, the Thieves Guild cache quest.

Kit 46 - Bunnyfall combat feel
  Enemies fall when slain (tip over, then the body shows), glancing blows (Dodging + Agility, light armour:
  up to 44% of landed hits do a quarter damage), two-handed cleave (two extra enemies within 3 m for 50%;
  claymore three for 60%). Each has its own switch in Settings > Controls.

Kit 47 - Bunnyfall weapon rework + Spell Shield gate
  Weapon rows (daggers x1.33, bows x1.34-1.42 ...), family traits (katana x1.5 on a fresh foe, saber build-up to
  +25%, axes x1.25 under half health, short blades x1.25 sneak attacks, flail 1-in-7 doubles, longsword steady roll),
  mace/flail armour pierce, shields block 5-18% and a staff 10%, light flail swings 15% faster.
  Spell Shield gate: the last Shield breaking swallows the rest of the blow (up to 2x its strength), rests 2 rounds.
  Switches in Settings > Controls. These stack with Daggerfall Forever's own combat powers.

Kit 48 - Grappling Hook (Dungeon Systems heavy gear)
  Item 5865 (Bunnyfall's 565; 564/565 clash with Daggerfall Forever's Infinite Arrow, so 5864/5865 here).
  Sold on general store and pawn shop counters (quality 5+), 2% in dungeon piles. Kept in the pack, never held.
  Action "Throw the grappling hook" (unbound on keyboard; pick it for a touch button slot or a Tool panel button).
  Throws 32 m at a wall, ledge or ground and pulls you there; Jump lets go; 6 s cooldown (1.5 s after a miss).
  No throw frames or rope drawn yet. Royal Ballista item is registered but held off shelves until kit 49.

Kit 49 - Royal Ballista (Dungeon Systems heavy gear) + the hook's rope
  Item 5864. Weaponsmiths of quality 12+ (half the time), 1% in dungeon piles. Two-handed, scored on Archery,
  7-27 damage, fires arrows as bolts on an arc that burst on landing (up to 3 more foes within 3.5 m, walls stop it).
  Reload x3, 6 s to ready, 60% foot speed while drawn. Arc + landing ring shown while aimed; the hook's rope and
  its cooldown ring are drawn too.

Kit 50 - Bunnyfall weapon abilities, part 1
  86 of Bunnyfall's 92 weapon abilities (not the 4 crossbow ones - no crossbow here - nor the tanto's 2 self-blessings),
  translated onto Daggerfall Forever's technique runner (swing / dash / leap / piercing shot / arrow rain), with their
  own potency, fatigue and cooldown. Learned at weapon skill 25/50/75/100; keys Ability 1-4 (Android A1-A4, F17-F20).
  A combo of several beats lands as one blow with all their potency for now. Switch: Settings > Controls.

Kit 51 - Bunnyfall ability combos
  The 24 multi-hit abilities now strike every beat (Nightfall 5, Hundred-Fist Ascension 7, Silver Tempest 6 ...),
  each its own swing and share of the potency (Bunnyfall's stage shares where it has them), at the combo's tempo
  (1.25-1.85x a plain swing). One fatigue price and cooldown per use. A combo stops if the weapon changes.

Kit 52 - Bunnyfall abilities: stages, volleys, effects
  FIX: dash/leap abilities from kit 50 launched you but never struck - they strike on landing now.
  Combo stages that move dash again (Dancing Route, Untouchable Waltz). Ghost Volley / Broadhead Barrage loose
  2 / 3 arrows in a fan. Sneak bonus on unaware foes (Veil Cut x1.8 ...). 21 abilities shove what they hit.
  Rank 100 abilities share a 28 s recovery, as in Bunnyfall.

Kit 53 - Bunnyfall ability buffs, afterimages, ability list
  Self buffs for their rank's rounds (10/13/16/20 x 5 s): Fortify Speed/Strength (a share of the stat), Shield (a
  share of max health: war axe), concealment (Vanishing Sheath, Ghost Volley). Afterimages / guard charges (tanto,
  wakizashi, broadsword, staff) each stop one enemy blow outright; a glance brings one back; Veil Cut, Kidney Step
  and Vaulting Riposte leave one. Android Tool > Abilities lists the weapon's four with state, cooldown and text.

Kit 54 - Bunnyfall combinations (Ability 5 and 6)
  Bunnyfall's 30 combinations: each joins two weapon skills and is learned when both reach its rank (75 or 100).
  Ability 5 (Android C1) uses a rank 75 one, Ability 6 (C2) a rank 100 one, for the weapon in hand's family. Which
  one: the pick made in Tool > Abilities, else the learned one whose other skill is highest. The ten bow
  combinations are two presses: the bow shot marks the enemy it hurts for 15 s, then with the other weapon drawn the
  same key strikes that enemy. A combination's two halves share the rank 100 recovery as one ability.
  Repair: earlier kits added the dungeon's falling-bodies line again on every rebuild; this kit keeps one.

Kit 55 - Bunnyfall racial abilities and traits (Ability 7)
  Each race's own ability on Ability 7 (Android R): Breton Wardbreaker, Redguard Sword-Song (stance: +10 to hit,
  +1 damage per 3 levels, +8% Speed, 75 s), Nord Frostborn Charge, Dark Elf Ashstep, High Elf Perfect Focus (+7 to
  hit, Free Action), Wood Elf Forest Ambush (bow: blend and shoot), Khajiit Predator's Pounce, Argonian Marsh Coil
  (Water Breathing). 25 s cooldown. Bunnyfall's Imperial, Lilmothit, Lungaris and Orc have no race here.
  Racial traits (Controls switch "Bunnyfall racial traits"): 15% less damage from some enemy blows and 15% faster
  walk or run while the race's condition holds. Tool > Abilities shows yours.

Kit 56 - Bunnyfall utility abilities (Ability 8)
  Eleven utilities, each learned when any weapon skill reaches its rank: Trailblazer (10), Unbound Will and
  Featherstep (20), Wayfarer's Anchor Mark / Recall and Hunter's Awareness (30), Deepwater Training, Riverstride and
  Breakaway (40), Field Antidote and Lockbreaker (50). Spells on yourself with their own cooldowns; no fatigue.
  Android Tool > Abilities lists them: tap one to use it; the U button (Ability 8) then uses the one last tapped.
  The anchor pair uses the game's own Mark / Recall anchor.

Kit 57 - Bunnyfall weapon kits and short-blade seals
  Each weapon family builds its own meter from plain fighting, and a Bunnyfall ability spends it:
  Long Blade Edge (varied swings; the ability hits harder and leaves a Sword Light; Riposte Guard after it),
  Axe Rend bleeds / Fury (full: the ability heals) / Bloodrush (kills: Speed, shorter axe cooldowns) / Headsman,
  war axe guards Hold the Line instead of a Shield, Blunt Daze (full: held, armour Shattered) / Aftershock /
  Earthshaker / Unstoppable, Archery Focus (far, unaware or still-drawn hits) -> trick shot, Quarry, Tumble,
  Bare hands Momentum (damage, swing speed, Ki, Flow at 10, Rising Dragon), Short blade Seals (+15% each, then the
  blade's finish: dagger smoke, tanto fire, shortsword lightning, wakizashi caltrops), Vanish on a backstab kill.
  Android shows the meter under the crosshair. Controls switch "Bunnyfall weapon kits".

Kits 60-61 - Android
  60: the X Attack button turns the camera while held (src/ui/touch/touch.js exposes __dffTouchLook).
  61: mods from a phone folder: modRegistry.js and the Mods menu's Open Mods Folder use the Android app's stand-in
      for the desktop mods bridge (android.js __dffAndroidMods, MainActivity modsList / modsRead / pickModsFolder).

Kit 62 - Bunnyfall 0.2.239
  Shield guard and parry (Guard key, Android G; shield in the left hand, weapon drawn; Buckler lets 55% through,
  Tower 25%; poise and guard break; raise just before a blow to parry, not iron blows), enemy spell wind-ups (Enhanced
  AI: a line on the ground first; a stagger or knockback cancels; a touch spell misses a target that stepped away),
  bow full-draw cue (800 ms: creak + crosshair flash), shield widget recoil on by default (Any Hit), telegraphs for
  every creature (classic and Enemy Expansion monsters get blow families; beasts and brutes from level 1, blades from
  5; wind-ups x1.2 below level 5). Four Controls switches.

Kit 64 - one Block button
  With the Bunnyfall shield guard switch on and a shield in the left hand, the Block key raises the Bunnyfall guard and
  the game's own active block stays down (no stacking); with no shield, Block is the game's block and parry. Android:
  the G button and the Walk / Run / Sprint button are removed (the stick sprints past 80% of its throw).

Kit 65 - the shield guard on the stamina pips
  The Bunnyfall guard shows on the game's own block pips (combat/activeBlock.js setBlockPipSource): Buckler 3, Round 4,
  Kite and Tower 5 pips, filled by the guard's strength (poise), gold in the parry window and after a parry, red while
  broken, fading 0.85 s after the shield is lowered. The crosshair guard bars are gone; the shield widget rises for the
  guard as it does for the game's block.

Kit 66 - Active Block rules (gloomWOLF, nexusmods daggerfallunity 1483) for the one Block button
  combat/bunnyfall/activeBlockRules.js + edits in combat/activeBlock.js: block with a shield, a two-hander, two weapons
  or bare fists (not one one-hander alone, not a bow); parry window 0.40 s; the guard keeps off gear (Buckler 10%,
  Round 15%, Kite 20%, Tower / two-hander 25%, + material up to 25%; fists up to 50% by Hand-to-Hand; two weapons
  12.5% + half material) + body (Dodging and Strength 0.25% a point, up to 25% each), capped 55% (PCAAO); fatigue by
  the blow's force, 1% less per Endurance point. Extras: 160-degree front, 50% slower while blocking (Running offsets),
  Deflected! on a frontal miss. The game's pips, guard break, riposte and shove stay; the Bunnyfall shield guard stands
  down while these rules are on. Five Controls switches.

Kit 67 - a lone one-handed weapon blocks (weakly) under the Active Block rules: 5% + half the material, half the body pool; 2 pips.

Kit 68 - Oblivion Gates in single player (systems/gate/solo/soloGateRoom.js + edits in scenes/world.js)
  Offline, Dagon's Breach follows the game's own clock: the omen at 17:00, the gate rises at 19:00, opens 20:00-22:00,
  sealed after 22:00, and the Wrath and the collapse at midnight - every game day. Its Burning Court's fight runs on the
  device: the relay's gate room re-made locally around the same boss brain (net/gate/gateBrain.js), so the Warden, his
  marks, phases, courts, crystals and host fight as online, sized for one fighter. The kill gives an unsigned receipt
  whose seed rolls the spoils on the court's floor; the kill is kept on the device so a reload does not raise that
  night's gate again. Pausing the game pauses the fight. The rite, the Sigil Broker and the account service stay online.
  Pref bfSoloGates (Controls: "Oblivion Gates in single player", on), read when the game loads. Co-op and online games
  keep the relay's gates.

Update 69 - the game is renamed Daggerfall Ultimate (run: bash rebrand.sh "Daggerfall Ultimate"); Android: no Walk, Run,
  Sprint or Walk / Run / Sprint button (removed on every start, and gone from Layout > Add and Tool > Actions).

Kit 70 - "Ported by Vishesh" under the game name (ui/brandMark.js): title screen, main menu, menu home mark.

Kit 71 - Android: the gameplay HUD starts at 80% (uiPrefs hudScale default when DffAndroid is present); android.js zooms
  the main and pause menus to fit (auto: screen height / 520, Tool > Layout > Menu size).

Kit 73 - Place anywhere (The Long Road's placement mode, rebuilt with Daggerfall's own pictures): 16 camp pieces
  (systems/gear/placeGear.js, templates 5880-5895) sold at General Stores and Pawn Shops, console `gear`. Use one outdoors:
  a ghost stands ahead of you; Closer/Farther/Up/Down/Place/Cancel bar (keys [ ] - = Enter Backspace). Placed pieces are
  storage piles wearing their picture, saved with the game (mod save data dff-place-anywhere), stood again near you;
  take the piece out to pack it up. Lanterns, candles and torches light. Outdoors only.

Kit 74 - Build and trap: Wall, Window Wall, Doorway, Floor, Ceiling, Post, Stair (Daggerfall interior kit models, 3.2 m grid,
  3.225 m storeys, nine styles, solid, two-sided), Bear Trap / Spike Trap / Caltrops / Alarm Bell (painted pictures,
  archive 38995; hurt and hold foes, never the player), Builder's Hammer packs any piece up. Templates 5896-5907.

Update 75 - Farming: Garden Plot (5918) + Cabbage/Carrot/Potato/Corn Seeds (5914-5917) and crops (5910-5913, foods via
  registerFoods). Sow by an empty plot; grows over 2-5 game days (winter half speed); ripe -> the harvest (and sometimes
  seeds) lies in the plot; take it and the earth is bare again.

Kit 76 - Followers like Skyrim's (systems/followers/followers.js): hire sellswords in towns (3 a day a town, 12 classes,
  level near yours, 100 + 60/level gold), up to 3 hired; they follow everywhere through scenes/crewAshore.js, fight, grow
  with you; downed -> rest 6 game hours; orders Wait / Follow / Part ways. Console `followers`, Android Tool > Actions >
  Followers (also addable as an on-screen button). Shares the 3 companion places.

Kit 77 - Undo of kit 76: followers removed at the user's word (world.js put back, src/systems/followers deleted, Android
  Followers buttons dropped). The game is as at update 75.

Kit 78 - Arrowfall (after xmdroy3's mod, our own code): the player's missed arrows still stick where they strike (the
  game's stuck arrows) and now skip off walls they graze (under 28 degrees: 85%, steeper 12%), tumble down and lie where
  they land, and break 8% of the time on a near-straight hit. Pref bfArrowfall.
