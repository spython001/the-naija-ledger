import type { CandidateId } from "./candidates";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number; // index into options
  explain: string;
  /** Optional predicted-vs-actual reveal bar */
  reveal?: { label: string; predicted: number; actual: number; candidate: CandidateId };
}

export const QUIZ: QuizQuestion[] = [
  {
    id: "q1",
    prompt: "Bloomberg/Premise's final app-based poll (Jan–Feb 2023) gave Peter Obi what share of decided voters?",
    options: ["31%", "48%", "66%", "75%"],
    answer: 2,
    explain: "A huge number — Obi's actual INEC certified share was 25.4%, a miss of roughly 41 points.",
    reveal: { label: "Obi: poll vs. INEC", predicted: 66, actual: 25.4, candidate: "obi" },
  },
  {
    id: "q2",
    prompt: "Most headline 2023 polls predicted which candidate would win?",
    options: ["Bola Tinubu", "Atiku Abubakar", "Peter Obi", "Rabiu Kwankwaso"],
    answer: 2,
    explain: "Obi led most published polls, but Tinubu won with 36.6% of valid votes.",
    reveal: { label: "Tinubu: poll avg vs. INEC", predicted: 27.5, actual: 36.6, candidate: "tinubu" },
  },
  {
    id: "q3",
    prompt: "What was the official 2023 voter turnout (votes cast ÷ registered voters)?",
    options: ["26.7%", "34.8%", "43.6%", "52.1%"],
    answer: 0,
    explain: "Just 24.97M of 93.47M registered voters cast a ballot — the lowest turnout since 1999.",
  },
  {
    id: "q4",
    prompt: "Rabiu Kwankwaso (NNPP) won exactly one state outright. Which one?",
    options: ["Kaduna", "Kano", "Jigawa", "Katsina"],
    answer: 1,
    explain: "Kano delivered nearly a million votes for Kwankwaso — the only state he carried.",
  },
  {
    id: "q5",
    prompt: "Which state — Tinubu's political home base — did Peter Obi narrowly win?",
    options: ["Ogun", "Oyo", "Lagos", "Osun"],
    answer: 2,
    explain: "Obi edged Tinubu in Lagos by fewer than 10,000 votes, one of the night's biggest upsets.",
  },
  {
    id: "q6",
    prompt: "Roughly how many registered voters did NOT vote in 2023?",
    options: ["18.5 million", "41.2 million", "55.0 million", "68.5 million"],
    answer: 3,
    explain: "The registered-vs-cast gap was ~68.5M voters — far larger than any candidate's total.",
  },
];
