import { CANDIDATE_IDS, emptyShares, type Shares } from "./candidates";
import { ZONES, type Zone } from "./zones";

/**
 * 2023 state-level results — APPROXIMATE PLACEHOLDER figures modelled on INEC
 * state collation sheets (registered voters, votes cast, % share of votes cast).
 * Replace with exact certified figures before publishing.
 */
export interface StateResult2023 {
  state: string;
  zone: Zone;
  registered: number;
  cast: number;
  shares: Shares; // % of votes cast
}

type Row = [string, Zone, number, number, number, number, number, number];
//          state   zone   registered cast   Tinubu Atiku  Obi   Kwankwaso
const ROWS: Row[] = [
  ["Jigawa", "North West", 2_351_298, 905_000, 46, 42, 0.2, 11],
  ["Kaduna", "North West", 4_335_208, 1_340_000, 30, 41, 22, 7],
  ["Kano", "North West", 5_921_370, 1_710_000, 30, 8, 2, 58],
  ["Katsina", "North West", 3_516_719, 1_070_000, 45, 46, 0.6, 6],
  ["Kebbi", "North West", 2_032_041, 560_000, 44, 51, 2, 1],
  ["Sokoto", "North West", 2_172_056, 590_000, 48, 49, 1, 0.3],
  ["Zamfara", "North West", 1_926_870, 520_000, 57, 37, 0.4, 1],
  ["Adamawa", "North East", 2_196_566, 717_000, 25, 58, 15, 1],
  ["Bauchi", "North East", 2_749_268, 840_000, 38, 51, 3, 9],
  ["Borno", "North East", 2_513_281, 460_000, 55, 41, 1, 1],
  ["Gombe", "North East", 1_575_794, 505_000, 29, 63, 5, 2],
  ["Taraba", "North East", 2_022_374, 495_000, 27, 38, 29, 2],
  ["Yobe", "North East", 1_485_146, 375_000, 40, 53, 0.6, 5],
  ["Benue", "North Central", 2_777_727, 770_000, 40, 17, 40, 0.6],
  ["Kogi", "North Central", 1_932_654, 470_000, 51, 31, 12, 1],
  ["Kwara", "North Central", 1_695_927, 470_000, 56, 29, 7, 1],
  ["Nasarawa", "North Central", 1_899_244, 530_000, 32, 27, 36, 2],
  ["Niger", "North Central", 2_698_344, 800_000, 47, 36, 10, 3],
  ["Plateau", "North Central", 2_789_528, 1_010_000, 30, 24, 46, 0.4],
  ["FCT", "North Central", 1_570_307, 478_000, 20, 16, 61, 1],
  ["Ekiti", "South West", 987_647, 315_000, 66, 29, 4, 0.1],
  ["Lagos", "South West", 7_060_195, 1_347_000, 45, 6, 46, 0.7],
  ["Ogun", "South West", 2_688_305, 610_000, 58, 21, 15, 0.4],
  ["Ondo", "South West", 2_053_061, 571_000, 67, 21, 8, 0.1],
  ["Osun", "South West", 1_954_800, 728_000, 48, 49, 3, 0.1],
  ["Oyo", "South West", 3_276_675, 840_000, 55, 22, 12, 0.6],
  ["Abia", "South East", 2_120_808, 370_000, 2, 6, 89, 0.3],
  ["Anambra", "South East", 2_656_437, 615_000, 1, 2, 95, 0.2],
  ["Ebonyi", "South East", 1_597_646, 337_000, 13, 4, 77, 0.5],
  ["Enugu", "South East", 2_112_793, 482_000, 1, 3, 93, 0.3],
  ["Imo", "South East", 2_419_922, 462_000, 14, 6, 78, 0.3],
  ["Akwa Ibom", "South South", 2_357_418, 548_000, 29, 39, 24, 1],
  ["Bayelsa", "South South", 1_056_862, 165_000, 26, 41, 30, 0.3],
  ["Cross River", "South South", 1_766_466, 416_000, 31, 23, 43, 0.3],
  ["Delta", "South South", 3_221_697, 598_000, 15, 27, 57, 1],
  ["Edo", "South South", 2_501_081, 571_000, 25, 16, 58, 0.6],
  ["Rivers", "South South", 3_537_190, 526_000, 44, 17, 34, 0.3],
];

export const STATES_2023: StateResult2023[] = ROWS.map(([state, zone, registered, cast, t, a, o, k]) => ({
  state,
  zone,
  registered,
  cast,
  shares: { tinubu: t, atiku: a, obi: o, kwankwaso: k },
}));

export const stateTurnout = (s: { registered: number; cast: number }) => (s.cast / s.registered) * 100;

export interface Aggregate {
  registered: number;
  cast: number;
  votes: Shares;
  shares: Shares; // % of votes cast
}

export function aggregate(states: StateResult2023[]): Aggregate {
  const votes = emptyShares();
  let registered = 0;
  let cast = 0;
  for (const s of states) {
    registered += s.registered;
    cast += s.cast;
    for (const id of CANDIDATE_IDS) votes[id] += (s.cast * s.shares[id]) / 100;
  }
  const shares = emptyShares();
  for (const id of CANDIDATE_IDS) shares[id] = cast ? (votes[id] / cast) * 100 : 0;
  return { registered, cast, votes, shares };
}

export const ZONE_RESULTS_2023 = Object.fromEntries(
  ZONES.map((z) => [z, aggregate(STATES_2023.filter((s) => s.zone === z))]),
) as Record<Zone, Aggregate>;
