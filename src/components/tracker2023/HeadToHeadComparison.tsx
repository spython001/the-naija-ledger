"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, axisTick } from "@/components/charts/ChartFrame";
import { GradeBadge } from "@/components/ui/GradeBadge";
import { SourceLink } from "@/components/ui/SourceLink";
import {
  ACTUALS_2023,
  POLLS_2023_DATA,
  actualAll5National,
  normalizedAll5National,
  scorePolls2023,
} from "@/lib/election2023";
import { fmtDate, fmtInt, fmtPct, fmtPts } from "@/lib/format";
import { PARTY_KEYS_2023, type PartyKey2023, type Poll2023Record } from "@/types/election";

/** Fixed color map keyed by pollster ID so colors never shift when toggling pills. */
const POLLSTER_COLORS: Record<string, string> = {
  "sbm-dec-2022": "#475569", // Slate gray
  "nextier-spd-2023": "#c2410c", // Burnt orange
  "stears-2023": "#0d9488", // Teal
  "noi-anap-feb-2023": "#059669", // Emerald
  "sbm-eie-feb-2023": "#d97706", // Amber
  "bloomberg-premise-2023": "#7c3aed", // Purple
};

const colorForPollster = (id: string) => POLLSTER_COLORS[id] ?? "#64748b";
const DEFAULT_SELECTED = ["sbm-dec-2022", "nextier-spd-2023", "bloomberg-premise-2023"];

type TooltipPayloadItem = {
  dataKey?: unknown;
  name?: unknown;
  value?: unknown;
  color?: string;
};

export function HeadToHeadComparison() {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    DEFAULT_SELECTED.filter((id) => POLLS_2023_DATA.some((p) => p.id === id)),
  );

  const allScores = useMemo(() => scorePolls2023(), []);
  const scoreMap = useMemo(() => new Map(allScores.map((s) => [s.poll.id, s])), [allScores]);
  const actual5 = useMemo(() => actualAll5National(), []);

  const selectedPolls = useMemo(
    () =>
      selectedIds
        .map((id) => POLLS_2023_DATA.find((p) => p.id === id))
        .filter((p): p is Poll2023Record => Boolean(p)),
    [selectedIds],
  );

  const pollById = useMemo(() => new Map(selectedPolls.map((p) => [p.id, p])), [selectedPolls]);

  const togglePoll = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        // Allow deselecting down to 0 (INEC-only view)
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id]; // Rolling cap at 3
      }
      return [...prev, id];
    });
  };

  const chartData = useMemo(() => {
    return PARTY_KEYS_2023.map((k) => {
      const meta = ACTUALS_2023.candidates[k];
      const row: Record<string, string | number> = {
        key: k,
        label: `${meta.shortName} (${meta.partyCode})`,
        shortLabel: meta.partyCode,
        actualColor: meta.color,
        actual: Number(actual5[k].toFixed(1)),
      };
      for (const p of selectedPolls) {
        const norm = normalizedAll5National(p);
        row[p.id] = Number(norm[k].toFixed(1));
      }
      return row;
    });
  }, [actual5, selectedPolls]);

  const rankedSelected = useMemo(
    () =>
      selectedPolls
        .map((p) => scoreMap.get(p.id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .sort((a, b) => a.mae - b.mae),
    [selectedPolls, scoreMap],
  );

  const closest = rankedSelected[0];
  const widest = rankedSelected.length >= 2 ? rankedSelected[rankedSelected.length - 1] : null;

  const renderTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: readonly TooltipPayloadItem[];
    label?: string | number;
  }) => {
    if (!active || !payload?.length) return null;
    const actualEntry = payload.find((p) => p.dataKey === "actual");
    const actualVal = Number(actualEntry?.value ?? 0);

    return (
      <div className="max-w-xs rounded-md bg-ink px-3.5 py-2.5 text-xs text-white shadow-xl">
        <p className="mb-2 font-serif text-sm font-bold text-emerald-300">{label}</p>
        <div className="space-y-2">
          {payload.map((entry) => {
            const key = String(entry.dataKey ?? "");
            const val = Number(entry.value ?? 0);
            const poll = pollById.get(key);
            const delta = poll ? val - actualVal : null;
            const swatch = poll ? colorForPollster(poll.id) : entry.color;
            return (
              <div key={key} className="border-b border-white/10 pb-1.5 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="h-2 w-2 rounded-full" style={{ background: swatch }} />
                    {String(entry.name ?? "")}
                  </span>
                  <span className="num font-bold">
                    {val.toFixed(1)}%
                    {delta != null && (
                      <span className={`ml-1.5 text-[11px] ${delta > 0 ? "text-red-300" : "text-sky-300"}`}>
                        ({fmtPts(delta)})
                      </span>
                    )}
                  </span>
                </div>
                {poll && (
                  <p className="mt-0.5 text-[10px] text-white/65">
                    n={fmtInt(poll.sampleSize)} · ±{poll.marginOfError}% MoE · {poll.fieldDates} (
                    {fmtDate(poll.publishDate)})
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="card space-y-5 p-5 sm:p-6">
      {/* Selector row */}
      <div className="flex flex-col gap-2 border-b border-rule pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="kicker text-naija">
            Select up to 3 pollsters ({selectedPolls.length}/3 active)
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Each pollster keeps a fixed color across pills, bars, and legend. Deselect all to view INEC certified
            results alone.
          </p>
        </div>
        {selectedPolls.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="self-start text-xs font-bold text-muted hover:text-ink hover:underline sm:self-auto"
          >
            Clear selection
          </button>
        )}
      </div>

      {/* Fixed-color pollster pills */}
      <div className="flex flex-wrap gap-2">
        {POLLS_2023_DATA.map((p) => {
          const active = selectedIds.includes(p.id);
          const color = colorForPollster(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePoll(p.id)}
              aria-pressed={active}
              className={`chip cursor-pointer ${
                active
                  ? "border-transparent text-white shadow-xs"
                  : "border-rule bg-white text-muted hover:border-ink/40 hover:text-ink"
              }`}
              style={active ? { background: color } : undefined}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: active ? "#fff" : color }}
                aria-hidden
              />
              {p.pollsterName}
            </button>
          );
        })}
      </div>

      {/* Closest vs Widest callout cards — graceful empty/single states */}
      {selectedPolls.length === 0 ? (
        <div className="rounded-md border border-dashed border-rule bg-paper/60 px-4 py-3 text-xs text-muted">
          Showing <strong className="text-ink">INEC Certified 2023</strong> results only. Select 1 to 3 pollsters above
          to compare accuracy and highlight the closest call vs. widest miss.
        </div>
      ) : selectedPolls.length === 1 && closest ? (
        <div className="group flex items-center justify-between gap-3 rounded-md border border-rule bg-paper/60 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-wider text-muted uppercase">Selected Pollster vs. INEC</p>
            <SourceLink href={closest.poll.sourceUrl} className="mt-0.5 truncate text-sm">
              {closest.poll.pollsterName}
            </SourceLink>
            <p className="num text-[11px] text-muted">
              n={fmtInt(closest.poll.sampleSize)} · ±{closest.poll.marginOfError}% MoE · {closest.poll.fieldDates}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="text-right">
              <p className="num font-serif text-lg font-bold text-ink">±{closest.mae.toFixed(1)} pts</p>
              <p className="text-[10px] text-muted">avg. error</p>
            </div>
            <GradeBadge grade={closest.grade} size={32} />
          </div>
        </div>
      ) : closest && widest ? (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="group flex items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">Closest to INEC</p>
              <SourceLink href={closest.poll.sourceUrl} className="mt-0.5 truncate text-sm">
                {closest.poll.pollsterName}
              </SourceLink>
              <p className="num text-[11px] text-muted">
                n={fmtInt(closest.poll.sampleSize)} · ±{closest.poll.marginOfError}% MoE · {closest.poll.fieldDates}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="text-right">
                <p className="num font-serif text-lg font-bold text-emerald-900">±{closest.mae.toFixed(1)} pts</p>
                <p className="text-[10px] text-emerald-800">avg. error</p>
              </div>
              <GradeBadge grade={closest.grade} size={32} />
            </div>
          </div>

          <div className="group flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50/50 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider text-red-800 uppercase">Widest Miss</p>
              <SourceLink href={widest.poll.sourceUrl} className="mt-0.5 truncate text-sm">
                {widest.poll.pollsterName}
              </SourceLink>
              <p className="num text-[11px] text-muted">
                n={fmtInt(widest.poll.sampleSize)} · ±{widest.poll.marginOfError}% MoE · {widest.poll.fieldDates}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="text-right">
                <p className="num font-serif text-lg font-bold text-red-800">±{widest.mae.toFixed(1)} pts</p>
                <p className="text-[10px] text-red-700">avg. error</p>
              </div>
              <GradeBadge grade={widest.grade} size={32} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Grouped Bar Chart (all 5 parties) */}
      <div className="min-w-0">
        <ChartFrame height={320}>
          <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }} barCategoryGap="18%">
            <CartesianGrid vertical={false} stroke="#e3ded3" />
            <XAxis
              dataKey="shortLabel"
              tick={{ ...axisTick, fontWeight: 700, fill: "#141414" }}
              axisLine={{ stroke: "#141414" }}
              tickLine={false}
            />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" domain={[0, "auto"]} />
            <Tooltip content={renderTooltip} cursor={{ fill: "rgba(20,20,20,0.04)" }} />
            <Bar dataKey="actual" name="INEC Certified 2023" fill="#141414" radius={[3, 3, 0, 0]} animationDuration={750}>
              {chartData.map((d) => (
                <Cell key={String(d.key)} fill={String(d.actualColor)} />
              ))}
            </Bar>
            {selectedPolls.map((p, i) => (
              <Bar
                key={p.id}
                dataKey={p.id}
                name={p.pollsterName}
                fill={colorForPollster(p.id)}
                radius={[3, 3, 0, 0]}
                animationDuration={800}
                animationBegin={80 * (i + 1)}
              />
            ))}
          </BarChart>
        </ChartFrame>

        {/* Custom left-to-right legend matching exact bar order */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-ink">
            <span className="inline-flex h-2.5 w-6 overflow-hidden rounded-[2px]" aria-hidden>
              <span className="flex-1 bg-[#1f5fbf]" />
              <span className="flex-1 bg-[#cf2e2e]" />
              <span className="flex-1 bg-[#17944a]" />
              <span className="flex-1 bg-[#de8600]" />
            </span>
            INEC Certified 2023 (party colors)
          </span>
          {selectedPolls.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5 font-medium text-ink">
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{ background: colorForPollster(p.id) }}
                aria-hidden
              />
              {p.pollsterName}
            </span>
          ))}
        </div>
      </div>

      {/* Compact side-by-side table for exact numbers */}
      <div className="overflow-x-auto border-t border-rule pt-4">
        <table className="w-full min-w-[460px] text-xs">
          <thead>
            <tr className="border-b border-rule text-left text-muted">
              <th className="py-2 pr-3 font-semibold">Party / Ticket</th>
              <th className="px-3 py-2 text-right font-semibold text-ink">INEC Actual</th>
              {selectedPolls.map((p) => (
                <th key={p.id} className="group px-3 py-2 text-right font-semibold">
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ background: colorForPollster(p.id) }}
                  />
                  <SourceLink href={p.sourceUrl} className="text-xs">
                    {p.pollsterName}
                  </SourceLink>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {PARTY_KEYS_2023.map((k: PartyKey2023) => {
              const meta = ACTUALS_2023.candidates[k];
              const act = actual5[k];
              return (
                <tr key={k} className="hover:bg-paper">
                  <td className="py-2 pr-3 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                      {meta.shortName} ({meta.partyCode})
                    </span>
                  </td>
                  <td className="num px-3 py-2 text-right font-bold">{fmtPct(act)}</td>
                  {selectedPolls.map((p) => {
                    const pred = normalizedAll5National(p)[k];
                    const diff = pred - act;
                    return (
                      <td key={p.id} className="num px-3 py-2 text-right">
                        <span className="font-semibold">{fmtPct(pred)}</span>{" "}
                        <span className={`text-[11px] font-bold ${diff > 0 ? "text-red-700" : "text-blue-700"}`}>
                          ({fmtPts(diff)})
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
