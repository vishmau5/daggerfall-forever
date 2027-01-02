// THE REALM SIMULATION'S SHAPES (Daggerfall Ultimate). Read by `// @ts-check` files through JSDoc; nothing of this is built.
export type CharId = string; // 'c12', or 'P:<who>' for a player
export type TitleId = string; // 'k.17' a kingdom, 'd.17' a region, 'c.207,213' a city or town
export type HouseId = string; // 'h1', 'h17', etc.
export type Day = number; // floor(skyMinutes / 1440)
export type Tier = 'kingdom' | 'duchy' | 'county';
export type Law = 'partition' | 'eldest' | 'primogeniture' | 'vote';
export type SchemeKind = 'sway' | 'hook' | 'claim' | 'murder';
export type CouncilRole = 'chancellor' | 'marshal' | 'steward' | 'spymaster' | 'courtMage';
export type SecretKind = 'murder_plot' | 'daedric_pact' | 'illegitimate_heir';
export type EstateKind = 'mages' | 'fighters' | 'thieves' | 'temples';
export type PoliticalMapMode = 'off' | 'realm' | 'opinion' | 'dread' | 'faction';
export type WarOutcome = 'enforced' | 'white_peace' | 'surrender';
export type NumidiumPhase = 'dormant' | 'awakening' | 'totem_hunt' | 'mantella_race' | 'activated' | 'resolved';

export interface House {
  id: HouseId;
  name: string;
  founder: CharId | null;
  region: number;
  prestige: number;
  founded: Day;
}

export interface Character {
  id: CharId;
  seed: number; // name, looks and nature; the seed the towns' records know a lord by
  name?: string; // a name of their own, where the seed's is not it
  sex: 'm' | 'f';
  born: Day;
  died?: { day: Day; cause: string; by?: CharId };
  traits: number[]; // courtLaw.js TRAITS
  skills: { diplomacy: number; martial: number; stewardship: number; intrigue: number; learning: number }; // 0..20
  dread: number; // 0..100
  gold: number;
  father?: CharId;
  mother?: CharId;
  spouse?: CharId;
  region: number;
  house?: number; // the seed of the one whose family name they bear; none: their own
  houseId?: HouseId; // Phase 2: noble House registry id
  stress?: number; // Phase 2: 0..300
  infirm?: boolean; // Phase 2: elder health decline
  kept?: boolean; // of the game's own story: never dies here
}
export interface Claim { by: CharId; kind: 'blood' | 'forged' | 'taken'; since: Day }
export interface Title {
  id: TitleId;
  tier: Tier;
  region: number;
  place: string | null; // the settlement it is ruled from
  holder: CharId | null;
  deJure: TitleId | null; // whose it is by right
  liege: TitleId | null; // whom it serves
  contract: { tax: number; levy: number };
  law: Law;
  claims: Claim[];
}
export interface OpinionMod { why: string; value: number; since: Day; until?: Day; fade?: number }
export interface Hook { on: CharId; by: CharId; strong: boolean; since?: Day; usedOn?: Day }
export interface Scheme { id: number; kind: SchemeKind; by: CharId; on: CharId; title?: TitleId; progress: number; since: Day }
export interface Faction { id: number; against: CharId; title: TitleId; aim: 'free' | 'claim' | 'dues'; members: CharId[]; since: Day; hot?: Day; claimant?: CharId }
export interface Rising { liege: CharId; title: TitleId; lead: CharId; members: CharId[]; aim: 'free' | 'claim'; due: Day; n: number; claimant?: CharId }
export interface War {
  a: TitleId;
  b: TitleId;
  cause: 'dejure' | 'claim' | 'free' | 'coalition';
  since: Day;
  by: CharId;
  score?: number; // -100..100 (positive = attacker advantage)
  exhaustionA?: number; // 0..100
  exhaustionB?: number; // 0..100
  battles?: number;
  sieges?: number;
  ticking?: number;
  alliesA?: CharId[];
  alliesB?: CharId[];
  lastTick?: Day;
}
export type Council = Partial<Record<CouncilRole, CharId>>;
export interface Secret {
  id: number;
  kind: SecretKind;
  owner: CharId;
  knownBy: CharId[];
  exposed?: boolean;
  since: Day;
  related?: CharId;
}
export interface Alliance {
  a: CharId;
  b: CharId;
  via: [CharId, CharId];
  since: Day;
}
export interface EstateState {
  loyalty: number; // 0..100
  influence: number; // 0..100
}
export type RegionEstates = Record<EstateKind, EstateState>;
export interface TradeRoute {
  id: string;
  from: number;
  to: number;
  volume: number; // 0..100
  value: number; // gold/month
  disrupted?: boolean;
}
export interface Embargo {
  by: number;
  target: number;
  since: Day;
  until?: Day;
}
export interface TradeState {
  routes: TradeRoute[];
  embargoes: Embargo[];
}
export interface Coalition {
  id: number;
  target: CharId;
  members: CharId[];
  since: Day;
}
export interface NumidiumState {
  phase: NumidiumPhase;
  startDay?: Day;
  totemHolder: number | null; // region id of major power holding the Totem
  mantellaHolder: number | null; // region id of major power holding the Mantella
  progress: Record<number, number>; // region id -> 0..100 race progress
  winner?: number | null;
  tension: number; // 0..100
}

export interface RealmState {
  v: 1;
  seed: number;
  day: Day;
  day0: Day;
  next: number;
  chars: Record<CharId, Character>;
  titles: Record<TitleId, Title>;
  opinions: Record<string, OpinionMod[]>; // 'a>b', one-way
  hooks: Hook[];
  schemes: Scheme[];
  factions: Faction[];
  wars: War[];
  risings?: Rising[];
  /** 'a-b', regions, lower first: the day until which neither marches on the other. */
  truces?: Record<string, number>;
  // Phase 2
  houses?: Record<HouseId, House>;
  councils?: Record<CharId, Council>;
  secrets?: Secret[];
  alliances?: Alliance[];
  // Phase 3 Grand Strategy
  estates?: Record<number, RegionEstates>;
  trade?: TradeState;
  ae?: Record<CharId, number>;
  coalitions?: Coalition[];
  control?: Record<number, number>;
  numidium?: NumidiumState;
  // Interactive CK3 dilemmas (pauses sim clock while pending)
  pendingDilemmas?: Dilemma[];
  dilemmaCooldown?: Day;
  dilemmaFollowUps?: Array<{ day: Day; region: number; liegeId: CharId; text: string; effects: Record<string, any> }>;
  // Field Armies, Sieges, Prisoners, Victory & Game Rules
  armies?: Army[];
  sieges?: Siege[];
  prisoners?: Prisoner[];
  victory?: CampaignVictory | null;
  rules?: GameRules;
  chronicle?: ChronicleFrame[];
  holdings?: Record<number, HoldingState>;
  innovations?: Partial<Record<CultureId, CultureTechState>>;
  artifacts?: CourtArtifact[];
  artifactSchemes?: ArtifactScheme[];
  // Phase 4 CK3 Deep Systems
  lifestyles?: Record<CharId, { focus: string; xp: Record<string, number>; perks: string[] }>;
  crownAuthority?: Record<CharId, number>;
  tyranny?: Record<CharId, number>;
  maa?: Record<CharId, Array<{ id: number; kind: string; name: string; size: number; maxSize: number }>>;
  knights?: Record<CharId, Array<{ id: string; name: string; prowess: number; kills: number; capturedBy: CharId | null; alive: boolean }>>;
  pendingDuel?: { challengerId: CharId; targetOwnerId: CharId; knightId: string; knightName: string; knightProwess: number; region: number; day: Day };
  activities?: Array<{
    id: number; hostId: CharId; kind: string; name: string; originRegion: number; region: number;
    path: number[]; travelTotal: number; travelDone: number; durationTotal: number; durationDone: number;
    phase: 'travel' | 'active' | 'done'; guests: CharId[]; firedEvents: string[]; startedDay: Day;
  }>;
  dynastyLegacies?: Record<HouseId, { renown: number; tracks: Record<string, number> }>;
  outlaws?: Record<CharId, {
    actorId: CharId; active: boolean; campName: string; region: number; gold: number;
    upgrades: Record<string, number>; bountyByRegion: Record<number, number>; infamyByRegion: Record<number, number>;
    disguiseUntil: Record<number, number>; bribedUntil: Record<number, number>;
    completedContracts: number; raidsCount: number; foundedDay: Day; reason: string;
    foundedBanditRealmRegion?: number;
  }>;
  by?: { holds: Map<CharId, Title[]>; under: Map<TitleId, Title[]> }; // made again each day, never kept
}
export type CultureId = 'breton' | 'redguard' | 'orcish' | 'imperial';
export type HoldingType = 'castle' | 'city' | 'temple';
export interface HoldingState {
  region: number;
  type: HoldingType;
  development: number;
  slots: Record<string, number>;
  building: { id: string; targetLevel: number; startedDay: Day; finishDay: Day; ownerId: CharId } | null;
}
export interface CultureTechState {
  era: number;
  unlocked: string[];
  progress: Record<string, number>;
}
export interface CourtArtifact {
  id: string;
  name: string;
  slot: string;
  ownerId: CharId;
  equipped: boolean;
  obtainedDay: Day;
  source: string;
}
export interface ArtifactScheme {
  id: number;
  thiefId: CharId;
  targetId: CharId;
  artifactId: string;
  progress: number;
  since: Day;
}
export interface ChronicleFrame {
  year: number;
  day: Day;
  rulers: Record<number, { holder: string; house: string | null; seed: number }>;
  wars: [number, number][];
  numidiumPhase: string;
  headline: string;
}
export interface Army {
  id: number;
  owner: CharId;
  kind: 'levy' | 'mercenary';
  companyId?: string;
  name: string;
  region: number;
  men: number;
  maxMen: number;
  morale: number;
  supply: number;
  upkeep: number;
  martialBonus: number;
  path: number[];
  marchProgress: number;
}
export interface Siege {
  id: number;
  armyId: number;
  attacker: CharId;
  defender: CharId;
  region: number;
  progress: number;
  since: Day;
  garrison: number;
}
export interface Prisoner {
  charId: CharId;
  captorId: CharId;
  since: Day;
  region: number;
  ransom: number;
  name?: string;
  isKnight?: boolean;
}
export type VictoryKind = 'hegemony' | 'diplomatic' | 'economic' | 'numidium';
export interface CampaignVictory {
  kind: VictoryKind;
  winnerId: CharId;
  region: number;
  day: Day;
  yearsElapsed: number;
  title: string;
  chronicle: { heading: string; body: string }[];
}
export interface GameRules {
  aiAggression?: number;
  crisisSpeed?: number;
  mortalityRate?: number;
  ironman?: boolean;
  bookmark?: '3E405' | '3E417';
  startFaction?: string;
}
export type DilemmaKind = 'council_demand' | 'spymaster_secret' | 'guild_ultimatum';
export interface Dilemma {
  id: number;
  kind: DilemmaKind;
  day: Day;
  region: number;
  actorId?: CharId;
  liegeId?: CharId;
  role?: CouncilRole;
  secretId?: number;
  secretKind?: SecretKind;
  estate?: EstateKind;
  options: string[];
}
/** What the game tells the simulation of a day. Plain data, so it can cross to a worker. */
export interface Snapshot {
  day: Day;
  holders: Record<TitleId, { p?: number; player?: string; name?: string }>; // only where the towns' own records say
  men: Record<TitleId, number>;
  beside: Record<number, number[]>;
  bound: string[]; // 'a-b' regions that are sworn or wed
  busy: number[]; // regions at war
  near: number[]; // regions whose wars the game plays itself
  served: Record<TitleId, string>; // a town that serves a player
  named: Record<number, string>; // a region's ruler by the game's own files
  player?: { id: CharId; traits: number[]; dread: number };
  /** True when the live game host can present interactive dilemma modals to the player. */
  interactiveDilemmas?: boolean;
}
export type Command =
  | { t: 'opinion'; on: CharId | number; of: string; why: string; value: number; days?: number }
  | { t: 'region'; region: number; of: string; why: string; value: number; lords?: boolean; days?: number }
  | { t: 'hook'; on: CharId | number; by: string; strong?: boolean }
  | { t: 'died'; seed: number; cause: string; by?: string }
  /** The game's own courts have begun a war between two regions. */
  | { t: 'warBegan'; a: number; b: number; cause: string }
  | { t: 'warOver'; a: number; b: number; won: 'a' | 'b' | null }
  // Phase 2 commands
  | { t: 'appoint'; liege: CharId | number; role: CouncilRole; who: CharId | number | null }
  | { t: 'blackmail'; by: CharId | number; secretId: number }
  | { t: 'expose'; by: CharId | number; secretId: number }
  // Phase 3 commands
  | { t: 'estate'; region: number; estate: EstateKind; loyalty?: number; influence?: number }
  | { t: 'embargo'; by: number; target: number; days?: number; lift?: boolean }
  | { t: 'control'; region: number; delta: number }
  | { t: 'numidium'; action: 'start' | 'advance' | 'claimTotem' | 'claimMantella'; region?: number; amount?: number }
  | { t: 'triggerDilemma'; kind: DilemmaKind; region: number; playerId?: string }
  | { t: 'resolveDilemma'; id: number; choice: string; playerId?: string }
  | { t: 'raiseLevy'; owner: CharId | number; region: number; men?: number }
  | { t: 'hireMercs'; owner: CharId | number; region: number; company?: string }
  | { t: 'marchArmy'; armyId: number; targetRegion: number; beside?: Record<number, number[]> }
  | { t: 'disbandArmy'; armyId: number }
  | { t: 'ransomPrisoner'; prisonerId: CharId }
  | { t: 'skirmishResult'; region: number; victory: boolean; kills?: number; side?: 'attacker' | 'defender'; playerId?: string }
  | { t: 'build'; owner: CharId | number; region: number; buildingId: string }
  | { t: 'stealArtifact'; thief: CharId | number; target: CharId | number; artifactId: string };
export type Event = { t: string; day: Day; region?: number; [k: string]: unknown };
