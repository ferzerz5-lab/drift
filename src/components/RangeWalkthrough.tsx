"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from "lucide-react";

const STEPS = [
  {
    step: 1,
    badge: "Earning fees",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "In range and earning trading fees",
    body: "You deposit WETH and USDC into a Base pool with a price range, say $1,420 to $1,680. While market price stays inside those two rails, every trade pays you a slice of the pool fee.",
    priceLabel: "$1,540",
    rangeLabel: "$1,420 to $1,680",
    markerPct: 50,
    bandStartPct: 22,
    bandWidthPct: 56,
    mix: "51% WETH / 49% USDC",
    feeState: "Active: earning trading fees",
    tone: "green" as const,
  },
  {
    step: 2,
    badge: "Near edge",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
    title: "Price moves close to your edge",
    body: "ETH climbs toward $1,665. Most LPs have no idea they are 5% away from losing fee income. Drift watches the live pool tick and flags your position before it crosses.",
    priceLabel: "$1,665",
    rangeLabel: "$1,420 to $1,680",
    markerPct: 74,
    bandStartPct: 22,
    bandWidthPct: 56,
    mix: "8% WETH / 92% USDC",
    feeState: "Warning: within 10% edge buffer",
    tone: "amber" as const,
  },
  {
    step: 3,
    badge: "Earning $0",
    badgeColor: "bg-red-50 text-red-700 border-red-200",
    title: "Out of range and sitting idle at $0",
    body: "Price crosses $1,680 and trades at $1,735. Your position is now 100% USDC and earns zero fees until price falls back or you move the range. Many LPs leave funds idle for days.",
    priceLabel: "$1,735",
    rangeLabel: "$1,420 to $1,680",
    markerPct: 88,
    bandStartPct: 22,
    bandWidthPct: 56,
    mix: "0% WETH / 100% USDC",
    feeState: "Idle: earning $0 in fees",
    tone: "red" as const,
  },
  {
    step: 4,
    badge: "Rebalance ready",
    badgeColor: "bg-blue-50 text-[#0052FF] border-blue-200",
    title: "Drift prepares the move for your wallet",
    body: "Drift calculates a fresh range centered on $1,735 (aligned to the pool tick spacing), simulates the withdrawal on Base mainnet with eth_call, and lines up each step for you to sign.",
    priceLabel: "$1,735",
    rangeLabel: "$1,520 to $1,980",
    markerPct: 68,
    bandStartPct: 40,
    bandWidthPct: 54,
    mix: "50% WETH / 50% USDC",
    feeState: "Back in range: earning fees again",
    tone: "blue" as const,
  },
];

export function RangeWalkthrough() {
  const [active, setActive] = useState(0);
  const current = STEPS[active];

  const markerColor =
    current.tone === "green"
      ? "bg-emerald-600"
      : current.tone === "amber"
        ? "bg-amber-500"
        : current.tone === "red"
          ? "bg-red-600"
          : "bg-[#0052FF]";

  const bandColor =
    current.tone === "green"
      ? "bg-emerald-100 border-emerald-400"
      : current.tone === "amber"
        ? "bg-amber-100 border-amber-400"
        : current.tone === "red"
          ? "bg-slate-200 border-slate-400"
          : "bg-blue-100 border-[#0052FF]";

  return (
    <section id="how-it-works" className="py-16 sm:py-20 border-t border-slate-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono uppercase tracking-wider text-[#0052FF] mb-2">
            How it works
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
            What happens when price leaves your range
          </h2>
          <p className="mt-3 text-slate-600 text-base">
            Step through the exact moment a Base liquidity position stops earning fees and how Drift gets you back into range.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Step selector list */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {STEPS.map((s, idx) => {
              const isSelected = idx === active;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActive(idx)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#0B1220] text-white border-[#0B1220] shadow-xs"
                      : "bg-[#F6F7F9] text-[#0B1220] border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-xs font-mono uppercase tracking-wider ${
                        isSelected ? "text-sky-300" : "text-slate-500"
                      }`}
                    >
                      Step 0{s.step}
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                        isSelected
                          ? "bg-white/10 text-white border-white/20"
                          : s.badgeColor
                      }`}
                    >
                      {s.badge}
                    </span>
                  </div>
                  <p className="font-medium text-sm sm:text-base">{s.title}</p>
                </button>
              );
            })}
          </div>

          {/* Interactive range diagram */}
          <div className="lg:col-span-7 bg-[#F6F7F9] border border-slate-200 rounded-xl p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Example: WETH / USDC 0.05% on Base
                </span>
                <h3 className="text-lg font-semibold text-[#0B1220] mt-0.5">
                  {current.title}
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded border ${current.badgeColor}`}
              >
                {current.tone === "green" && <CheckCircle2 className="w-3.5 h-3.5" />}
                {current.tone === "amber" && <AlertTriangle className="w-3.5 h-3.5" />}
                {current.tone === "red" && <XCircle className="w-3.5 h-3.5" />}
                {current.tone === "blue" && <RefreshCw className="w-3.5 h-3.5" />}
                {current.badge}
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-8">{current.body}</p>

            {/* Price range rail */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">
              <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-3">
                <span>Active range: {current.rangeLabel}</span>
                <span className="font-semibold text-[#0B1220]">
                  Market price: {current.priceLabel}
                </span>
              </div>

              <div className="relative h-12 flex items-center">
                {/* Base full track */}
                <div className="w-full h-2 rounded-full bg-slate-200" />

                {/* Active range band */}
                <div
                  className={`absolute h-6 rounded border-2 transition-all duration-300 ${bandColor}`}
                  style={{
                    left: `${current.bandStartPct}%`,
                    width: `${current.bandWidthPct}%`,
                  }}
                />

                {/* Current market price marker */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300 flex flex-col items-center"
                  style={{ left: `${current.markerPct}%` }}
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 border-white shadow-sm ${markerColor}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500 block">Token mix</span>
                  <span className="font-mono font-medium text-[#0B1220] mt-0.5 block">
                    {current.mix}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Fee status</span>
                  <span className="font-medium text-[#0B1220] mt-0.5 block">
                    {current.feeState}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-500">
                Step {active + 1} of {STEPS.length}
              </span>
              <button
                type="button"
                onClick={() => setActive((prev) => (prev + 1) % STEPS.length)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0052FF] hover:text-[#0045D8] cursor-pointer"
              >
                {active === STEPS.length - 1 ? "Restart walkthrough" : "Next step"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
