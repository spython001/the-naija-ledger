"use client";

import { useMemo, useState } from "react";
import { useElection2027 } from "@/components/Election2027Provider";
import {
  currentAverage2027,
  normalizePredictions,
  rankedTickets,
  sortPolls2027,
} from "@/lib/election2027";
import { fmtDate } from "@/lib/format";
import type { Poll2027Record, Poll2027Status, Ticket2027 } from "@/types/election";
import { AnimatedBar } from "./ui/AnimatedBar";
import { SourceLink } from "./ui/SourceLink";
import { Tooltip } from "./ui/Tooltip";

const STATUS_BADGE: Record<Poll2027Status, string> = {
  "Newly Dropped": "bg-red-600 text-white",
  Verified: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  "Methodology Pending": "bg-amber-50 text-amber-800 border border-amber-300",
};

function PollCard({
  poll,
  tickets,
  average,
  index,
}: {
  poll: Poll2027Record;
  tickets: Ticket2027[];
  average: Record<string, number>;
  index: number;
}) {
  const ids = tickets.map((t) => t.id);
  const norm = normalizePredictions(poll.predictions, ids);
  const ordered = rankedTickets(tickets, norm);
  const lead = ordered.length >= 2 ? (norm[ordered[0].id] ?? 0) - (norm[ordered[1].id] ?? 0) : 0;

  return (
    <article
      className="card card-hover group flex animate-fade-up flex-col p-4"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <SourceLink href={poll.sourceUrl} className="text-sm leading-snug">
            {poll.pollsterName}
          </SourceLink>
          <p className="mt-0.5 text-[11px] text-muted">
            Released {fmtDate(poll.publishDate)} · {poll.methodology}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${STATUS_BADGE[poll.status]}`}
        >
          {poll.status}
        </span>
      </header>

      <p className="mt-2.5 font-serif text-[15px] leading-snug">
        {poll.sourceUrl && /^https?:\/\//i.test(poll.sourceUrl.trim()) ? (
          <a
            href={poll.sourceUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="decoration-naija/60 underline-offset-4 transition-colors group-hover:underline hover:text-naija"
          >
            {poll.headline}
          </a>
        ) : (
          poll.headline
        )}
      </p>

      <ul className="mt-3.5 space-y-2">
        {ordered.slice(0, 4).map((t, i) => {
          const val = norm[t.id] ?? 0;
          const diff = val - (average[t.id] ?? 0);
          return (
            <li key={t.id} className="grid grid-cols-[96px_1fr_auto] items-center gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.color }} />
                <span className="truncate">{t.shortLabel}</span>
              </span>
              <AnimatedBar value={val} max={60} color={t.color} height={6} delay={i * 70} />
              <Tooltip content={`${diff >= 0 ? "+" : ""}${diff.toFixed(1)} pts vs. current average`}>
                <span className="num w-11 cursor-help text-right font-bold">{val.toFixed(0)}%</span>
              </Tooltip>
            </li>
          );
        })}
      </ul>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-rule pt-3 text-[11px] text-muted">
        <span>
          n={poll.sampleSize.toLocaleString("en-US")} · {poll.undecidedPercentage}% undecided
        </span>
        {ordered[0] && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <span
              className="rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
              style={{ background: ordered[0].color }}
            >
              {ordered[0].partyCode}
            </span>
            +{lead.toFixed(0)}
          </span>
        )}
      </footer>
    </article>
  );
}

export function PollFeed({ limit: initialLimit = 6, showControls = true }: { limit?: number; showControls?: boolean }) {
  const { data } = useElection2027();
  const sortedAll = useMemo(() => sortPolls2027(data.polls), [data.polls]);
  const average = useMemo(() => currentAverage2027(data), [data]);
  const pollsters = useMemo(() => Array.from(new Set(sortedAll.map((p) => p.pollsterName))).sort(), [sortedAll]);

  const [pollster, setPollster] = useState("all");
  const [sort, setSort] = useState<"newest" | "sample">("newest");
  const [limit, setLimit] = useState(initialLimit);

  const polls = useMemo(() => {
    const list = sortedAll.filter((p) => pollster === "all" || p.pollsterName === pollster);
    return sort === "sample" ? [...list].sort((a, b) => b.sampleSize - a.sampleSize) : list;
  }, [sortedAll, pollster, sort]);

  return (
    <div>
      {showControls && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <select
            className="select w-auto"
            value={pollster}
            onChange={(e) => setPollster(e.target.value)}
            aria-label="Filter by pollster"
          >
            <option value="all">All pollsters ({sortedAll.length})</option>
            {pollsters.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <div className="inline-flex rounded-md border border-rule bg-white p-0.5 text-xs font-semibold">
            {(["newest", "sample"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSort(s)}
                className={`rounded px-3 py-1.5 transition ${sort === s ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
              >
                {s === "newest" ? "Newest" : "Largest sample"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {showControls && (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-md border-2 border-dashed border-rule p-6 text-center">
            <span className="animate-hourglass text-3xl">⏳</span>
            <p className="mt-2 font-serif text-lg font-bold">Next poll drop lands here</p>
            <p className="mt-1 text-xs text-muted">
              Awaiting the next verified 2027 presidential survey — averages and trend lines refresh automatically on
              release.
            </p>
          </div>
        )}
        {polls.slice(0, limit).map((p, i) => (
          <PollCard key={p.id} poll={p} tickets={data.tickets} average={average} index={i} />
        ))}
      </div>

      {showControls && polls.length > limit && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + 6)}
            className="rounded-full border-2 border-ink px-5 py-2 text-sm font-bold transition hover:bg-ink hover:text-white active:scale-95"
          >
            Show older polls ({polls.length - limit} more)
          </button>
        </div>
      )}
    </div>
  );
}
