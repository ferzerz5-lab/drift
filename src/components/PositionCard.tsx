"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Sliders, XCircle } from "lucide-react";
import type { LivePosition } from "@/lib/positions";
import { formatFeeTier, formatNumber } from "@/lib/math";

interface Props {
  position: LivePosition;
  selected: boolean;
  onSelect: (pos: LivePosition) => void;
}

export function PositionCard({ position, selected, onSelect }: Props) {
  const isOor = !position.inRange;
  const isNear = position.status === "near_edge";

  const statusConfig = isOor
    ? {
        label: "OUT OF RANGE (EARNING $0)",
        badge: "bg-red-50 text-red-700 border-red-200",
        dot: "bg-red-600",
        band: "bg-slate-200 border-slate-400",
        icon: XCircle,
      }
    : isNear
      ? {
          label: "NEAR EDGE",
          badge: "bg-amber-50 text-amber-800 border-amber-200",
          dot: "bg-amber-500",
          band: "bg-amber-100 border-amber-400",
          icon: AlertTriangle,
        }
      : {
          label: "IN RANGE (EARNING FEES)",
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-600",
          band: "bg-emerald-100 border-emerald-500",
          icon: CheckCircle2,
        };

  const StatusIcon = statusConfig.icon;

  // Map positionPct (0..100 inside range) onto a visual track where the range sits at [20%..80%]
  const clampedMarkerPct = Math.max(
    4,
    Math.min(96, 20 + (position.positionPct / 100) * 60)
  );

  return (
    <div
      className={`bg-white rounded-xl border transition-all p-5 ${
        selected
          ? "border-[#0052FF] ring-2 ring-[#0052FF]/15"
          : isOor
            ? "border-red-200 hover:border-red-300"
            : "border-slate-200 hover:border-slate-300"
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[#0B1220]">
              {position.pairLabel}
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
              {formatFeeTier(position.fee)}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-50 text-[#0052FF] border border-blue-200">
              {position.protocolLabel}
            </span>
            <a
              href={`https://basescan.org/nft/${position.positionManager}/${position.tokenId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-[#0052FF]"
            >
              #{position.tokenId}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Price shown in {position.priceUnitLabel} | Pool tick {position.currentTick.toLocaleString("en-US")}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-1 rounded border ${statusConfig.badge}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          {statusConfig.label}
        </span>
      </div>

      {/* Price range bar */}
      <div className="bg-[#F6F7F9] border border-slate-200 rounded-lg p-3.5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono mb-2">
          <span className="text-slate-600">
            Min: <strong className="text-[#0B1220]">{formatNumber(position.minPrice)}</strong>
          </span>
          <span className="text-[#0B1220] font-semibold">
            Current: {formatNumber(position.currentPrice)}
          </span>
          <span className="text-slate-600">
            Max: <strong className="text-[#0B1220]">{formatNumber(position.maxPrice)}</strong>
          </span>
        </div>

        <div className="relative h-8 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-slate-200" />
          <div
            className={`absolute h-4 rounded border ${statusConfig.band}`}
            style={{ left: "20%", width: "60%" }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
            style={{ left: `${clampedMarkerPct}%` }}
            title={`Current price: ${formatNumber(position.currentPrice)}`}
          >
            <div className={`w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${statusConfig.dot}`} />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
          <span>
            {isOor
              ? "Price is outside your active range rails."
              : `${Math.max(0, position.distanceToEdgePct).toFixed(1)}% inside nearest range edge.`}
          </span>
          <span className="font-mono">
            Ticks [{position.tickLower}, {position.tickUpper}]
          </span>
        </div>
      </div>

      {/* Balances & uncollected fees */}
      <div className="grid sm:grid-cols-2 gap-3 mb-4 text-xs">
        <div className="p-3 rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span>Current token mix</span>
            <span className="font-mono font-medium text-[#0B1220]">
              {position.token0SharePct}% {position.token0.symbol} / {position.token1SharePct}%{" "}
              {position.token1.symbol}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden flex mb-2">
            <div
              className="bg-[#0052FF] h-full"
              style={{ width: `${position.token0SharePct}%` }}
            />
            <div
              className="bg-sky-400 h-full"
              style={{ width: `${position.token1SharePct}%` }}
            />
          </div>
          <p className="font-mono text-[11px] text-slate-700 tabular-nums">
            {formatNumber(position.amount0, 5)} {position.token0.symbol} +{" "}
            {formatNumber(position.amount1, 5)} {position.token1.symbol}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-slate-200 bg-white">
          <span className="text-slate-500 block mb-1.5">Uncollected fees ready to claim</span>
          <p className="font-mono text-xs font-medium text-[#0B1220] tabular-nums">
            {formatNumber(position.uncollectedFee0, 6)} {position.token0.symbol}
          </p>
          <p className="font-mono text-xs font-medium text-[#0B1220] tabular-nums">
            {formatNumber(position.uncollectedFee1, 6)} {position.token1.symbol}
          </p>
        </div>
      </div>

      {/* Action */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
        <span className="text-xs text-slate-500">
          {isOor
            ? "Recommended: simulate and move into a centered range."
            : "You can still test a tighter or wider range with eth_call."}
        </span>
        <button
          type="button"
          onClick={() => onSelect(position)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            isOor
              ? "bg-[#0052FF] hover:bg-[#0045D8] text-white"
              : "bg-[#0B1220] hover:bg-slate-800 text-white"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          {selected ? "Selected in Planner" : "Plan & simulate rebalance"}
        </button>
      </div>
    </div>
  );
}
