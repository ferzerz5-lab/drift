import React from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Radio, SlidersHorizontal, Wallet } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { QuicknodeCredit } from "@/components/QuicknodeCredit";
import { RangeWalkthrough } from "@/components/RangeWalkthrough";
import { LiveBaseSignals } from "@/components/LiveBaseSignals";
import { SiteFooter } from "@/components/SiteFooter";
import { QUICK_INSPECT_WALLETS } from "@/lib/contracts";
import { getBasePulse, type BasePulseResponse } from "@/lib/positions";

export const dynamic = "force-dynamic";

const FAQS = [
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

export default async function HomePage() {
  let initialPulse: BasePulseResponse | null = null;
  try {
    initialPulse = await getBasePulse();
  } catch {
    initialPulse = null;
  }

  const oorWallet = QUICK_INSPECT_WALLETS[0];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top dark ink header */}
      <header className="bg-[#0B1220] text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="hover:opacity-95 transition-opacity">
            <BrandMark theme="dark" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#live-signals" className="hover:text-white transition-colors">
              Live signals
            </a>
            <a href="#permissions" className="hover:text-white transition-colors">
              Permissions
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052FF] hover:bg-[#0045D8] text-white text-sm font-medium transition-colors"
            >
              Open Live Desk
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-[#0B1220] text-white pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-slate-700 bg-slate-900/70 text-xs font-mono text-sky-300 mb-5">
                  <Radio className="w-3.5 h-3.5 text-emerald-400" />
                  Live on Base Mainnet: Uniswap v3 + Aerodrome Slipstream
                </div>

                <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-white">
                  Stop letting Base LP positions sit out of range earning $0.
                </h1>

                <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                  Drift watches your real liquidity positions on Base, flags the ones that drift outside your price range, and prepares the full rebalance move for your wallet to sign.
                </p>

                <div className="mt-7 flex flex-col sm:flex-row gap-3">
                  <Link
                    href="/app"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0052FF] hover:bg-[#0045D8] text-white text-sm font-medium transition-colors"
                  >
                    Open Live Rebalance Desk
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/app?wallet=${oorWallet.address}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white text-sm font-medium transition-colors"
                  >
                    Inspect live out-of-range wallet
                  </Link>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800/90 flex flex-wrap items-center gap-6">
                  <QuicknodeCredit align="left" />
                  <div className="h-8 w-px bg-slate-800 hidden sm:block" />
                  <div className="text-xs text-slate-400 space-y-0.5">
                    <p className="text-slate-200 font-medium">Zero custody. Zero private keys.</p>
                    <p>Live RPC reads, eth_call simulation, wallet-signed steps.</p>
                  </div>
                </div>
              </div>

              {/* Live Base Mainnet Pulse Card */}
              <div className="lg:col-span-5">
                <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        Live Base Mainnet Pulse
                      </p>
                      <p className="text-sm font-medium text-white mt-0.5">
                        WETH / USDC 0.05% Reference Pool
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      LIVE
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-5 border-b border-slate-800">
                    <div>
                      <span className="text-xs text-slate-400 block">ETH Spot Price</span>
                      <span className="text-2xl font-mono font-semibold tabular-nums text-white mt-1 block">
                        {initialPulse
                          ? `$${initialPulse.ethPriceUsd.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : "Live on load"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Live Pool Tick</span>
                      <span className="text-2xl font-mono font-semibold tabular-nums text-sky-300 mt-1 block">
                        {initialPulse
                          ? initialPulse.wethUsdcTick.toLocaleString("en-US")
                          : "Reading..."}
                      </span>
                    </div>
                  </div>

                  <div className="py-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Latest Base block</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {initialPulse
                          ? Number(initialPulse.blockNumber).toLocaleString("en-US")
                          : "Syncing..."}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Gas price</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {initialPulse ? `${initialPulse.gasPriceGwei.toFixed(4)} gwei` : "Syncing..."}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">RPC transport</span>
                      <span className="font-mono text-sky-300">
                        {initialPulse ? initialPulse.rpc.providerLabel : "Base Mainnet RPC"}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/app?wallet=${oorWallet.address}`}
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-[#0B1220] hover:bg-slate-100 text-xs font-semibold transition-colors"
                  >
                    See a real out-of-range Base position now
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 4-step walkthrough */}
        <RangeWalkthrough />

        {/* Live Base signals */}
        <LiveBaseSignals initialPulse={initialPulse} />

        {/* Non-custodial permissions */}
        <section id="permissions" className="py-16 sm:py-20 border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-mono uppercase tracking-wider text-[#0052FF] mb-2">
                Clear permissions
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
                What Drift does vs. what only your wallet does
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              <div className="p-6 rounded-xl border border-slate-200 bg-[#F6F7F9]">
                <SlidersHorizontal className="w-5 h-5 text-[#0052FF] mb-3" />
                <h3 className="font-semibold text-[#0B1220] mb-2">1. Live read-only scan</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Paste any Base wallet or connect yours. Drift reads your active Uniswap v3 and Aerodrome Slipstream NFTs directly from Base mainnet with zero permissions needed.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-[#F6F7F9]">
                <ShieldCheck className="w-5 h-5 text-emerald-600 mb-3" />
                <h3 className="font-semibold text-[#0B1220] mb-2">2. Onchain eth_call check</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Before you touch your wallet, Drift computes your tick-aligned target range, estimates Base gas, and simulates the withdrawal against live Base state via eth_call.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-[#F6F7F9]">
                <Wallet className="w-5 h-5 text-[#0B1220] mb-3" />
                <h3 className="font-semibold text-[#0B1220] mb-2">3. You sign every step</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Nothing moves automatically behind your back. You review the cost, impermanent loss note, and exact contract calls, then sign step by step in your own wallet.
                </p>
              </div>
            </div>

            <div className="mt-6 p-5 rounded-xl border border-slate-200 bg-white flex flex-wrap gap-x-8 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                No smart contract custody
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                No hidden protocol fee
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Calls official Uniswap v3 and Aerodrome contracts directly
              </span>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 sm:py-20 border-t border-slate-200 bg-[#F6F7F9]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <p className="text-xs font-mono uppercase tracking-wider text-[#0052FF] mb-2">FAQ</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220] mb-8">
              Plain answers before you use the desk
            </h2>
            <div className="space-y-3">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <h3 className="font-semibold text-sm sm:text-base text-[#0B1220]">
                    {item.q}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
