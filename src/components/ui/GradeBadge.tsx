import { GRADE_STYLE, type Grade } from "@/lib/stats";
import { Tooltip } from "./Tooltip";

export function GradeBadge({ grade, size = 32 }: { grade: Grade; size?: number }) {
  const g = GRADE_STYLE[grade];
  return (
    <Tooltip content={`Grade ${grade} · ${g.label}`}>
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-md font-serif font-black shadow-sm transition-transform duration-200 hover:scale-110 hover:-rotate-6"
        style={{ background: g.bg, color: g.fg, width: size, height: size, fontSize: size * 0.55 }}
      >
        {grade}
      </span>
    </Tooltip>
  );
}
