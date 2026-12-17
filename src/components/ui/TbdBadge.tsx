import { Tooltip } from "./Tooltip";

export function TbdBadge({
  note = "To be updated upon INEC release",
  size = "md",
}: {
  note?: string;
  size?: "sm" | "md";
}) {
  const sz = size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";
  return (
    <Tooltip content={note}>
      <span
        className={`inline-flex cursor-help items-center gap-1 rounded-full border border-amber-300 bg-amber-50 font-bold tracking-wider text-amber-800 uppercase transition hover:border-amber-400 hover:bg-amber-100 ${sz}`}
      >
        <span className="inline-block animate-hourglass" aria-hidden>
          ⏳
        </span>
        TBD
      </span>
    </Tooltip>
  );
}
