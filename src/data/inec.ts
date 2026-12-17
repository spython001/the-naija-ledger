import type { Shares, Year } from "./candidates";

/**
 * INEC national participation figures.
 * 2027 values are `null` until INEC publishes them — the UI renders a ⏳ TBD badge
 * for any null field, and lights up automatically once a number is filled in.
 */
export interface TurnoutRecord {
  year: Year;
  registered: number | null;
  votesCast: number | null;
  validVotes: number | null;
  status: "certified" | "pending";
  source: string;
}

export const TURNOUT: Record<Year, TurnoutRecord> = {
  2023: {
    year: 2023,
    registered: 93_469_008,
    votesCast: 24_965_218,
    validVotes: 24_025_940,
    status: "certified",
    source: "INEC certified presidential result, 1 Mar 2023",
  },
  2027: {
    year: 2027,
    registered: null, // ← fill in when INEC publishes the final register
    votesCast: null,
    validVotes: null,
    status: "pending",
    source: "Awaiting INEC release",
  },
};

/** INEC certified 2023 presidential votes (top four candidates). */
export const RESULTS_2023_VOTES: Shares = {
  tinubu: 8_794_726,
  atiku: 6_984_520,
  obi: 6_101_533,
  kwankwaso: 1_496_687,
};

export const VALID_VOTES_2023 = 24_025_940;

/** Share of valid votes, % */
export const RESULTS_2023: Shares = {
  tinubu: (RESULTS_2023_VOTES.tinubu / VALID_VOTES_2023) * 100,
  atiku: (RESULTS_2023_VOTES.atiku / VALID_VOTES_2023) * 100,
  obi: (RESULTS_2023_VOTES.obi / VALID_VOTES_2023) * 100,
  kwankwaso: (RESULTS_2023_VOTES.kwankwaso / VALID_VOTES_2023) * 100,
};

/** Tentative — update if INEC revises its timetable. */
export const ELECTION_2027_DATE = "2027-02-20T08:00:00+01:00";

export function turnoutPct(r: TurnoutRecord): number | null {
  return r.registered != null && r.votesCast != null ? (r.votesCast / r.registered) * 100 : null;
}

export function gapOf(r: TurnoutRecord): number | null {
  return r.registered != null && r.votesCast != null ? r.registered - r.votesCast : null;
}
