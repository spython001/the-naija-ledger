import type { ReactNode } from "react";

export function SectionHeading({
  kicker,
  title,
  dek,
  right,
  id,
}: {
  kicker?: string;
  title: string;
  dek?: ReactNode;
  right?: ReactNode;
  id?: string;
}) {
  return (
    <div id={id} className="mb-5 flex scroll-mt-24 flex-col gap-3 border-t-2 border-ink pt-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {kicker && <p className="kicker mb-1 text-naija">{kicker}</p>}
        <h2 className="font-serif text-2xl leading-tight font-bold sm:text-[28px]">{title}</h2>
        {dek && <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{dek}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function PlaceholderPill({ children = "Placeholder data" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink/30 bg-white px-2.5 py-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      {children}
    </span>
  );
}

export function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: string;
}) {
  return (
    <div className="card card-hover relative overflow-hidden p-4">
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent ?? "var(--color-ink)" }} />
      <p className="kicker">{label}</p>
      <div className="num mt-1.5 font-serif text-[28px] leading-none font-bold">{value}</div>
      {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
    </div>
  );
}
