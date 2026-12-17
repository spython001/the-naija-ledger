const intFmt = new Intl.NumberFormat("en-US");

export const fmtInt = (n: number) => intFmt.format(Math.round(n));
export const fmtPct = (n: number, d = 1) => `${n.toFixed(d)}%`;
export const fmtPts = (n: number, d = 1) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(d)}`;

export function fmtCompact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return `${Math.round(n)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Timezone-safe formatting of an ISO date (YYYY-MM-DD). */
export function fmtDate(iso: string, withYear = true): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
}

export function fmtMonth(ts: number): string {
  const dt = new Date(ts);
  return `${MONTHS[dt.getUTCMonth()]} '${String(dt.getUTCFullYear()).slice(2)}`;
}

export const isoToTs = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
