"use client";

export type RulerTone = "in_range" | "near_edge" | "out_of_range";

interface TickRulerProps {
  minPrice: number;
  maxPrice: number;
  currentPrice: number;
  status: RulerTone;
  unitPrefix?: string;
  unitSuffix?: string;
  minLabel?: string;
  maxLabel?: string;
  currentLabel?: string;
  dark?: boolean;
  edgeBufferPct?: number;
  compact?: boolean;
}

export function TickRuler({
  minPrice,
  maxPrice,
  currentPrice,
  status,
  unitPrefix = "$",
  unitSuffix = "",
  minLabel,
  maxLabel,
  currentLabel,
  dark = false,
  edgeBufferPct = 10,
  compact = false,
}: TickRulerProps) {
  // Place active range rails between 22% and 78% of the ruler track
  const rangeStart = 22;
  const rangeEnd = 78;
  const rangeSpan = rangeEnd - rangeStart;

  const span = Math.max(maxPrice - minPrice, 1e-9);
  const ratio = (currentPrice - minPrice) / span;

  let cursorPct: number;
  if (ratio < 0) {
    cursorPct = Math.max(6, rangeStart + Math.max(ratio, -0.5) * 32);
  } else if (ratio > 1) {
    cursorPct = Math.min(94, rangeEnd + Math.min(ratio - 1, 0.5) * 32);
  } else {
    cursorPct = rangeStart + ratio * rangeSpan;
  }

  const bufferWidth = (rangeSpan * Math.min(Math.max(edgeBufferPct, 5), 25)) / 100;

  const statusColor =
    status === "out_of_range"
      ? dark
        ? "#F04438"
        : "#C92A2A"
      : status === "near_edge"
        ? dark
          ? "#F59E0B"
          : "#B45309"
        : dark
          ? "#F26843"
          : "#D94A26";

  const activeFill =
    status === "out_of_range"
      ? dark
        ? "bg-[#F04438]/14"
        : "bg-[#C92A2A]/8"
      : status === "near_edge"
        ? dark
          ? "bg-[#F59E0B]/16"
          : "bg-[#B45309]/10"
        : dark
          ? "bg-[#27C983]/16"
          : "bg-[#0D7A4D]/10";

  const bracketColor =
    status === "out_of_range"
      ? dark
        ? "border-[#F04438]"
        : "border-[#C92A2A]"
      : dark
        ? "border-[#F4F5F3]"
        : "border-[#111318]";

  const fmt = (n: number) =>
    `${unitPrefix}${
      n >= 1000
        ? n.toLocaleString("en-US", { maximumFractionDigits: 2 })
        : n >= 1
          ? n.toLocaleString("en-US", { maximumFractionDigits: 4 })
          : n.toFixed(6).replace(/0+$/, "")
    }${unitSuffix}`;

  return (
    <div className="w-full select-none">
      {/* Top price cursor pill */}
      <div className="relative h-7 mb-1">
        <div
          className="absolute top-0 -translate-x-1/2 transition-all duration-300 ease-out"
          style={{ left: `${Math.min(Math.max(cursorPct, 14), 86)}%` }}
        >
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold whitespace-nowrap shadow-xs"
            style={{
              backgroundColor: statusColor,
              color: "#FFFFFF",
            }}
          >
            <span>{currentLabel || fmt(currentPrice)}</span>
          </span>
        </div>
      </div>

      {/* Ruler track */}
      <div
        className={`relative w-full rounded-lg border overflow-hidden ${
          compact ? "h-10" : "h-12"
        } ${
          dark
            ? "bg-[#161920] border-[#262B36]"
            : "bg-[#F4F5F3] border-[#E0E3E7]"
        }`}
      >
        {/* Background tick graduations */}
        <div
          className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none"
          aria-hidden="true"
        >
          {Array.from({ length: 25 }).map((_, i) => (
            <span
              key={i}
              className={`w-px ${i % 4 === 0 ? "h-4" : "h-2"} ${
                dark ? "bg-[#F4F5F3]/18" : "bg-[#111318]/16"
              }`}
            />
          ))}
        </div>

        {/* Active liquidity range band */}
        <div
          className={`absolute top-1 bottom-1 transition-colors duration-300 ${activeFill}`}
          style={{
            left: `${rangeStart}%`,
            width: `${rangeSpan}%`,
          }}
        >
          {/* Edge buffer warning zones */}
          <div
            className={`absolute left-0 top-0 bottom-0 ${
              dark ? "bg-[#F59E0B]/15" : "bg-[#B45309]/10"
            }`}
            style={{ width: `${(bufferWidth / rangeSpan) * 100}%` }}
          />
          <div
            className={`absolute right-0 top-0 bottom-0 ${
              dark ? "bg-[#F59E0B]/15" : "bg-[#B45309]/10"
            }`}
            style={{ width: `${(bufferWidth / rangeSpan) * 100}%` }}
          />
        </div>

        {/* Left caliper bracket [ */}
        <div
          className={`absolute top-1 bottom-1 w-2 border-l-2 border-t-2 border-b-2 ${bracketColor}`}
          style={{ left: `${rangeStart}%` }}
          aria-hidden="true"
        />
        {/* Right caliper bracket ] */}
        <div
          className={`absolute top-1 bottom-1 w-2 -translate-x-full border-r-2 border-t-2 border-b-2 ${bracketColor}`}
          style={{ left: `${rangeEnd}%` }}
          aria-hidden="true"
        />

        {/* Live spot price needle */}
        <div
          className="absolute top-0.5 bottom-0.5 w-1 -translate-x-1/2 rounded-full transition-all duration-300 ease-out"
          style={{
            left: `${cursorPct}%`,
            backgroundColor: statusColor,
            boxShadow: dark
              ? `0 0 12px ${statusColor}66`
              : `0 0 8px ${statusColor}40`,
          }}
          aria-hidden="true"
        />
      </div>

      {/* Bottom range bound labels */}
      <div
        className={`mt-1.5 flex items-center justify-between text-[11px] font-mono-tabular ${
          dark ? "text-[#A6AFBE]" : "text-[#4B5563]"
        }`}
      >
        <span>Min {minLabel || fmt(minPrice)}</span>
        <span className="hidden sm:inline">Active rails</span>
        <span>Max {maxLabel || fmt(maxPrice)}</span>
      </div>
    </div>
  );
}
