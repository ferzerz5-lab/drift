"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PlayCircle,
  Radio,
  RefreshCw,
  Search,
  Wallet,
  XCircle,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { PositionCard } from "./PositionCard";
import { RangeReplayPanel } from "./RangeReplayPanel";
import { RebalancePlanner } from "./RebalancePlanner";
import { SiteFooter } from "./SiteFooter";
import { WebhookPanel } from "./WebhookPanel";
import { QUICK_INSPECT_WALLETS } from "@/lib/contracts";
import type { LivePosition, WalletPositionsResponse } from "@/lib/positions";
import type { RebalancePreset } from "@/lib/math";

const DEFAULT_WALLET = QUICK_INSPECT_WALLETS[0].address;

export function DriftDesk() {
  const searchParams = useSearchParams();
  const initialWalletParam = searchParams.get("wallet")?.trim();
  const initialReplayParam = searchParams.get("mode") === "replay";

  const [inputWallet, setInputWallet] = useState(initialWalletParam || DEFAULT_WALLET);
  const [activeWallet, setActiveWallet] = useState(initialWalletParam || DEFAULT_WALLET);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);

  const [edgeBufferPct, setEdgeBufferPct] = useState<number>(10);
  const [preset, setPreset] = useState<RebalancePreset>("balanced");
  const [pollSeconds, setPollSeconds] = useState<number>(30);
  const [replayOn, setReplayOn] = useState<boolean>(initialReplayParam);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WalletPositionsResponse | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<LivePosition | null>(null);

  const fetchPositions = useCallback(
    async (walletAddr: string, buffer: number, silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/positions?wallet=${encodeURIComponent(walletAddr)}&buffer=${buffer}`,
          { cache: "no-store" }
        );
        const json = (await res.json()) as {
          ok: boolean;
          data?: WalletPositionsResponse;
          error?: string;
        };
        if (!json.ok || !json.data) {
          setError(json.error || "Could not read wallet positions from Base mainnet.");
          setData(null);
          setSelectedPosition(null);
          return;
        }
        setData(json.data);
        setSelectedPosition((prev) => {
          if (prev) {
            const updated = json.data!.positions.find((p) => p.id === prev.id);
            if (updated) return updated;
          }
          return json.data!.positions[0] ?? null;
        });
      } catch {
        setError("Network error while contacting Base mainnet RPC.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchPositions(activeWallet, edgeBufferPct, false);
  }, [activeWallet, edgeBufferPct, fetchPositions]);

  useEffect(() => {
    if (pollSeconds <= 0) return;
    const timer = setInterval(() => {
      void fetchPositions(activeWallet, edgeBufferPct, true);
    }, pollSeconds * 1000);
    return () => clearInterval(timer);
  }, [activeWallet, edgeBufferPct, pollSeconds, fetchPositions]);

  async function handleConnectWallet() {
    if (!window.ethereum) {
      setError("No browser wallet found. Install MetaMask, Coinbase Wallet, or Rabby, or paste any Base 0x address above.");
      return;
    }
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (accounts && accounts[0]) {
        setConnectedWallet(accounts[0]);
        setInputWallet(accounts[0]);
        setActiveWallet(accounts[0]);
      }
    } catch {
      setError("Wallet connection request was cancelled.");
    }
  }

  function handleInspectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = inputWallet.trim();
    if (!trimmed) return;
    setActiveWallet(trimmed);
  }

  function selectQuickWallet(addr: string) {
    setInputWallet(addr);
    setActiveWallet(addr);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      {/* Dark ink top bar */}
      <header className="bg-[#0B1220] text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:opacity-95 transition-opacity">
              <BrandMark theme="dark" />
            </Link>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-sky-300">
              <Radio className="w-3 h-3 text-emerald-400" />
              {data ? data.rpc.providerLabel : "Base Mainnet"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setReplayOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                replayOn
                  ? "bg-amber-400 text-[#0B1220] border-amber-300 font-semibold"
                  : "bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500"
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {replayOn ? "Simulated Replay: ON" : "Simulated Range Replay"}
              </span>
              <span className="sm:hidden">{replayOn ? "Replay: ON" : "Replay"}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleConnectWallet()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052FF] hover:bg-[#0045D8] text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              {connectedWallet
                ? `${connectedWallet.slice(0, 6)}...${connectedWallet.slice(-4)}`
                : "Connect Wallet"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Simulated Replay Panel (off by default) */}
        {replayOn && <RangeReplayPanel onClose={() => setReplayOn(false)} />}

        {/* Wallet Lookup + Quick Inspect */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl font-semibold text-[#0B1220]">
                Live Base LP Guard &amp; Rebalance Desk
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Inspect any Base mainnet wallet for active Uniswap v3 and Aerodrome Slipstream positions.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_INSPECT_WALLETS.map((w) => {
                const isCurrent = activeWallet.toLowerCase() === w.address.toLowerCase();
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => selectQuickWallet(w.address)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#0B1220] text-white border-[#0B1220]"
                        : "bg-[#F6F7F9] text-[#0B1220] border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleInspectSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputWallet}
                onChange={(e) => setInputWallet(e.target.value)}
                placeholder="Paste any Base 0x wallet address..."
                aria-label="Base wallet address"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-[#F6F7F9] focus:bg-white focus:border-[#0052FF] focus:outline-none text-sm font-mono text-[#0B1220]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0052FF] hover:bg-[#0045D8] text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Inspect wallet"}
            </button>
          </form>

          {/* Auto-monitor settings strip */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Auto-check:</span>
                {[15, 30, 60, 0].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setPollSeconds(sec)}
                    className={`px-2 py-1 rounded font-mono border cursor-pointer ${
                      pollSeconds === sec
                        ? "bg-[#0B1220] text-white border-[#0B1220]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {sec === 0 ? "Off" : `${sec}s`}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500">Edge buffer:</span>
                {[5, 10, 20].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setEdgeBufferPct(pct)}
                    className={`px-2 py-1 rounded font-mono border cursor-pointer ${
                      edgeBufferPct === pct
                        ? "bg-[#0B1220] text-white border-[#0B1220]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-slate-500 font-mono">
              {data && (
                <span>
                  Block {Number(data.blockNumber).toLocaleString("en-US")}
                </span>
              )}
              <button
                type="button"
                onClick={() => void fetchPositions(activeWallet, edgeBufferPct, false)}
                className="inline-flex items-center gap-1 text-[#0052FF] hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Check now
              </button>
            </div>
          </div>
        </section>

        {/* Summary KPI Strip */}
        {data && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <span className="text-xs text-slate-500">Active LP positions</span>
              <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1220] mt-1">
                {data.activeCount}
              </p>
              <span className="text-[11px] text-slate-500">
                Scanned {data.totalNftsChecked} NFT{data.totalNftsChecked === 1 ? "" : "s"}
              </span>
            </div>

            <div className="bg-white border border-red-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-red-700">
                <span>Out of range ($0 fees)</span>
                <XCircle className="w-4 h-4" />
              </div>
              <p className="text-2xl font-mono font-semibold tabular-nums text-red-700 mt-1">
                {data.outOfRangeCount}
              </p>
              <span className="text-[11px] text-red-600">
                {data.outOfRangeCount > 0 ? "Needs rebalance review" : "None idle right now"}
              </span>
            </div>

            <div className="bg-white border border-amber-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-amber-800">
                <span>Near range edge</span>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <p className="text-2xl font-mono font-semibold tabular-nums text-amber-800 mt-1">
                {data.nearEdgeCount}
              </p>
              <span className="text-[11px] text-amber-700">
                Within {edgeBufferPct}% edge buffer
              </span>
            </div>

            <div className="bg-white border border-emerald-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-emerald-700">
                <span>Healthy in range</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-2xl font-mono font-semibold tabular-nums text-emerald-700 mt-1">
                {data.inRangeCount}
              </p>
              <span className="text-[11px] text-emerald-700">
                Actively earning pool fees
              </span>
            </div>
          </section>
        )}

        {/* Error state */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Main 2-column Desk: Positions list + Rebalance Planner */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {loading && !data ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <Loader2 className="w-6 h-6 text-[#0052FF] animate-spin mx-auto mb-3" />
                <p className="text-sm font-medium text-[#0B1220]">
                  Reading live Base mainnet positions...
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Checking Uniswap v3 and Aerodrome Slipstream NFTs via Base RPC.
                </p>
              </div>
            ) : data && data.positions.length > 0 ? (
              data.positions.map((pos) => (
                <PositionCard
                  key={pos.id}
                  position={pos}
                  selected={selectedPosition?.id === pos.id}
                  onSelect={setSelectedPosition}
                />
              ))
            ) : !loading && data ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                <p className="text-base font-semibold text-[#0B1220]">
                  No active LP positions found for this wallet on Base
                </p>
                <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                  We checked both Uniswap v3 and Aerodrome Slipstream on Base mainnet and found zero active positions (liquidity &gt; 0). Try one of the live Base LP wallets above to test the rebalance desk.
                </p>
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-5">
            <RebalancePlanner
              owner={activeWallet}
              connectedWallet={connectedWallet}
              position={selectedPosition}
              preset={preset}
              onPresetChange={setPreset}
              onConnectWallet={() => void handleConnectWallet()}
            />
          </div>
        </div>

        {/* Quicknode Streams / Webhooks Receiver */}
        <WebhookPanel />
      </main>

      <SiteFooter />
    </div>
  );
}
