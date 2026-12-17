// @ts-check
// dff-bunnyfall kit: Bunnyfall's weapon abilities (Killbow/bunnyfall src/combat/abilities registry.js + milestones.js +
// weaponLadders.js, AGPL-3.0), each translated into one of Daggerfall Forever's technique shapes (combat/technique/
// techniqueRoster.js: swing, dash, leap, pierce, rain) so its runner performs them: its flights, strikes, arrows,
// cooldowns and fatigue. Generated from Bunnyfall's own numbers (potency -> base, cooldownMs -> cooldown, the rank's spend ->
// fatigue, the first stage's advance -> the flight). A combo of several beats strikes each beat in turn (bf.strikes,
// bf.shares of the potency, bf.tempo times a plain swing's speed; combat/bunnyfall/abilities/bfAbilities.js bfBeatBlow). `bf` keeps Bunnyfall's id, rank, skills, weapon templates (the ballista renumbered 5864; 'bare' bare hands),
// beat count and description.
// BF-ABIL5: Bunnyfall's 30 combinations too (combinations.js + combinationLadders.js), one technique for each of the two
// weapon families each joins (id@skill; bf.combo the combination's own id, bf.link 'mark' / 'follow' for the bow ones).
// BF-RACE1: and the racial abilities (racialProfiles.js) of the eight races here; 'self' a stance with no strike.
// Not here: Bunnyfall's crossbow (Daggerfall Forever has none) and the tanto's two self-blessings (Edge Ritual, Shared
// Resolve), which need its buff system.
/* eslint-disable */
export const BF_ABILITY_TECHNIQUES = Object.freeze({
 "weapon.dagger.veil-cut": {
  "name": "Veil Cut",
  "base": 1,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.dagger.veil-cut",
   "rank": 25,
   "skills": [
    28
   ],
   "templates": [
    113
   ],
   "beats": 1,
   "description": "Vanish as you strike: enemies within 6 meters lose sight of you for 2 seconds, so the cut lands on an enemy that has yet to detect you for extra damage. Leaves 1 afterimage that stops one enemy blow.",
   "unaware": 0.8,
   "strikeImages": 1
  }
 },
 "weapon.dagger.kidney-step": {
  "name": "Kidney Step",
  "base": 1.25,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.5
  ],
  "behind": 1.1,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.dagger.kidney-step",
   "rank": 50,
   "skills": [
    28
   ],
   "templates": [
    113
   ],
   "beats": 1,
   "description": "Aim at a nearby enemy and dash to a clear position around it. A strike from behind deals extra damage. Leaves 1 afterimage that stops one enemy blow.",
   "strikeImages": 1
  }
 },
 "weapon.dagger.marked-for-silence": {
  "name": "Marked for Silence",
  "base": 1.45,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.dagger.marked-for-silence",
   "rank": 75,
   "skills": [
    28
   ],
   "templates": [
    113
   ],
   "beats": 1,
   "description": "Mark an enemy on a damaging hit. Your next damaging dagger technique against it within six seconds gains a burst bonus."
  }
 },
 "weapon.dagger.nightfall": {
  "name": "Nightfall",
  "base": 3.25,
  "fatigue": 14,
  "cooldown": 35,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.dagger.nightfall",
   "rank": 100,
   "skills": [
    28
   ],
   "templates": [
    113
   ],
   "beats": 5,
   "description": "Commit to five rapid strikes on one enemy. Each strike gains damage from behind and against enemies below 40% health.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.2,
    0.2,
    0.2,
    0.2,
    0.2
   ],
   "tempo": 1.7,
   "capstone": true
  }
 },
 "weapon.tanto.battle-prayer": {
  "name": "Battle Prayer",
  "base": 1.45,
  "fatigue": 4,
  "cooldown": 7.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.tanto.battle-prayer",
   "rank": 25,
   "skills": [
    28
   ],
   "templates": [
    114
   ],
   "beats": 1,
   "description": "Cut while invoking a blessing that grants 8% Speed and 2 afterimages for 10 magic rounds. Each afterimage stops one enemy blow, and a blow that glances off brings one back.",
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 8
    }
   ],
   "rounds": 10,
   "afterimages": 2
  }
 },
 "weapon.tanto.hundredfold-blessing": {
  "name": "Hundredfold Blessing",
  "base": 3.05,
  "fatigue": 14,
  "cooldown": 30,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.tanto.hundredfold-blessing",
   "rank": 100,
   "skills": [
    28
   ],
   "templates": [
    114
   ],
   "beats": 3,
   "description": "Strike three times and gain 12% Speed, 10% Strength, and 4 afterimages for 20 magic rounds. Each afterimage stops one enemy blow, and a blow that glances off brings one back.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.33,
    0.33,
    0.33
   ],
   "tempo": 1.4,
   "capstone": true,
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 12
    },
    {
     "type": 9,
     "subType": 0,
     "pct": 10
    }
   ],
   "rounds": 20,
   "afterimages": 4
  }
 },
 "weapon.shortsword.quickstep-slash": {
  "name": "Quickstep Slash",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 2.7,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "weapon.shortsword.quickstep-slash",
   "rank": 25,
   "skills": [
    28
   ],
   "templates": [
    116
   ],
   "beats": 1,
   "description": "Dash a short distance and cut along your path."
  }
 },
 "weapon.shortsword.vaulting-riposte": {
  "name": "Vaulting Riposte",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   2.8
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.shortsword.vaulting-riposte",
   "rank": 50,
   "skills": [
    28
   ],
   "templates": [
    116
   ],
   "beats": 1,
   "description": "Vault to the side of the enemy under your aim and punish an interruptible wind-up or an overextended enemy. Leaves 1 afterimage that stops one enemy blow.",
   "strikeImages": 1
  }
 },
 "weapon.shortsword.dancing-route": {
  "name": "Dancing Route",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 3.1,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "weapon.shortsword.dancing-route",
   "rank": 75,
   "skills": [
    28
   ],
   "templates": [
    116
   ],
   "beats": 2,
   "description": "Dash through up to two enemies, then change direction for a second dash.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "lane",
     "length": 2.8,
     "halfW": 0.9,
     "strike": "StrikeLeft"
    }
   ],
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.46,
    0.54
   ],
   "tempo": 1.45
  }
 },
 "weapon.shortsword.untouchable-waltz": {
  "name": "Untouchable Waltz",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 31.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   2.8
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.shortsword.untouchable-waltz",
   "rank": 100,
   "skills": [
    28
   ],
   "templates": [
    116
   ],
   "beats": 3,
   "description": "Hop to one side of your enemy, then the other, cutting each time. The final dash disrupts up to three enemies in its path.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "foe",
     "range": [
      0.5,
      2.8
     ],
     "behind": 0.6,
     "reach": 2.2,
     "arc": "view",
     "strike": "StrikeLeft"
    },
    {
     "mech": "dash",
     "aim": "lane",
     "length": 3.6,
     "halfW": 0.9,
     "strike": "StrikeDown"
    }
   ],
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.25,
    0.3,
    0.45
   ],
   "tempo": 1.55,
   "shove": 1,
   "capstone": true
  }
 },
 "weapon.wakizashi.crosscut": {
  "name": "Crosscut",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.wakizashi.crosscut",
   "rank": 25,
   "skills": [
    28
   ],
   "templates": [
    117
   ],
   "beats": 2,
   "description": "Cut twice. Pair with a second short blade to use the offhand on the second hit.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.5,
    0.5
   ],
   "tempo": 1.25
  }
 },
 "weapon.wakizashi.twin-guard": {
  "name": "Twin Guard",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.wakizashi.twin-guard",
   "rank": 50,
   "skills": [
    28
   ],
   "templates": [
    117
   ],
   "beats": 1,
   "description": "Gain 2 afterimages with any offhand setup and answer with a cut that punishes an exposed enemy. Each afterimage stops one enemy blow, and a blow that glances off brings one back.",
   "rounds": 13,
   "afterimages": 2
  }
 },
 "weapon.wakizashi.mirrored-tempo": {
  "name": "Mirrored Tempo",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.wakizashi.mirrored-tempo",
   "rank": 75,
   "skills": [
    28
   ],
   "templates": [
    117
   ],
   "beats": 3,
   "description": "Alternate hands with a second short blade. The final cut carries the largest share of damage.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.23,
    0.32,
    0.45
   ],
   "tempo": 1.45
  }
 },
 "weapon.wakizashi.two-moon-dance": {
  "name": "Two-Moon Dance",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 1.76,
  "fx": "cleave",
  "bf": {
   "id": "weapon.wakizashi.two-moon-dance",
   "rank": 100,
   "skills": [
    28
   ],
   "templates": [
    117
   ],
   "beats": 5,
   "description": "Alternate a series of rapid cuts, then sweep up to three enemies with the lead blade.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.14,
    0.16,
    0.17,
    0.18,
    0.35
   ],
   "tempo": 1.65,
   "shove": 0.7,
   "capstone": true
  }
 },
 "weapon.broadsword.measured-cut": {
  "name": "Measured Cut",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.7,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.broadsword.measured-cut",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    118
   ],
   "beats": 1,
   "description": "Deliver a quick, accurate cut with extra reach."
  }
 },
 "weapon.broadsword.adaptive-guard": {
  "name": "Adaptive Guard",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.broadsword.adaptive-guard",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    118
   ],
   "beats": 1,
   "description": "Stand for a stronger cut, or crouch through release to raise a guard that stops the next two enemy blows.",
   "rounds": 13,
   "afterimages": 2,
   "guard": true
  }
 },
 "weapon.broadsword.champions-answer": {
  "name": "Champion's Answer",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.broadsword.champions-answer",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    118
   ],
   "beats": 1,
   "description": "Answer an exposed enemy with a strong interruption and extra damage."
  }
 },
 "weapon.broadsword.perfect-form": {
  "name": "Perfect Form",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.65,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.broadsword.perfect-form",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    118
   ],
   "beats": 3,
   "description": "Raise a guard that stops the next three enemy blows while delivering two measured cuts and a long-reaching finishing thrust.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeUp"
   ],
   "shares": [
    0.23,
    0.27,
    0.5
   ],
   "tempo": 1.25,
   "capstone": true,
   "rounds": 20,
   "afterimages": 3,
   "guard": true
  }
 },
 "weapon.saber.silent-draw": {
  "name": "Silent Draw",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.saber.silent-draw",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    119
   ],
   "beats": 1,
   "description": "Open with a fast draw that deals extra damage to unaware enemies.",
   "unaware": 0.95
  }
 },
 "weapon.saber.flowing-pursuit": {
  "name": "Flowing Pursuit",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   5
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.saber.flowing-pursuit",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    119
   ],
   "beats": 1,
   "description": "Rush toward the enemy under your aim, cut, and gain a Speed boost.",
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 6
    }
   ],
   "rounds": 13
  }
 },
 "weapon.saber.crescent-current": {
  "name": "Crescent Current",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 2.7,
  "fx": "cleave",
  "bf": {
   "id": "weapon.saber.crescent-current",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    119
   ],
   "beats": 2,
   "description": "Sweep up to three enemies twice. Turn between cuts to catch a different group.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.5,
    0.5
   ],
   "tempo": 1.45
  }
 },
 "weapon.saber.moonlit-torrent": {
  "name": "Moonlit Torrent",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.6,
  "arc": 2.4,
  "fx": "cleave",
  "bf": {
   "id": "weapon.saber.moonlit-torrent",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    119
   ],
   "beats": 5,
   "description": "Build speed through four cuts and finish with a sweeping fifth swing.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.2,
    0.2,
    0.2,
    0.2,
    0.2
   ],
   "tempo": 1.6,
   "capstone": true
  }
 },
 "weapon.longsword.extended-thrust": {
  "name": "Extended Thrust",
  "base": 1.35,
  "fatigue": 4,
  "cooldown": 6,
  "toHit": 15,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.8,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.longsword.extended-thrust",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    120
   ],
   "beats": 1,
   "description": "Thrust your longsword at an enemy up to 3.8 meters away."
  }
 },
 "weapon.longsword.keep-away": {
  "name": "Keep Away",
  "base": 1,
  "fatigue": 6,
  "cooldown": 7.5,
  "toHit": 20,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.3,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.longsword.keep-away",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    120
   ],
   "beats": 1,
   "description": "Poke and push back an enemy. Deals extra damage during its wind-up or overreach.",
   "shove": 1.65
  }
 },
 "weapon.longsword.piercing-line": {
  "name": "Piercing Line",
  "base": 1.7,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "dash",
  "aim": "lane",
  "length": 4.8,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "weapon.longsword.piercing-line",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    120
   ],
   "beats": 1,
   "description": "Advance along the aimed lane and strike up to three enemies along the path you travel."
  }
 },
 "weapon.longsword.kings-measure": {
  "name": "King's Measure",
  "base": 3.2,
  "fatigue": 14,
  "cooldown": 36,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 4.25,
  "arc": 2.76,
  "fx": "cleave",
  "bf": {
   "id": "weapon.longsword.kings-measure",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    120
   ],
   "beats": 2,
   "description": "Sweep your reach to push back up to four enemies, then aim a longer piercing thrust through up to three.",
   "strikes": [
    "StrikeRight",
    "StrikeUp"
   ],
   "shares": [
    0.4,
    0.6
   ],
   "tempo": 1.3,
   "shove": 1.45,
   "capstone": true
  }
 },
 "weapon.katana.iai-cut": {
  "name": "Iai Cut",
  "base": 1.7,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.7,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.katana.iai-cut",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    121
   ],
   "beats": 1,
   "description": "Prepare a deliberate draw with high single-target damage."
  }
 },
 "weapon.katana.vanishing-sheath": {
  "name": "Vanishing Sheath",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 3.7,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "weapon.katana.vanishing-sheath",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    121
   ],
   "beats": 1,
   "description": "Dash forward under concealment and strike through the line you travel.",
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 13
  }
 },
 "weapon.katana.fatal-opening": {
  "name": "Fatal Opening",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.katana.fatal-opening",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    121
   ],
   "beats": 1,
   "description": "Land the cut during an enemy wind-up or overreach for bonus damage. A rear strike deals additional damage."
  }
 },
 "weapon.katana.one-perfect-stroke": {
  "name": "One Perfect Stroke",
  "base": 3.65,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 3.4,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.katana.one-perfect-stroke",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    121
   ],
   "beats": 1,
   "description": "Commit to a long draw that deals extreme damage from behind or against an enemy below 40% health.",
   "capstone": true
  }
 },
 "weapon.claymore.wide-arc": {
  "name": "Wide Arc",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.1,
  "arc": 3.1,
  "fx": "cleave",
  "bf": {
   "id": "weapon.claymore.wide-arc",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    122
   ],
   "beats": 1,
   "description": "Sweep up to three enemies in front of you."
  }
 },
 "weapon.claymore.earthwheel": {
  "name": "Earthwheel",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.2,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "weapon.claymore.earthwheel",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    122
   ],
   "beats": 1,
   "description": "Turn through a broad sweep that hurls back up to four enemies.",
   "shove": 2.4
  }
 },
 "weapon.claymore.reaping-circle": {
  "name": "Reaping Circle",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.3,
  "arc": "all",
  "fx": "cleave",
  "bf": {
   "id": "weapon.claymore.reaping-circle",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    122
   ],
   "beats": 1,
   "description": "Charge a full-circle sweep through up to five enemies.",
   "shove": 0.9
  }
 },
 "weapon.claymore.greatstorm": {
  "name": "Greatstorm",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.65,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "weapon.claymore.greatstorm",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    122
   ],
   "beats": 3,
   "description": "Deliver three wide sweeps. Turn between strikes to cover the battlefield.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.33,
    0.33,
    0.33
   ],
   "tempo": 1.22,
   "shove": 1,
   "capstone": true
  }
 },
 "weapon.dai-katana.iron-draw": {
  "name": "Iron Draw",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.dai-katana.iron-draw",
   "rank": 25,
   "skills": [
    29
   ],
   "templates": [
    123
   ],
   "beats": 1,
   "description": "Commit to a slow downward cut that penetrates armor."
  }
 },
 "weapon.dai-katana.falling-moon": {
  "name": "Falling Moon",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   6.4
  ],
  "apex": 2.5,
  "radius": 4.1,
  "fx": "leap",
  "bf": {
   "id": "weapon.dai-katana.falling-moon",
   "rank": 50,
   "skills": [
    29
   ],
   "templates": [
    123
   ],
   "beats": 1,
   "description": "Launch from the ground or midair toward the enemy under your aim and bring a heavy cut down through it and anyone in your landing lane."
  }
 },
 "weapon.dai-katana.execution-stance": {
  "name": "Execution Stance",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.dai-katana.execution-stance",
   "rank": 75,
   "skills": [
    29
   ],
   "templates": [
    123
   ],
   "beats": 1,
   "description": "Stay planted until release, then deliver a heavy cut that punishes an enemy below 40% health."
  }
 },
 "weapon.dai-katana.heaven-splitting-draw": {
  "name": "Heaven-Splitting Draw",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 5.4,
  "arc": 1.76,
  "fx": "cleave",
  "bf": {
   "id": "weapon.dai-katana.heaven-splitting-draw",
   "rank": 100,
   "skills": [
    29
   ],
   "templates": [
    123
   ],
   "beats": 1,
   "description": "Hold your ground through a long wind-up, then split the line with an armor-piercing strike.",
   "capstone": true
  }
 },
 "weapon.battle-axe.hunters-hook": {
  "name": "Hunter's Hook",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   5
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.battle-axe.hunters-hook",
   "rank": 25,
   "skills": [
    31
   ],
   "templates": [
    127
   ],
   "beats": 1,
   "description": "Aim at a nearby enemy and rush into a hooked strike that marks it for 7 seconds. Hit it with Relentless Pursuit to consume the mark for bonus damage."
  }
 },
 "weapon.battle-axe.blood-trail": {
  "name": "Blood Trail",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.battle-axe.blood-trail",
   "rank": 50,
   "skills": [
    31
   ],
   "templates": [
    127
   ],
   "beats": 1,
   "description": "Cut an enemy and mark it for Relentless Pursuit for 8 seconds. The cut deals extra damage below 40% health."
  }
 },
 "weapon.battle-axe.relentless-pursuit": {
  "name": "Relentless Pursuit",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   5
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.battle-axe.relentless-pursuit",
   "rank": 75,
   "skills": [
    31
   ],
   "templates": [
    127
   ],
   "beats": 1,
   "description": "Rush a nearby enemy and consume its Hunter’s Hook or Blood Trail mark for extra damage. A finishing hit makes the same ability recover sooner."
  }
 },
 "weapon.battle-axe.no-escape": {
  "name": "No Escape",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   5
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.battle-axe.no-escape",
   "rank": 100,
   "skills": [
    31
   ],
   "templates": [
    127
   ],
   "beats": 3,
   "description": "Rush into three hits against one target. Hits gain bonus damage below 40% health. The first hit can consume a Hunter’s Hook or Blood Trail mark for extra damage.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.33,
    0.33,
    0.33
   ],
   "tempo": 1.28,
   "capstone": true
  }
 },
 "weapon.archers-axe.quick-draw-cleave": {
  "name": "Quick Draw Cleave",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "bf": {
   "id": "weapon.archers-axe.quick-draw-cleave",
   "rank": 25,
   "skills": [
    31
   ],
   "templates": [
    513
   ],
   "beats": 1,
   "description": "Cut a path through up to two enemies and knock them away.",
   "shove": 1.8
  }
 },
 "weapon.archers-axe.arrow-to-axe": {
  "name": "Arrow-to-Axe",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   5
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.archers-axe.arrow-to-axe",
   "rank": 50,
   "skills": [
    31
   ],
   "templates": [
    513
   ],
   "beats": 1,
   "description": "Rush into an axe strike. An enemy you recently hit with an arrow takes extra damage."
  }
 },
 "weapon.archers-axe.split-pursuit": {
  "name": "Split Pursuit",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.archers-axe.split-pursuit",
   "rank": 75,
   "skills": [
    31
   ],
   "templates": [
    513
   ],
   "beats": 1,
   "description": "Strike with your axe to open the target to your next arrow."
  }
 },
 "weapon.archers-axe.huntsmans-relay": {
  "name": "Huntsman's Relay",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 2.7,
  "fx": "cleave",
  "bf": {
   "id": "weapon.archers-axe.huntsmans-relay",
   "rank": 100,
   "skills": [
    31
   ],
   "templates": [
    513
   ],
   "beats": 1,
   "description": "Sweep three enemies and open each for a powerful follow-up arrow.",
   "shove": 0.7,
   "capstone": true
  }
 },
 "weapon.war-axe.brace-and-hew": {
  "name": "Brace and Hew",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.war-axe.brace-and-hew",
   "rank": 25,
   "skills": [
    31
   ],
   "templates": [
    128
   ],
   "beats": 1,
   "description": "Hold the Line as you deliver a heavy chop: while you keep landing hits, enemy blows deal a quarter less.",
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 12
    }
   ],
   "rounds": 10
  }
 },
 "weapon.war-axe.iron-root": {
  "name": "Iron Root",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.war-axe.iron-root",
   "rank": 50,
   "skills": [
    31
   ],
   "templates": [
    128
   ],
   "beats": 1,
   "description": "Stay planted through the wind-up. Hold the Line for longer and stagger an interruptible enemy.",
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 22
    }
   ],
   "rounds": 13
  }
 },
 "weapon.war-axe.guardians-break": {
  "name": "Guardian's Break",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 3,
  "fx": "cleave",
  "bf": {
   "id": "weapon.war-axe.guardians-break",
   "rank": 75,
   "skills": [
    31
   ],
   "templates": [
    128
   ],
   "beats": 1,
   "description": "Sweep up to three enemies hard enough to disrupt wind-ups and knock them back.",
   "shove": 1.2
  }
 },
 "weapon.war-axe.mountainfall": {
  "name": "Mountainfall",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.9,
  "arc": "all",
  "fx": "cleave",
  "bf": {
   "id": "weapon.war-axe.mountainfall",
   "rank": 100,
   "skills": [
    31
   ],
   "templates": [
    128
   ],
   "beats": 1,
   "description": "Hold your position, then Hold the Line and send a knockback sweep around you.",
   "shove": 1.8,
   "capstone": true,
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 28
    }
   ],
   "rounds": 20
  }
 },
 "weapon.mace.crack-plate": {
  "name": "Crack Plate",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.mace.crack-plate",
   "rank": 25,
   "skills": [
    32
   ],
   "templates": [
    124
   ],
   "beats": 1,
   "description": "Crack the target’s armor so your next mace technique can exploit it."
  }
 },
 "weapon.mace.hammer-the-gap": {
  "name": "Hammer the Gap",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.mace.hammer-the-gap",
   "rank": 50,
   "skills": [
    32
   ],
   "templates": [
    124
   ],
   "beats": 1,
   "description": "Drive through armor and deal extra damage against a target whose armor you cracked."
  }
 },
 "weapon.mace.crushing-verdict": {
  "name": "Crushing Verdict",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.mace.crushing-verdict",
   "rank": 75,
   "skills": [
    32
   ],
   "templates": [
    124
   ],
   "beats": 1,
   "description": "Break an enemy’s wind-up with an armor-piercing blow and leave its armor open."
  }
 },
 "weapon.mace.shatter-dominion": {
  "name": "Shatter Dominion",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.4,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "weapon.mace.shatter-dominion",
   "rank": 100,
   "skills": [
    32
   ],
   "templates": [
    124
   ],
   "beats": 1,
   "description": "Send a wide armor-breaking shockwave through up to four enemies.",
   "shove": 1.35,
   "capstone": true
  }
 },
 "weapon.light-flail.double-lash": {
  "name": "Double Lash",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.light-flail.double-lash",
   "rank": 25,
   "skills": [
    32
   ],
   "templates": [
    514
   ],
   "beats": 2,
   "description": "Strike twice with a fast repeat lash.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.5,
    0.5
   ],
   "tempo": 1.42
  }
 },
 "weapon.light-flail.chain-flicker": {
  "name": "Chain Flicker",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   2.6
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "weapon.light-flail.chain-flicker",
   "rank": 50,
   "skills": [
    32
   ],
   "templates": [
    514
   ],
   "beats": 2,
   "description": "Hop to the side of your enemy, then deliver a second lash in close range.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.5,
    0.5
   ],
   "tempo": 1.5
  }
 },
 "weapon.light-flail.storm-of-links": {
  "name": "Storm of Links",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.light-flail.storm-of-links",
   "rank": 75,
   "skills": [
    32
   ],
   "templates": [
    514
   ],
   "beats": 4,
   "description": "Deliver four fast checks that pressure one enemy’s poise.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.25,
    0.25,
    0.25,
    0.25
   ],
   "tempo": 1.55
  }
 },
 "weapon.light-flail.silver-tempest": {
  "name": "Silver Tempest",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "bf": {
   "id": "weapon.light-flail.silver-tempest",
   "rank": 100,
   "skills": [
    32
   ],
   "templates": [
    514
   ],
   "beats": 6,
   "description": "Deliver six rapid lashes, then knock away enemies caught by the last swing.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.17,
    0.17,
    0.17,
    0.17,
    0.17,
    0.17
   ],
   "tempo": 1.72,
   "capstone": true
  }
 },
 "weapon.staff.staff-jab": {
  "name": "Staff Jab",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.55,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.staff.staff-jab",
   "rank": 25,
   "skills": [
    32
   ],
   "templates": [
    115
   ],
   "beats": 1,
   "description": "Jab quickly along a narrow line from outside normal melee range."
  }
 },
 "weapon.staff.sweeping-ward": {
  "name": "Sweeping Ward",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 3.1,
  "arc": 2.9,
  "fx": "cleave",
  "bf": {
   "id": "weapon.staff.sweeping-ward",
   "rank": 50,
   "skills": [
    32
   ],
   "templates": [
    115
   ],
   "beats": 1,
   "description": "Push up to three enemies away and raise a guard that stops the next two enemy blows.",
   "shove": 1.6,
   "rounds": 13,
   "afterimages": 2,
   "guard": true
  }
 },
 "weapon.staff.vault-strike": {
  "name": "Vault Strike",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   5.8
  ],
  "apex": 2.2,
  "radius": 4.4,
  "fx": "leap",
  "bf": {
   "id": "weapon.staff.vault-strike",
   "rank": 75,
   "skills": [
    32
   ],
   "templates": [
    115
   ],
   "beats": 1,
   "description": "Pole-vault high onto the enemy under your aim and drive a long thrust through up to two enemies in your lane."
  }
 },
 "weapon.staff.circle-of-the-master": {
  "name": "Circle of the Master",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 1.76,
  "fx": "cleave",
  "bf": {
   "id": "weapon.staff.circle-of-the-master",
   "rank": 100,
   "skills": [
    32
   ],
   "templates": [
    115
   ],
   "beats": 3,
   "description": "Drive two rapid jabs, then knock nearby enemies away with a circular sweep.",
   "strikes": [
    "StrikeUp",
    "StrikeUp",
    "StrikeRight"
   ],
   "shares": [
    0.24,
    0.26,
    0.5
   ],
   "tempo": 1.35,
   "shove": 1.85,
   "capstone": true
  }
 },
 "weapon.flail.raking-chain": {
  "name": "Raking Chain",
  "base": 1.07,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.flail.raking-chain",
   "rank": 25,
   "skills": [
    32
   ],
   "templates": [
    125
   ],
   "beats": 1,
   "description": "Make the target bleed for three seconds and leave a wound that Blood Spiral or Crimson Cyclone can exploit."
  }
 },
 "weapon.flail.rolling-links": {
  "name": "Rolling Links",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.flail.rolling-links",
   "rank": 50,
   "skills": [
    32
   ],
   "templates": [
    125
   ],
   "beats": 3,
   "description": "Alternate three swings and deepen the wound on damaging hits.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.33,
    0.33,
    0.33
   ],
   "tempo": 1.3
  }
 },
 "weapon.flail.blood-spiral": {
  "name": "Blood Spiral",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 3,
  "fx": "cleave",
  "bf": {
   "id": "weapon.flail.blood-spiral",
   "rank": 75,
   "skills": [
    32
   ],
   "templates": [
    125
   ],
   "beats": 1,
   "description": "Sweep through three enemies and consume your wounds on the targets for bonus burst damage.",
   "shove": 0.65
  }
 },
 "weapon.flail.crimson-cyclone": {
  "name": "Crimson Cyclone",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "weapon.flail.crimson-cyclone",
   "rank": 100,
   "skills": [
    32
   ],
   "templates": [
    125
   ],
   "beats": 4,
   "description": "Chain four broad strikes and burst wounds on the enemies you catch.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.25,
    0.25,
    0.25,
    0.25
   ],
   "tempo": 1.32,
   "shove": 0.9,
   "capstone": true
  }
 },
 "weapon.warhammer.hammer-drop": {
  "name": "Hammer Drop",
  "base": 1.6,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.warhammer.hammer-drop",
   "rank": 25,
   "skills": [
    32
   ],
   "templates": [
    126
   ],
   "beats": 1,
   "description": "Raise the hammer for a slow, high-impact single smash."
  }
 },
 "weapon.warhammer.faultline": {
  "name": "Faultline",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 3.4,
  "arc": 2.5,
  "fx": "cleave",
  "bf": {
   "id": "weapon.warhammer.faultline",
   "rank": 50,
   "skills": [
    32
   ],
   "templates": [
    126
   ],
   "beats": 1,
   "description": "Strike the ground and shove up to three enemies in a short shockwave.",
   "shove": 1.15
  }
 },
 "weapon.warhammer.bonebreaker": {
  "name": "Bonebreaker",
  "base": 1.85,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.25,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.warhammer.bonebreaker",
   "rank": 75,
   "skills": [
    32
   ],
   "templates": [
    126
   ],
   "beats": 2,
   "description": "Disrupt an enemy with the first hit and follow with a heavy finishing smash.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.35,
    0.65
   ],
   "tempo": 1.3
  }
 },
 "weapon.warhammer.worldbreaker": {
  "name": "Worldbreaker",
  "base": 2.85,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 4.65,
  "arc": "all",
  "fx": "cleave",
  "bf": {
   "id": "weapon.warhammer.worldbreaker",
   "rank": 100,
   "skills": [
    32
   ],
   "templates": [
    126
   ],
   "beats": 1,
   "description": "Stay planted through a long charge and deliver a colossal circular shockwave.",
   "shove": 2,
   "capstone": true
  }
 },
 "weapon.short-bow.quiet-shot": {
  "name": "Quiet Shot",
  "base": 0.72,
  "fatigue": 4,
  "cooldown": 6.5,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 28,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.short-bow.quiet-shot",
   "rank": 25,
   "skills": [
    33
   ],
   "templates": [
    129
   ],
   "beats": 1,
   "description": "Loose one arrow. Unaware enemies take extra damage.",
   "unaware": 0.8
  }
 },
 "weapon.short-bow.ghost-volley": {
  "name": "Ghost Volley",
  "base": 0.6,
  "fatigue": 6,
  "cooldown": 9,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 29,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.short-bow.ghost-volley",
   "rank": 50,
   "skills": [
    33
   ],
   "templates": [
    129
   ],
   "beats": 1,
   "description": "Briefly blend into the surroundings and loose a close spread of two arrows.",
   "arrows": 2,
   "spread": 0.05,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 13
  }
 },
 "weapon.short-bow.shadow-pin": {
  "name": "Shadow Pin",
  "base": 1.5,
  "fatigue": 8,
  "cooldown": 12.5,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 31,
  "speed": 1.46,
  "fx": "pierce",
  "bf": {
   "id": "weapon.short-bow.shadow-pin",
   "rank": 75,
   "skills": [
    33
   ],
   "templates": [
    129
   ],
   "beats": 1,
   "description": "Fire an arrow that briefly slows the enemy, disrupts a wind-up, and marks it for Midnight Rain."
  }
 },
 "weapon.short-bow.midnight-rain": {
  "name": "Midnight Rain",
  "base": 0.91,
  "fatigue": 14,
  "cooldown": 36.5,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "rain",
  "aim": "ground",
  "arrows": 5,
  "radius": 2.7,
  "range": [
   6,
   34
  ],
  "height": 10,
  "delay": 0.55,
  "spread": 1.35,
  "fx": "volley",
  "bf": {
   "id": "weapon.short-bow.midnight-rain",
   "rank": 100,
   "skills": [
    33
   ],
   "templates": [
    129
   ],
   "beats": 1,
   "description": "Rain five arrows onto visible ground. A target marked by Shadow Pin takes a bonus on its first impact.",
   "capstone": true
  }
 },
 "weapon.long-bow.power-draw": {
  "name": "Power Draw",
  "base": 1.1,
  "fatigue": 4,
  "cooldown": 7,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 3,
  "length": 34,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.long-bow.power-draw",
   "rank": 25,
   "skills": [
    33
   ],
   "templates": [
    130
   ],
   "beats": 1,
   "description": "Loose one piercing arrow through enemies lined up behind the first."
  }
 },
 "weapon.long-bow.broadhead-barrage": {
  "name": "Broadhead Barrage",
  "base": 0.57,
  "fatigue": 6,
  "cooldown": 10,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 30,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.long-bow.broadhead-barrage",
   "rank": 50,
   "skills": [
    33
   ],
   "templates": [
    130
   ],
   "beats": 1,
   "description": "Fire three arrows in a tight spread. Consumes three arrows.",
   "arrows": 3,
   "spread": 0.04
  }
 },
 "weapon.long-bow.eagles-rhythm": {
  "name": "Eagle's Rhythm",
  "base": 0.35,
  "fatigue": 8,
  "cooldown": 14,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 37,
  "speed": 1.38,
  "fx": "pierce",
  "bf": {
   "id": "weapon.long-bow.eagles-rhythm",
   "rank": 75,
   "skills": [
    33
   ],
   "templates": [
    130
   ],
   "beats": 1,
   "description": "Press again after each shot to loose up to three arrows over 12 seconds. Consecutive hits strengthen the next shot. A miss resets the bonus."
  }
 },
 "weapon.long-bow.skyfall": {
  "name": "Skyfall",
  "base": 0.94,
  "fatigue": 14,
  "cooldown": 38,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "rain",
  "aim": "ground",
  "arrows": 7,
  "radius": 3.3,
  "range": [
   6,
   38
  ],
  "height": 12,
  "delay": 0.55,
  "spread": 1.35,
  "fx": "volley",
  "bf": {
   "id": "weapon.long-bow.skyfall",
   "rank": 100,
   "skills": [
    33
   ],
   "templates": [
    130
   ],
   "beats": 1,
   "description": "Aim at an enemy, including a flying one, or visible ground. Seven arrows fall on the marked area. You can move after marking it. Requires seven arrows in the quiver.",
   "capstone": true
  }
 },
 "weapon.ballista.siege-bolt": {
  "name": "Siege Bolt",
  "base": 1.25,
  "fatigue": 4,
  "cooldown": 8,
  "toHit": 15,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 38,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.ballista.siege-bolt",
   "rank": 25,
   "skills": [
    33
   ],
   "templates": [
    5864
   ],
   "beats": 1,
   "description": "Fire a heavy bolt that can also damage nearby enemies at impact."
  }
 },
 "weapon.ballista.anchor-and-fire": {
  "name": "Anchor and Fire",
  "base": 1.9,
  "fatigue": 6,
  "cooldown": 11.5,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 46,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.ballista.anchor-and-fire",
   "rank": 50,
   "skills": [
    33
   ],
   "templates": [
    5864
   ],
   "beats": 1,
   "description": "Stay planted to brace the carried ballista, then fire an arcing bolt with splash."
  }
 },
 "weapon.ballista.linebreaker": {
  "name": "Linebreaker",
  "base": 1.55,
  "fatigue": 8,
  "cooldown": 14,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 5,
  "length": 50,
  "speed": 1.38,
  "fx": "pierce",
  "bf": {
   "id": "weapon.ballista.linebreaker",
   "rank": 75,
   "skills": [
    33
   ],
   "templates": [
    5864
   ],
   "beats": 1,
   "description": "Brace and drive a heavy bolt straight through up to four enemies, knocking them back along its path.",
   "shove": 2
  }
 },
 "weapon.ballista.siege-of-heaven": {
  "name": "Siege of Heaven",
  "base": 3.6,
  "fatigue": 14,
  "cooldown": 45,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 60,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "weapon.ballista.siege-of-heaven",
   "rank": 100,
   "skills": [
    33
   ],
   "templates": [
    5864
   ],
   "beats": 1,
   "description": "Brace the carried ballista through a long charge. The arcing bolt deals splash damage to up to six enemies within reach of the impact.",
   "shove": 1.8,
   "capstone": true
  }
 },
 "weapon.hand-to-hand.jab-chain": {
  "name": "Jab Chain",
  "base": 1.33,
  "fatigue": 4,
  "cooldown": 6,
  "toHit": 15,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.hand-to-hand.jab-chain",
   "rank": 25,
   "skills": [
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 3,
   "description": "Aim three quick punches at one enemy. Each landed punch chips away at its poise.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown"
   ],
   "shares": [
    0.33,
    0.33,
    0.33
   ],
   "tempo": 1.3
  }
 },
 "weapon.hand-to-hand.shoulder-break": {
  "name": "Shoulder Break",
  "base": 1.05,
  "fatigue": 6,
  "cooldown": 8.5,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.hand-to-hand.shoulder-break",
   "rank": 50,
   "skills": [
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 1,
   "description": "Strike at close range to break an interruptible wind-up."
  }
 },
 "weapon.hand-to-hand.flow-state": {
  "name": "Flow State",
  "base": 2,
  "fatigue": 8,
  "cooldown": 11.5,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.hand-to-hand.flow-state",
   "rank": 75,
   "skills": [
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 4,
   "description": "Deliver four strikes. Turn between punches to redirect the combo toward a different enemy.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.25,
    0.25,
    0.25,
    0.25
   ],
   "tempo": 1.3
  }
 },
 "weapon.hand-to-hand.hundred-fist-ascension": {
  "name": "Hundred-Fist Ascension",
  "base": 3.6,
  "fatigue": 14,
  "cooldown": 38,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "weapon.hand-to-hand.hundred-fist-ascension",
   "rank": 100,
   "skills": [
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 7,
   "description": "Commit to seven rapid strikes on one enemy, wearing down its poise before a heavy finishing blow. Once a punch connects, the remaining punches can only hit that enemy.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeRight",
    "StrikeDown",
    "StrikeLeft",
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.14,
    0.14,
    0.14,
    0.14,
    0.14,
    0.14,
    0.14
   ],
   "tempo": 1.85,
   "shove": 0.45,
   "capstone": true
  }
 },
 "combination.long-blade.short-blade.blade-weave@28": {
  "name": "Blade Weave",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 10.5,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 2.6,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.long-blade.short-blade.blade-weave",
   "rank": 75,
   "skills": [
    29,
    28
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 2,
   "description": "Open with a straight poke, then cut quickly at the same target. Works with either blade family.",
   "strikes": [
    "StrikeUp",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.6
   ],
   "tempo": 1.3,
   "combo": "combination.long-blade.short-blade.blade-weave",
   "family": 28
  }
 },
 "combination.long-blade.short-blade.blade-weave@29": {
  "name": "Blade Weave",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 10.5,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.4,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.long-blade.short-blade.blade-weave",
   "rank": 75,
   "skills": [
    29,
    28
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Open with a straight poke, then cut quickly at the same target. Works with either blade family.",
   "strikes": [
    "StrikeUp",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.6
   ],
   "tempo": 1.3,
   "combo": "combination.long-blade.short-blade.blade-weave",
   "family": 29
  }
 },
 "combination.long-blade.short-blade.thousand-cuts@28": {
  "name": "Thousand Cuts",
  "base": 2,
  "fatigue": 14,
  "cooldown": 38,
  "toHit": 30,
  "strike": "StrikeUp",
  "mech": "dash",
  "aim": "lane",
  "length": 3.8,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.long-blade.short-blade.thousand-cuts",
   "rank": 100,
   "skills": [
    29,
    28
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 3,
   "description": "Advance through a line of enemies, then redirect two rapid cuts after landing. Works with either blade family.",
   "strikes": [
    "StrikeUp",
    "StrikeLeft",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.25,
    0.35
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.long-blade.short-blade.thousand-cuts",
   "family": 28
  }
 },
 "combination.long-blade.short-blade.thousand-cuts@29": {
  "name": "Thousand Cuts",
  "base": 2,
  "fatigue": 14,
  "cooldown": 38,
  "toHit": 30,
  "strike": "StrikeUp",
  "mech": "dash",
  "aim": "lane",
  "length": 4.8,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.long-blade.short-blade.thousand-cuts",
   "rank": 100,
   "skills": [
    29,
    28
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 3,
   "description": "Advance through a line of enemies, then redirect two rapid cuts after landing. Works with either blade family.",
   "strikes": [
    "StrikeUp",
    "StrikeLeft",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.25,
    0.35
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.long-blade.short-blade.thousand-cuts",
   "family": 29
  }
 },
 "combination.axe.long-blade.warlords-breach@29": {
  "name": "Warlord's Breach",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.1,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "combination.axe.long-blade.warlords-breach",
   "rank": 75,
   "skills": [
    29,
    31
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Thrust, then aim a short advance that cleaves through up to three enemies.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "lane",
     "length": 3.2,
     "halfW": 0.9,
     "strike": "StrikeRight"
    }
   ],
   "strikes": [
    "StrikeUp",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.6
   ],
   "tempo": 1.3,
   "shove": 0.75,
   "combo": "combination.axe.long-blade.warlords-breach",
   "family": 29
  }
 },
 "combination.axe.long-blade.warlords-breach@31": {
  "name": "Warlord's Breach",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.1,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "combination.axe.long-blade.warlords-breach",
   "rank": 75,
   "skills": [
    29,
    31
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 2,
   "description": "Thrust, then aim a short advance that cleaves through up to three enemies.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "lane",
     "length": 3.2,
     "halfW": 0.9,
     "strike": "StrikeRight"
    }
   ],
   "strikes": [
    "StrikeUp",
    "StrikeRight"
   ],
   "shares": [
    0.4,
    0.6
   ],
   "tempo": 1.3,
   "shove": 0.75,
   "combo": "combination.axe.long-blade.warlords-breach",
   "family": 31
  }
 },
 "combination.axe.long-blade.rallying-ruin@29": {
  "name": "Rallying Ruin",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 4.7,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.axe.long-blade.rallying-ruin",
   "rank": 100,
   "skills": [
    29,
    31
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Charge and sweep the lane, rallying nearby companions before a wide finishing slash.",
   "strikes": [
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "shove": 1.5,
   "capstone": true,
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 8
    }
   ],
   "rounds": 20,
   "combo": "combination.axe.long-blade.rallying-ruin",
   "family": 29
  }
 },
 "combination.axe.long-blade.rallying-ruin@31": {
  "name": "Rallying Ruin",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 4.7,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.axe.long-blade.rallying-ruin",
   "rank": 100,
   "skills": [
    29,
    31
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 2,
   "description": "Charge and sweep the lane, rallying nearby companions before a wide finishing slash.",
   "strikes": [
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "shove": 1.5,
   "capstone": true,
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 8
    }
   ],
   "rounds": 20,
   "combo": "combination.axe.long-blade.rallying-ruin",
   "family": 31
  }
 },
 "combination.blunt.long-blade.iron-verdict@29": {
  "name": "Iron Verdict",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.65,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.long-blade.iron-verdict",
   "rank": 75,
   "skills": [
    29,
    32
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Punish an exposed enemy and follow with a heavier strike that penetrates armor.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.38,
    0.62
   ],
   "tempo": 1.3,
   "combo": "combination.blunt.long-blade.iron-verdict",
   "family": 29
  }
 },
 "combination.blunt.long-blade.iron-verdict@32": {
  "name": "Iron Verdict",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.65,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.long-blade.iron-verdict",
   "rank": 75,
   "skills": [
    29,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Punish an exposed enemy and follow with a heavier strike that penetrates armor.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.38,
    0.62
   ],
   "tempo": 1.3,
   "combo": "combination.blunt.long-blade.iron-verdict",
   "family": 32
  }
 },
 "combination.blunt.long-blade.judgement-bastion@29": {
  "name": "Judgement Bastion",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   5.6
  ],
  "apex": 2.2,
  "radius": 4.2,
  "fx": "leap",
  "bf": {
   "id": "combination.blunt.long-blade.judgement-bastion",
   "rank": 100,
   "skills": [
    29,
    32
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Raise a shield as you leap into two heavy blows. The final hit scatters nearby enemies.",
   "strikes": [
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.43,
    0.57
   ],
   "tempo": 1.3,
   "shove": 1.65,
   "capstone": true,
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 24
    }
   ],
   "rounds": 20,
   "combo": "combination.blunt.long-blade.judgement-bastion",
   "family": 29
  }
 },
 "combination.blunt.long-blade.judgement-bastion@32": {
  "name": "Judgement Bastion",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   5.6
  ],
  "apex": 2.2,
  "radius": 4.2,
  "fx": "leap",
  "bf": {
   "id": "combination.blunt.long-blade.judgement-bastion",
   "rank": 100,
   "skills": [
    29,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Raise a shield as you leap into two heavy blows. The final hit scatters nearby enemies.",
   "strikes": [
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.43,
    0.57
   ],
   "tempo": 1.3,
   "shove": 1.65,
   "capstone": true,
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 24
    }
   ],
   "rounds": 20,
   "combo": "combination.blunt.long-blade.judgement-bastion",
   "family": 32
  }
 },
 "combination.archery.long-blade.hunting-line@29": {
  "name": "Hunting Line",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeUp",
  "mech": "swing",
  "aim": null,
  "reach": 3.65,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.archery.long-blade.hunting-line",
   "rank": 75,
   "skills": [
    29,
    33
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 1,
   "description": "Mark an enemy with a ranged hit, equip a long blade, then press again for a thrust. The mark lasts 15 seconds.",
   "combo": "combination.archery.long-blade.hunting-line",
   "family": 29,
   "link": "follow"
  }
 },
 "combination.archery.long-blade.hunting-line@33": {
  "name": "Hunting Line",
  "base": 0.65,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.long-blade.hunting-line",
   "rank": 75,
   "skills": [
    29,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Mark an enemy with a ranged hit, equip a long blade, then press again for a thrust. The mark lasts 15 seconds.",
   "combo": "combination.archery.long-blade.hunting-line",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a long blade"
  }
 },
 "combination.archery.long-blade.predators-crossing@29": {
  "name": "Predator's Crossing",
  "base": 2.1,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeUp",
  "mech": "dash",
  "aim": "lane",
  "length": 5,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.archery.long-blade.predators-crossing",
   "rank": 100,
   "skills": [
    29,
    33
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 1,
   "description": "Mark an enemy with a heavy ranged shot, equip a long blade, then press again to pursue it with a forward strike. The mark lasts 15 seconds.",
   "capstone": true,
   "combo": "combination.archery.long-blade.predators-crossing",
   "family": 29,
   "link": "follow"
  }
 },
 "combination.archery.long-blade.predators-crossing@33": {
  "name": "Predator's Crossing",
  "base": 1.3,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.long-blade.predators-crossing",
   "rank": 100,
   "skills": [
    29,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Mark an enemy with a heavy ranged shot, equip a long blade, then press again to pursue it with a forward strike. The mark lasts 15 seconds.",
   "capstone": true,
   "combo": "combination.archery.long-blade.predators-crossing",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a long blade"
  }
 },
 "combination.hand-to-hand.long-blade.reversal-step@29": {
  "name": "Reversal Step",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.hand-to-hand.long-blade.reversal-step",
   "rank": 75,
   "skills": [
    29,
    30
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 2,
   "description": "Interrupt an exposed enemy at close range, then lunge into a second strike.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "lane",
     "length": 3,
     "halfW": 0.9,
     "strike": "StrikeUp"
    }
   ],
   "strikes": [
    "StrikeRight",
    "StrikeUp"
   ],
   "shares": [
    0.43,
    0.57
   ],
   "tempo": 1.3,
   "combo": "combination.hand-to-hand.long-blade.reversal-step",
   "family": 29
  }
 },
 "combination.hand-to-hand.long-blade.reversal-step@30": {
  "name": "Reversal Step",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.hand-to-hand.long-blade.reversal-step",
   "rank": 75,
   "skills": [
    29,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 2,
   "description": "Interrupt an exposed enemy at close range, then lunge into a second strike.",
   "stageTech": [
    null,
    {
     "mech": "dash",
     "aim": "lane",
     "length": 3,
     "halfW": 0.9,
     "strike": "StrikeUp"
    }
   ],
   "strikes": [
    "StrikeRight",
    "StrikeUp"
   ],
   "shares": [
    0.43,
    0.57
   ],
   "tempo": 1.3,
   "combo": "combination.hand-to-hand.long-blade.reversal-step",
   "family": 30
  }
 },
 "combination.hand-to-hand.long-blade.cyclone-form@29": {
  "name": "Cyclone Form",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 3.25,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.hand-to-hand.long-blade.cyclone-form",
   "rank": 100,
   "skills": [
    29,
    30
   ],
   "templates": [
    118,
    119,
    120,
    121,
    122,
    123
   ],
   "beats": 4,
   "description": "Advance, turn through the next two strikes, and finish with a broad sweep.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.24,
    0.23,
    0.2,
    0.33
   ],
   "tempo": 1.3,
   "shove": 1.15,
   "capstone": true,
   "combo": "combination.hand-to-hand.long-blade.cyclone-form",
   "family": 29
  }
 },
 "combination.hand-to-hand.long-blade.cyclone-form@30": {
  "name": "Cyclone Form",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 3.25,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.hand-to-hand.long-blade.cyclone-form",
   "rank": 100,
   "skills": [
    29,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 4,
   "description": "Advance, turn through the next two strikes, and finish with a broad sweep.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.24,
    0.23,
    0.2,
    0.33
   ],
   "tempo": 1.3,
   "shove": 1.15,
   "capstone": true,
   "combo": "combination.hand-to-hand.long-blade.cyclone-form",
   "family": 30
  }
 },
 "combination.axe.short-blade.open-vein@28": {
  "name": "Open Vein",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.axe.short-blade.open-vein",
   "rank": 75,
   "skills": [
    28,
    31
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 1,
   "description": "Cut a deep wound that bleeds and can be exploited by Gutting Pursuit.",
   "combo": "combination.axe.short-blade.open-vein",
   "family": 28
  }
 },
 "combination.axe.short-blade.open-vein@31": {
  "name": "Open Vein",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.axe.short-blade.open-vein",
   "rank": 75,
   "skills": [
    28,
    31
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 1,
   "description": "Cut a deep wound that bleeds and can be exploited by Gutting Pursuit.",
   "combo": "combination.axe.short-blade.open-vein",
   "family": 31
  }
 },
 "combination.axe.short-blade.gutting-pursuit@28": {
  "name": "Gutting Pursuit",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.axe.short-blade.gutting-pursuit",
   "rank": 100,
   "skills": [
    28,
    31
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 2,
   "description": "Rush into a wounded enemy, burst the open wound, and follow with a finishing chop.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.axe.short-blade.gutting-pursuit",
   "family": 28
  },
  "wounded": 0.92
 },
 "combination.axe.short-blade.gutting-pursuit@31": {
  "name": "Gutting Pursuit",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.axe.short-blade.gutting-pursuit",
   "rank": 100,
   "skills": [
    28,
    31
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 2,
   "description": "Rush into a wounded enemy, burst the open wound, and follow with a finishing chop.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.axe.short-blade.gutting-pursuit",
   "family": 31
  },
  "wounded": 0.92
 },
 "combination.blunt.short-blade.blackjack@28": {
  "name": "Blackjack",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.short-blade.blackjack",
   "rank": 75,
   "skills": [
    28,
    32
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 2,
   "description": "Open with a poise-breaking hit, then strike again. Unaware enemies take more damage.",
   "strikes": [
    "StrikeDown",
    "StrikeUp"
   ],
   "shares": [
    0.46,
    0.54
   ],
   "tempo": 1.3,
   "unaware": 0.75,
   "combo": "combination.blunt.short-blade.blackjack",
   "family": 28
  }
 },
 "combination.blunt.short-blade.blackjack@32": {
  "name": "Blackjack",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.short-blade.blackjack",
   "rank": 75,
   "skills": [
    28,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Open with a poise-breaking hit, then strike again. Unaware enemies take more damage.",
   "strikes": [
    "StrikeDown",
    "StrikeUp"
   ],
   "shares": [
    0.46,
    0.54
   ],
   "tempo": 1.3,
   "unaware": 0.75,
   "combo": "combination.blunt.short-blade.blackjack",
   "family": 32
  }
 },
 "combination.blunt.short-blade.silent-verdict@28": {
  "name": "Silent Verdict",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.short-blade.silent-verdict",
   "rank": 100,
   "skills": [
    28,
    32
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 2,
   "description": "Disrupt an exposed enemy, then strike through armor for a heavy rear or finishing blow.",
   "strikes": [
    "StrikeDown",
    "StrikeUp"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.blunt.short-blade.silent-verdict",
   "family": 28
  },
  "wounded": 0.7
 },
 "combination.blunt.short-blade.silent-verdict@32": {
  "name": "Silent Verdict",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.short-blade.silent-verdict",
   "rank": 100,
   "skills": [
    28,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Disrupt an exposed enemy, then strike through armor for a heavy rear or finishing blow.",
   "strikes": [
    "StrikeDown",
    "StrikeUp"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "capstone": true,
   "combo": "combination.blunt.short-blade.silent-verdict",
   "family": 32
  },
  "wounded": 0.7
 },
 "combination.archery.short-blade.hidden-relay@28": {
  "name": "Hidden Relay",
  "base": 1.55,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.archery.short-blade.hidden-relay",
   "rank": 75,
   "skills": [
    28,
    33
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 1,
   "description": "Blend and mark an enemy with an arrow. Equip a short blade and use the ability again to flank it and strike.",
   "combo": "combination.archery.short-blade.hidden-relay",
   "family": 28,
   "link": "follow"
  }
 },
 "combination.archery.short-blade.hidden-relay@33": {
  "name": "Hidden Relay",
  "base": 0.65,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.short-blade.hidden-relay",
   "rank": 75,
   "skills": [
    28,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Blend and mark an enemy with an arrow. Equip a short blade and use the ability again to flank it and strike.",
   "unaware": 0.65,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 16,
   "combo": "combination.archery.short-blade.hidden-relay",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a short blade"
  }
 },
 "combination.archery.short-blade.vanishing-execution@28": {
  "name": "Vanishing Execution",
  "base": 2.12,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.archery.short-blade.vanishing-execution",
   "rank": 100,
   "skills": [
    28,
    33
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 2,
   "description": "Mark an enemy with a heavy shot. Equip a short blade and use the ability again to flank it under concealment and strike twice.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.47,
    0.53
   ],
   "tempo": 1.3,
   "capstone": true,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 20,
   "combo": "combination.archery.short-blade.vanishing-execution",
   "family": 28,
   "link": "follow"
  }
 },
 "combination.archery.short-blade.vanishing-execution@33": {
  "name": "Vanishing Execution",
  "base": 1.3,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.short-blade.vanishing-execution",
   "rank": 100,
   "skills": [
    28,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Mark an enemy with a heavy shot. Equip a short blade and use the ability again to flank it under concealment and strike twice.",
   "unaware": 0.75,
   "capstone": true,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 20,
   "combo": "combination.archery.short-blade.vanishing-execution",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a short blade"
  }
 },
 "combination.hand-to-hand.short-blade.phantom-grip@28": {
  "name": "Phantom Grip",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.hand-to-hand.short-blade.phantom-grip",
   "rank": 75,
   "skills": [
    28,
    30
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 1,
   "description": "Dash to a clear spot around an enemy and land a close strike with a bonus from behind.",
   "combo": "combination.hand-to-hand.short-blade.phantom-grip",
   "family": 28
  }
 },
 "combination.hand-to-hand.short-blade.phantom-grip@30": {
  "name": "Phantom Grip",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.hand-to-hand.short-blade.phantom-grip",
   "rank": 75,
   "skills": [
    28,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 1,
   "description": "Dash to a clear spot around an enemy and land a close strike with a bonus from behind.",
   "combo": "combination.hand-to-hand.short-blade.phantom-grip",
   "family": 30
  }
 },
 "combination.hand-to-hand.short-blade.dance-of-shadows@28": {
  "name": "Dance of Shadows",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.hand-to-hand.short-blade.dance-of-shadows",
   "rank": 100,
   "skills": [
    28,
    30
   ],
   "templates": [
    113,
    114,
    116,
    117
   ],
   "beats": 3,
   "description": "Briefly blend into your surroundings, flank the enemy, and punish it with three fast strikes.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeUp"
   ],
   "shares": [
    0.29,
    0.29,
    0.42
   ],
   "tempo": 1.5,
   "capstone": true,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 20,
   "combo": "combination.hand-to-hand.short-blade.dance-of-shadows",
   "family": 28
  }
 },
 "combination.hand-to-hand.short-blade.dance-of-shadows@30": {
  "name": "Dance of Shadows",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 1.05,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.hand-to-hand.short-blade.dance-of-shadows",
   "rank": 100,
   "skills": [
    28,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 3,
   "description": "Briefly blend into your surroundings, flank the enemy, and punish it with three fast strikes.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeUp"
   ],
   "shares": [
    0.29,
    0.29,
    0.42
   ],
   "tempo": 1.5,
   "capstone": true,
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 20,
   "combo": "combination.hand-to-hand.short-blade.dance-of-shadows",
   "family": 30
  }
 },
 "combination.axe.blunt.siege-stance@31": {
  "name": "Siege Stance",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.8,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.axe.blunt.siege-stance",
   "rank": 75,
   "skills": [
    31,
    32
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 1,
   "description": "Plant your feet, raise a shield, and deliver an armor-piercing guard break.",
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 20
    }
   ],
   "rounds": 16,
   "combo": "combination.axe.blunt.siege-stance",
   "family": 31
  }
 },
 "combination.axe.blunt.siege-stance@32": {
  "name": "Siege Stance",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.8,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.axe.blunt.siege-stance",
   "rank": 75,
   "skills": [
    31,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 1,
   "description": "Plant your feet, raise a shield, and deliver an armor-piercing guard break.",
   "self": [
    {
     "type": 35,
     "subType": 255,
     "pct": 20
    }
   ],
   "rounds": 16,
   "combo": "combination.axe.blunt.siege-stance",
   "family": 32
  }
 },
 "combination.axe.blunt.earthsplitter@31": {
  "name": "Earthsplitter",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.85,
  "arc": "all",
  "fx": "cleave",
  "bf": {
   "id": "combination.axe.blunt.earthsplitter",
   "rank": 100,
   "skills": [
    31,
    32
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 2,
   "description": "Commit to a heavy opening blow, then rupture the ground in a wide knockback sweep.",
   "strikes": [
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.38,
    0.62
   ],
   "tempo": 1.3,
   "shove": 1.8,
   "capstone": true,
   "combo": "combination.axe.blunt.earthsplitter",
   "family": 31
  }
 },
 "combination.axe.blunt.earthsplitter@32": {
  "name": "Earthsplitter",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "swing",
  "aim": null,
  "reach": 2.85,
  "arc": "all",
  "fx": "cleave",
  "bf": {
   "id": "combination.axe.blunt.earthsplitter",
   "rank": 100,
   "skills": [
    31,
    32
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Commit to a heavy opening blow, then rupture the ground in a wide knockback sweep.",
   "strikes": [
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.38,
    0.62
   ],
   "tempo": 1.3,
   "shove": 1.8,
   "capstone": true,
   "combo": "combination.axe.blunt.earthsplitter",
   "family": 32
  }
 },
 "combination.archery.axe.hunters-exchange@31": {
  "name": "Hunter's Exchange",
  "base": 1.55,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.archery.axe.hunters-exchange",
   "rank": 75,
   "skills": [
    31,
    33
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 1,
   "description": "Mark your quarry with a tracking shot. Equip an axe and use the ability again to rush into a heavy strike.",
   "combo": "combination.archery.axe.hunters-exchange",
   "family": 31,
   "link": "follow"
  },
  "wounded": 0.55
 },
 "combination.archery.axe.hunters-exchange@33": {
  "name": "Hunter's Exchange",
  "base": 0.65,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.axe.hunters-exchange",
   "rank": 75,
   "skills": [
    31,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Mark your quarry with a tracking shot. Equip an axe and use the ability again to rush into a heavy strike.",
   "combo": "combination.archery.axe.hunters-exchange",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "an axe"
  }
 },
 "combination.archery.axe.felling-volley@31": {
  "name": "Felling Volley",
  "base": 2.12,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.archery.axe.felling-volley",
   "rank": 100,
   "skills": [
    31,
    33
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 1,
   "description": "Loose a spread of arrows and mark the first damaging hit. Equip an axe and use the ability again for a charging chop.",
   "capstone": true,
   "combo": "combination.archery.axe.felling-volley",
   "family": 31,
   "link": "follow"
  },
  "wounded": 0.85
 },
 "combination.archery.axe.felling-volley@33": {
  "name": "Felling Volley",
  "base": 0.5,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.axe.felling-volley",
   "rank": 100,
   "skills": [
    31,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Loose a spread of arrows and mark the first damaging hit. Equip an axe and use the ability again for a charging chop.",
   "arrows": 3,
   "spread": 0.04,
   "capstone": true,
   "combo": "combination.archery.axe.felling-volley",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "an axe"
  }
 },
 "combination.axe.hand-to-hand.savage-entry@30": {
  "name": "Savage Entry",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.axe.hand-to-hand.savage-entry",
   "rank": 75,
   "skills": [
    31,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 2,
   "description": "Rush to an enemy, interrupt its wind-up at close range, and cleave through nearby enemies.",
   "strikes": [
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "shove": 0.85,
   "combo": "combination.axe.hand-to-hand.savage-entry",
   "family": 30
  }
 },
 "combination.axe.hand-to-hand.savage-entry@31": {
  "name": "Savage Entry",
  "base": 1.6,
  "fatigue": 8,
  "cooldown": 11,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.axe.hand-to-hand.savage-entry",
   "rank": 75,
   "skills": [
    31,
    30
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 2,
   "description": "Rush to an enemy, interrupt its wind-up at close range, and cleave through nearby enemies.",
   "strikes": [
    "StrikeRight",
    "StrikeRight"
   ],
   "shares": [
    0.42,
    0.58
   ],
   "tempo": 1.3,
   "shove": 0.85,
   "combo": "combination.axe.hand-to-hand.savage-entry",
   "family": 31
  }
 },
 "combination.axe.hand-to-hand.bloodstorm@30": {
  "name": "Bloodstorm",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 4,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.axe.hand-to-hand.bloodstorm",
   "rank": 100,
   "skills": [
    31,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 4,
   "description": "Rush down the lane, land two quick strikes, then finish with a wide knockback blow.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.2,
    0.2,
    0.22,
    0.38
   ],
   "tempo": 1.3,
   "shove": 1.6,
   "capstone": true,
   "combo": "combination.axe.hand-to-hand.bloodstorm",
   "family": 30
  },
  "wounded": 0.65
 },
 "combination.axe.hand-to-hand.bloodstorm@31": {
  "name": "Bloodstorm",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 4,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "combination.axe.hand-to-hand.bloodstorm",
   "rank": 100,
   "skills": [
    31,
    30
   ],
   "templates": [
    127,
    513,
    128
   ],
   "beats": 4,
   "description": "Rush down the lane, land two quick strikes, then finish with a wide knockback blow.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft",
    "StrikeDown",
    "StrikeRight"
   ],
   "shares": [
    0.2,
    0.2,
    0.22,
    0.38
   ],
   "tempo": 1.3,
   "shove": 1.6,
   "capstone": true,
   "combo": "combination.axe.hand-to-hand.bloodstorm",
   "family": 31
  },
  "wounded": 0.65
 },
 "combination.archery.blunt.consecrated-break@32": {
  "name": "Consecrated Break",
  "base": 1.55,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.7,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.archery.blunt.consecrated-break",
   "rank": 75,
   "skills": [
    32,
    33
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 1,
   "description": "Hit a marked weak point with an armor-piercing shot. Equip a blunt weapon and use the ability again to break its poise.",
   "combo": "combination.archery.blunt.consecrated-break",
   "family": 32,
   "link": "follow"
  }
 },
 "combination.archery.blunt.consecrated-break@33": {
  "name": "Consecrated Break",
  "base": 0.65,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.blunt.consecrated-break",
   "rank": 75,
   "skills": [
    32,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Hit a marked weak point with an armor-piercing shot. Equip a blunt weapon and use the ability again to break its poise.",
   "combo": "combination.archery.blunt.consecrated-break",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a blunt weapon"
  }
 },
 "combination.archery.blunt.hallowed-barrage@32": {
  "name": "Hallowed Barrage",
  "base": 2.12,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.7,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "combination.archery.blunt.hallowed-barrage",
   "rank": 100,
   "skills": [
    32,
    33
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Fire a spread that disrupts wind-ups. Equip a blunt weapon and use the ability again to strike the marked enemy and sweep around you.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.47,
    0.53
   ],
   "tempo": 1.3,
   "shove": 1.15,
   "capstone": true,
   "combo": "combination.archery.blunt.hallowed-barrage",
   "family": 32,
   "link": "follow"
  }
 },
 "combination.archery.blunt.hallowed-barrage@33": {
  "name": "Hallowed Barrage",
  "base": 0.5,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.blunt.hallowed-barrage",
   "rank": 100,
   "skills": [
    32,
    33
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Fire a spread that disrupts wind-ups. Equip a blunt weapon and use the ability again to strike the marked enemy and sweep around you.",
   "arrows": 3,
   "spread": 0.05,
   "capstone": true,
   "combo": "combination.archery.blunt.hallowed-barrage",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "a blunt weapon"
  }
 },
 "combination.blunt.hand-to-hand.knockout-chain@30": {
  "name": "Knockout Chain",
  "base": 1.5,
  "fatigue": 8,
  "cooldown": 10,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.hand-to-hand.knockout-chain",
   "rank": 75,
   "skills": [
    32,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 2,
   "description": "Wear down an enemy’s poise, then follow with a heavier hit. Works with blunt weapons or empty hands.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "shove": 0.3,
   "combo": "combination.blunt.hand-to-hand.knockout-chain",
   "family": 30
  }
 },
 "combination.blunt.hand-to-hand.knockout-chain@32": {
  "name": "Knockout Chain",
  "base": 1.5,
  "fatigue": 8,
  "cooldown": 10,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.55,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "combination.blunt.hand-to-hand.knockout-chain",
   "rank": 75,
   "skills": [
    32,
    30
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Wear down an enemy’s poise, then follow with a heavier hit. Works with blunt weapons or empty hands.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "shove": 0.3,
   "combo": "combination.blunt.hand-to-hand.knockout-chain",
   "family": 32
  }
 },
 "combination.blunt.hand-to-hand.titans-hands@30": {
  "name": "Titan's Hands",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 40,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.2,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "combination.blunt.hand-to-hand.titans-hands",
   "rank": 100,
   "skills": [
    32,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 2,
   "description": "Break an interruptible wind-up with the first hit, then sweep nearby enemies with the finisher. Works with blunt weapons or empty hands.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "shove": 1.7,
   "capstone": true,
   "combo": "combination.blunt.hand-to-hand.titans-hands",
   "family": 30
  }
 },
 "combination.blunt.hand-to-hand.titans-hands@32": {
  "name": "Titan's Hands",
  "base": 2.6,
  "fatigue": 14,
  "cooldown": 40,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.55,
  "arc": 3.14,
  "fx": "cleave",
  "bf": {
   "id": "combination.blunt.hand-to-hand.titans-hands",
   "rank": 100,
   "skills": [
    32,
    30
   ],
   "templates": [
    124,
    514,
    115,
    125,
    126
   ],
   "beats": 2,
   "description": "Break an interruptible wind-up with the first hit, then sweep nearby enemies with the finisher. Works with blunt weapons or empty hands.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.34,
    0.66
   ],
   "tempo": 1.3,
   "shove": 1.7,
   "capstone": true,
   "combo": "combination.blunt.hand-to-hand.titans-hands",
   "family": 32
  }
 },
 "combination.archery.hand-to-hand.windstep-shot@30": {
  "name": "Windstep Shot",
  "base": 1.55,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "foe",
  "range": [
   0.5,
   4.4
  ],
  "behind": 0.6,
  "reach": 2.2,
  "arc": "view",
  "fx": "shadowstep",
  "bf": {
   "id": "combination.archery.hand-to-hand.windstep-shot",
   "rank": 75,
   "skills": [
    33,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 1,
   "description": "Gain Speed while loosing a marking shot. Ready your empty hands and use the ability again for a quick closing punch.",
   "combo": "combination.archery.hand-to-hand.windstep-shot",
   "family": 30,
   "link": "follow"
  }
 },
 "combination.archery.hand-to-hand.windstep-shot@33": {
  "name": "Windstep Shot",
  "base": 0.65,
  "fatigue": 8,
  "cooldown": 12,
  "toHit": 25,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.hand-to-hand.windstep-shot",
   "rank": 75,
   "skills": [
    33,
    30
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Gain Speed while loosing a marking shot. Ready your empty hands and use the ability again for a quick closing punch.",
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 10
    }
   ],
   "rounds": 16,
   "combo": "combination.archery.hand-to-hand.windstep-shot",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "empty hands"
  }
 },
 "combination.archery.hand-to-hand.stormrunner@30": {
  "name": "Stormrunner",
  "base": 2.12,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeRight",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   5
  ],
  "apex": 1.35,
  "radius": 2,
  "fx": "leap",
  "bf": {
   "id": "combination.archery.hand-to-hand.stormrunner",
   "rank": 100,
   "skills": [
    33,
    30
   ],
   "templates": [
    "bare"
   ],
   "beats": 2,
   "description": "Loose two arrows while gaining Speed. Ready your empty hands and use the ability again to vault toward the mark and sweep nearby enemies.",
   "strikes": [
    "StrikeRight",
    "StrikeDown"
   ],
   "shares": [
    0.47,
    0.53
   ],
   "tempo": 1.3,
   "shove": 1.15,
   "capstone": true,
   "combo": "combination.archery.hand-to-hand.stormrunner",
   "family": 30,
   "link": "follow"
  }
 },
 "combination.archery.hand-to-hand.stormrunner@33": {
  "name": "Stormrunner",
  "base": 0.75,
  "fatigue": 14,
  "cooldown": 39,
  "toHit": 30,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 36,
  "speed": 1.31,
  "fx": "pierce",
  "bf": {
   "id": "combination.archery.hand-to-hand.stormrunner",
   "rank": 100,
   "skills": [
    33,
    30
   ],
   "templates": [
    129,
    130,
    5864
   ],
   "beats": 1,
   "description": "Loose two arrows while gaining Speed. Ready your empty hands and use the ability again to vault toward the mark and sweep nearby enemies.",
   "arrows": 2,
   "spread": 0.05,
   "capstone": true,
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 14
    }
   ],
   "rounds": 20,
   "combo": "combination.archery.hand-to-hand.stormrunner",
   "family": 33,
   "link": "mark",
   "linkS": 15,
   "switchTo": "empty hands"
  }
 },
 "racial.breton.wardbreaker": {
  "name": "Wardbreaker",
  "base": 1.35,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "swing",
  "aim": null,
  "reach": 2.75,
  "arc": "view",
  "fx": "crush",
  "single": true,
  "bf": {
   "id": "racial.breton.wardbreaker",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 1,
   "description": "Strike during an interruptible enemy wind-up to break its poise. Works with a melee weapon or empty hands.",
   "race": "Breton",
   "equipment": "melee",
   "rounds": 15
  }
 },
 "racial.redguard.sword-song": {
  "name": "Sword-Song",
  "base": 1,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 0,
  "mech": "self",
  "aim": null,
  "strike": null,
  "fx": "crush",
  "bf": {
   "id": "racial.redguard.sword-song",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 0,
   "description": "Enter a 75-second stance: weapon blows gain 10 percentage points of accuracy and 1 damage per 3 levels (at least 2), and you gain 8% Speed.",
   "self": [
    {
     "type": 9,
     "subType": 6,
     "pct": 8
    }
   ],
   "race": "Redguard",
   "equipment": null,
   "rounds": 15,
   "stance": {
    "bonus": 10,
    "perLevels": 3,
    "min": 2,
    "seconds": 75
   }
  }
 },
 "racial.nord.frostborn-charge": {
  "name": "Frostborn Charge",
  "base": 1.4,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 6.5,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "racial.nord.frostborn-charge",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 1,
   "description": "Rush forward and disrupt up to three enemies in the path you travel.",
   "shove": 1.3,
   "race": "Nord",
   "equipment": "melee",
   "rounds": 15
  }
 },
 "racial.dark-elf.ashstep": {
  "name": "Ashstep",
  "base": 1.2,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 5.8,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "racial.dark-elf.ashstep",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 1,
   "description": "Step through a short lane and cut up to three enemies in your path, leaving an ash trail.",
   "race": "DarkElf",
   "equipment": "melee",
   "rounds": 15
  }
 },
 "racial.high-elf.perfect-focus": {
  "name": "Perfect Focus",
  "base": 1,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 0,
  "mech": "self",
  "aim": null,
  "strike": null,
  "fx": "crush",
  "bf": {
   "id": "racial.high-elf.perfect-focus",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 0,
   "description": "Gain 7 percentage points of weapon accuracy and a Free Action effect for 75 seconds.",
   "self": [
    {
     "type": 26,
     "subType": 255,
     "pct": 0
    }
   ],
   "race": "HighElf",
   "equipment": null,
   "rounds": 15,
   "stance": {
    "bonus": 7,
    "perLevels": 0,
    "min": 0,
    "seconds": 75
   }
  }
 },
 "racial.wood-elf.forest-ambush": {
  "name": "Forest Ambush",
  "base": 0.9,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeDown",
  "mech": "pierce",
  "aim": "lane",
  "through": 1,
  "length": 39,
  "speed": 1.46,
  "fx": "pierce",
  "bf": {
   "id": "racial.wood-elf.forest-ambush",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 1,
   "description": "Blend into your surroundings and fire one arrow. A landed shot flashes a mark at the target.",
   "self": [
    {
     "type": 23,
     "subType": 0,
     "pct": 0
    }
   ],
   "rounds": 15,
   "race": "WoodElf",
   "equipment": "ranged"
  }
 },
 "racial.khajiit.predators-pounce": {
  "name": "Predator's Pounce",
  "base": 1.85,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "leap",
  "aim": "target",
  "range": [
   2,
   6.8
  ],
  "apex": 1.6,
  "radius": 3.4,
  "fx": "leap",
  "bf": {
   "id": "racial.khajiit.predators-pounce",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 2,
   "description": "Pounce onto the enemy under your aim and rake it with a two-hit combo.",
   "strikes": [
    "StrikeRight",
    "StrikeLeft"
   ],
   "shares": [
    0.5,
    0.5
   ],
   "tempo": 1.3,
   "shove": 0.35,
   "race": "Khajiit",
   "equipment": "melee",
   "rounds": 15
  }
 },
 "racial.argonian.marsh-coil": {
  "name": "Marsh Coil",
  "base": 1.1,
  "fatigue": 6,
  "cooldown": 25,
  "toHit": 20,
  "strike": "StrikeRight",
  "mech": "dash",
  "aim": "lane",
  "length": 2.8,
  "halfW": 0.9,
  "fx": "lunge",
  "bf": {
   "id": "racial.argonian.marsh-coil",
   "rank": 0,
   "skills": [],
   "templates": [],
   "beats": 1,
   "description": "Slip forward, shove up to two enemies, and gain a Water Breathing effect for 75 seconds.",
   "shove": 1.2,
   "self": [
    {
     "type": 30,
     "subType": 255,
     "pct": 0
    }
   ],
   "rounds": 15,
   "race": "Argonian",
   "equipment": "melee"
  }
 }
});
export const BF_ABILITY_IDS = Object.freeze(Object.keys(BF_ABILITY_TECHNIQUES));
/** BF-ABIL5: the combinations' techniques (id@skill: one for each of its two weapon families). */
export const BF_COMBO_IDS = Object.freeze(BF_ABILITY_IDS.filter((id) => BF_ABILITY_TECHNIQUES[id].bf.combo));
/** BF-RACE1: the racial abilities, one for each race (bf.race the race's key). */
export const BF_RACIAL_IDS = Object.freeze(BF_ABILITY_IDS.filter((id) => BF_ABILITY_TECHNIQUES[id].bf.race));
