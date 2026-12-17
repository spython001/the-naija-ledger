import type { ReactNode } from "react";

export function Tooltip({
  content,
  children,
  side = "top",
  className = "",
}: {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  const pos = side === "top" ? "bottom-full mb-2" : "top-full mt-2";
  return (
    <span className={`group/tt relative inline-flex outline-none ${className}`} tabIndex={0}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-50 ${pos} w-max max-w-[16rem] -translate-x-1/2 rounded-md bg-ink px-2.5 py-1.5 text-center text-[11px] leading-snug font-medium normal-case tracking-normal text-white opacity-0 shadow-lg transition duration-150 group-hover/tt:opacity-100 group-focus/tt:opacity-100`}
      >
        {content}
      </span>
    </span>
  );
}
