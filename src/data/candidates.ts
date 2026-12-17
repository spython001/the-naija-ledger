// Core entities: parties, candidates & helpers shared across the app.

export type PartyCode = "APC" | "PDP" | "LP" | "NNPP" | "ADC";
export type CandidateId = "tinubu" | "atiku" | "obi" | "kwankwaso";
export type Year = 2023 | 2027;
export type Shares = Record<CandidateId, number>;

export interface Party {
  code: PartyCode;
  name: string;
  color: string;
  tint: string;
}

export const PARTIES: Record<PartyCode, Party> = {
  APC: { code: "APC", name: "All Progressives Congress", color: "#1f5fbf", tint: "#e7eefa" },
  PDP: { code: "PDP", name: "Peoples Democratic Party", color: "#cf2e2e", tint: "#fbe9e8" },
  LP: { code: "LP", name: "Labour Party", color: "#17944a", tint: "#e4f4ea" },
  NNPP: { code: "NNPP", name: "New Nigeria Peoples Party", color: "#de8600", tint: "#fdf1dc" },
  ADC: { code: "ADC", name: "African Democratic Congress", color: "#7a3fb8", tint: "#f1e9f9" },
};

export interface Candidate {
  id: CandidateId;
  name: string;
  short: string;
  /** Party vehicle per cycle. 2027 lineups are PLACEHOLDERS pending primaries. */
  party: Record<Year, PartyCode>;
}

export const CANDIDATES: Record<CandidateId, Candidate> = {
  tinubu: { id: "tinubu", name: "Bola Ahmed Tinubu", short: "Tinubu", party: { 2023: "APC", 2027: "APC" } },
  atiku: { id: "atiku", name: "Atiku Abubakar", short: "Atiku", party: { 2023: "PDP", 2027: "ADC" } },
  obi: { id: "obi", name: "Peter Obi", short: "Obi", party: { 2023: "LP", 2027: "LP" } },
  kwankwaso: { id: "kwankwaso", name: "Rabiu Musa Kwankwaso", short: "Kwankwaso", party: { 2023: "NNPP", 2027: "NNPP" } },
};

export const CANDIDATE_IDS: CandidateId[] = ["tinubu", "atiku", "obi", "kwankwaso"];

export const partyOf = (id: CandidateId, year: Year): Party => PARTIES[CANDIDATES[id].party[year]];
export const colorOf = (id: CandidateId, year: Year): string => partyOf(id, year).color;

export const emptyShares = (): Shares => ({ tinubu: 0, atiku: 0, obi: 0, kwankwaso: 0 });
