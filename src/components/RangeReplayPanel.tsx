"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Play, RotateCcw, X, XCircle } from "lucide-react";

interface Props {
  onClose: () => void;
}

const REPLAY_STEPS = [
  {
    step: 1,
    time: "09:00 UTC",
    price: "$1,540",
    tick: -202940,
    status: "In range",
    markerPct: 50,
    bandStart: 24,
    bandWidth: 52,
    note: "Position opened in WETH/USDC 0.05% from $1,420 to $1,680. Both tokens active and earning trading fees.",
  },
  {
    step: 2,
    time: "13:15 UTC",
    price: "$1,668",
    tick: -202140,
    status: "Near upper edge",
    markerPct: 73,
    bandStart: 24,
    bandWidth: 52,
    note: "ETH rallies 8.3%. Price enters your 10% edge warning buffer. Drift flags the position before it leaves range.",
  },
  {
    step: 3,
    time: "15:40 UTC",
    price: "$1,745",
    tick: -201690,
    status: "Out of range ($0 fees)",
    markerPct: 88,
    bandStart: 24,
    bandWidth: 52,
    note: "Price crosses $1,680. Position is now 100% USDC and earns $0 on every swap in the pool.",
  },
  {
    step: 4,
    time: "16:00 UTC",
    price: "$1,745",
    tick: -201690,
    status: "Outcome comparison",
    markerPct: 68,
    bandStart: 42,
    bandWidth: 50,
    note: "Compare what happens over the next 48 hours depending on whether you run Drift's rebalance move.",
  },
];

export function RangeReplayPanel({ onClose }: Props) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rebalanceOn, setRebalanceOn] = useState(true);

  const current = REPLAY_STEPS[stepIdx];
  const isFinal = stepIdx === 3;

  const displayBandStart = isFinal && !rebalanceOn ? 24 : current.bandStart;
  const displayBandWidth = isFinal && !rebalanceOn ? 52 : current.bandWidth;
  const displayMarkerPct = isFinal && !rebalanceOn ? 88 : current.markerPct;

  return (
    <div className="bg-amber-50/70 border-2 border-amber-300 rounded-xl p-5 sm:p-6 mb-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-amber-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-200 text-amber-950">
              Simulated Replay
            </span>
            <span className="text-xs text-amber-900">
              Walkthrough only. Turn off anytime to return to live Base mainnet data.
            </span>
          </div>
          <h2 className="text-lg font-semibold text-[#0B1220] mt-2">
            WETH / USDC Out-of-Range Price Move Replay
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-medium text-[#0B1220] hover:bg-amber-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Turn Replay Off
        </button>
      </div>

      {/* Step selector + rebalance switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-5">
        <div className="flex flex-wrap gap-2">
          {REPLAY_STEPS.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                idx === stepIdx
                  ? "bg-[#0B1220] text-white border-[#0B1220]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              Step {s.step}: {s.time}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-1.5">
          <span className="text-xs font-medium text-slate-700">Rebalance step:</span>
          <button
            type="button"
            onClick={() => setRebalanceOn((v) => !v)}
            className={`px-2.5 py-0.5 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
              rebalanceOn
                ? "bg-emerald-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            {rebalanceOn ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* Visual price bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono mb-3">
          <span className="text-slate-600">
            Active LP range:{" "}
            <strong className="text-[#0B1220]">
              {isFinal && rebalanceOn ? "$1,520 to $1,980 (re-centered)" : "$1,420 to $1,680"}
            </strong>
          </span>
          <span className="text-[#0B1220] font-semibold">
            WETH spot: {current.price} (tick {current.tick})
          </span>
        </div>

        <div className="relative h-11 flex items-center my-2">
          <div className="w-full h-2 rounded-full bg-slate-200" />
          <div
            className={`absolute h-6 rounded border-2 transition-all duration-300 ${
              isFinal
                ? rebalanceOn
                  ? "bg-emerald-100 border-emerald-500"
                  : "bg-red-100 border-red-400"
                : stepIdx === 2
                  ? "bg-slate-200 border-slate-400"
                  : stepIdx === 1
                    ? "bg-amber-100 border-amber-400"
                    : "bg-emerald-100 border-emerald-500"
            }`}
            style={{
              left: `${displayBandStart}%`,
              width: `${displayBandWidth}%`,
            }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300"
            style={{ left: `${displayMarkerPct}%` }}
          >
            <div
              className={`w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                isFinal
                  ? rebalanceOn
                    ? "bg-emerald-600"
                    : "bg-red-600"
                  : stepIdx === 2
                    ? "bg-red-600"
                    : stepIdx === 1
                      ? "bg-amber-500"
                      : "bg-emerald-600"
              }`}
            />
          </div>
        </div>

        <p className="text-sm text-slate-700 mt-3">{current.note}</p>

        {isFinal && (
          <div
            className={`mt-4 p-4 rounded-lg border flex items-start gap-3 ${
              rebalanceOn
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-red-50 border-red-200 text-red-950"
            }`}
          >
            {rebalanceOn ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-semibold">
                {rebalanceOn
                  ? "Rebalanced and earning fees again"
                  : "Left idle earning $0"}
              </p>
              <p className="opacity-90">
                {rebalanceOn
                  ? "With Rebalance step ON, your liquidity moved to $1,520 to $1,980 around the $1,745 price. You collected accrued fees, paid under $0.05 in Base gas, and resumed earning fees on every trade."
                  : "With Rebalance step OFF, your position stayed at $1,420 to $1,680 holding 100% USDC while WETH traded above $1,745. You earned $0 in pool fees for the entire move."}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1220] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Step 1
          </button>
          <button
            type="button"
            onClick={() => setStepIdx((i) => (i + 1) % REPLAY_STEPS.length)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052FF] text-white text-xs font-medium hover:bg-[#0045D8] cursor-pointer"
          >
            <Play className="w-3 h-3" />
            {isFinal ? "Replay from Step 1" : `Advance to Step ${stepIdx + 2}`}
          </button>
        </div>
      </div>
    </div>
  );
}
