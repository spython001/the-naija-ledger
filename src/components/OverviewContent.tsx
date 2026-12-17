"use client";

import Link from "next/link";
import { AccuracyLeaderboard } from "@/components/AccuracyLeaderboard";
import { useElection2027 } from "@/components/Election2027Provider";
import { Countdown } from "@/components/layout/Countdown";
import { PollAverageCards } from "@/components/PollAverageCards";
import { PollFeed } from "@/components/PollFeed";
import { SectionHeading, StatTile } from "@/components/ui/Section";
import { ACTUALS_2023, calcTurnoutPct, calcUncastMargin, scorePolls2023 } from "@/lib/election2023";
import { latestPollDate2027, latestUpdateDate2027 } from "@/lib/election2027";
import { fmtCompact, fmtDate, fmtPct } from "@/lib/format";
import { GRADE_STYLE } from "@/lib/stats";

const SCORES_2023 = scorePolls2023();

export function OverviewContent() {
  const { data } = useElection2027();
  const nat23 = ACTUALS_2023.national;
  const turnout23 = calcTurnoutPct(nat23);
  const uncast23 = calcUncastMargin(nat23);
  const topPollster = SCORES_2023[0];
  const latestDate = latestPollDate2027(data.polls);
  const lastUpdated = latestUpdateDate2027(data);

  return (
    <div className="space-y-8">
      {/* Editorial Intro Container — sets the narrative stage above metrics */}
      <section className="card animate-fade-up border-t-4 border-t-naija p-6 sm:p-8">
        <p className="kicker text-naija">Executive summary · Updated {fmtDate(lastUpdated)}</p>
        <h2 className="mt-2.5 max-w-4xl font-serif text-3xl leading-[1.12] font-bold tracking-tight sm:text-5xl">
          In 2023 the polls picked Obi. Tinubu won.{" "}
          <span className="text-muted">Can 2027&apos;s numbers be trusted?</span>
        </h2>
        <p className="mt-3.5 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
          We audit every major pollster&apos;s 2023 call against INEC&apos;s certified result, track who actually turns
          out to vote, and aggregate the 2027 race into a single recency-weighted average.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/2027"
            className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-naija active:scale-95"
          >
            See the 2027 tracker <span className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
          <Link
            href="/2023"
            className="group inline-flex items-center gap-2 rounded-full border-2 border-ink px-5 py-2 text-sm font-bold transition hover:bg-ink hover:text-white active:scale-95"
          >
            Audit 2023 pollsters <span className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>
      </section>

      {/* Top Strip: Countdown to Jan 16, 2027 + 4 Concise KPI Cards */}
      <section className="animate-fade-up space-y-6">
        <Countdown prominent />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="2023 Turnout %"
            value={fmtPct(turnout23)}
            sub={`${fmtCompact(nat23.totalVotesCast)} of ${fmtCompact(nat23.totalRegisteredVoters)} registered`}
            accent="#008751"
          />
          <StatTile
            label="2023 Uncast Margin"
            value={fmtCompact(uncast23)}
            sub="Registered voters who did not vote"
            accent="#b42318"
          />
          <StatTile
            label="Top 2023 Pollster Grade"
            value={topPollster.grade}
            sub={`${topPollster.poll.pollsterName} (±${topPollster.mae.toFixed(1)} pts)`}
            accent={GRADE_STYLE[topPollster.grade].bg}
          />
          <StatTile
            label="2027 Polls Tracked"
            value={data.polls.length}
            sub={`Latest drop ${fmtDate(latestDate)}`}
            accent="#1f5fbf"
          />
        </div>
      </section>

      {/* Middle 2-Column Split: 2027 National Polling Average | Top 5 Most Accurate 2023 Pollsters */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="card flex flex-col justify-between p-6">
          <div>
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-rule pb-3">
              <div>
                <p className="kicker text-naija">2027 Live Average</p>
                <h2 className="mt-0.5 font-serif text-2xl font-bold">2027 National Polling Average</h2>
                <p className="mt-1 text-xs text-muted">
                  Recency- and sample-weighted across {data.polls.length} polls. Vertical tick = 2023 INEC baseline.
                </p>
              </div>
            </div>
            <PollAverageCards mode="list" />
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-dashed border-rule pt-4">
            <span className="text-xs text-muted">NDC compares against 2023 LP + NNPP combined</span>
            <Link
              href="/2027"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition hover:bg-naija active:scale-95"
            >
              Open 2027 Tracker →
            </Link>
          </div>
        </div>

        <div className="card flex flex-col justify-between p-6">
          <div>
            <div className="mb-3 flex items-start justify-between gap-3 border-b border-rule pb-3">
              <div>
                <p className="kicker text-naija">2023 Accuracy Audit</p>
                <h2 className="mt-0.5 font-serif text-2xl font-bold">Top 5 Most Accurate 2023 Pollsters</h2>
                <p className="mt-1 text-xs text-muted">
                  Graded A+ to F by mean absolute error against INEC certified results. Hover a pollster to open source.
                </p>
              </div>
            </div>
            <AccuracyLeaderboard scores={SCORES_2023.slice(0, 5)} compact />
          </div>

          <div className="mt-5 flex justify-end border-t border-dashed border-rule pt-4">
            <Link
              href="/2023"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-4 py-1.5 text-xs font-bold transition hover:bg-ink hover:text-white active:scale-95"
            >
              View 2023: Predictions vs. Reality →
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Row: 3 Most Recent 2027 Poll Drops */}
      <section className="space-y-4">
        <SectionHeading
          kicker="Latest Poll Drops"
          title="3 most recent 2027 polls"
          dek="Hover any card to open the original pollster publication."
          right={
            <Link
              href="/2027#poll-drops"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition hover:bg-naija active:scale-95"
            >
              View All 2027 Polls →
            </Link>
          }
        />
        <PollFeed limit={3} showControls={false} />
      </section>
    </div>
  );
}
