"use client";

import { ACTUALS_2023, type ScoredPoll2023 } from "@/lib/election2023";
import { fmtDate } from "@/lib/format";
import { GRADE_STYLE } from "@/lib/stats";
import { AnimatedBar } from "./ui/AnimatedBar";
import { GradeBadge } from "./ui/GradeBadge";
import { SourceLink } from "./ui/SourceLink";

export function AccuracyLeaderboard({
  scores,
  highlight,
  compact = false,
  onSelect,
}: {
  scores: ScoredPoll2023[];
  highlight?: string;
  compact?: boolean;
  onSelect?: (pollId: string) => void;
}) {
  const maxErr = Math.max(20, ...scores.map((s) => s.mae));
  return (
    <ol className="divide-y divide-rule">
      {scores.map((s, i) => {
        const active = highlight === s.poll.id;
        const pickedMeta = ACTUALS_2023.candidates[s.predictedWinner];
        const rowClass = `group grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-2 py-3 text-left transition-colors sm:gap-4 ${
          active ? "bg-emerald-50/70" : "hover:bg-paper"
        } ${onSelect ? "cursor-pointer" : ""}`;

        const inner = (
          <>
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="num w-4 text-right font-serif text-sm text-muted">{i + 1}</span>
              <GradeBadge grade={s.grade} size={compact ? 30 : 34} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <SourceLink
                  href={s.poll.sourceUrl}
                  stopPropagation={Boolean(onSelect)}
                  className="truncate text-sm"
                >
                  {s.poll.pollsterName}
                </SourceLink>
                {s.nationalOnlyForScope && (
                  <span className="rounded-full border border-rule bg-paper px-2 py-0.5 text-[10px] font-bold tracking-wider text-muted uppercase">
                    National Only
                  </span>
                )}
                {!compact && (
                  <span className="text-[11px] text-muted">
                    {fmtDate(s.poll.publishDate)} · n={s.poll.sampleSize.toLocaleString("en-US")} · {s.poll.methodology}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <AnimatedBar
                  value={s.mae}
                  max={maxErr}
                  color={GRADE_STYLE[s.grade].bg}
                  height={6}
                  delay={i * 75}
                  className="max-w-xs"
                  label={`${s.poll.pollsterName} average error`}
                />
                <span className="num shrink-0 text-xs font-semibold">±{s.mae.toFixed(1)} pts</span>
              </div>
            </div>
            <div className="text-right text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                  s.calledWinner ? "bg-emerald-100 text-emerald-800" : "bg-red-50 text-red-700"
                }`}
              >
                {s.calledWinner ? "✓ Called" : "✗ Missed"}
              </span>
              <div className="mt-1 text-[11px] text-muted">
                Picked <strong className="text-ink">{pickedMeta.shortName}</strong>
              </div>
            </div>
          </>
        );

        return (
          <li key={s.poll.id}>
            {onSelect ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelect(s.poll.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(s.poll.id);
                  }
                }}
                className={rowClass}
              >
                {inner}
              </div>
            ) : (
              <div className={rowClass}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
