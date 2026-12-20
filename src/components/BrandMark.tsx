import React from "react";

interface BrandMarkProps {
  theme?: "dark" | "light";
}

export function BrandMark({ theme = "dark" }: BrandMarkProps) {
  const textColor = theme === "dark" ? "text-white" : "text-[#0B1220]";
  const subColor = theme === "dark" ? "text-slate-400" : "text-slate-500";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="7"
          fill={theme === "dark" ? "#162033" : "#0B1220"}
        />
        <rect x="6" y="7" width="2.5" height="18" rx="1.25" fill="#94A3B8" />
        <rect x="23.5" y="7" width="2.5" height="18" rx="1.25" fill="#94A3B8" />
        <rect x="9.5" y="14.75" width="13" height="2.5" rx="1.25" fill="#38BDF8" />
        <circle cx="19" cy="16" r="3.5" fill="#0052FF" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
      <span className="flex items-baseline gap-2">
        <span className={`text-[17px] font-semibold tracking-tight ${textColor}`}>
          Drift
        </span>
        <span className={`text-[11px] font-mono uppercase tracking-wider ${subColor}`}>
          Base LP
        </span>
      </span>
    </span>
  );
}
