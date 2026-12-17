"use client";

import { useElection2027 } from "@/components/Election2027Provider";
import {
  average30dAgo2027,
  currentAverage2027,
  rankedTickets,
  ticketBaseline2023,
} from "@/lib/election2027";
import { AnimatedBar } from "./ui/AnimatedBar";
import { Tooltip } from "./ui/Tooltip";

export function PollAverageCards({ mode = "grid" }: { mode?: "grid" | "list" }) {
  const { data } = useElection2027();
  const avg = currentAverage2027(data);
  const prev = average30dAgo2027(data);
  const ordered = rankedTickets(data.tickets, avg);
  const lead = ordered.length >= 2 ? (avg[ordered[0].id] ?? 0) - (avg[ordered[1].id] ?? 0) : 0;

  if (mode === "list") {
    return (
      <div className="space-y-4">
        {ordered.map((ticket, i) => {
          const v = avg[ticket.id] ?? 0;
          const d30 = v - (prev[ticket.id] ?? 0);
          const base23 = ticketBaseline2023(ticket);
          const delta23 = base23 != null ? v - base23 : null;
          const baseKeys = ticket.baseline2023CombinedKeys?.join(" + ");

          return (
            <div key={ticket.id} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-flex shrink-0 items-center rounded-[3px] px-1.5 py-px text-[10px] font-bold tracking-wider text-white"
                    style={{ background: ticket.color }}
                  >
                    {ticket.partyCode}
                  </span>
                  <span className="truncate font-bold">{ticket.shortLabel}</span>
                </div>
                <div className="flex items-baseline gap-2.5">
                  {delta23 != null && baseKeys && (
                    <Tooltip
                      content={`Compared to 2023 ${baseKeys} combined share (${base23!.toFixed(1)}%)`}
                    >
                      <span
                        className={`num cursor-help text-[11px] font-semibold ${
                          delta23 >= 0 ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {delta23 >= 0 ? "+" : "−"}
                        {Math.abs(delta23).toFixed(1)} vs &apos;23 {baseKeys}
                      </span>
                    </Tooltip>
                  )}
                  <span className="num font-serif text-lg font-bold" style={{ color: ticket.color }}>
                    {v.toFixed(1)}%
                  </span>
                </div>
              </div>
              <AnimatedBar
                value={v}
                max={55}
                color={ticket.color}
                height={9}
                delay={i * 90}
                label={`${ticket.shortLabel} 2027 polling average`}
                marker={
                  base23 != null
                    ? { value: base23, label: `2023 ${baseKeys} baseline: ${base23.toFixed(1)}%` }
                    : undefined
                }
              />
              {i === 0 && ordered[1] && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                  <span>
                    Leads {ordered[1].shortLabel} by <strong className="num text-ink">+{lead.toFixed(1)} pts</strong>
                  </span>
                  <span
                    className={`num font-semibold ${
                      Math.abs(d30) < 0.05 ? "text-muted" : d30 > 0 ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {d30 > 0.05 ? "▲" : d30 < -0.05 ? "▼" : "•"} {Math.abs(d30).toFixed(1)} pts (30d)
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {ordered.map((ticket, i) => {
        const v = avg[ticket.id] ?? 0;
        const d = v - (prev[ticket.id] ?? 0);
        const base23 = ticketBaseline2023(ticket);
        const delta23 = base23 != null ? v - base23 : null;
        const baseKeys = ticket.baseline2023CombinedKeys?.join(" + ");

        return (
          <div key={ticket.id} className="card card-hover relative overflow-hidden p-4">
            <span className="absolute inset-y-0 left-0 w-1" style={{ background: ticket.color }} />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="kicker">{i === 0 ? "Leads avg" : `No. ${i + 1}`}</p>
                <p className="mt-0.5 truncate font-bold">{ticket.shortLabel}</p>
                <span
                  className="mt-1 inline-flex items-center rounded-[3px] px-1.5 py-px text-[10px] font-bold tracking-wider text-white"
                  style={{ background: ticket.color }}
                >
                  {ticket.partyCode}
                </span>
              </div>
              <div className="shrink-0 text-right">
                <p className="num font-serif text-2xl leading-none font-bold xl:text-3xl" style={{ color: ticket.color }}>
                  {v.toFixed(1)}
                  <span className="text-base">%</span>
                </p>
                <p
                  className={`num mt-1 text-[11px] font-semibold ${
                    Math.abs(d) < 0.05 ? "text-muted" : d > 0 ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {d > 0.05 ? "▲" : d < -0.05 ? "▼" : "•"} {Math.abs(d).toFixed(1)} (30d)
                </p>
              </div>
            </div>
            <AnimatedBar
              value={v}
              max={55}
              color={ticket.color}
              height={7}
              delay={i * 100}
              className="mt-3"
              label={`${ticket.shortLabel} average`}
              marker={
                base23 != null
                  ? { value: base23, label: `2023 ${baseKeys} baseline: ${base23.toFixed(1)}%` }
                  : undefined
              }
            />
            {delta23 != null && baseKeys ? (
              <p className="mt-2 text-[11px] text-muted">
                vs &apos;23 {baseKeys} ({base23!.toFixed(1)}%):{" "}
                <strong className={`num ${delta23 >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                  {delta23 >= 0 ? "+" : "−"}
                  {Math.abs(delta23).toFixed(1)}
                </strong>
              </p>
            ) : i === 0 && ordered[1] ? (
              <p className="mt-2 text-[11px] text-muted">
                Lead: <strong className="num text-ink">+{lead.toFixed(1)} pts</strong>
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-muted">New 2027 ticket</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
