"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  Fuel,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  ArrowDiscLink,
  DriftLockup,
  QuicknodeBadge,
} from "@/components/BrandMark";
import { FloatingNav } from "@/components/FloatingNav";
import { Reveal } from "@/components/Reveal";
import { TickRuler, type RulerTone } from "@/components/TickRuler";
import {
  DEMO_WALLETS,
  FALLBACK_PULSE,
  type PulseData,
} from "@/lib/drift-types";

interface StoryStep {
  step: number;
  tag: string;
  headline: string;
  body: string;
  minPrice: number;
  maxPrice: number;
  currentPrice: number;
  wethPct: number;
  usdcPct: number;
  feeStatus: string;
  tone: RulerTone;
}

const STORY_STEPS: StoryStep[] = [
  {
    step: 1,
    tag: "Earning fees",
    headline: "In range and earning trading fees",
    body: "You deposit WETH and USDC into a Base pool with a price range, say $1,420 to $1,680. While market price stays inside those two rails, every trade pays you a slice of the pool fee.",
    minPrice: 1420,
    maxPrice: 1680,
    currentPrice: 1540,
    wethPct: 51,
    usdcPct: 49,
    feeStatus: "Active: earning trading fees",
    tone: "in_range",
  },
  {
    step: 2,
    tag: "Near edge",
    headline: "Price moves close to your edge",
    body: "ETH climbs toward $1,665. Most LPs have no idea they are 5% away from losing fee income. Drift watches the live pool tick and flags your position before it crosses.",
    minPrice: 1420,
    maxPrice: 1680,
    currentPrice: 1665,
    wethPct: 8,
    usdcPct: 92,
    feeStatus: "Warning: within 10% edge buffer",
    tone: "near_edge",
  },
  {
    step: 3,
    tag: "Earning $0",
    headline: "Out of range and sitting idle at $0",
    body: "Price crosses $1,680 and trades at $1,735. Your position is now 100% USDC and earns zero fees until price falls back or you move the range. Many LPs leave funds idle for days.",
    minPrice: 1420,
    maxPrice: 1680,
    currentPrice: 1735,
    wethPct: 0,
    usdcPct: 100,
    feeStatus: "Idle: earning $0 in fees",
    tone: "out_of_range",
  },
  {
    step: 4,
    tag: "Rebalance ready",
    headline: "Drift prepares the move for your wallet",
    body: "Drift calculates a fresh range centered on $1,735 (aligned to the pool tick spacing), simulates the withdrawal on Base mainnet with eth_call, and lines up each step for you to sign.",
    minPrice: 1520,
    maxPrice: 1980,
    currentPrice: 1735,
    wethPct: 50,
    usdcPct: 50,
    feeStatus: "Back in range: earning fees again",
    tone: "in_range",
  },
];

const REBALANCE_SEQUENCE = [
  {
    num: "00",
    label: "eth_call simulation",
    detail: "Dry-runs withdrawal against live Base state before your wallet opens.",
  },
  {
    num: "01",
    label: "Withdraw & collect",
    detail: "Removes idle liquidity and claims accrued pool fees to your wallet.",
  },
  {
    num: "02",
    label: "Approve swap",
    detail: "Grants exact allowance for the rebalance portion to SwapRouter02.",
  },
  {
    num: "03",
    label: "Swap ~50%",
    detail: "Balances both tokens to match the new centered tick range.",
  },
  {
    num: "04",
    label: "Approve new range",
    detail: "Authorizes the Position Manager for your fresh deposit amounts.",
  },
  {
    num: "05",
    label: "Mint fresh LP NFT",
    detail: "Opens your tick-aligned position around spot price to earn fees again.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Does Drift ever hold my funds or ask for my private key?",
    a: "Never. Drift only reads public Base mainnet data and prepares the exact contract calls. Your own browser wallet (MetaMask, Coinbase Wallet, Rabby, or any EIP-1193 wallet) signs every step.",
  },
  {
    q: "Which Base protocols does Drift read?",
    a: "Drift reads live active liquidity NFTs from both Uniswap v3 and Aerodrome Slipstream on Base mainnet, showing your price range, live token split, and uncollected fees.",
  },
  {
    q: "Can I try Drift right now without connecting a wallet or spending money?",
    a: "Yes. Open the desk and click either verified live Base LP wallet button to inspect real onchain positions and run real eth_call rebalance simulations for $0.",
  },
  {
    q: "How does Quicknode power Drift?",
    a: "Quicknode Base RPC delivers fast, reliable contract reads and eth_call simulations, and Quicknode Streams or Webhooks can push live pool Swap, Mint, and Burn events to /api/webhooks/quicknode.",
  },
];

export function HomePageClient() {
  const [pulse, setPulse] = useState<PulseData>(FALLBACK_PULSE);
  const [refreshing, setRefreshing] = useState(false);
  const [heroWidthPct, setHeroWidthPct] = useState<number>(15);
  const [storyIndex, setStoryIndex] = useState<number>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const fetchPulse = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/pulse", { cache: "no-store" });
      const json = await res.json();
      if (json?.ok && json?.data) {
        setPulse(json.data);
      }
    } catch {
      // Keep fallback or last known live pulse
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPulse();
  }, [fetchPulse]);

  const activeStep = STORY_STEPS[storyIndex];
  const heroMin = Math.round(pulse.ethPriceUsd * (1 - heroWidthPct / 100));
  const heroMax = Math.round(pulse.ethPriceUsd * (1 + heroWidthPct / 100));

  return (
    <div className="min-h-screen bg-[#F4F5F3] text-[#111318]">
      <FloatingNav />

      {/* HERO BAND - Light Mineral + Live Product Instrument */}
      <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-24 px-4 sm:px-6 tick-grid-light border-b border-[#E0E3E7]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Confident Display Copy & Primary CTAs */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6DBE2] bg-white px-3.5 py-1.5 text-xs font-mono-tabular font-medium text-[#111318] mb-6">
              <span
                className="w-2 h-2 rounded-full bg-[#0D7A4D] animate-live-dot"
                aria-hidden="true"
              />
              <span>Live on Base Mainnet: Uniswap v3 + Aerodrome Slipstream</span>
            </div>

            <h1 className="font-display text-[38px] sm:text-[50px] lg:text-[56px] font-bold leading-[1.03] tracking-[-0.035em] text-[#111318]">
              Stop letting Base LP positions sit out of range earning $0.
            </h1>

            <p className="mt-5 text-[17px] sm:text-[18px] leading-[1.6] text-[#374151] max-w-xl">
              Drift watches your real liquidity positions on Base, flags the ones
              that drift outside your price range, and prepares the full
              rebalance move for your wallet to sign.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ArrowDiscLink href="/app" variant="dark" size="md">
                Open Live Rebalance Desk
              </ArrowDiscLink>
              <Link
                href={`/app?wallet=${DEMO_WALLETS.outOfRange}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#D0D5DD] bg-white px-5 min-h-[48px] text-[15px] font-medium text-[#111318] hover:border-[#111318] hover:bg-[#F9FAFB] transition-colors"
              >
                <span>Inspect live out-of-range wallet</span>
                <ArrowUpRight className="w-4 h-4 text-[#4B5563]" />
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E0E3E7] flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs sm:text-[13px] text-[#4B5563] leading-relaxed">
                <strong className="font-semibold text-[#111318]">
                  Zero custody. Zero private keys.
                </strong>{" "}
                Live RPC reads,{" "}
                <code className="font-mono-tabular text-[#111318]">
                  eth_call
                </code>{" "}
                simulation, wallet-signed steps.
              </div>
              <QuicknodeBadge variant="light" />
            </div>
          </div>

          {/* Right: Real Product UI in Code - Live Base Tick Bench */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#D6DBE2] bg-white shadow-[0_20px_50px_rgba(17,19,24,0.08)] overflow-hidden">
              {/* Instrument Header */}
              <div className="px-5 py-4 bg-[#0E1014] text-[#F4F5F3] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono-tabular uppercase tracking-[0.1em] text-[#A6AFBE]">
                    Live Base Mainnet Pulse
                  </div>
                  <div className="font-display text-base font-semibold tracking-[-0.02em] mt-0.5">
                    WETH / USDC 0.05% Reference Pool
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A5C3A] text-white px-2.5 py-1 text-[11px] font-mono-tabular font-semibold tracking-wider">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#27C983] animate-live-dot"
                    aria-hidden="true"
                  />
                  LIVE
                </span>
              </div>

              {/* Instrument Body */}
              <div className="p-5 sm:p-6">
                {/* Primary Telemetry Strip */}
                <div className="grid grid-cols-2 gap-3 pb-5 border-b border-[#E0E3E7]">
                  <div className="rounded-xl bg-[#F4F5F3] border border-[#E0E3E7] p-3.5">
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563]">
                      ETH Spot Price
                    </div>
                    <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#111318]">
                      $
                      {pulse.ethPriceUsd.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F4F5F3] border border-[#E0E3E7] p-3.5">
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563]">
                      Live Pool Tick
                    </div>
                    <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#111318]">
                      {pulse.wethUsdcTick.toLocaleString("en-US")}
                    </div>
                  </div>
                </div>

                {/* Interactive Range Preview */}
                <div className="py-5 border-b border-[#E0E3E7]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-[#111318]">
                      Preview centered range rails
                    </span>
                    <div
                      className="inline-flex rounded-lg border border-[#E0E3E7] bg-[#F4F5F3] p-0.5"
                      role="group"
                      aria-label="Preview range width"
                    >
                      {[5, 15, 30].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setHeroWidthPct(w)}
                          className={`px-2.5 min-h-[32px] rounded-md text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                            heroWidthPct === w
                              ? "bg-[#111318] text-white"
                              : "text-[#4B5563] hover:text-[#111318]"
                          }`}
                        >
                          ±{w}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <TickRuler
                    minPrice={heroMin}
                    maxPrice={heroMax}
                    currentPrice={pulse.ethPriceUsd}
                    status="in_range"
                    minLabel={`$${heroMin.toLocaleString("en-US")}`}
                    maxLabel={`$${heroMax.toLocaleString("en-US")}`}
                    currentLabel={`Spot $${pulse.ethPriceUsd.toFixed(0)}`}
                  />
                </div>

                {/* Chain Metadata Footer */}
                <div className="pt-4 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-[11px] font-mono-tabular text-[#4B5563]">
                      Latest Base block
                    </div>
                    <div className="font-mono-tabular font-semibold text-[#111318] mt-0.5">
                      #{Number(pulse.blockNumber).toLocaleString("en-US")}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-mono-tabular text-[#4B5563]">
                      Gas price
                    </div>
                    <div className="font-mono-tabular font-semibold text-[#111318] mt-0.5">
                      {pulse.gasPriceGwei.toFixed(3)} gwei
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-mono-tabular text-[#4B5563]">
                      RPC transport
                    </div>
                    <div className="font-mono-tabular font-semibold text-[#111318] mt-0.5 truncate">
                      {pulse.rpc.providerLabel}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/app?wallet=${DEMO_WALLETS.outOfRange}`}
                  className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] px-4 min-h-[46px] text-sm font-medium text-[#111318] hover:border-[#111318] hover:bg-white transition-colors"
                >
                  <span>See a real out-of-range Base position now</span>
                  <ChevronRight className="w-4 h-4 text-[#D94A26] shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1 - Interactive 4-Step Range Story (White Band) */}
      <section
        id="how-it-works"
        className="scroll-mt-24 py-20 sm:py-28 px-4 sm:px-6 bg-white border-b border-[#E0E3E7]"
      >
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="max-w-2xl">
              <div className="text-xs font-mono-tabular uppercase tracking-[0.12em] text-[#D94A26] font-semibold">
                How concentrated liquidity breaks
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-[42px] font-bold leading-[1.08] text-[#111318]">
                What happens when price leaves your range
              </h2>
              <p className="mt-3 text-base sm:text-[17px] text-[#4B5563] leading-relaxed">
                Step through the exact moment a Base liquidity position stops
                earning fees and how Drift gets you back into range.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="mt-10 rounded-2xl border border-[#E0E3E7] bg-[#F4F5F3] p-4 sm:p-6 lg:p-8">
              {/* Step Selector Tabs */}
              <div
                className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
                role="tablist"
                aria-label="Range walkthrough steps"
              >
                {STORY_STEPS.map((s, idx) => {
                  const active = idx === storyIndex;
                  return (
                    <button
                      key={s.step}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStoryIndex(idx)}
                      className={`text-left rounded-xl border px-4 py-3 min-h-[56px] transition-all cursor-pointer ${
                        active
                          ? "bg-[#111318] text-[#F4F5F3] border-[#111318] shadow-xs"
                          : "bg-white text-[#111318] border-[#E0E3E7] hover:border-[#B8C0CC]"
                      }`}
                    >
                      <div
                        className={`text-[11px] font-mono-tabular uppercase tracking-wider ${
                          active ? "text-[#A6AFBE]" : "text-[#4B5563]"
                        }`}
                      >
                        Step {s.step} of 4
                      </div>
                      <div className="mt-0.5 font-display text-sm sm:text-[15px] font-semibold">
                        {s.tag}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Bench */}
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left Narrative Card */}
                <div className="lg:col-span-5 rounded-xl border border-[#E0E3E7] bg-white p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#4B5563]">
                      Example: WETH / USDC 0.05% on Base
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-bold text-[#111318]">
                      {activeStep.headline}
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#374151]">
                      {activeStep.body}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#E0E3E7] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-mono-tabular text-[#4B5563]">
                      Step {activeStep.step} of 4
                    </span>
                    <div className="flex items-center gap-2">
                      {storyIndex < STORY_STEPS.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setStoryIndex((i) => i + 1)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] text-white px-4 min-h-[42px] text-sm font-medium hover:bg-[#1F242D] transition-colors cursor-pointer"
                        >
                          <span>Next step</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStoryIndex(0)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D5DD] bg-[#F4F5F3] text-[#111318] px-4 min-h-[42px] text-sm font-medium hover:border-[#111318] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restart walkthrough</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Live Tick Ruler & Mix Readout */}
                <div className="lg:col-span-7 rounded-xl border border-[#E0E3E7] bg-white p-6 flex flex-col justify-between gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono-tabular text-[#4B5563]">
                        Active range:
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-[#111318]">
                        ${activeStep.minPrice.toLocaleString("en-US")} – $
                        {activeStep.maxPrice.toLocaleString("en-US")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono-tabular text-[#4B5563]">
                        Market price:
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-[#111318]">
                        ${activeStep.currentPrice.toLocaleString("en-US")}
                      </div>
                    </div>
                  </div>

                  <TickRuler
                    minPrice={activeStep.minPrice}
                    maxPrice={activeStep.maxPrice}
                    currentPrice={activeStep.currentPrice}
                    status={activeStep.tone}
                    minLabel={`$${activeStep.minPrice.toLocaleString("en-US")}`}
                    maxLabel={`$${activeStep.maxPrice.toLocaleString("en-US")}`}
                    currentLabel={`ETH $${activeStep.currentPrice.toLocaleString("en-US")}`}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E0E3E7]">
                    {/* Token Mix */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono-tabular text-[#4B5563] mb-2">
                        <span>Token mix</span>
                        <span className="text-[#111318] font-semibold">
                          {activeStep.wethPct}% WETH / {activeStep.usdcPct}% USDC
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#E0E3E7] overflow-hidden flex">
                        <div
                          className="h-full bg-[#111318] transition-all duration-300"
                          style={{ width: `${activeStep.wethPct}%` }}
                        />
                        <div
                          className="h-full bg-[#D94A26] transition-all duration-300"
                          style={{ width: `${activeStep.usdcPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Fee Status */}
                    <div>
                      <div className="text-xs font-mono-tabular text-[#4B5563] mb-1.5">
                        Fee status
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-mono-tabular font-semibold ${
                          activeStep.tone === "out_of_range"
                            ? "bg-[#C92A2A] text-white"
                            : activeStep.tone === "near_edge"
                              ? "bg-[#B45309] text-white"
                              : "bg-[#0A5C3A] text-white"
                        }`}
                      >
                        {activeStep.feeStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 2 - Live Base Signals Band (Dark Carbon #0E1014) */}
      <section
        id="signals"
        className="scroll-mt-24 py-20 sm:py-28 px-4 sm:px-6 bg-[#0E1014] text-[#F4F5F3] tick-grid-dark border-b border-[#262B36]"
      >
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <div className="text-xs font-mono-tabular uppercase tracking-[0.12em] text-[#F26843] font-semibold">
                  Live Base telemetry
                </div>
                <h2 className="mt-2 font-display text-3xl sm:text-[42px] font-bold leading-[1.08] text-[#F4F5F3]">
                  Real Base mainnet data, checked straight from the chain
                </h2>
                <p className="mt-3 text-base text-[#A6AFBE] leading-relaxed">
                  Every number below is read live from Base mainnet pools via
                  RPC. Connect Quicknode Streams to push pool swaps straight to
                  Drift.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#262B36] bg-[#161920] px-3.5 min-h-[40px] text-xs font-mono-tabular text-[#D1D5DB]">
                  Source: {pulse.rpc.providerLabel}
                </span>
                <button
                  type="button"
                  onClick={fetchPulse}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 rounded-full border border-[#3A4150] bg-[#161920] px-4 min-h-[42px] text-sm font-medium text-[#F4F5F3] hover:bg-[#1E232D] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-[#F26843] ${refreshing ? "animate-spin" : ""}`}
                  />
                  <span>Refresh live block</span>
                </button>
              </div>
            </div>
          </Reveal>

          {/* Telemetry Cards Grid */}
          <Reveal delayMs={80}>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#262B36] bg-[#161920] p-5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#A6AFBE]">
                  <span>Uniswap v3 WETH / USDC</span>
                  <Activity className="w-4 h-4 text-[#27C983]" />
                </div>
                <div className="mt-3 font-mono-tabular text-2xl font-bold text-[#F4F5F3]">
                  $
                  {pulse.ethPriceUsd.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="mt-1.5 text-xs font-mono-tabular text-[#A6AFBE]">
                  0.05% pool · Tick {pulse.wethUsdcTick}
                </div>
              </div>

              <div className="rounded-2xl border border-[#262B36] bg-[#161920] p-5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#A6AFBE]">
                  <span>Base network gas</span>
                  <Fuel className="w-4 h-4 text-[#F26843]" />
                </div>
                <div className="mt-3 font-mono-tabular text-2xl font-bold text-[#F4F5F3]">
                  {pulse.gasPriceGwei.toFixed(3)} gwei
                </div>
                <div className="mt-1.5 text-xs text-[#A6AFBE]">
                  Typical Base rebalance costs under $0.05 in gas
                </div>
              </div>

              <div className="rounded-2xl border border-[#262B36] bg-[#161920] p-5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#A6AFBE]">
                  <span>Latest block</span>
                  <span className="text-[#27C983]">Chain 8453</span>
                </div>
                <div className="mt-3 font-mono-tabular text-2xl font-bold text-[#F4F5F3]">
                  #{Number(pulse.blockNumber).toLocaleString("en-US")}
                </div>
                <div className="mt-1.5 text-xs text-[#A6AFBE]">
                  Base Mainnet finalized state
                </div>
              </div>

              <div className="rounded-2xl border border-[#262B36] bg-[#161920] p-5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#A6AFBE]">
                  <span>Protocols tracked</span>
                  <Layers className="w-4 h-4 text-[#F59E0B]" />
                </div>
                <div className="mt-3 font-display text-lg font-bold text-[#F4F5F3] leading-snug">
                  Uniswap v3 + Aerodrome Slipstream
                </div>
                <div className="mt-1.5 text-xs text-[#A6AFBE]">
                  Active LP NFTs read on demand
                </div>
              </div>
            </div>
          </Reveal>

          {/* Recent Live Swaps Table */}
          <Reveal delayMs={140}>
            <div className="mt-6 rounded-2xl border border-[#262B36] bg-[#161920] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#262B36] flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-medium text-[#F4F5F3]">
                  Recent live swaps on WETH / USDC 0.05% (Base)
                </div>
                <a
                  href={`https://basescan.org/address/${pulse.wethUsdcPool}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#F26843] hover:text-white transition-colors min-h-[36px]"
                >
                  <span>View pool on Basescan</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {pulse.recentEvents && pulse.recentEvents.length > 0 ? (
                <div className="divide-y divide-[#262B36]">
                  {pulse.recentEvents.slice(0, 5).map((ev) => (
                    <div
                      key={ev.txHash}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center rounded-md bg-[#262B36] px-2 py-0.5 text-[11px] font-mono-tabular font-semibold text-[#27C983]">
                          {ev.type}
                        </span>
                        <span className="font-mono-tabular text-[#F4F5F3] truncate">
                          {ev.summary}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-mono-tabular text-[#A6AFBE]">
                        <span>Block #{ev.blockNumber}</span>
                        <a
                          href={`https://basescan.org/tx/${ev.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#D1D5DB] hover:text-white underline underline-offset-4"
                        >
                          Basescan
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-6 text-sm text-[#A6AFBE]">
                  Pool state and block height are live above. Connect a Quicknode
                  Base RPC endpoint in Vercel for full high-throughput log
                  history.
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 3 - Permissions & Wallet-Signed Execution (Light Mineral Band) */}
      <section
        id="security"
        className="scroll-mt-24 py-20 sm:py-28 px-4 sm:px-6 bg-[#F4F5F3] border-b border-[#E0E3E7]"
      >
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="max-w-2xl">
              <div className="text-xs font-mono-tabular uppercase tracking-[0.12em] text-[#D94A26] font-semibold">
                Clear permissions
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-[42px] font-bold leading-[1.08] text-[#111318]">
                What Drift does vs. what only your wallet does
              </h2>
            </div>
          </Reveal>

          <Reveal delayMs={70}>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl border border-[#E0E3E7] bg-white p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F4F5F3] border border-[#E0E3E7] flex items-center justify-center text-[#111318]">
                  <Eye className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#111318]">
                  Live read-only scan
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#374151]">
                  Paste any Base wallet or connect yours. Drift reads your active
                  Uniswap v3 and Aerodrome Slipstream NFTs directly from Base
                  mainnet with zero permissions needed.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E0E3E7] bg-white p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F4F5F3] border border-[#E0E3E7] flex items-center justify-center text-[#111318]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#111318]">
                  Onchain eth_call check
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#374151]">
                  Before you touch your wallet, Drift computes your tick-aligned
                  target range, estimates Base gas, and simulates the withdrawal
                  against live Base state via eth_call.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E0E3E7] bg-white p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F4F5F3] border border-[#E0E3E7] flex items-center justify-center text-[#D94A26]">
                  <Wallet className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#111318]">
                  You sign every step
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#374151]">
                  Nothing moves automatically behind your back. You review the
                  cost, impermanent loss note, and exact contract calls, then
                  sign step by step in your own wallet.
                </p>
              </div>
            </div>

            {/* Trust Chips */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {[
                "No smart contract custody",
                "No hidden protocol fee",
                "Calls official Uniswap v3 and Aerodrome contracts directly",
              ].map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D6DBE2] bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#111318]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0D7A4D] shrink-0" />
                  <span>{chip}</span>
                </span>
              ))}
            </div>
          </Reveal>

          {/* 5-Step Wallet-Signed Rebalance Sequence */}
          <Reveal delayMs={130}>
            <div className="mt-10 rounded-2xl border border-[#E0E3E7] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E0E3E7]">
                <div>
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#4B5563]">
                    Step-by-step execution pipeline
                  </div>
                  <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#111318]">
                    Simulated first, signed one step at a time
                  </h3>
                </div>
                <Link
                  href="/app?mode=replay"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D94A26] hover:text-[#111318] transition-colors min-h-[40px]"
                >
                  <span>Walk through the 4-step price replay</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {REBALANCE_SEQUENCE.map((item) => (
                  <div
                    key={item.num}
                    className="rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center rounded-md bg-[#111318] text-white font-mono-tabular text-[11px] font-semibold px-2 py-0.5">
                        {item.num}
                      </span>
                      <span className="font-display font-bold text-[15px] text-[#111318]">
                        {item.label}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 4 - Collapsible Accordion FAQ (White Band) */}
      <section
        id="faq"
        className="scroll-mt-24 py-20 sm:py-28 px-4 sm:px-6 bg-white border-b border-[#E0E3E7]"
      >
        <div className="max-w-3xl mx-auto">
          <Reveal>
            <div className="text-xs font-mono-tabular uppercase tracking-[0.12em] text-[#D94A26] font-semibold">
              FAQ
            </div>
            <h2 className="mt-2 font-display text-3xl sm:text-[40px] font-bold leading-[1.08] text-[#111318]">
              Plain answers before you use the desk
            </h2>
          </Reveal>

          <Reveal delayMs={70}>
            <div className="mt-8 divide-y divide-[#E0E3E7] border-t border-b border-[#E0E3E7]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left min-h-[60px] cursor-pointer group"
                    >
                      <span className="font-display text-[17px] sm:text-lg font-semibold text-[#111318] group-hover:text-[#D94A26] transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#4B5563] shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#111318]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-5 pr-8 text-[15px] leading-relaxed text-[#374151]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 5 - Closing CTA & Structured Footer (Dark Carbon #0E1014) */}
      <footer className="bg-[#0E1014] text-[#F4F5F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20 pb-12">
          {/* Closing CTA Banner */}
          <Reveal>
            <div className="rounded-2xl border border-[#262B36] bg-[#161920] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl">
                <div className="text-xs font-mono-tabular uppercase tracking-[0.12em] text-[#F26843] font-semibold">
                  Base Mainnet · Chain 8453
                </div>
                <h2 className="mt-2 font-display text-3xl sm:text-[38px] font-bold leading-[1.08] text-[#F4F5F3]">
                  Keep your Base liquidity inside the fee rails.
                </h2>
                <p className="mt-3 text-[15px] text-[#A6AFBE] leading-relaxed">
                  Paste any Base wallet to inspect live Uniswap v3 and Aerodrome
                  Slipstream LP NFTs, or run a zero-cost simulated range replay.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <ArrowDiscLink href="/app" variant="light" size="md">
                  Open Live Desk
                </ArrowDiscLink>
                <Link
                  href="/app?mode=replay"
                  className="inline-flex items-center justify-center rounded-full border border-[#3A4150] px-5 min-h-[48px] text-[15px] font-medium text-[#F4F5F3] hover:bg-[#1E232D] transition-colors"
                >
                  Simulated Range Replay
                </Link>
              </div>
            </div>
          </Reveal>

          {/* Footer Columns */}
          <div className="mt-14 pt-10 border-t border-[#262B36] grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5">
              <DriftLockup variant="dark" size="md" />
              <p className="mt-4 text-sm leading-relaxed text-[#A6AFBE] max-w-sm">
                Live out-of-range monitor and non-custodial rebalance desk for
                Uniswap v3 and Aerodrome Slipstream liquidity providers on Base
                mainnet.
              </p>
              <div className="mt-5">
                <QuicknodeBadge variant="dark" />
              </div>
            </div>

            <div className="md:col-span-3">
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#A6AFBE] mb-3">
                Navigation
              </div>
              <ul className="space-y-1 text-sm">
                <li>
                  <Link
                    href="/"
                    className="inline-flex items-center min-h-[36px] text-[#D1D5DB] hover:text-white transition-colors"
                  >
                    Overview
                  </Link>
                </li>
                <li>
                  <Link
                    href="/app"
                    className="inline-flex items-center min-h-[36px] text-[#D1D5DB] hover:text-white transition-colors"
                  >
                    Live Rebalance Desk
                  </Link>
                </li>
                <li>
                  <Link
                    href="/app?mode=replay"
                    className="inline-flex items-center min-h-[36px] text-[#D1D5DB] hover:text-white transition-colors"
                  >
                    Simulated Range Replay
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#A6AFBE] mb-3">
                Security &amp; Network
              </div>
              <p className="text-sm text-[#D1D5DB] leading-relaxed">
                Non-custodial. Every transaction is signed directly in your own
                wallet.
              </p>
              <p className="mt-2 text-xs font-mono-tabular text-[#A6AFBE]">
                Base Mainnet (Chain ID 8453) · Verified contract addresses
                available inside the Desk Inspector.
              </p>
            </div>
          </div>

          {/* Bottom Bar (WCAG AA compliant contrast on #0E1014) */}
          <div className="mt-10 pt-6 border-t border-[#262B36] flex flex-wrap items-center justify-between gap-3 text-xs text-[#A6AFBE]">
            <span>© {new Date().getFullYear()} Drift · Base LP Guard &amp; Rebalance Desk</span>
            <span className="font-mono-tabular">
              Read-only RPC + eth_call simulation · Zero custody
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
