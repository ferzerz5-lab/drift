"use client";

import React, { useEffect, useState } from "react";
import { Activity, ExternalLink, Radio, RefreshCw } from "lucide-react";
import type { BasePulseResponse } from "@/lib/positions";

interface Props {
  initialPulse: BasePulseResponse | null;
}

export function LiveBaseSignals({ initialPulse }: Props) {
  const [pulse, setPulse] = useState<BasePulseResponse | null>(initialPulse);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/pulse", { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; data?: BasePulseResponse };
      if (json.ok && json.data) {
        setPulse(json.data);
      }
    } catch {
      // keep existing live data
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!initialPulse) {
      void refresh();
    }
    const timer = setInterval(() => {
      void refresh();
    }, 20_000);
    return () => clearInterval(timer);
  }, [initialPulse]);

  return (
    <section id="live-signals" className="py-16 sm:py-20 border-t border-slate-200 bg-[#F6F7F9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-[#0052FF] mb-2">
              Live Quicknode Base signals
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
              Real Base mainnet data, checked straight from the chain
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              Every number below is read live from Base mainnet pools via RPC. Connect Quicknode Streams to push pool swaps straight to Drift.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-[#0B1220] hover:bg-slate-50 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh live block
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Latest Base block</span>
              <Radio className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1220]">
              {pulse ? Number(pulse.blockNumber).toLocaleString("en-US") : "Loading..."}
            </p>
            <p className="text-xs text-slate-500 mt-1.5">
              Source: {pulse ? pulse.rpc.providerLabel : "Base Mainnet RPC"}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Uniswap v3 WETH / USDC (0.05%)</span>
              <Activity className="w-3.5 h-3.5 text-[#0052FF]" />
            </div>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1220]">
              {pulse
                ? `$${pulse.ethPriceUsd.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
                : "Loading..."}
            </p>
            <p className="text-xs font-mono text-slate-500 mt-1.5">
              Live pool tick: {pulse ? pulse.wethUsdcTick.toLocaleString("en-US") : "..."}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Base network gas</span>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                Chain 8453
              </span>
            </div>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1220]">
              {pulse ? `${pulse.gasPriceGwei.toFixed(4)} gwei` : "Loading..."}
            </p>
            <p className="text-xs text-slate-500 mt-1.5">
              Typical Base rebalance costs under $0.05 in gas
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-600">
              Recent live swaps on WETH / USDC 0.05% (Base)
            </span>
            <a
              href="https://basescan.org/address/0xd0b53D9277642d899DF5C87A3966A349A798F224"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0052FF] hover:underline"
            >
              View pool on Basescan
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {pulse && pulse.recentEvents.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {pulse.recentEvents.map((ev) => (
                <div
                  key={ev.txHash}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-medium px-2 py-0.5 rounded bg-blue-50 text-[#0052FF]">
                      {ev.type}
                    </span>
                    <span className="font-mono text-[#0B1220]">{ev.summary}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-500 font-mono">
                    <span>Block {Number(ev.blockNumber).toLocaleString("en-US")}</span>
                    <a
                      href={`https://basescan.org/tx/${ev.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0052FF] hover:underline"
                    >
                      {ev.txHash.slice(0, 8)}...{ev.txHash.slice(-6)}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-6 text-xs text-slate-500">
              Pool state and block height are live above. Connect a Quicknode Base RPC endpoint in Vercel for full high-throughput log history.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
