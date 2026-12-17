import type { Metadata } from "next";
import { TurnoutCard } from "@/components/TurnoutCard";
import { PredictionsExplorer } from "@/components/tracker2023/PredictionsExplorer";
import { PlaceholderPill } from "@/components/ui/Section";
import { ACTUALS_2023 } from "@/lib/election2023";
import { fmtPct } from "@/lib/format";
import { PARTY_KEYS_2023 } from "@/types/election";

export const metadata: Metadata = { title: "2023: Predictions vs. Reality" };

export default function Page2023() {
  const nat = ACTUALS_2023.national;

  return (
    <div className="space-y-10">
      <header className="grid animate-fade-up gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="kicker text-naija">2023 accuracy audit</p>
            <PlaceholderPill>INEC Certified · Verified 2023 Polls</PlaceholderPill>
          </div>
          <h2 className="mt-2 font-serif text-4xl leading-tight font-bold sm:text-5xl">Predictions vs. Reality</h2>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-muted">
            Every tracked pollster&apos;s final 2023 call, measured against INEC&apos;s certified result. Slice it by
            pollster, candidate, geopolitical zone, or state.
          </p>
        </div>
        <div className="card p-4">
          <p className="kicker mb-3">INEC certified result · 1 March 2023</p>
          <div className="flex h-4 overflow-hidden rounded-sm">
            {PARTY_KEYS_2023.map((k) => {
              const meta = ACTUALS_2023.candidates[k];
              const pct = nat.results[k].percentage;
              return (
                <div
                  key={k}
                  className="h-full transition-all duration-300 hover:brightness-110"
                  style={{ width: `${pct}%`, background: meta.color }}
                  title={`${meta.candidateName}${meta.runningMate ? ` / ${meta.runningMate}` : ""} (${meta.partyCode}) ${fmtPct(pct)}`}
                />
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3 lg:grid-cols-2">
            {PARTY_KEYS_2023.map((k) => {
              const meta = ACTUALS_2023.candidates[k];
              return (
                <span key={k} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                    {meta.shortName} ({meta.partyCode})
                  </span>
                  <strong className="num">{fmtPct(nat.results[k].percentage)}</strong>
                </span>
              );
            })}
          </div>
        </div>
      </header>

      <TurnoutCard />
      <PredictionsExplorer />
    </div>
  );
}
