import { CANDIDATES, PARTIES, type CandidateId, type PartyCode, type Year } from "@/data/candidates";
import { Tooltip } from "./Tooltip";

export function PartyBadge({ party, size = "md" }: { party: PartyCode; size?: "sm" | "md" }) {
  const p = PARTIES[party];
  const sz = size === "sm" ? "px-1.5 py-px text-[10px]" : "px-2 py-0.5 text-[11px]";
  return (
    <Tooltip content={p.name}>
      <span
        className={`inline-flex items-center rounded-[3px] font-bold tracking-wider text-white transition hover:scale-105 hover:brightness-110 ${sz}`}
        style={{ background: p.color }}
      >
        {p.code}
      </span>
    </Tooltip>
  );
}

export function CandidateLabel({
  id,
  year,
  full = false,
  badge = true,
}: {
  id: CandidateId;
  year: Year;
  full?: boolean;
  badge?: boolean;
}) {
  const c = CANDIDATES[id];
  const party = c.party[year];
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PARTIES[party].color }} />
      <span className="font-semibold">{full ? c.name : c.short}</span>
      {badge && <PartyBadge party={party} size="sm" />}
    </span>
  );
}
