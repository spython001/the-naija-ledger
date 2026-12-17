"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { AnimatedBar } from "@/components/ui/AnimatedBar";
import { SourceLink } from "@/components/ui/SourceLink";
import {
  ACTUALS_2023,
  POLLS_2023_DATA,
  actualAll5National,
  normalizedAll5National,
} from "@/lib/election2023";
import { fmtInt, fmtPct, fmtPts } from "@/lib/format";
import type { PartyKey2023 } from "@/types/election";

interface TriviaRound {
  pollId: string;
  partyKey: Exclude<PartyKey2023, "OTHERS">;
  promptNote: string;
}

const ROUNDS: TriviaRound[] = [
  {
    pollId: "bloomberg-premise-2023",
    partyKey: "LP",
    promptNote: "Their smartphone-app survey among decided voters made international headlines.",
  },
  {
    pollId: "noi-anap-feb-2023",
    partyKey: "APC",
    promptNote: "53% of respondents were undecided or refused to answer in this final CATI poll.",
  },
  {
    pollId: "sbm-dec-2022",
    partyKey: "APC",
    promptNote: "An early mixed-mode survey of 7,000 Nigerians conducted two months before Election Day.",
  },
  {
    pollId: "nextier-spd-2023",
    partyKey: "LP",
    promptNote: "A face-to-face household survey of 3,000 voters across all 36 states and FCT.",
  },
  {
    pollId: "stears-2023",
    partyKey: "PDP",
    promptNote: "Stears surveyed 6,220 Nigerians via phone alongside a turnout-sensitivity model.",
  },
  {
    pollId: "sbm-eie-feb-2023",
    partyKey: "NNPP",
    promptNote: "The largest sample of the 2023 cycle (11,534 respondents) — how did Kwankwaso actually finish?",
  },
];

function commentary(userErr: number, pollErr: number, beatPollster: boolean): string {
  if (userErr <= 1.5) return "Bullseye! INEC might hire you as Chief Returning Officer.";
  if (userErr <= 4.0) return beatPollster ? "Razor-sharp call — you easily beat the pollster!" : "Very close! You know your 2023 numbers cold.";
  if (beatPollster) return "Solid intuition — even with some spread, you beat the pollster's miss!";
  if (userErr <= 10) return "Not bad — 2023 surprised almost everyone on election night.";
  return `Wide miss (${userErr.toFixed(1)} pts off) — though this pollster missed by ${pollErr.toFixed(1)} pts too!`;
}

export function PollsterQuiz() {
  const actual5 = useMemo(() => actualAll5National(), []);
  const items = useMemo(
    () =>
      ROUNDS.map((r) => {
        const poll = POLLS_2023_DATA.find((p) => p.id === r.pollId) ?? POLLS_2023_DATA[0];
        const pred = normalizedAll5National(poll)[r.partyKey];
        const actual = actual5[r.partyKey];
        const meta = ACTUALS_2023.candidates[r.partyKey];
        return { ...r, poll, pred, actual, meta };
      }),
    [actual5],
  );

  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState(30);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<{ score: number; err: number; beat: boolean }[]>([]);
  const [done, setDone] = useState(false);

  const cur = items[idx];
  const userErr = Math.abs(guess - cur.actual);
  const pollErr = Math.abs(cur.pred - cur.actual);
  const roundScore = Math.max(0, Math.round(100 - userErr * 3.5));
  const beatPollster = userErr < pollErr;

  const lockIn = () => {
    if (revealed) return;
    setRevealed(true);
    setResults((prev) => [...prev, { score: roundScore, err: userErr, beat: beatPollster }]);
  };

  const next = () => {
    if (idx + 1 >= items.length) {
      setDone(true);
    } else {
      setIdx((i) => i + 1);
      setGuess(30);
      setRevealed(false);
    }
  };

  const restart = () => {
    setIdx(0);
    setGuess(30);
    setRevealed(false);
    setResults([]);
    setDone(false);
  };

  if (done) {
    const totalScore = results.reduce((a, r) => a + r.score, 0);
    const maxScore = items.length * 100;
    const avgErr = results.reduce((a, r) => a + r.err, 0) / Math.max(1, results.length);
    const beaten = results.filter((r) => r.beat).length;

    const verdict =
      totalScore >= 500
        ? "Master Psephologist — FiveThirtyEight and The Economist are calling!"
        : totalScore >= 380
          ? "Sharp analyst — you outperformed most 2023 polling models."
          : "Tough cycle — 2023 humbled even the biggest pollsters in Nigeria!";

    return (
      <div className="card animate-pop p-6 text-center sm:p-8">
        <p className="kicker text-naija">Final Accuracy Score</p>
        <p className="num mt-2 font-serif text-5xl font-bold">
          {totalScore}
          <span className="text-2xl text-muted"> / {maxScore}</span>
        </p>
        <p className="mt-2 text-sm font-semibold">
          Average error: <span className="num text-naija">±{avgErr.toFixed(1)} pts</span> · You beat the pollster on{" "}
          <span className="num text-ink">
            {beaten} of {items.length}
          </span>{" "}
          rounds
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">{verdict}</p>
        <button
          type="button"
          onClick={restart}
          className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white transition hover:bg-naija active:scale-95"
        >
          Play again
        </button>
      </div>
    );
  }

  const sliderPct = (guess / 75) * 100;
  const totalRunning = results.reduce((a, r) => a + r.score, 0);

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="kicker">
          Round {idx + 1} of {items.length} · Real 2023 Poll vs. INEC
        </p>
        <span className="num rounded-full bg-paper px-3 py-1 text-xs font-bold">
          Score: {totalRunning}/{idx * 100 + (revealed ? 100 : 0)}
        </span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-track">
        <div
          className="h-full rounded-full bg-naija transition-all duration-500"
          style={{ width: `${((idx + (revealed ? 1 : 0)) / items.length) * 100}%` }}
        />
      </div>

      {/* Real pollster card prompt */}
      <div className="group mt-5 rounded-md border border-rule bg-paper/70 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <SourceLink href={cur.poll.sourceUrl} className="text-base">
            {cur.poll.pollsterName}
          </SourceLink>
          <span className="num text-[11px] text-muted">
            n={fmtInt(cur.poll.sampleSize)} · {cur.poll.methodology} · {cur.poll.fieldDates}
          </span>
        </div>
        <p className="mt-2 font-serif text-lg leading-snug font-bold sm:text-xl">
          This poll projected{" "}
          <span style={{ color: cur.meta.color }}>
            {cur.meta.candidateName} ({cur.meta.partyCode})
          </span>{" "}
          at <span className="num underline decoration-2 underline-offset-4">{fmtPct(cur.pred)}</span> of decided voters.
        </p>
        <p className="mt-1 text-xs text-muted">{cur.promptNote}</p>
      </div>

      {/* Slider input */}
      <div className="mt-6 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="quiz-slider" className="text-sm font-bold">
            Slide to guess {cur.meta.shortName}&apos;s actual INEC certified share:
          </label>
          <span className="num font-serif text-3xl font-bold" style={{ color: cur.meta.color }}>
            {fmtPct(guess)}
          </span>
        </div>
        <input
          id="quiz-slider"
          type="range"
          min={0}
          max={75}
          step={0.5}
          value={guess}
          disabled={revealed}
          onChange={(e) => setGuess(Number(e.target.value))}
          className="slider"
          style={{ "--pct": `${sliderPct}%`, "--fill": cur.meta.color } as CSSProperties}
        />
        <div className="flex justify-between text-[10px] text-muted">
          <span>0%</span>
          <span>25%</span>
          <span>50%</span>
          <span>75%</span>
        </div>
      </div>

      {!revealed ? (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={lockIn}
            className="rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white transition hover:bg-naija active:scale-95"
          >
            Lock In Guess
          </button>
        </div>
      ) : (
        <div className="mt-6 animate-fade-up space-y-4 rounded-md border border-rule bg-paper p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="num rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
                +{roundScore} / 100 pts
              </span>
              {beatPollster && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  ✓ You beat the pollster!
                </span>
              )}
            </div>
            <span className="num text-xs font-semibold text-muted">
              Your miss: {fmtPts(guess - cur.actual)} pts · Poll miss: {fmtPts(cur.pred - cur.actual)} pts
            </span>
          </div>

          <p className="text-sm font-medium">{commentary(userErr, pollErr, beatPollster)}</p>

          {/* 3-bar visual reveal */}
          <div className="space-y-2 rounded bg-white p-3.5 text-xs">
            <div className="grid grid-cols-[96px_1fr_48px] items-center gap-2">
              <span className="text-muted">Pollster</span>
              <AnimatedBar value={cur.pred} max={75} color="#9e978b" height={8} duration={500} />
              <span className="num text-right font-bold">{fmtPct(cur.pred)}</span>
            </div>
            <div className="grid grid-cols-[96px_1fr_48px] items-center gap-2">
              <span className="font-semibold text-ink">Your Guess</span>
              <AnimatedBar value={guess} max={75} color="#141414" height={8} delay={100} duration={500} />
              <span className="num text-right font-bold">{fmtPct(guess)}</span>
            </div>
            <div className="grid grid-cols-[96px_1fr_48px] items-center gap-2">
              <span className="font-bold" style={{ color: cur.meta.color }}>
                INEC Actual
              </span>
              <AnimatedBar value={cur.actual} max={75} color={cur.meta.color} height={8} delay={200} duration={500} />
              <span className="num text-right font-bold" style={{ color: cur.meta.color }}>
                {fmtPct(cur.actual)}
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={next}
              className="rounded-full bg-ink px-5 py-2 text-xs font-bold text-white transition hover:bg-naija active:scale-95"
            >
              {idx + 1 >= items.length ? "See final score →" : "Next pollster →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
