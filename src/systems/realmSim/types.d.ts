// THE REALM SIMULATION'S SHAPES (Daggerfall Ultimate). Read by `// @ts-check` files through JSDoc; nothing of this is built.
export type CharId = string; // 'c12', or 'P:<who>' for a player
export type TitleId = string; // 'k.17' a kingdom, 'd.17' a region, 'c.207,213' a city or town
export type Day = number; // floor(skyMinutes / 1440)
export type Tier = 'kingdom' | 'duchy' | 'county';
export type Law = 'partition' | 'eldest' | 'vote';
export type SchemeKind = 'sway' | 'hook' | 'claim' | 'murder';

export interface Character {
  id: CharId;
  seed: number; // name, looks and nature; the seed the towns' records know a lord by
  name?: string; // a name of their own, where the seed's is not it
  sex: 'm' | 'f';
  born: Day;
  died?: { day: Day; cause: string; by?: CharId };
  traits: number[]; // courtLaw.js TRAITS
  skills: { diplomacy: number; martial: number; stewardship: number; intrigue: number }; // 0..20
  dread: number; // 0..100
  gold: number;
  father?: CharId;
  mother?: CharId;
  spouse?: CharId;
  region: number;
  house?: number; // the seed of the one whose family name they bear; none: their own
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
export interface Hook { on: CharId; by: CharId; strong: boolean; usedOn?: Day }
export interface Scheme { id: number; kind: SchemeKind; by: CharId; on: CharId; title?: TitleId; progress: number; since: Day }
export interface Faction { id: number; against: CharId; title: TitleId; aim: 'free' | 'claim' | 'dues'; members: CharId[]; since: Day; hot?: Day }
export interface Rising { liege: CharId; title: TitleId; lead: CharId; members: CharId[]; aim: 'free' | 'claim'; due: Day; n: number }
export interface War { a: TitleId; b: TitleId; cause: 'dejure' | 'claim' | 'free'; since: Day; by: CharId }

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
  by?: { holds: Map<CharId, Title[]>; under: Map<TitleId, Title[]> }; // made again each day, never kept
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
}
export type Command =
  | { t: 'opinion'; on: CharId | number; of: string; why: string; value: number; days?: number }
  | { t: 'region'; region: number; of: string; why: string; value: number; lords?: boolean; days?: number }
  | { t: 'hook'; on: CharId | number; by: string; strong?: boolean }
  | { t: 'died'; seed: number; cause: string; by?: string }
  /** The game's own courts have begun a war between two regions. */
  | { t: 'warBegan'; a: number; b: number; cause: string }
  | { t: 'warOver'; a: number; b: number; won: 'a' | 'b' | null };
export type Event = { t: string; day: Day; region?: number; [k: string]: unknown };
