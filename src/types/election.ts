import type { Zone } from "@/data/zones";

/** 2023 candidate/party keys */
export type PartyKey2023 = "APC" | "PDP" | "LP" | "NNPP" | "OTHERS";

export const PARTY_KEYS_2023: PartyKey2023[] = ["APC", "PDP", "LP", "NNPP", "OTHERS"];
export const MAJOR_PARTY_KEYS_2023: Exclude<PartyKey2023, "OTHERS">[] = ["APC", "PDP", "LP", "NNPP"];

export interface Candidate2023Meta {
  key: PartyKey2023;
  candidateName: string;
  runningMate?: string;
  shortName: string;
  partyCode: string;
  partyName: string;
  color: string;
  tint: string;
}

export interface PartyVoteShare {
  votes: number;
  percentage: number; // % of valid votes (or votes cast at state level)
}

export interface JurisdictionResult2023 {
  totalRegisteredVoters: number;
  totalVotesCast: number;
  validVotes: number;
  rejectedVotes: number;
  /** Auto-calculated (totalRegisteredVoters - totalVotesCast) */
  uncastMargin?: number;
  /** Auto-calculated ((totalVotesCast / totalRegisteredVoters) * 100) */
  turnoutPercentage?: number;
  results: Record<PartyKey2023, PartyVoteShare>;
}

export interface ZoneResult2023Record extends JurisdictionResult2023 {
  zone: Zone;
}

export interface StateResult2023Record extends JurisdictionResult2023 {
  state: string;
  zone: Zone;
}

export interface Election2023Actuals {
  electionYear: 2023;
  electionDate: string;
  source: string;
  candidates: Record<PartyKey2023, Candidate2023Meta>;
  national: JurisdictionResult2023;
  zones: Record<Zone, ZoneResult2023Record>;
  states: StateResult2023Record[];
}

export type OrganizationType =
  | "Media / Tech"
  | "Independent Pollster"
  | "Research & Advisory"
  | "Civic / Foundation"
  | "Academic / Data Lab";

export interface Poll2023Record {
  id: string;
  pollsterName: string;
  organizationType: OrganizationType;
  publishDate: string; // YYYY-MM-DD
  fieldDates: string;
  sampleSize: number;
  methodology: string;
  marginOfError: number; // ± percentage points
  sourceUrl: string;
  undecidedPercentage: number;
  note: string;
  /** Published topline predictions (%) by 2023 party key */
  nationalPredictions: Record<PartyKey2023, number>;
  /** Optional zone or state predictions (%). Null when pollster published national figures only. */
  regionalOrStatePredictions?: Partial<Record<string, Record<PartyKey2023, number>>> | null;
}

/** 2027 Election Data Schema (future-proof & ticket-configurable) */
export interface VoterStats2027 {
  totalRegisteredVoters: number | null;
  totalVotesCast: number | null;
  uncastMargin: number | null;
  validVotes?: number | null;
  lastUpdated: string | null;
  source: string;
}

export interface Ticket2027 {
  /** Unique stable identifier, e.g. "APC", "NDC", "ADC", "PDP", "OTHERS" */
  id: string;
  partyCode: string;
  partyName: string;
  presidentialCandidate: string;
  runningMate?: string;
  shortLabel: string;
  color: string;
  tint: string;
  /**
   * Maps this 2027 ticket back to one or more 2023 party keys so the UI can
   * automatically compute baseline comparisons (e.g., NDC -> ["LP", "NNPP"]).
   */
  baseline2023CombinedKeys?: PartyKey2023[];
}

export type Poll2027Status = "Verified" | "Newly Dropped" | "Methodology Pending";

export interface Poll2027Record {
  id: string;
  pollsterName: string;
  organizationType?: OrganizationType;
  publishDate: string; // YYYY-MM-DD
  dateAdded: string; // YYYY-MM-DD
  fieldDates: string;
  sampleSize: number;
  methodology: string;
  marginOfError?: number;
  sourceUrl: string;
  status: Poll2027Status;
  undecidedPercentage: number;
  headline: string;
  /** Keyed by Ticket2027.id */
  predictions: Record<string, number>;
}

export interface Election2027Data {
  electionYear: 2027;
  electionDate: string;
  voterStats: VoterStats2027;
  tickets: Ticket2027[];
  polls: Poll2027Record[];
}

export type PendingDiscoverySource = "RSS" | "Tavily" | "NewsAPI";

export interface PendingUpdateItem {
  id: string;
  kind: "poll" | "inec_update";
  title: string;
  pollsterOrSource: string;
  publishDate: string; // YYYY-MM-DD
  dateAdded: string; // YYYY-MM-DD
  sourceUrl: string;
  summary: string;
  status: "Needs Review";
  discoveredVia: PendingDiscoverySource;
  suggestedSampleSize?: number | null;
  suggestedMethodology?: string;
}

export interface Pending2027Store {
  lastCheckedAt: string | null;
  items: PendingUpdateItem[];
  dismissedUrls: string[];
}
