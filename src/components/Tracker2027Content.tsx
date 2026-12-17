"use client";

import { useMemo } from "react";
import { CvrTracker } from "@/components/CvrTracker";
import { useElection2027 } from "@/components/Election2027Provider";
import { PollAverageCards } from "@/components/PollAverageCards";
import { PollFeed } from "@/components/PollFeed";
import { TurnoutCard } from "@/components/TurnoutCard";
import { RegionalStackChart } from "@/components/charts/RegionalStackChart";
import { TrendChart2027 } from "@/components/charts/TrendChart2027";
import { AnimatedBar } from "@/components/ui/AnimatedBar";
import { SectionHeading } from "@/components/ui/Section";
import { SourceLink } from "@/components/ui/SourceLink";
import { ZONES } from "@/data/zones";
import {
  latestPollDate2027,
  rankedTickets,
  regionalEstimate2027,
} from "@/lib/election2027";
import { fmtDate } from "@/lib/format";

export function Tracker2027Content() {
  const { data } = useElection2027();
  const regional = useMemo(() => regionalEstimate2027(data), [data]);
  const pollsters = useMemo(() => new Set(data.polls.map((p) => p.pollsterName)).size, [data.polls]);
  const latestDate = useMemo(() => latestPollDate2027(data.polls), [data.polls]);

  return (
    <div className="space-y-14">
      <header className="animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          <p className="kicker flex items-center gap-1.5 text-red-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600" />
            </span>
            2027 live tracker
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-800 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-naija" />
            INEC Register Confirmed · 100.68M Voters
          </span>
        </div>
        <h2 className="mt-2 font-serif text-4xl leading-tight font-bold sm:text-5xl">The race for Aso Rock, 2027</h2>
        <p className="mt-3 max-w-3xl text-[17px] leading-relaxed text-muted">
          A recency- and sample-weighted average of public polls across the 2027 tickets. Last poll added{" "}
          <strong className="text-ink">{fmtDate(latestDate)}</strong> · {data.polls.length} polls from {pollsters}{" "}
          pollsters.
        </p>
      </header>

      <section>
        <SectionHeading
          kicker="Polling average"
          title="National polling average"
          dek="Each ticket is compared against its 30-day trend and its linked 2023 INEC baseline (including NDC vs. 2023 LP + NNPP combined)."
        />
        <PollAverageCards mode="grid" />
        <div className="card mt-4 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="kicker">Trend · lines = weighted average, dots = individual polls</p>
          </div>
          <TrendChart2027 height={360} />
        </div>
      </section>

      {/* Verified 2026 Voter Readiness Surveys */}
      <section>
        <SectionHeading
          kicker="2026 Voter Readiness Surveys"
          title="Willing but wary: turnout intent ahead of January 16, 2027"
          dek="Verified 2026 non-partisan surveys tracking voter motivation, security fears, and trust in INEC before Election Day."
        />
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <article className="card card-hover group p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="kicker text-naija">Yiaga Africa · NVIS 3.0 (Sep 2026)</p>
                <h3 className="mt-1 font-serif text-xl font-bold">
                  <SourceLink href="https://yiaga.org/news/press-release-national-voting-intentions-survey-nvis-30-1791372797">
                    Willing but Wary: How Nigerians Intend to Vote in 2027
                  </SourceLink>
                </h3>
                <p className="mt-1 text-xs text-muted">
                  n=2,470 across all 36 states and FCT (2,066 CATI + 404 face-to-face) · Released Oct 2026
                </p>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                Verified
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                { label: "Likely or very likely to vote", val: 84, color: "#008751" },
                { label: "Very certain and fully committed", val: 41, color: "#1f5fbf" },
                { label: "Fear of violence could deter voting", val: 61, color: "#cf2e2e" },
                { label: "Trust in BVAS and IReV technology", val: 49, color: "#7a3fb8" },
                { label: "Trust in INEC as an institution", val: 34, color: "#de8600" },
              ].map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">{m.label}</span>
                    <span className="num font-bold">{m.val}%</span>
                  </div>
                  <AnimatedBar value={m.val} max={100} color={m.color} height={7} />
                </div>
              ))}
            </div>
          </article>

          <div className="flex flex-col gap-4">
            <article className="card card-hover group p-5">
              <p className="kicker text-naija">INEC Final Register · Dec 2026</p>
              <h3 className="mt-1 font-serif text-lg font-bold">
                <SourceLink href="https://www.thisdaylive.com/2026/12/16/2027-inec-presents-100-6m-final-voters-register-to-parties-removes-invalid-names/">
                  100,679,324 Verified Registered Voters
                </SourceLink>
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                INEC expunged <strong className="text-ink">4,026,443</strong> invalid and duplicate records via ABIS
                checks. Women make up <strong className="num text-ink">51.75%</strong> (52.10M) and voters aged 18–49
                account for <strong className="num text-ink">70.5%</strong> (70.99M) of the register.
              </p>
            </article>

            <article className="card card-hover group p-5">
              <p className="kicker text-naija">SBM Intelligence · Wave 3 (Dec 2026)</p>
              <h3 className="mt-1 font-serif text-lg font-bold">
                <SourceLink href="https://nairametrics.com/2026/12/09/northern-nigeria-records-lowest-voter-turnout-intention-ahead-of-2027-polls-sbm-finds/">
                  Regional Turnout Intentions Diverge
                </SourceLink>
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                SBM&apos;s December 2026 Wave 3 Turnout Tracker highlights widening regional gaps in stated turnout
                intent, making voter conversion in northern and urban strongholds decisive.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading
          kicker="Regional breakdown"
          title="How the six geopolitical zones are leaning"
          dek="Modelled estimate: 2023 zone baselines (including combined LP + NNPP for NDC) scaled proportionally by the 2027 national polling average."
        />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="card p-4">
            <RegionalStackChart data={regional} tickets={data.tickets} />
          </div>
          <div className="card divide-y divide-rule">
            {ZONES.map((z) => {
              const ordered = rankedTickets(data.tickets, regional[z]);
              const leader = ordered[0];
              const runnerUp = ordered[1];
              const margin =
                leader && runnerUp ? (regional[z][leader.id] ?? 0) - (regional[z][runnerUp.id] ?? 0) : 0;
              return (
                <div key={z} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper">
                  <div>
                    <p className="text-sm font-bold">{z}</p>
                    {runnerUp && (
                      <p className="text-[11px] text-muted">
                        Lead over {runnerUp.shortLabel}: <strong className="num text-ink">+{margin.toFixed(1)}</strong>
                      </p>
                    )}
                  </div>
                  {leader && (
                    <div className="flex items-center gap-2 text-sm">
                      <span
                        className="rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
                        style={{ background: leader.color }}
                      >
                        {leader.partyCode}
                      </span>
                      <span className="font-semibold">{leader.shortLabel}</span>
                      <span className="num font-serif font-bold">{(regional[z][leader.id] ?? 0).toFixed(0)}%</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <SectionHeading
          kicker="Voter registration and turnout"
          title="2027 participation tracker"
          dek="Total registered voters reflects INEC's December 2026 verified register (100,679,324). Post-election vote totals remain ⏳ TBD until INEC release."
        />
        <div className="space-y-6">
          <TurnoutCard />
          <CvrTracker />
        </div>
      </section>

      <section>
        <SectionHeading
          id="poll-drops"
          kicker="Latest poll drops"
          title="Every 2027 poll, newest first"
          dek="Hover any poll card with a verified report URL to open the original publication."
        />
        <PollFeed />
      </section>
    </div>
  );
}
