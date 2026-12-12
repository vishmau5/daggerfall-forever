import{t as e}from"./preload-helper-CRzLMJPS.js";import{s as t}from"./tables-Bkq0DHJH.js";import{R as n,at as r,ot as i,st as a,t as o}from"./qlFamilies-jsy-Q4NK.js";import{c as s}from"./qlLaw-pYJXSE5V.js";var c=Object.freeze([{family:`FightersGuild`,patches:{M0B50Y09:[{old:`_victory_ task:
                when _S.01_ and _qgclicked_
`,new:`_victory_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The merchant's purse is light for a
<ce> gargoyle, %pcf. How will you take your pay?

Message:  1901
The fee, as agreed.

Message:  1902
Waive it for the Guild's name.

QBN:`,count:1},{old:`	reveal _newdung_ readmap
    say 1080`,new:`	reveal _newdung_ readmap
    say 1080

_qlask_ task:
	when _S.01_ and _qgclicked_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	start timer _end_

_qlaltS06_ task:
	when _map_ and _qlalt_
	reveal _newdung_ readmap
	say 1080`,count:1}],M0B60Y10:[{old:`_S.12_ task:
	when _S.10_ or _S.11_ 
`,new:`_S.12_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> It's done, then. Not a word of this to the
<ce> Mages Guild - the client was very clear. We
<ce> understand each other?

Message:  1901
Not a word. Pay me.

Message:  1902
I'll tell the Mages Guild.

QBN:`,count:1},{old:`	give pc _gold_
	end quest`,new:`	give pc _gold_
	end quest

_qlask_ task:
	when _S.10_ or _S.11_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	end quest`,count:1}],M0B21Y19:[{old:`	pc at _safehouse_ set _S.14_ 
`,new:`	pc at _safehouse_ set _qlarrive_ 
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _daughter_ unwraps an heirloom from its
<ce> cloth and holds it out to you. It is all she
<ce> has left of her father.

Message:  1901
Take the heirloom.

Message:  1902
Refuse - she has lost enough.

QBN:`,count:1},{old:`	when _qgclicked_ and _insidespawn_
	say 1003`,new:`	when _qgclicked_ and _insidespawn_
	say 1003

_qlarrive_ task:
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlkeeppath_ task:
	when _qlkeep_
	start task _S.14_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	change repute with _daughter_ by +10
	end quest`,count:1}]}},{family:`KnightlyOrders`,patches:{B0B40Y08:[{old:`_success_ task:
	when _S.02_ and _S.01_ 
	give pc nothing 
`,new:`_success_ task:
	when _qlkeep_
	give pc _qlgold_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The orcs' plunder from the caravans still
<ce> lies in ___dungeon_, %pcf. By the old custom
<ce> of arms, the spoils of a war band belong to
<ce> the knight who broke it. Will you claim
<ce> them?

Message:  1901
I claim them by the sword.

Message:  1902
Return them to the caravans.

QBN:
Item _qlgold_ gold`,count:1},{old:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_`,new:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	give pc nothing
	change repute with _local_ by +4
	end quest`,count:1}],B0B40Y09:[{old:`_success_ task:
	when _S.02_ and _S.01_ 
	give pc nothing
`,new:`_success_ task:
	when _qlkeep_
	give pc _gold_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The herders whose cattle that giant ate have
<ce> scraped together a purse for you, %pcf. It
<ce> is not much - it is what the giant left
<ce> them. Will you take it?

Message:  1901
I will. It was fairly earned.

Message:  1902
No. Let them buy new cattle.

QBN:`,count:1},{old:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_`,new:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	give pc nothing
	change repute with _local_ by +8
	end quest`,count:1}],B0B60Y12:[{old:`_success_ task:
	when _S.02_ and _S.01_ 
	give pc nothing 
`,new:`_success_ task:
	when _qlkeep_
	give pc _gold_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _nobleman_ says the grave goods in
<ce> ___dungeon_ are yours for your trouble, %pcf
<ce> - the old woman has no more use for them.
<ce> Will you take them?

Message:  1901
I accept the heir's gift.

Message:  1902
Leave them with her ashes.

QBN:`,count:1},{old:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_`,new:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	give pc nothing
	change repute with _local_ by +4
	change repute with _nobleman_ by +10
	end quest`,count:1}],B0B70Y14:[{old:`_success_ task:
	when _S.02_ and _S.01_ 
`,new:`_success_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _qgiver_ holds out a purse of gold - an odd
<ce> thing, in an order that does not pay its
<ce> own. Will you take it?

Message:  1901
I will take the gold.

Message:  1902
No. I fight for glory.

Message:  1903
<ce> So you killed the Daedra, eh? It turns out
<ce> we were duped by a rogue mage. She summoned
<ce> a Daedra she could not control, and told us
<ce> her story so we would slay it for free
<ce> rather than pay the Fighters Guild. You will
<ce> not take her gold? Then the Fighters Guild
<ce> shall have it - it is the fee she cheated
<ce> them of.

QBN:`,count:1},{old:`_daedra4_ task:
	place foe _fire_ at _dungeon_`,new:`_daedra4_ task:
	place foe _fire_ at _dungeon_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	end quest`,count:1}],B0B70Y16:[{old:`_success_ task:
	when _S.02_ and _S.01_
`,new:`_success_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The order will ask who slew the dragon,
<ce> %pcf. As we agreed - we both stood before
<ce> it. You will tell them so, won't you?

Message:  1901
A bargain is a bargain.

Message:  1902
I'll tell the order the truth.

Message:  1903
<ce> You tell the order the truth of the dragon's
<ce> death. All hail %pcn, known from this point
<ce> onward as a dragonslayer! _qgiver_ will not
<ce> meet your eyes.

QBN:`,count:1},{old:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_`,new:`	when _S.02_ and not _S.01_ 
	clear _S.02_ _clearclick_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	change repute with _local_ by +6
	end quest`,count:1}],B0B80Y17:[{old:`_success_ task:
	when _S.02_ and _S.01_ 
	give pc nothing 
`,new:`_success_ task:
	when _qlkeep_
	give pc _qlgold_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The lich's books of necromancy still lie in
<ce> its lair in ___dungeon_, %pcf. The Mages
<ce> Guild offers good coin to study them; the
<ce> temple would see them burned. The choice is
<ce> yours - you won them.

Message:  1901
Sell them to the Mages Guild.

Message:  1902
Burn them, as the temple asks.

QBN:
Item _qlgold_ gold`,count:1},{old:`_old_ task:
	place foe _F.00_ at _dungeon_`,new:`_old_ task:
	place foe _F.00_ at _dungeon_

_qlask_ task:
	when _S.02_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	give pc nothing
	change repute with _local_ by +4
	end quest`,count:1}],B0B50Y11:[{old:`_S.02_ task:
	clicked npc _qgiver_ 
`,new:`_S.02_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _nobleman_ is so pleased, %pcf, that a
<ce> fountain is to be raised with your name
<ce> carved upon it. Shall I tell _nobleman_ you
<ce> accept the honor?

Message:  1901
Gladly. Carve my name on it.

Message:  1902
Make it a well, with no name.

Message:  1903
<ce> A well it shall be, then, for the common
<ce> folk, and no name upon it. _nobleman_ will
<ce> be pleased all the same.

QBN:`,count:1},{old:`_S.05_ task:
	place foe _ghost_ at _dungeon_`,new:`_S.05_ task:
	place foe _ghost_ at _dungeon_

_qlclick_ task:
	clicked npc _qgiver_

_qlask_ task:
	when _qlclick_ and _S.01_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

_qlclear_ task:
	when _qlclick_ and not _S.01_
	clear _qlclick_ _qlclear_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	change repute with _local_ by +8
	change repute with _nobleman_ by +10
	end quest`,count:1}],B0B71Y03:[{old:`	change repute with _witch_ by -10 
`,new:`	change repute with _witch_ by -10 
	give pc nothing
`,count:1}],B0B81Y02:[{old:` yes yes no _no_`,new:` yes _qlyes_ no _no_`,count:4},{old:`
yes task:
`,new:`
_qlyes_ task:
`,count:1}]}},{family:`MagesGuild`,patches:{N0B40Y07:[{old:`_reward_ task:
	when _qgclicked_ and _S.10_ and not _S.06_ 
`,new:`_reward_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Banished, and none the worse for it -
<ce> exactly as I wanted. Now, my scroll,
<ce> if you please. That is =daedra_'s
<ce> true name you are carrying, and I
<ce> shall have need of it again.

Message:  1901
Here is your scroll.

Message:  1902
I will burn the scroll.

QBN:`,count:1},{old:`	when _out_ and not _S.06_ 
	say 1060`,new:`	when _out_ and not _S.06_ 
	say 1060

_qlask_ task:
	when _qgclicked_ and _S.10_ and not _S.06_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	unset _qgclicked_
	end quest`,count:1}]}},{family:`ThievesGuild`,patches:{}},{family:`DarkBrotherhood`,patches:{L0A01L00:[{old:`_S.06_ task:
	when _S.11_ and _S.05_ 
`,new:`_S.06_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Before the custom is kept, %pcn: a novice is
<ce> paid a single gold coin for the first
<ce> sanctioned death - and the devout give that
<ce> coin to Mephala. Which will it be?

Message:  1901
Take the coin.

Message:  1902
Give it to Mephala.

Message:  1903
<ce> Well done, %pcn. _npc_ was stricken with
<ce> sudden heart failure. You have shown you can
<ce> kill with care and not just with a bared
<ce> blade. You are now a full member of the Dark
<ce> Brotherhood. Anytime you enter a town, you
<ce> will know if there are any guild buildings
<ce> there. Your coin goes to Mephala.

QBN:`,count:1},{old:`	dropped _decanter_ at _mansion_ 
	clear _S.04_`,new:`	dropped _decanter_ at _mansion_ 
	clear _S.04_

_qlask_ task:
	when _S.11_ and _S.05_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	end quest`,count:1}],L0B40Y04:[{old:`_pcgetsgold_ task:
	when _qgclicked_ and _S.02_ 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _knight_ will not see the throne, and our
<ce> client sits a step nearer to it. A royal so
<ce> near a crown is worth more to us in debt
<ce> than in coin, %pcf. Your fee - will you take
<ce> it, or let it stand as a debt the client
<ce> owes the Brotherhood?

Message:  1901
The gold, as contracted.

Message:  1902
Let the debt stand.

QBN:`,count:1},{old:`	say 1003
	clear _qgclicked_ _clearclick_`,new:`	say 1003
	clear _qgclicked_ _clearclick_

_qlask_ task:
	when _qgclicked_ and _S.02_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	end quest`,count:1}],L0B60Y10:[{old:`_pcgetsgold_ task:
	when _qgclicked_ and _S.02_ 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Before I pay you, %pcf: the old accounters
<ce> would spend a fee like this on the mark's
<ce> rites. Nine men killed in the Betony war,
<ce> the stories say. That deserves a better
<ce> grave than gossip. Your choice.

Message:  1901
Take the fee.

Message:  1902
Pay for the veteran's rites.

QBN:`,count:1},{old:`	injured _F.01_ saying 1022 
	injured _F.00_ saying 1023`,new:`	injured _F.01_ saying 1022 
	injured _F.00_ saying 1023

_qlask_ task:
	when _qgclicked_ and _S.02_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	end quest`,count:1}]}},{family:`HolyOrders`,patches:{C0B00Y02:[{old:`_rescueitem_ task:
	when _talkguardian_ and _revealsham_ 
	get item _item_ 
	hide npc _guardian_ 
	say 1025 
`,new:`_rescueitem_ task:
	get item _item_ 
	hide npc _guardian_ 
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _guardian_ backs against the wall, the
<ce> _item_ in hand. "It was only a game. _child_
<ce> played the part, and even _priest_ was
<ce> fooled. Take the thing back - only let me
<ce> go, and no one at __qgiver_ need ever know
<ce> my name."

Message:  1901
Let _guardian_ go.

Message:  1902
Expose _guardian_.

Message:  1903
<ce> _guardian_ presses the _item_ into your
<ce> hands and is gone before you can change your
<ce> mind.

Message:  1904
<ce> _guardian_ hands over the _item_ and slinks
<ce> out into the street. __qgiver_ will know the
<ce> name of the knight who robbed a temple with
<ce> a child's play-acting.

QBN:`,count:1},{old:`	when _qgclicked_ and not _rescueitem_ and not _exorcise_
	clear _qgclicked_ _clearclick_`,new:`	when _qgclicked_ and not _rescueitem_ and not _exorcise_
	clear _qgclicked_ _clearclick_

_qlask_ task:
	when _talkguardian_ and _revealsham_
	ask 1900 choices 1901 _qlspare_ 1902 _qlexpose_

variable _qlspare_
variable _qlexpose_

_qlsparepath_ task:
	when _qlspare_
	say 1903
	start task _rescueitem_

_qlexposepath_ task:
	when _qlexpose_
	say 1904
	start task _rescueitem_`,count:1}]}},{family:`Nobility`,patches:{R0C11Y03:[{old:`_pcgetsgold_ task:
	when _S.06_ and _npcclicked_ 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _chemist_ sends word the heart came to %g2
<ce> fresh, and the daedra will not soon forget
<ce> the name of the one who carried it. I have
<ce> the gold we agreed, %pcf - or, if you would
<ce> rather, the favor of my house, which at
<ce> court is worth more.

Message:  1901
The gold, as agreed.

Message:  1902
Your house's favor instead.

QBN:`,count:1},{old:`_S.07_ task:
	injured _daedra_ saying 1020`,new:`_S.07_ task:
	injured _daedra_ saying 1020

_qlask_ task:
	when _S.06_ and _npcclicked_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	change repute with _questgiver_ by +10
	end quest`,count:1}],R0C11Y26:[{old:`_pcgetsgold_ task:
	when _qgclicked_ and _S.00_ 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The Ripper is dead, and the _reward_ gold I
<ce> promised is yours, %pcf. Yet it was the
<ce> women of ___qgiver_'s streets he hunted, and
<ce> no one has ever paid them a copper for their
<ce> fear. Will you take it, or shall they?

Message:  1901
I'll take the gold.

Message:  1902
Give it to those he hunted.

QBN:`,count:1},{old:`_total_ task:
	end quest`,new:`_total_ task:
	end quest

_qlask_ task:
	when _qgclicked_ and _S.00_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	unset _qgclicked_
	end quest`,count:1}],R0C11Y16:[{old:`_pcgetsgold_ task:
	toting _item2_ and _npc2_ clicked 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> A holy relic, and a fine one - some temple
<ce> is missing it, and its priests would pay
<ce> well to learn who has it now. Do you hand it
<ce> over, and say nothing?

Message:  1901
Hand it over. I saw nothing.

Message:  1902
Take no gold. Tell the temple.

QBN:`,count:1},{old:`	make _item2_ permanent 
	change repute with _questgiver_ by -20 
	end quest `,new:`	make _item2_ permanent 
	change repute with _questgiver_ by -20 
	end quest 

_qlask_ task:
	toting _item2_ and _npc2_ clicked
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	change repute with _questgiver_ by -10
	end quest`,count:1}]}},{family:`Merchants`,patches:{K0C01Y00:[{old:`_S.08_ task:
	clicked npc _victim_ 
	hide npc _victim_ 
	say 1011 
`,new:`_S.08_ task:
	clicked npc _victim_ 
	hide npc _victim_ 
	say 1011 
	start task _victory_
`,count:1}],K0C01Y10:[{old:`_S.04_ task:
	toting _bothdorjii_ and _qgiver_ clicked 
`,new:`_S.04_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _qgiver_ holds out a hand for the Bothdorjii
<ce> Scroll. The truth about the storm that
<ce> wrecked your ship is its price - but the
<ce> scroll wakes the servants of the Princes. Do
<ce> you hand it over?

Message:  1901
Hand over the scroll.

Message:  1902
Burn the scroll here.

Message:  1903
<ce> You burned it? You witless %ra! Have you any
<ce> notion what that scroll was worth? Get out
<ce> of my sight. Whoever sent that storm after
<ce> you, you will not hear it from me.

QBN:`,count:1},{old:`_S.05_ task:
	injured _F.01_ 
	say 1014 `,new:`_S.05_ task:
	injured _F.01_ 
	say 1014 

_qlask_ task:
	toting _bothdorjii_ and _qgiver_ clicked
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	end quest`,count:1}]}},{family:`Commoners`,patches:{A0C01Y01:[{old:`_questdone_ task:
	when _clickqgiver_ and _slain_ 
`,new:`_questdone_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> They're dead - both of them! You have saved
<ce> my life, %pcf. Here is the gold we agreed,
<ce> though the gods know I will need every coin
<ce> if they come again for my land.

Message:  1901
Take the gold we agreed.

Message:  1902
Keep it. Buy stout locks.

QBN:`,count:1},{old:`-- even with the previous fix, people are still suffering from impossible quest.
-- making it 100% spawn chance, no delayed nonsense.`,new:`-- even with the previous fix, people are still suffering from impossible quest.
-- making it 100% spawn chance, no delayed nonsense.

_qlask_ task:
	when _clickqgiver_ and _slain_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid`,count:1}],A0C01Y03:[{old:`_S.05_ task:
	toting _answer_ and _qgiver_ clicked 
`,new:`_S.05_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _qgiver_ reaches for _hermit_'s letter with
<ce> one hand and holds out the promised gold
<ce> with the other.

Message:  1901
Take the gold, as promised.

Message:  1902
Keep it - a wedding gift.

Message:  1903
<ce> _qgiver_ rips open the letter from _hermit_.
<ce> "Kindness! Of course. Now I understand why
<ce> _spouse_ sent me on this quest. It is not
<ce> enough to love %g2, I have to show %g2
<ce> kindness as well. And you have shown me how,
<ce> %pcf."

QBN:`,count:1},{old:`	give pc _gold_ 
	end quest`,new:`	give pc _gold_ 
	end quest

_qlask_ task:
	toting _answer_ and _qgiver_ clicked
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	end quest`,count:1}],A0C01Y06:[{old:`_traitordead_ task:
	killed 1 _mmaster_ 
	give pc nothing 
`,new:`_traitordead_ task:
	killed 1 _mmaster_ 
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Look - finish off _master_, and the gold I
<ce> was paid to send you there is yours. Every
<ce> coin. Only keep my name away from the guard,
<ce> eh?

Message:  1901
Take the gold. Say nothing.

Message:  1902
No. The guard will hear of it.

Message:  1903
<ce> _qgiver_ goes pale. "You wouldn't..." But
<ce> you would, and the guard will hear of it
<ce> before the day is out.

QBN:`,count:1},{old:`_S.13_ task:
	end quest`,new:`_S.13_ task:
	end quest

_qlask_ task:
	when _findtraitor_ and not _traitordead_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlpaid_ task:
	when _traitordead_ and _qlkeep_ and not _qlunpaid_
	give pc _gold_

_qlunpaid_ task:
	when _traitordead_ and not _qlkeep_
	give pc nothing

_qlaltpath_ task:
	when _qlalt_
	say 1903`,count:1}],A0C01Y13:[{old:`	pc at _sistershouse_ set _S.05_ 
`,new:`	pc at _sistershouse_ set _qlarrive_ 
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Home, at last! I owe you my life, %pcn. Now
<ce> give me that letter. _giver_ and _sister_
<ce> will learn what it is to be afraid.

Message:  1901
Give _lover_ the letter.

Message:  1902
Keep it for the magistrate.

Message:  1903
<ce> _lover_ stares at you, then laughs bitterly.
<ce> "The magistrate, then. Much good may it do
<ce> you. You have my thanks - and nothing more."

QBN:`,count:1},{old:`	say 2005 
	drop _lover_ face`,new:`	say 2005 
	drop _lover_ face

_qlarrive_ task:
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlkeeppath_ task:
	when _qlkeep_
	start task _S.05_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	say 1903
	drop _lover_ face
	end quest`,count:1}],A0C41Y18:[{old:`	say 1025 
	unset _S.06_ _S.08_ _S.04_ _S.07_ 
`,new:`	say 1025 
	start task _qlask_
	unset _S.06_ _S.08_ _S.04_ _S.07_ 
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Of course, there is the coward's way - the
<ce> way of whoever gave it to you. Give the
<ce> _finger_ to some other poor soul, and the
<ce> mummy will follow it instead of you. I would
<ce> not. But the choice is yours.

Message:  1901
Destroy the mummy.

Message:  1902
Pass the _finger_ on.

Message:  1903
<ce> The next stranger on the road takes your
<ce> package without a second look. Tonight, the
<ce> mummy will come for someone else.

QBN:`,count:1},{old:`	add dialog for item _finger_ 
	log 1011 step 1`,new:`	add dialog for item _finger_ 
	log 1011 step 1

_qlask_ task:
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	take _finger_ from pc
	say 1903
	make _gold1_ permanent
	end quest`,count:1}]}},{family:`Witches`,patches:{Q0C4XY04:[{old:`_pcgetsgold_ task:
	toting _heart_ and _questgiver_ clicked 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> Thou hast it, %pcn, and still it beats!
<ce> Quickly now, before it cools - what wouldst
<ce> thou have of thy poor aunts for so fine a
<ce> heart?

Message:  1901
The _reward_ you promised.

Message:  1902
Nothing. A gift for my aunts.

QBN:`,count:1},{old:`	clear _S.10_ 

variable _exitstarter_`,new:`	clear _S.10_ 

variable _exitstarter_

_qlask_ task:
	toting _heart_ and _questgiver_ clicked
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	change repute with _questgiver_ by +5
	end quest`,count:1}]}},{family:`Vampires`,patches:{P0A01L00:[{old:`_pcgetsgold_ task:
	when _qgclicked_ and _mondead_ 
`,new:`_pcgetsgold_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> The lesser one is ash, and %vam saw it done.
<ce> Will you take the ring that marks you as one
<ce> of us, %pcf - or bind yourself to the family
<ce> in blood?

Message:  1901
Take the ring of %vam.

Message:  1902
Swear the blood-oath instead.

Message:  1903
<ce> Excellent, %pcf. You'll make a fine member
<ce> of %vam. Welcome to the family. I am known
<ce> as _questgiver_. %vam will continue to watch
<ce> your progress, and we may contact you from
<ce> time to time on family business. Your oath
<ce> is sworn, and the blood remembers.

QBN:`,count:1},{old:`_S.06_ task:
	start timer _1stparton_`,new:`_S.06_ task:
	start timer _1stparton_

_qlask_ task:
	when _qgclicked_ and _mondead_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	ql paid
	change repute with _questgiver_ by +5
	end quest`,count:1}],P0B10L08:[{old:`_reward_ task:
	when _vampclicked_ and _success_ 
`,new:`_reward_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> So the Prince's coven has felt the teeth of
<ce> %vam. Tell me, %pcf - is the Coven of
<ce> ==daedra_ broken, or only bowed?

Message:  1901
Broken. %reg belongs to %vam.

Message:  1902
Only bowed. Let it be peace.

QBN:`,count:1},{old:`	add dialog for person _vamp_ 
	log 1014 step 0`,new:`	add dialog for person _vamp_ 
	log 1014 step 0

_qlask_ task:
	when _vampclicked_ and _success_
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	ql paid
	change repute with _daedra_ by +5
	end quest`,count:1}],P0B01L02:[{old:`_vampclicked_ task:
	toting _vamprelic_ and _vampire_ clicked 
`,new:`_vampclicked_ task:
	when _qlkeep_
`,count:1},{old:`
QBN:`,new:`
Message:  1900
<ce> _vampire_ holds out a pale hand for the
<ce> _vamprelic_ of the elder circle.

Message:  1901
Give it to _vampire_.

Message:  1902
Keep it for yourself.

Message:  1903
<ce> You would keep a relic of the elder circle
<ce> from %vam? How very ... mortal of you. Keep
<ce> it, then, %pcf, and learn how long the
<ce> patience of %vam lasts.

QBN:`,count:1},{old:`	log 1020 step 0 

_S.06_ task:
	start timer _1stparton_`,new:`	log 1020 step 0 

_S.06_ task:
	start timer _1stparton_

_qlask_ task:
	toting _vamprelic_ and _vampire_ clicked
	ask 1900 choices 1901 _qlkeep_ 1902 _qlalt_

variable _qlkeep_
variable _qlalt_

_qlaltpath_ task:
	when _qlalt_
	say 1903
	get item _vamprelic_
	make _vamprelic_ permanent
	change repute with _vampire_ by -10
	end quest`,count:1}]}}]),l=(()=>{let e=new Map;for(let t of c){if(!o.includes(t.family))throw Error(`qlPatches: ${t.family} is no family`);for(let[n,r]of Object.entries(t.patches??{})){let t=n.toUpperCase();if(e.has(t))throw Error(`qlPatches: ${n} is patched by two families`);e.set(t,Object.freeze(r.map(e=>Object.freeze({old:e.old,new:e.new,count:e.count}))))}}return e})(),u=e=>l.has(String(e??``).toUpperCase());function d(e,t){let n=l.get(String(e??``).toUpperCase());return n?a(`QL-PATCH`,e,n,t):t}var f=new Set;function p(e,t,n=s()){if(!t||!n||!u(e))return t;try{return d(e,t.join(`
`)).split(`
`)}catch(n){return f.has(e)||(f.add(e),console.warn(`[questlines] ${n?.message??n} - ${e} read without its branch`)),t}}var m=Object.assign({"../../../vendor/dfu-quests/Tables/QuestList-Classic.txt":()=>e(()=>import(`./QuestList-Classic-DFE2KIeo.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/QuestList-DFU.txt":()=>e(()=>import(`./QuestList-DFU-CIU5P_A2.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Diseases.txt":()=>e(()=>import(`./Quests-Diseases-B0GI-ixz.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Factions.txt":()=>e(()=>import(`./Quests-Factions-kKd2BEgH.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Foes.txt":()=>e(()=>import(`./Quests-Foes-9KTpS6vK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-GlobalVars.txt":()=>e(()=>import(`./Quests-GlobalVars-Ik1xHgJS.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Items.txt":()=>e(()=>import(`./Quests-Items--k_9u6uF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Places.txt":()=>e(()=>import(`./Quests-Places-16ilkfSG.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Sounds.txt":()=>e(()=>import(`./Quests-Sounds-B3G_yafz.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-Spells.txt":()=>e(()=>import(`./Quests-Spells-Bn5i2YIu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Tables/Quests-StaticMessages.txt":()=>e(()=>import(`./Quests-StaticMessages-DFnXrkmb.js`).then(e=>e.default),[],import.meta.url)}),h=Object.assign({"../../../vendor/dfu-quests/Quests/$CUREVAM.txt":()=>e(()=>import(`./_CUREVAM-slOwLVRA.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/$CUREWER.txt":()=>e(()=>import(`./_CUREWER-DfxJnFXs.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/00B00Y00.txt":()=>e(()=>import(`./00B00Y00-wA620sgr.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/10C00Y00.txt":()=>e(()=>import(`./10C00Y00-BTM4QsZE.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/20C00Y00.txt":()=>e(()=>import(`./20C00Y00-OHmMypVj.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/30C00Y00.txt":()=>e(()=>import(`./30C00Y00-BmqbMEd6.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/40C00Y00.txt":()=>e(()=>import(`./40C00Y00-ClInQcrC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/50C00Y00.txt":()=>e(()=>import(`./50C00Y00-COpB_4Cs.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/60C00Y00.txt":()=>e(()=>import(`./60C00Y00-CAb1JzJu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/70C00Y00.txt":()=>e(()=>import(`./70C00Y00-Dy1o84u0.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/80C0XY00.txt":()=>e(()=>import(`./80C0XY00-Dbfx9qO4.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/90C00Y00.txt":()=>e(()=>import(`./90C00Y00-DGjx6JhC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y00.txt":()=>e(()=>import(`./A0C00Y00-D2TZ_l6B.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y06.txt":()=>e(()=>import(`./A0C00Y06-jCQ5bttS.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y07.txt":()=>e(()=>import(`./A0C00Y07-0TeIU0I4.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y08.txt":()=>e(()=>import(`./A0C00Y08-D5_YL5ug.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y10.txt":()=>e(()=>import(`./A0C00Y10-BpscyL0G.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y11.txt":()=>e(()=>import(`./A0C00Y11-DVEXrrwZ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y12.txt":()=>e(()=>import(`./A0C00Y12-n4oV51Kd.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y14.txt":()=>e(()=>import(`./A0C00Y14-BkkuIXdq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y15.txt":()=>e(()=>import(`./A0C00Y15-BdkzvsVI.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y16.txt":()=>e(()=>import(`./A0C00Y16-yEXIpPzJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C00Y17.txt":()=>e(()=>import(`./A0C00Y17-DlLbMjgB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C01Y01.txt":()=>e(()=>import(`./A0C01Y01-CqpJgvM1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C01Y03.txt":()=>e(()=>import(`./A0C01Y03-BydBE53E.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C01Y06.txt":()=>e(()=>import(`./A0C01Y06-eBG7ABuq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C01Y09.txt":()=>e(()=>import(`./A0C01Y09-D7BYtkcp.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C01Y13.txt":()=>e(()=>import(`./A0C01Y13-DVmHk4c1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C0XY04.txt":()=>e(()=>import(`./A0C0XY04-DiJpnTDF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C10Y02.txt":()=>e(()=>import(`./A0C10Y02-8JLFPYC_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C10Y05.txt":()=>e(()=>import(`./A0C10Y05-Ciq-0a4I.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/A0C41Y18.txt":()=>e(()=>import(`./A0C41Y18-DPoY7MTj.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B00Y00.txt":()=>e(()=>import(`./B0B00Y00-DZUBMVw7.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B00Y01.txt":()=>e(()=>import(`./B0B00Y01-5oqhLhpU.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B10Y04.txt":()=>e(()=>import(`./B0B10Y04-ArwhYkkC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B20Y07.txt":()=>e(()=>import(`./B0B20Y07-Q2EkCX2S.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B40Y08.txt":()=>e(()=>import(`./B0B40Y08-D6g7V9MR.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B40Y09.txt":()=>e(()=>import(`./B0B40Y09-KRI83PUt.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B50Y11.txt":()=>e(()=>import(`./B0B50Y11-VsPIGChJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B60Y12.txt":()=>e(()=>import(`./B0B60Y12-CdhgROSS.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B70Y14.txt":()=>e(()=>import(`./B0B70Y14-BBmF6ztY.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B70Y16.txt":()=>e(()=>import(`./B0B70Y16-B8q5D0Ca.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B71Y03.txt":()=>e(()=>import(`./B0B71Y03-D-gQJG2j.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B80Y17.txt":()=>e(()=>import(`./B0B80Y17-BA-o3l0u.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0B81Y02.txt":()=>e(()=>import(`./B0B81Y02-C7MBgYSy.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0C00Y05.txt":()=>e(()=>import(`./B0C00Y05-Dm2vDgnq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0C00Y06.txt":()=>e(()=>import(`./B0C00Y06-CDeAR6X5.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0C00Y10.txt":()=>e(()=>import(`./B0C00Y10-enwr_0mL.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/B0C00Y13.txt":()=>e(()=>import(`./B0C00Y13-B637kV4u.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y00.txt":()=>e(()=>import(`./C0B00Y00-DcnbzXGa.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y01.txt":()=>e(()=>import(`./C0B00Y01-BTDLI5Jj.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y02.txt":()=>e(()=>import(`./C0B00Y02-BA8w2rde.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y03.txt":()=>e(()=>import(`./C0B00Y03-LEJgs3On.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y04.txt":()=>e(()=>import(`./C0B00Y04-BuKOhHN2.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B00Y14.txt":()=>e(()=>import(`./C0B00Y14-BESjDG7t.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B10Y05.txt":()=>e(()=>import(`./C0B10Y05-CLAcmD-G.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B10Y06.txt":()=>e(()=>import(`./C0B10Y06-CevDh1Bg.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B10Y07.txt":()=>e(()=>import(`./C0B10Y07-eaWe4oQv.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B10Y15.txt":()=>e(()=>import(`./C0B10Y15-CUm6Ap9f.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B20Y08.txt":()=>e(()=>import(`./C0B20Y08-DItKmPmX.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0B3XY09.txt":()=>e(()=>import(`./C0B3XY09-CA7ReOao.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0C00Y10.txt":()=>e(()=>import(`./C0C00Y10-Deb8o4WP.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0C00Y11.txt":()=>e(()=>import(`./C0C00Y11-GtLQ1Rd4.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0C00Y12.txt":()=>e(()=>import(`./C0C00Y12--z2W0OwJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/C0C00Y13.txt":()=>e(()=>import(`./C0C00Y13-BqbQhKaD.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/CUSTOM01.txt":()=>e(()=>import(`./CUSTOM01-DbWLE_wn.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/D0B00Y00.txt":()=>e(()=>import(`./D0B00Y00-BGRmYndu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/E0B00Y00.txt":()=>e(()=>import(`./E0B00Y00-BdHaAGEq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/F0B00Y00.txt":()=>e(()=>import(`./F0B00Y00-BgYkhK-V.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/G0B00Y00.txt":()=>e(()=>import(`./G0B00Y00-CQUSY0n0.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/H0B00Y00.txt":()=>e(()=>import(`./H0B00Y00-DB0Yyz5b.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/I0B00Y00.txt":()=>e(()=>import(`./I0B00Y00-BUouCuB0.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/J0B00Y00.txt":()=>e(()=>import(`./J0B00Y00-CxLA_a_T.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y00.txt":()=>e(()=>import(`./K0C00Y00-BSsxdQxA.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y02.txt":()=>e(()=>import(`./K0C00Y02-B4BZsh7-.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y03.txt":()=>e(()=>import(`./K0C00Y03-DwunoGQh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y04.txt":()=>e(()=>import(`./K0C00Y04-C8uNgmi-.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y05.txt":()=>e(()=>import(`./K0C00Y05-C87plTzr.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y06.txt":()=>e(()=>import(`./K0C00Y06-LCcYJg3b.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y07.txt":()=>e(()=>import(`./K0C00Y07-CBCwEddS.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y08.txt":()=>e(()=>import(`./K0C00Y08-DJ-AIFar.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C00Y09.txt":()=>e(()=>import(`./K0C00Y09-BONwhzct.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C01Y00.txt":()=>e(()=>import(`./K0C01Y00-B1jT9sHB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C01Y10.txt":()=>e(()=>import(`./K0C01Y10-BHWYmCCb.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C0XY01.txt":()=>e(()=>import(`./K0C0XY01-BjFqkZ-t.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/K0C30Y03.txt":()=>e(()=>import(`./K0C30Y03-CPn8YEMn.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0A01L00.txt":()=>e(()=>import(`./L0A01L00-BVXar_DK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B00Y00.txt":()=>e(()=>import(`./L0B00Y00-s5SlUBfb.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B00Y01.txt":()=>e(()=>import(`./L0B00Y01-NAilfXon.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B00Y02.txt":()=>e(()=>import(`./L0B00Y02-B8Oszjbq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B00Y03.txt":()=>e(()=>import(`./L0B00Y03-DNQjU7R2.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B10Y01.txt":()=>e(()=>import(`./L0B10Y01-CHrdsQEt.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B10Y03.txt":()=>e(()=>import(`./L0B10Y03-Dm_D0zzG.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B20Y02.txt":()=>e(()=>import(`./L0B20Y02-CpnM1Y2w.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B30Y03.txt":()=>e(()=>import(`./L0B30Y03-DZOoE5cO.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B30Y09.txt":()=>e(()=>import(`./L0B30Y09-DRDa3R3E.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B40Y04.txt":()=>e(()=>import(`./L0B40Y04-DAuXyKD_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B50Y11.txt":()=>e(()=>import(`./L0B50Y11-3FAHvx7a.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/L0B60Y10.txt":()=>e(()=>import(`./L0B60Y10-DAnKN9bk.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y00.txt":()=>e(()=>import(`./M0B00Y00-HMSvIlm-.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y06.txt":()=>e(()=>import(`./M0B00Y06-CEkUolpK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y07.txt":()=>e(()=>import(`./M0B00Y07-BOchdv9C.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y15.txt":()=>e(()=>import(`./M0B00Y15-DPFhUCmx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y16.txt":()=>e(()=>import(`./M0B00Y16-lvv8CTlF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B00Y17.txt":()=>e(()=>import(`./M0B00Y17-NzX1g0Lm.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B11Y18.txt":()=>e(()=>import(`./M0B11Y18-Dh6omvAu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B1XY01.txt":()=>e(()=>import(`./M0B1XY01-CZoSlEyZ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B20Y02.txt":()=>e(()=>import(`./M0B20Y02-DergZe1U.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B21Y19.txt":()=>e(()=>import(`./M0B21Y19-B9BnaWN7.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B30Y03.txt":()=>e(()=>import(`./M0B30Y03-DWj1Tbxc.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B30Y04.txt":()=>e(()=>import(`./M0B30Y04-bEnkjSlh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B30Y08.txt":()=>e(()=>import(`./M0B30Y08-PkJoqgKf.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B40Y05.txt":()=>e(()=>import(`./M0B40Y05-wxmKmAvH.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B50Y09.txt":()=>e(()=>import(`./M0B50Y09-Bi6Jqh6k.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0B60Y10.txt":()=>e(()=>import(`./M0B60Y10-BKU2dst8.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0C00Y11.txt":()=>e(()=>import(`./M0C00Y11-nOxacFfT.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0C00Y12.txt":()=>e(()=>import(`./M0C00Y12-DnlaiDxx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0C00Y13.txt":()=>e(()=>import(`./M0C00Y13-BMMTeFll.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/M0C00Y14.txt":()=>e(()=>import(`./M0C00Y14-WbEcPbIi.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y04.txt":()=>e(()=>import(`./N0B00Y04-CeMhSzXA.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y06.txt":()=>e(()=>import(`./N0B00Y06-CqVmK-h3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y08.txt":()=>e(()=>import(`./N0B00Y08-DBpROoOx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y09.txt":()=>e(()=>import(`./N0B00Y09-B3dMR8ok.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y16.txt":()=>e(()=>import(`./N0B00Y16-Bj5qNLHt.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B00Y17.txt":()=>e(()=>import(`./N0B00Y17-BMWWk6rV.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B10Y01.txt":()=>e(()=>import(`./N0B10Y01-C1Go9q84.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B10Y03.txt":()=>e(()=>import(`./N0B10Y03-CJgCHHOa.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B11Y18.txt":()=>e(()=>import(`./N0B11Y18-BQJggGwz.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B20Y02.txt":()=>e(()=>import(`./N0B20Y02-BnjzEgEA.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B20Y05.txt":()=>e(()=>import(`./N0B20Y05-CwPEzlcs.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B21Y14.txt":()=>e(()=>import(`./N0B21Y14-bCqCfIue.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B30Y15.txt":()=>e(()=>import(`./N0B30Y15-Bntl8240.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0B40Y07.txt":()=>e(()=>import(`./N0B40Y07-CySqq6on.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0C00Y10.txt":()=>e(()=>import(`./N0C00Y10-BIpGSIxt.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0C00Y11.txt":()=>e(()=>import(`./N0C00Y11-DJ2fxx9b.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0C00Y12.txt":()=>e(()=>import(`./N0C00Y12-BCyl5KF3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/N0C00Y13.txt":()=>e(()=>import(`./N0C00Y13-C64yj-9B.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0A0AL00.txt":()=>e(()=>import(`./O0A0AL00-CTgC_jhQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B00Y00.txt":()=>e(()=>import(`./O0B00Y00-C0gilQdy.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B00Y01.txt":()=>e(()=>import(`./O0B00Y01-CTLbXDJs.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B00Y11.txt":()=>e(()=>import(`./O0B00Y11-BHq3qNd3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B00Y12.txt":()=>e(()=>import(`./O0B00Y12-BXdVWAni.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B10Y00.txt":()=>e(()=>import(`./O0B10Y00-DRDK6Uwm.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B10Y03.txt":()=>e(()=>import(`./O0B10Y03-D9oO6fBO.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B10Y05.txt":()=>e(()=>import(`./O0B10Y05-KP36eX4s.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B10Y06.txt":()=>e(()=>import(`./O0B10Y06-DXMzRKi3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B10Y07.txt":()=>e(()=>import(`./O0B10Y07-BHtcRWTx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B20Y02.txt":()=>e(()=>import(`./O0B20Y02-COsOOP2U.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B2XY04.txt":()=>e(()=>import(`./O0B2XY04-CtiHPhjX.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B2XY08.txt":()=>e(()=>import(`./O0B2XY08-BG4DCIeF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B2XY09.txt":()=>e(()=>import(`./O0B2XY09-Dsl6EFrl.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/O0B2XY10.txt":()=>e(()=>import(`./O0B2XY10-4Xjhb-K9.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0A01L00.txt":()=>e(()=>import(`./P0A01L00-Kfrb_zq8.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B00L01.txt":()=>e(()=>import(`./P0B00L01-CccleVxx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B00L03.txt":()=>e(()=>import(`./P0B00L03-IXGKLAsb.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B00L04.txt":()=>e(()=>import(`./P0B00L04-BoQRkrKa.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B00L06.txt":()=>e(()=>import(`./P0B00L06-B32ax3c_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B01L02.txt":()=>e(()=>import(`./P0B01L02-CzkQrUiv.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B10L07.txt":()=>e(()=>import(`./P0B10L07-DGTYdTh1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B10L08.txt":()=>e(()=>import(`./P0B10L08-Djzs94Wd.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B10L10.txt":()=>e(()=>import(`./P0B10L10-Cj2K2BAq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/P0B20L09.txt":()=>e(()=>import(`./P0B20L09-rFN28uAq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y01.txt":()=>e(()=>import(`./Q0C00Y01-kYCI7DUl.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y03.txt":()=>e(()=>import(`./Q0C00Y03-CqoK_tWP.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y04.txt":()=>e(()=>import(`./Q0C00Y04-D5JOoRwf.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y06.txt":()=>e(()=>import(`./Q0C00Y06-CPw3vGTh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y07.txt":()=>e(()=>import(`./Q0C00Y07-62oWROzN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C00Y08.txt":()=>e(()=>import(`./Q0C00Y08-B5iF9pJV.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C0XY02.txt":()=>e(()=>import(`./Q0C0XY02-DSCExtAh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C10Y00.txt":()=>e(()=>import(`./Q0C10Y00-DsD7NDBQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C20Y02.txt":()=>e(()=>import(`./Q0C20Y02-SbFu_t_R.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Q0C4XY04.txt":()=>e(()=>import(`./Q0C4XY04-DnOfMYBb.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y00.txt":()=>e(()=>import(`./R0C10Y00-BxeHdX0W.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y01.txt":()=>e(()=>import(`./R0C10Y01-ziKQLK6h.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y02.txt":()=>e(()=>import(`./R0C10Y02-uoAKIgOy.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y04.txt":()=>e(()=>import(`./R0C10Y04-CysPB7iQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y05.txt":()=>e(()=>import(`./R0C10Y05-DDy-pUWs.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y06.txt":()=>e(()=>import(`./R0C10Y06-BPzAkkQY.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y08.txt":()=>e(()=>import(`./R0C10Y08-DBUe_9oy.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y09.txt":()=>e(()=>import(`./R0C10Y09-MgQisZ_J.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y10.txt":()=>e(()=>import(`./R0C10Y10-Bu8LK1A6.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y11.txt":()=>e(()=>import(`./R0C10Y11-_dSV2JiQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y12.txt":()=>e(()=>import(`./R0C10Y12-sIUYn_vz.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y13.txt":()=>e(()=>import(`./R0C10Y13-CeAEo2jY.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y14.txt":()=>e(()=>import(`./R0C10Y14-Dz590Bi_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y15.txt":()=>e(()=>import(`./R0C10Y15-CIBXlZfV.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y17.txt":()=>e(()=>import(`./R0C10Y17-BRdcbjJ4.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y18.txt":()=>e(()=>import(`./R0C10Y18-DkKXeGMK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y20.txt":()=>e(()=>import(`./R0C10Y20-CWOzPomf.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C10Y21.txt":()=>e(()=>import(`./R0C10Y21-p4aZpA33.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y03.txt":()=>e(()=>import(`./R0C11Y03-DfnmmXNc.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y16.txt":()=>e(()=>import(`./R0C11Y16-CTr73Dya.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y19.txt":()=>e(()=>import(`./R0C11Y19-Beqti9RE.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y26.txt":()=>e(()=>import(`./R0C11Y26-DEsk3qWF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y27.txt":()=>e(()=>import(`./R0C11Y27-BlAsUecp.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C11Y28.txt":()=>e(()=>import(`./R0C11Y28-IJil9Clk.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C20Y07.txt":()=>e(()=>import(`./R0C20Y07-CnSFELfC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C20Y22.txt":()=>e(()=>import(`./R0C20Y22-ByW31RT1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C30Y25.txt":()=>e(()=>import(`./R0C30Y25-CmdLHORq.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C4XY23.txt":()=>e(()=>import(`./R0C4XY23-CIjDs5vN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/R0C60Y24.txt":()=>e(()=>import(`./R0C60Y24-C_dlP5DM.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000001.txt":()=>e(()=>import(`./S0000001-DfPdXTM6.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000002.txt":()=>e(()=>import(`./S0000002-C15rjaau.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000003.txt":()=>e(()=>import(`./S0000003-CF2N0pU8.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000004.txt":()=>e(()=>import(`./S0000004-CIr7td05.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000005.txt":()=>e(()=>import(`./S0000005-BF6Oyucy.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000006.txt":()=>e(()=>import(`./S0000006-BbFRjhpu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000007.txt":()=>e(()=>import(`./S0000007-B5dF4cGX.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000008.txt":()=>e(()=>import(`./S0000008-h255cCiN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000009.txt":()=>e(()=>import(`./S0000009-K-KLS2-U.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000010.txt":()=>e(()=>import(`./S0000010-Bpjfslt1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000011.txt":()=>e(()=>import(`./S0000011-BDypnTRB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000012.txt":()=>e(()=>import(`./S0000012-BIoO6wGi.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000013.txt":()=>e(()=>import(`./S0000013-ThhVGEZi.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000015.txt":()=>e(()=>import(`./S0000015-0Rx-Gob2.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000016.txt":()=>e(()=>import(`./S0000016-DkNvlY06.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000017.txt":()=>e(()=>import(`./S0000017-BUIsYFKF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000018.txt":()=>e(()=>import(`./S0000018-Da7txyRP.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000020.txt":()=>e(()=>import(`./S0000020-ARwMNz1b.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000021.txt":()=>e(()=>import(`./S0000021-DsZ8-Sup.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000022.txt":()=>e(()=>import(`./S0000022-5NO8G-eA.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000100.txt":()=>e(()=>import(`./S0000100-C4PxS_ZF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000101.txt":()=>e(()=>import(`./S0000101-DQgO4eoW.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000102.txt":()=>e(()=>import(`./S0000102-B4uP8D8z.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000103.txt":()=>e(()=>import(`./S0000103-BrUYsE_a.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000104.txt":()=>e(()=>import(`./S0000104-CKdB93us.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000106.txt":()=>e(()=>import(`./S0000106-BYOhP7Wc.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000107.txt":()=>e(()=>import(`./S0000107-D5seXemQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000500.txt":()=>e(()=>import(`./S0000500-qI0fbFxV.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000501.txt":()=>e(()=>import(`./S0000501-DtdEzIXf.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000502.txt":()=>e(()=>import(`./S0000502-CqlprQ7E.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000503.txt":()=>e(()=>import(`./S0000503-tJ6O5We1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000977.txt":()=>e(()=>import(`./S0000977-BBKZP1sK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000988.txt":()=>e(()=>import(`./S0000988-B1ebZDv_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/S0000999.txt":()=>e(()=>import(`./S0000999-DzaXlgZ7.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/T0C00Y00.txt":()=>e(()=>import(`./T0C00Y00-BATzmYU2.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/U0C00Y00.txt":()=>e(()=>import(`./U0C00Y00-BJI4U02O.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/V0C00Y00.txt":()=>e(()=>import(`./V0C00Y00-COeCu6Jk.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/W0C00Y00.txt":()=>e(()=>import(`./W0C00Y00-_Lo2rDWW.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/X0C00Y00.txt":()=>e(()=>import(`./X0C00Y00-DotAvpwh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Y0C00Y00.txt":()=>e(()=>import(`./Y0C00Y00-CbEm25M3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/Z0C00Y00.txt":()=>e(()=>import(`./Z0C00Y00-rE1iv-dd.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/_BRISIEN.txt":()=>e(()=>import(`./_BRISIEN-CTlbYUrN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/_TUTOR__.txt":()=>e(()=>import(`./_TUTOR__-CQOmbIsw.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO01.txt":()=>e(()=>import(`./__DEMO01-Oau3ROvz.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO02.txt":()=>e(()=>import(`./__DEMO02-B_T4E2AN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO03.txt":()=>e(()=>import(`./__DEMO03-DCDVDnia.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO04.txt":()=>e(()=>import(`./__DEMO04-BA7GVmW9.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO05.txt":()=>e(()=>import(`./__DEMO05-D-VCU3u9.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO06.txt":()=>e(()=>import(`./__DEMO06-Cc7oLS9F.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO07.txt":()=>e(()=>import(`./__DEMO07-upALE0Rh.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO08.txt":()=>e(()=>import(`./__DEMO08-BxHXQdqx.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO09.txt":()=>e(()=>import(`./__DEMO09-DdZi0ySE.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO10.txt":()=>e(()=>import(`./__DEMO10-VM9qLkLB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO11.txt":()=>e(()=>import(`./__DEMO11-D5O9atOC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO12.txt":()=>e(()=>import(`./__DEMO12-nK3Bn0Z-.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO13.txt":()=>e(()=>import(`./__DEMO13-CBbK7dIc.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO14.txt":()=>e(()=>import(`./__DEMO14-qcf7z0gB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO15.txt":()=>e(()=>import(`./__DEMO15-WL44IscY.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO16.txt":()=>e(()=>import(`./__DEMO16-CUalTWwI.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO17.txt":()=>e(()=>import(`./__DEMO17-BgpAoqAS.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO18.txt":()=>e(()=>import(`./__DEMO18-D2CRUCIe.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO19.txt":()=>e(()=>import(`./__DEMO19-CqLTG7Pu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO20.txt":()=>e(()=>import(`./__DEMO20-BSlkopb3.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/dfu-quests/Quests/__DEMO21.txt":()=>e(()=>import(`./__DEMO21-S0ILFz10.js`).then(e=>e.default),[],import.meta.url)}),g={...Object.assign({"../../../vendor/roleplay-realism/Quests/QuestList-RoleplayRealism.txt":()=>e(()=>import(`./QuestList-RoleplayRealism-z59BgTzN.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/roleplay-realism/Quests/RRMSTARM0.txt":()=>e(()=>import(`./RRMSTARM0-CkcMKL7s.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/roleplay-realism/Quests/RRMSTARM1.txt":()=>e(()=>import(`./RRMSTARM1-B9AbkYhj.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/roleplay-realism/Quests/RRMSTARM2.txt":()=>e(()=>import(`./RRMSTARM2-BGHX8c7c.js`).then(e=>e.default),[],import.meta.url)}),...Object.assign({"../../../vendor/warm-ashes-ships/Quests/QuestList-WA_Ships.txt":()=>e(()=>import(`./QuestList-WA_Ships-43cPgiLv.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/warm-ashes-ships/Quests/WAQ_SHIP_ATTACK_PIRATE.txt":()=>e(()=>import(`./WAQ_SHIP_ATTACK_PIRATE-D46n0iW8.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/warm-ashes-ships/Quests/WAQ_SHIP_BASE.txt":()=>e(()=>import(`./WAQ_SHIP_BASE-D2LoDM9H.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/warm-ashes-ships/Quests/WAQ_SHIP_RAID.txt":()=>e(()=>import(`./WAQ_SHIP_RAID-D6NOBq90.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/warm-ashes-ships/Quests/WAQ_SHIP_SMALLRAID.txt":()=>e(()=>import(`./WAQ_SHIP_SMALLRAID-Dv2m6Bqi.js`).then(e=>e.default),[],import.meta.url)}),...Object.assign({"../../../vendor/foraging/Quests/ChopWoodQuest.txt":()=>e(()=>import(`./ChopWoodQuest-CYZBksJk.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/FetchWood01.txt":()=>e(()=>import(`./FetchWood01-BiV-VqfJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/FetchWood02.txt":()=>e(()=>import(`./FetchWood02-CyJrsYkJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/FetchWood03.txt":()=>e(()=>import(`./FetchWood03-BpLWh1bj.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/FetchWood04.txt":()=>e(()=>import(`./FetchWood04-CzZ2wCtQ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/FishingQuest.txt":()=>e(()=>import(`./FishingQuest-BEsdeyG_.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/ForageAridPlantsQuest.txt":()=>e(()=>import(`./ForageAridPlantsQuest-QVs_3Z9R.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/ForageFoodQuest.txt":()=>e(()=>import(`./ForageFoodQuest-BZNkZbKR.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/ForageSummerPlantsQuest.txt":()=>e(()=>import(`./ForageSummerPlantsQuest-Br3lhIER.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/ForageWinterPlantsQuest.txt":()=>e(()=>import(`./ForageWinterPlantsQuest-BJ4fGlxB.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingCNQuest.txt":()=>e(()=>import(`./GraveRobbingCNQuest-BVoA9c4i.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingCNQuestWeak.txt":()=>e(()=>import(`./GraveRobbingCNQuestWeak-rOmBLHhC.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingCNQuestWeaker.txt":()=>e(()=>import(`./GraveRobbingCNQuestWeaker-BTUdpc2Q.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingCNQuestWeakest.txt":()=>e(()=>import(`./GraveRobbingCNQuestWeakest-B4apf9PK.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingQuest.txt":()=>e(()=>import(`./GraveRobbingQuest-EDozKaJJ.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingQuestWeak.txt":()=>e(()=>import(`./GraveRobbingQuestWeak-DmD243BT.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingQuestWeaker.txt":()=>e(()=>import(`./GraveRobbingQuestWeaker-CWIz7Dud.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/GraveRobbingQuestWeakest.txt":()=>e(()=>import(`./GraveRobbingQuestWeakest-DHpF5Rdu.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/MiningQuest.txt":()=>e(()=>import(`./MiningQuest-ByiUYT0t.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/MiningQuestWeak.txt":()=>e(()=>import(`./MiningQuestWeak-7kPVZWM1.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/MiningQuestWeaker.txt":()=>e(()=>import(`./MiningQuestWeaker-CfjRxCFi.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/MiningQuestWeakest.txt":()=>e(()=>import(`./MiningQuestWeakest-KYZ4qqYF.js`).then(e=>e.default),[],import.meta.url),"../../../vendor/foraging/Quests/QuestList-ForagingQuests.txt":()=>e(()=>import(`./QuestList-ForagingQuests-CnSnV3ov.js`).then(e=>e.default),[],import.meta.url)}),...Object.assign({"../../systems/questlines/quests/QLBD01.txt":()=>e(()=>import(`./QLBD01-SpFlhl0I.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLBD02.txt":()=>e(()=>import(`./QLBD02-5mTNL5Oi.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLBD03.txt":()=>e(()=>import(`./QLBD03-BjM-Dvmn.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLBD04.txt":()=>e(()=>import(`./QLBD04-DfNGQJ_4.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLBD05.txt":()=>e(()=>import(`./QLBD05-lL4lguBZ.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLCH01.txt":()=>e(()=>import(`./QLCH01-DPWniBpR.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLCH02.txt":()=>e(()=>import(`./QLCH02-Ct9N8p7K.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLCH03.txt":()=>e(()=>import(`./QLCH03-Dxs1ftru.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLHR01.txt":()=>e(()=>import(`./QLHR01-dEbaKC_b.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLHR02.txt":()=>e(()=>import(`./QLHR02-Bv8buzpM.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIA01.txt":()=>e(()=>import(`./QLIA01-IinTvj_u.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIA02.txt":()=>e(()=>import(`./QLIA02-DosN3A0S.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIF01.txt":()=>e(()=>import(`./QLIF01-xsUeOKX4.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIF02.txt":()=>e(()=>import(`./QLIF02-DdHy2pBA.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIG01.txt":()=>e(()=>import(`./QLIG01-BBd0xMOj.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIG02.txt":()=>e(()=>import(`./QLIG02-98gdxJRE.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIP01.txt":()=>e(()=>import(`./QLIP01-C3BZnbjO.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIP02.txt":()=>e(()=>import(`./QLIP02-BtOiVGWh.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIP03.txt":()=>e(()=>import(`./QLIP03-BjTZjmka.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIR01.txt":()=>e(()=>import(`./QLIR01-CP0AvzFu.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIR02.txt":()=>e(()=>import(`./QLIR02-D6PidbjV.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIS01.txt":()=>e(()=>import(`./QLIS01-V3TGr-oI.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIS02.txt":()=>e(()=>import(`./QLIS02-DI8lLdOM.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIS03.txt":()=>e(()=>import(`./QLIS03-BH7fIsS8.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIT01.txt":()=>e(()=>import(`./QLIT01-B_pTkM4p.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIT02.txt":()=>e(()=>import(`./QLIT02-DI7Uqarc.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIW01.txt":()=>e(()=>import(`./QLIW01-P8cZgvV0.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLIW02.txt":()=>e(()=>import(`./QLIW02-DYRTvuCS.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLOC01.txt":()=>e(()=>import(`./QLOC01-gtS0Cji8.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLOC02.txt":()=>e(()=>import(`./QLOC02-DTWrZ9Ld.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLOC03.txt":()=>e(()=>import(`./QLOC03-hQkwDkMJ.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLSK01.txt":()=>e(()=>import(`./QLSK01-qJkuEwk1.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLSK02.txt":()=>e(()=>import(`./QLSK02-BhOlZXGg.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLSK03.txt":()=>e(()=>import(`./QLSK03-BJsWIx8h.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLSK04.txt":()=>e(()=>import(`./QLSK04-BjkpWalT.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLTF01.txt":()=>e(()=>import(`./QLTF01-Be3dFhCC.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLTF02.txt":()=>e(()=>import(`./QLTF02-BZCNfRP1.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLTF03.txt":()=>e(()=>import(`./QLTF03-BVqgNFNm.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLTF04.txt":()=>e(()=>import(`./QLTF04-CIx21aar.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLWR01.txt":()=>e(()=>import(`./QLWR01-B6gkPQn7.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLWR02.txt":()=>e(()=>import(`./QLWR02-Dy7RMUaf.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLWR03.txt":()=>e(()=>import(`./QLWR03-u5iAI17Z.js`).then(e=>e.default),[],import.meta.url),"../../systems/questlines/quests/QLWR04.txt":()=>e(()=>import(`./QLWR04-DnRgh_Oc.js`).then(e=>e.default),[],import.meta.url)}),...Object.assign({"../../systems/starts/quests/_STARTBM.txt":()=>e(()=>import(`./_STARTBM-CzPJDzJf.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTEL.txt":()=>e(()=>import(`./_STARTEL-amwOibqA.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTHD.txt":()=>e(()=>import(`./_STARTHD-C21rmwrt.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTIB.txt":()=>e(()=>import(`./_STARTIB-DcMvYBF5.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTIC.txt":()=>e(()=>import(`./_STARTIC-BVKRS7c_.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTMW.txt":()=>e(()=>import(`./_STARTMW-BY7C-pRx.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTSK.txt":()=>e(()=>import(`./_STARTSK-BC2oz-gM.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTSU.txt":()=>e(()=>import(`./_STARTSU-Dbavj26k.js`).then(e=>e.default),[],import.meta.url),"../../systems/starts/quests/_STARTVW.txt":()=>e(()=>import(`./_STARTVW-CPfMVg9a.js`).then(e=>e.default),[],import.meta.url)}),...Object.assign({"../../systems/apotheosis/quests/_APOTHEO.txt":()=>e(()=>import(`./_APOTHEO-Cv44V90W.js`).then(e=>e.default),[],import.meta.url)})},_=e=>e.replace(/^﻿/,``),v=e=>e.split(`/`).pop().replace(/\.txt$/,``),y=null,b=new Set;function x(e,t){try{return i(e,t).split(/\r?\n/)}catch(t){return b.has(e)||(b.add(e),console.warn(`[questData] ${t.message} - loaded as shipped`)),null}}async function S(){return y||(y=(async()=>{let e=new Map,i=new Map,a=new Map,[o,s,c]=await Promise.all([Promise.all(Object.entries(m).map(async([e,t])=>[v(e),_(await t())])),Promise.all(Object.entries(h).map(async([e,t])=>[v(e),_(await t())])),Promise.all(Object.entries(g).map(async([e,t])=>[e,v(e),_(await t())]))]);for(let[t,n]of o)e.set(t,n);for(let[e,t]of s)r[e]&&a.set(e,t),i.set(e,t.split(/\r?\n/));for(let[t,r,o]of c){let s=o;if(t.includes(`/vendor/foraging/`))try{s=n(r,o)}catch(e){console.warn(`[questData] ${e.message} - loaded as shipped`)}r.startsWith(`QuestList-`)?e.set(r,s):(i.set(r,s.split(/\r?\n/)),a.delete(r))}return t(Object.fromEntries(e)),{readListTable:t=>e.get(`QuestList-${t}`)??null,getQuestSourceLines:(e,t)=>p(e,(a.has(e)?x(e,a.get(e)):null)??i.get(e)??null,t),questCount:i.size}})(),y)}export{S as t};