import { CANDIDATE_IDS, emptyShares, type Shares } from "./candidates";
import { ZONES, type Zone } from "./zones";
import { RESULTS_2023 } from "./inec";
import { ZONE_RESULTS_2023 } from "./states2023";
import { hashNoise, normalize } from "@/lib/stats";

/**
 * 2023 pre-election polls — PLACEHOLDER / ILLUSTRATIVE figures for UI preview.
 * `reported` = topline share as published (excluding undecided/refused).
 * Zone-level estimates are synthesised from each pollster's national bias.
 */
export interface Poll2023 {
  id: string;
  pollster: string;
  publishedDate: string;
  fieldDates: string;
  sampleSize: number;
  method: string;
  reported: Shares;
  undecided: number;
  note: string;
  /** Normalised across the four main candidates (sums to 100). */
  national: Shares;
  zones: Record<Zone, Shares>;
}

type Seed = Omit<Poll2023, "national" | "zones">;

const SEEDS: Seed[] = [
  {
    id: "bloomberg-premise",
    pollster: "Bloomberg / Premise",
    publishedDate: "2023-02-07",
    fieldDates: "Jan 6–21, 2023",
    sampleSize: 3_973,
    method: "Smartphone app",
    reported: { tinubu: 16, atiku: 10, obi: 62, kwankwaso: 3 },
    undecided: 9,
    note: "Smartphone-only sample skewed young and urban.",
  },
  {
    id: "noi-anap",
    pollster: "NOI Polls / Anap",
    publishedDate: "2023-02-15",
    fieldDates: "Feb 1–10, 2023",
    sampleSize: 2_000,
    method: "Phone (CATI)",
    reported: { tinubu: 13, atiku: 10, obi: 21, kwankwaso: 3 },
    undecided: 53,
    note: "Majority of respondents undecided or declined.",
  },
  {
    id: "stears",
    pollster: "Stears",
    publishedDate: "2023-02-13",
    fieldDates: "Jan 2023",
    sampleSize: 6_000,
    method: "Phone (CATI)",
    reported: { tinubu: 20, atiku: 16, obi: 27, kwankwaso: 6 },
    undecided: 31,
    note: "Published turnout scenarios; Obi led in high-turnout model.",
  },
  {
    id: "sbm",
    pollster: "SBM Intelligence",
    publishedDate: "2023-02-10",
    fieldDates: "Jan 2023",
    sampleSize: 11_534,
    method: "Mixed mode",
    reported: { tinubu: 26, atiku: 25, obi: 34, kwankwaso: 8 },
    undecided: 7,
    note: "Large sample; projected a close three-way race.",
  },
  {
    id: "nextier",
    pollster: "Nextier",
    publishedDate: "2023-02-20",
    fieldDates: "Feb 2023",
    sampleSize: 4_200,
    method: "Face-to-face",
    reported: { tinubu: 27, atiku: 26, obi: 37, kwankwaso: 9 },
    undecided: 1,
    note: "Called an Obi plurality.",
  },
  {
    id: "lagos-data-lab",
    pollster: "Lagos Data Lab (demo)",
    publishedDate: "2023-02-18",
    fieldDates: "Feb 5–14, 2023",
    sampleSize: 3_000,
    method: "Online panel + IVR",
    reported: { tinubu: 34, atiku: 28, obi: 27, kwankwaso: 7 },
    undecided: 4,
    note: "Fictional demo pollster to illustrate a high-accuracy grade.",
  },
];

const NATIONAL_ACTUAL = normalize(RESULTS_2023);

function buildZones(id: string, national: Shares): Record<Zone, Shares> {
  const out = {} as Record<Zone, Shares>;
  for (const z of ZONES) {
    const base = normalize(ZONE_RESULTS_2023[z].shares);
    const est = emptyShares();
    for (const c of CANDIDATE_IDS) {
      const bias = national[c] - NATIONAL_ACTUAL[c];
      est[c] = Math.max(0.5, base[c] + bias * 0.85 + hashNoise(`${id}-${z}-${c}`) * 7);
    }
    out[z] = normalize(est);
  }
  return out;
}

export const POLLS_2023: Poll2023[] = SEEDS.map((s) => {
  const national = normalize(s.reported);
  return { ...s, national, zones: buildZones(s.id, national) };
});
