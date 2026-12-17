import { CVR_2027 } from "@/data/polls2027";
import { fmtInt } from "@/lib/format";
import { TbdBadge } from "./ui/TbdBadge";

const STATUS = {
  done: { label: "Completed", dot: "bg-naija", text: "text-emerald-800 bg-emerald-50 border-emerald-200" },
  active: { label: "In progress", dot: "bg-amber-500 animate-pulse", text: "text-amber-800 bg-amber-50 border-amber-200" },
  tbd: { label: "Upcoming", dot: "bg-track border border-ink/20", text: "text-muted bg-white border-rule" },
} as const;

export function CvrTracker() {
  const done = CVR_2027.filter((m) => m.status === "done").length;
  const pct = (done / CVR_2027.length) * 100;

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="kicker">INEC 2027 registration pipeline</p>
          <p className="mt-0.5 font-serif text-lg font-bold sm:text-xl">
            {done} of {CVR_2027.length} milestones complete
          </p>
        </div>
        <span className="num font-serif text-2xl font-bold tabular-nums text-naija">{Math.round(pct)}%</span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-track">
        <div className="h-full rounded-full bg-naija transition-all duration-1000" style={{ width: `${pct}%` }} />
      </div>

      <ol className="relative mt-6 space-y-4 border-l-2 border-rule pl-5">
        {CVR_2027.map((m) => {
          const s = STATUS[m.status];
          const hasValue = m.figure != null || m.status !== "done";

          return (
            <li key={m.label} className="group relative">
              <span
                className={`absolute top-1.5 -left-[27px] h-3 w-3 rounded-full ring-4 ring-white transition-transform group-hover:scale-125 ${s.dot}`}
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{m.label}</p>
                  <p className="text-xs text-muted">{m.detail}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
                  {m.figure != null ? (
                    <strong className="num text-sm font-bold tabular-nums text-ink">{fmtInt(m.figure)}</strong>
                  ) : (
                    m.status !== "done" && <TbdBadge size="sm" />
                  )}

                  {hasValue && (
                    <span className="text-rule select-none" aria-hidden>
                      |
                    </span>
                  )}

                  <span
                    className={`inline-flex min-w-[92px] justify-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${s.text}`}
                  >
                    {s.label}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
