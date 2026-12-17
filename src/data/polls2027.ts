import type { Shares } from "./candidates";

/**
 * 2027 polls — PLACEHOLDER data for UI preview.
 *
 * ➕ To add a new poll: append an object to POLLS_2027 below. Averages, trend
 * lines, regional estimates and the "Latest Poll Drops" feed all update
 * automatically. `shares` are topline % among respondents (excluding undecided).
 */
export interface Poll2027 {
  id: string;
  pollster: string;
  publishedDate: string; // YYYY-MM-DD
  fieldDates: string;
  sampleSize: number;
  method: string;
  shares: Shares;
  undecided: number;
  headline: string;
  sourceUrl?: string;
}

export const POLLS_2027: Poll2027[] = [
  {
    id: "p27-01",
    pollster: "NOI Polls",
    publishedDate: "2026-03-12",
    fieldDates: "Mar 1–7, 2026",
    sampleSize: 2_000,
    method: "Phone (CATI)",
    shares: { tinubu: 31, atiku: 22, obi: 30, kwankwaso: 7 },
    undecided: 10,
    headline: "Early read shows a two-horse race at the top.",
  },
  {
    id: "p27-02",
    pollster: "SBM Intelligence",
    publishedDate: "2026-04-20",
    fieldDates: "Apr 2–14, 2026",
    sampleSize: 4_800,
    method: "Mixed mode",
    shares: { tinubu: 33, atiku: 21, obi: 32, kwankwaso: 8 },
    undecided: 6,
    headline: "Obi within one point of the incumbent.",
  },
  {
    id: "p27-03",
    pollster: "Stears",
    publishedDate: "2026-05-28",
    fieldDates: "May 10–22, 2026",
    sampleSize: 6_200,
    method: "Phone (CATI)",
    shares: { tinubu: 34, atiku: 23, obi: 29, kwankwaso: 7 },
    undecided: 7,
    headline: "Coalition talk lifts Atiku slightly.",
  },
  {
    id: "p27-04",
    pollster: "Bloomberg / Premise",
    publishedDate: "2026-06-30",
    fieldDates: "Jun 8–24, 2026",
    sampleSize: 3_900,
    method: "Smartphone app",
    shares: { tinubu: 28, atiku: 18, obi: 41, kwankwaso: 6 },
    undecided: 7,
    headline: "App-based panel again shows a big Obi lead.",
  },
  {
    id: "p27-05",
    pollster: "Anap Foundation",
    publishedDate: "2026-07-25",
    fieldDates: "Jul 6–15, 2026",
    sampleSize: 2_000,
    method: "Phone (CATI)",
    shares: { tinubu: 35, atiku: 24, obi: 28, kwankwaso: 6 },
    undecided: 7,
    headline: "Incumbent edges ahead as economy stabilises.",
  },
  {
    id: "p27-06",
    pollster: "Nextier",
    publishedDate: "2026-08-30",
    fieldDates: "Aug 9–24, 2026",
    sampleSize: 5_100,
    method: "Face-to-face",
    shares: { tinubu: 36, atiku: 22, obi: 30, kwankwaso: 8 },
    undecided: 4,
    headline: "Kwankwaso holds firm in Kano.",
  },
  {
    id: "p27-07",
    pollster: "Lagos Data Lab (demo)",
    publishedDate: "2026-09-28",
    fieldDates: "Sep 12–22, 2026",
    sampleSize: 3_000,
    method: "Online panel + IVR",
    shares: { tinubu: 37, atiku: 21, obi: 30, kwankwaso: 8 },
    undecided: 4,
    headline: "Gap widens to seven points.",
  },
  {
    id: "p27-08",
    pollster: "SBM Intelligence",
    publishedDate: "2026-10-22",
    fieldDates: "Oct 3–15, 2026",
    sampleSize: 5_000,
    method: "Mixed mode",
    shares: { tinubu: 36, atiku: 23, obi: 31, kwankwaso: 7 },
    undecided: 3,
    headline: "Undecided pool shrinks to 3%.",
  },
  {
    id: "p27-09",
    pollster: "NOI Polls",
    publishedDate: "2026-11-18",
    fieldDates: "Nov 2–10, 2026",
    sampleSize: 2_200,
    method: "Phone (CATI)",
    shares: { tinubu: 38, atiku: 22, obi: 29, kwankwaso: 7 },
    undecided: 4,
    headline: "Tinubu posts his best number of the cycle.",
  },
  {
    id: "p27-10",
    pollster: "Stears",
    publishedDate: "2026-12-08",
    fieldDates: "Nov 24 – Dec 3, 2026",
    sampleSize: 6_500,
    method: "Phone (CATI)",
    shares: { tinubu: 37, atiku: 24, obi: 30, kwankwaso: 6 },
    undecided: 3,
    headline: "Campaign season opens with the incumbent ahead.",
  },
];

/** INEC Continuous Voter Registration milestones for 2027 (placeholder statuses). */
export interface CvrMilestone {
  label: string;
  detail: string;
  status: "done" | "active" | "tbd";
  figure: number | null;
}

export const CVR_2027: CvrMilestone[] = [
  { label: "CVR online pre-registration", detail: "Portal opened for new registrants and transfers", status: "done", figure: null },
  { label: "In-person CVR and biometrics", detail: "Ward and LGA registration centres", status: "done", figure: null },
  { label: "Claims and objections window", detail: "Public display and ABIS deduplication (4.03M invalid removed)", status: "done", figure: null },
  { label: "Final voter register published", detail: "Official 2027 INEC verified national register", status: "done", figure: 100_679_324 },
  { label: "PVC collection closes", detail: "Total PVCs collected nationwide", status: "active", figure: null },
  { label: "Election day: votes cast", detail: "Certified total votes cast and turnout", status: "tbd", figure: null },
];
