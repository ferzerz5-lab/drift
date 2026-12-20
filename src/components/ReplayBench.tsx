"use client";

import { useState } from "react";
import { RotateCcw, ChevronRight, X } from "lucide-react";
import { TickRuler, type RulerTone } from "@/components/TickRuler";

interface ReplayStep {
  step: number;
  time: string;
  price: number;
  minPrice: number;
  maxPrice: number;
  wethPct: number;
  usdcPct: number;
  headline: string;
  detail: string;
  tone: RulerTone;
}

const REPLAY_STEPS: ReplayStep[] = [
  {
    step: 1,
    time: "09:00 UTC",
    price: 1540,
    minPrice: 1420,
    maxPrice: 1680,
    wethPct: 51,
    usdcPct: 49,
    headline: "Position opened in range",
    detail:
      "Position opened in WETH/USDC 0.05% from $1,420 to $1,680. Both tokens active and earning trading fees.",
    tone: "in_range",
  },
  {
    step: 2,
    time: "13:15 UTC",
    price: 1668,
    minPrice: 1420,
    maxPrice: 1680,
    wethPct: 7,
    usdcPct: 93,
    headline: "ETH rallies 8.3% into edge buffer",
    detail:
      "ETH rallies 8.3%. Price enters your 10% edge warning buffer. Drift flags the position before it leaves range.",
    tone: "near_edge",
  },
  {
    step: 3,
    time: "15:40 UTC",
    price: 1745,
    minPrice: 1420,
    maxPrice: 1680,
    wethPct: 0,
    usdcPct: 100,
    headline: "Crossed $1,680, earning $0",
    detail:
      "Price crosses $1,680. Position is now 100% USDC and earns $0 on every swap in the pool.",
    tone: "out_of_range",
  },
  {
    step: 4,
    time: "16:00 UTC",
    price: 1745,
    minPrice: 1520,
    maxPrice: 1980,
    wethPct: 50,
    usdcPct: 50,
    headline: "48-hour outcome comparison",
    detail:
      "Compare what happens over the next 48 hours depending on whether you run Drift's rebalance move.",
    tone: "in_range",
  },
];

export function ReplayBench({ onExit }: { onExit: () => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rebalanceOn, setRebalanceOn] = useState(true);

  const cur = REPLAY_STEPS[stepIdx];
  const isStep4 = cur.step === 4;
  const activeMin = isStep4 && !rebalanceOn ? 1420 : cur.minPrice;
  const activeMax = isStep4 && !rebalanceOn ? 1680 : cur.maxPrice;
  const activeTone: RulerTone =
    isStep4 && !rebalanceOn ? "out_of_range" : cur.tone;
  const activeWeth = isStep4 && !rebalanceOn ? 0 : cur.wethPct;
  const activeUsdc = isStep4 && !rebalanceOn ? 100 : cur.usdcPct;

  return (
    <section
      aria-label="Simulated Price Move Replay"
      className="rounded-2xl border border-[#D6DBE2] bg-white shadow-[0_12px_36px_rgba(17,19,24,0.06)] overflow-hidden"
    >
      {/* Top Banner */}
      <div className="px-5 py-4 bg-[#0E1014] text-[#F4F5F3] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-md bg-[#D94A26] text-white px-2.5 py-1 text-[11px] font-mono-tabular font-semibold uppercase tracking-wider">
            SIMULATED REPLAY
          </span>
          <span className="text-xs sm:text-sm text-[#D1D5DB]">
            Walkthrough only. Turn off anytime to return to live Base mainnet
            data.
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3A4150] bg-[#161920] px-3.5 min-h-[40px] text-xs sm:text-sm font-medium text-[#F4F5F3] hover:bg-[#1F242E] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Turn Replay Off</span>
        </button>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E0E3E7]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111318]">
              WETH / USDC Out-of-Range Price Move Replay
            </h2>
            <p className="mt-1 text-sm text-[#4B5563]">
              Step {cur.step} of 4 · {cur.time} · ETH Spot $
              {cur.price.toLocaleString("en-US")}
            </p>
          </div>

          {/* High-contrast WCAG AA Rebalance Toggle (>= 6.4:1 contrast) */}
          <button
            type="button"
            onClick={() => setRebalanceOn((v) => !v)}
            aria-pressed={rebalanceOn}
            className={`inline-flex items-center gap-2 rounded-full px-4 min-h-[44px] text-sm font-mono-tabular font-semibold transition-colors cursor-pointer ${
              rebalanceOn
                ? "bg-[#0A5C3A] text-white hover:bg-[#084B2F]"
                : "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
            }`}
          >
            <span>Rebalance step: {rebalanceOn ? "ON" : "OFF"}</span>
          </button>
        </div>

        {/* Stepper Buttons */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {REPLAY_STEPS.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`rounded-xl border px-3.5 py-2.5 text-left min-h-[54px] transition-colors cursor-pointer ${
                idx === stepIdx
                  ? "bg-[#111318] text-white border-[#111318]"
                  : "bg-[#F4F5F3] text-[#111318] border-[#E0E3E7] hover:border-[#B8C0CC]"
              }`}
            >
              <div
                className={`text-[11px] font-mono-tabular ${
                  idx === stepIdx ? "text-[#A6AFBE]" : "text-[#4B5563]"
                }`}
              >
                {s.time} · ${s.price.toLocaleString("en-US")}
              </div>
              <div className="text-xs sm:text-sm font-semibold mt-0.5 truncate">
                Step {s.step}
              </div>
            </button>
          ))}
        </div>

        {/* Ruler + Outcome */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-5">
            <TickRuler
              minPrice={activeMin}
              maxPrice={activeMax}
              currentPrice={cur.price}
              status={activeTone}
              minLabel={`$${activeMin.toLocaleString("en-US")}`}
              maxLabel={`$${activeMax.toLocaleString("en-US")}`}
              currentLabel={`ETH $${cur.price.toLocaleString("en-US")}`}
            />
            <div className="mt-4 pt-3.5 border-t border-[#E0E3E7] flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
              <span className="text-[#4B5563]">
                Token mix:{" "}
                <strong className="text-[#111318]">
                  {activeWeth}% WETH / {activeUsdc}% USDC
                </strong>
              </span>
              <span
                className={`font-semibold ${
                  activeTone === "out_of_range"
                    ? "text-[#C92A2A]"
                    : activeTone === "near_edge"
                      ? "text-[#B45309]"
                      : "text-[#0D7A4D]"
                }`}
              >
                {activeTone === "out_of_range"
                  ? "Out of range ($0 fees)"
                  : activeTone === "near_edge"
                    ? "Near edge warning"
                    : "In range (earning fees)"}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {isStep4 ? (
              <div
                className={`rounded-xl border p-5 ${
                  rebalanceOn
                    ? "border-[#0D7A4D]/30 bg-[#0D7A4D]/5"
                    : "border-[#C92A2A]/30 bg-[#C92A2A]/5"
                }`}
              >
                <div className="text-xs font-mono-tabular uppercase tracking-wider font-semibold text-[#111318]">
                  {rebalanceOn
                    ? "Rebalanced and earning fees again"
                    : "Left idle earning $0"}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#374151]">
                  {rebalanceOn
                    ? "With Rebalance step ON, your liquidity moved to $1,520 to $1,980 around the $1,745 price. You collected accrued fees, paid under $0.05 in Base gas, and resumed earning fees on every trade."
                    : "With Rebalance step OFF, your position stayed at $1,420 to $1,680 holding 100% USDC while WETH traded above $1,745. You earned $0 in pool fees for the entire move."}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-5">
                <div className="font-display text-lg font-bold text-[#111318]">
                  {cur.headline}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#374151]">
                  {cur.detail}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStepIdx(0)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D5DD] bg-white px-4 min-h-[42px] text-sm font-medium text-[#111318] hover:border-[#111318] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
              {stepIdx < REPLAY_STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] text-white px-4 min-h-[42px] text-sm font-medium hover:bg-[#1E222B] transition-colors cursor-pointer"
                >
                  <span>Next step</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
