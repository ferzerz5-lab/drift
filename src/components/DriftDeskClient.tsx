"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { DriftLockup, QuicknodeBadge } from "@/components/BrandMark";
import { DeveloperInspector } from "@/components/DeveloperInspector";
import { ReplayBench } from "@/components/ReplayBench";
import { TickRuler, type RulerTone } from "@/components/TickRuler";
import {
  DEMO_WALLETS,
  formatEthGas,
  formatFeeAmount,
  formatFeeTier,
  formatPrice,
  formatUsdGas,
  isOutOfRange,
  shortAddress,
  type LpPosition,
  type PositionsResponseData,
  type RangePreset,
  type RebalancePlanData,
  type RebalanceStep,
} from "@/lib/drift-types";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

const WIDTH_PRESETS: Array<{ id: RangePreset; label: string }> = [
  { id: "tight", label: "±5%" },
  { id: "balanced", label: "±15%" },
  { id: "wide", label: "±30%" },
];

const SLIPPAGE_OPTIONS = [
  { bps: 25, label: "0.25%" },
  { bps: 50, label: "0.50%" },
  { bps: 100, label: "1.00%" },
];

const AUTO_INTERVALS = [
  { sec: 15, label: "15s" },
  { sec: 30, label: "30s" },
  { sec: 60, label: "60s" },
  { sec: 0, label: "Off" },
];

function positionTone(pos: LpPosition): RulerTone {
  if (isOutOfRange(pos.status)) return "out_of_range";
  if (pos.status === "near_edge") return "near_edge";
  return "in_range";
}

function statusPill(pos: LpPosition) {
  if (isOutOfRange(pos.status)) {
    return {
      text: "OUT OF RANGE (EARNING $0)",
      cls: "bg-[#C92A2A] text-white",
    };
  }
  if (pos.status === "near_edge") {
    return {
      text: "NEAR EDGE",
      cls: "bg-[#B45309] text-white",
    };
  }
  return {
    text: "IN RANGE (EARNING FEES)",
    cls: "bg-[#0A5C3A] text-white",
  };
}

export function DriftDeskClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialMode = searchParams.get("mode") === "replay";
  const initialWallet = searchParams.get("wallet") || DEMO_WALLETS.outOfRange;

  const [replayMode, setReplayMode] = useState(initialMode);
  const [walletInput, setWalletInput] = useState(initialWallet);
  const [activeWallet, setActiveWallet] = useState(initialWallet);
  const [edgeBuffer, setEdgeBuffer] = useState<number>(10);
  const [autoSec, setAutoSec] = useState<number>(0);

  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [walletNotice, setWalletNotice] = useState<string | null>(null);

  const [loadingPositions, setLoadingPositions] = useState(true);
  const [positionsError, setPositionsError] = useState<string | null>(null);
  const [positionsData, setPositionsData] =
    useState<PositionsResponseData | null>(null);
  const [selectedPos, setSelectedPos] = useState<LpPosition | null>(null);

  const [preset, setPreset] = useState<RangePreset>("balanced");
  const [slippageBps, setSlippageBps] = useState<number>(50);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [plan, setPlan] = useState<RebalancePlanData | null>(null);

  const [signingStepId, setSigningStepId] = useState<string | null>(null);
  const [signedHashes, setSignedHashes] = useState<Record<string, string>>({});
  const [signError, setSignError] = useState<string | null>(null);

  useEffect(() => {
    setReplayMode(searchParams.get("mode") === "replay");
    const qWallet = searchParams.get("wallet");
    if (qWallet && /^0x[a-fA-F0-9]{40}$/.test(qWallet)) {
      setWalletInput(qWallet);
      setActiveWallet(qWallet);
    }
  }, [searchParams]);

  const fetchPositions = useCallback(
    async (wallet: string, buffer: number, silent = false) => {
      if (!/^0x[a-fA-F0-9]{40}$/.test(wallet.trim())) {
        setPositionsError("Enter a valid Base wallet address starting with 0x.");
        setPositionsData(null);
        setSelectedPos(null);
        setLoadingPositions(false);
        return;
      }
      if (!silent) setLoadingPositions(true);
      setPositionsError(null);
      try {
        const res = await fetch(
          `/api/positions?wallet=${encodeURIComponent(wallet.trim())}&buffer=${buffer}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!json?.ok || !json?.data) {
          setPositionsError(
            json?.error || "Could not read wallet positions from Base mainnet."
          );
          setPositionsData(null);
          setSelectedPos(null);
          return;
        }
        const data: PositionsResponseData = json.data;
        setPositionsData(data);
        setSelectedPos((prev) => {
          if (prev) {
            const match = data.positions.find((p) => p.id === prev.id);
            if (match) return match;
          }
          return data.positions[0] ?? null;
        });
      } catch {
        setPositionsError("Network error while contacting Base mainnet RPC.");
      } finally {
        setLoadingPositions(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchPositions(activeWallet, edgeBuffer);
  }, [activeWallet, edgeBuffer, fetchPositions]);

  useEffect(() => {
    if (autoSec <= 0) return;
    const id = window.setInterval(() => {
      fetchPositions(activeWallet, edgeBuffer, true);
    }, autoSec * 1000);
    return () => window.clearInterval(id);
  }, [autoSec, activeWallet, edgeBuffer, fetchPositions]);

  // Simulate rebalance whenever selected position, preset, or slippage changes
  useEffect(() => {
    if (!selectedPos || !activeWallet) {
      setPlan(null);
      return;
    }
    let cancelled = false;
    async function runSim() {
      setSimLoading(true);
      setSimError(null);
      setSignError(null);
      try {
        const res = await fetch("/api/rebalance/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            owner: activeWallet,
            position: selectedPos,
            preset,
            slippageBps,
          }),
        });
        const json = await res.json();
        if (cancelled) return;
        if (!json?.ok || !json?.data) {
          setSimError(json?.error || "Could not simulate rebalance on Base.");
          setPlan(null);
          return;
        }
        setPlan(json.data);
      } catch {
        if (!cancelled) {
          setSimError("Network error while running eth_call simulation.");
          setPlan(null);
        }
      } finally {
        if (!cancelled) setSimLoading(false);
      }
    }
    runSim();
    return () => {
      cancelled = true;
    };
  }, [selectedPos, activeWallet, preset, slippageBps]);

  async function handleConnectWallet() {
    setWalletNotice(null);
    if (typeof window === "undefined" || !window.ethereum) {
      setWalletNotice(
        "No browser wallet found. Install MetaMask, Coinbase Wallet, or Rabby, or paste any Base 0x address above."
      );
      return;
    }
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (accounts && accounts[0]) {
        setConnectedWallet(accounts[0]);
        setWalletInput(accounts[0]);
        setActiveWallet(accounts[0]);
      }
    } catch {
      setWalletNotice("Wallet connection request was cancelled.");
    }
  }

  async function handleSignStep(step: RebalanceStep) {
    setSignError(null);
    if (typeof window === "undefined" || !window.ethereum) {
      setSignError(
        "No browser wallet detected. Install MetaMask, Coinbase Wallet, or Rabby."
      );
      return;
    }
    if (!connectedWallet) {
      setSignError("Connect your owner wallet first before signing.");
      return;
    }
    if (connectedWallet.toLowerCase() !== activeWallet.toLowerCase()) {
      setSignError(
        "Connected wallet does not match the inspected position owner. Connect the owner wallet to sign."
      );
      return;
    }

    setSigningStepId(step.id);
    try {
      const chainId = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;
      if (chainId.toLowerCase() !== "0x2105") {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x2105" }],
        });
      }
      const txHash = (await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: connectedWallet,
            to: step.to,
            data: step.data,
            value: step.value || "0x0",
          },
        ],
      })) as string;
      setSignedHashes((prev) => ({ ...prev, [step.id]: txHash }));
    } catch {
      setSignError("Transaction cancelled or failed in wallet.");
    } finally {
      setSigningStepId(null);
    }
  }

  function handleInspectSubmit(e: FormEvent) {
    e.preventDefault();
    setSignedHashes({});
    setActiveWallet(walletInput.trim());
  }

  function selectDemoWallet(addr: string) {
    setWalletInput(addr);
    setActiveWallet(addr);
    setSignedHashes({});
  }

  function toggleReplay(next: boolean) {
    setReplayMode(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("mode", "replay");
    else params.delete("mode");
    const qs = params.toString();
    router.replace(qs ? `/app?${qs}` : "/app", { scroll: false });
  }

  const ownerMatches =
    Boolean(connectedWallet) &&
    connectedWallet?.toLowerCase() === activeWallet.toLowerCase();

  return (
    <div className="min-h-screen bg-[#F4F5F3] text-[#111318]">
      {/* Single-line sticky desk header - clean at 390px with zero wrap */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E0E3E7]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center min-h-[40px] shrink-0"
              aria-label="Back to Drift overview"
            >
              <DriftLockup variant="light" size="sm" />
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#E0E3E7] bg-[#F4F5F3] px-2.5 py-1 text-[11px] font-mono-tabular font-medium text-[#374151] whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0D7A4D]" />
              Base Mainnet · 8453
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleReplay(!replayMode)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 min-h-[40px] text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                replayMode
                  ? "bg-[#D94A26] text-white border-[#D94A26]"
                  : "bg-[#F4F5F3] text-[#111318] border-[#D0D5DD] hover:border-[#111318]"
              }`}
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span>{replayMode ? "Replay On" : "Replay"}</span>
            </button>

            <button
              type="button"
              onClick={handleConnectWallet}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] text-white px-3.5 sm:px-4 min-h-[40px] text-xs sm:text-sm font-medium whitespace-nowrap hover:bg-[#1E222B] transition-colors cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#F26843] shrink-0" />
              <span>
                {connectedWallet ? shortAddress(connectedWallet, 4, 4) : "Connect"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Wallet notice if no browser extension */}
        {walletNotice && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-[#B45309]/30 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E] flex items-center justify-between gap-3"
          >
            <span>{walletNotice}</span>
            <button
              type="button"
              onClick={() => setWalletNotice(null)}
              className="text-xs font-mono-tabular underline min-h-[32px] px-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Optional Simulated Replay Panel */}
        {replayMode && (
          <div className="mb-8">
            <ReplayBench onExit={() => toggleReplay(false)} />
          </div>
        )}

        {/* Desk Title + Wallet Lookup Controls */}
        <section className="rounded-2xl border border-[#E0E3E7] bg-white p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tabular uppercase tracking-[0.1em] text-[#D94A26] font-semibold">
                Non-custodial LP monitor
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#111318]">
                Live Base LP Guard &amp; Rebalance Desk
              </h1>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                Inspect any Base mainnet wallet for active Uniswap v3 and
                Aerodrome Slipstream positions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => selectDemoWallet(DEMO_WALLETS.outOfRange)}
                className={`rounded-full border px-3.5 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                  activeWallet.toLowerCase() ===
                  DEMO_WALLETS.outOfRange.toLowerCase()
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-[#F4F5F3] text-[#111318] border-[#D0D5DD] hover:border-[#111318]"
                }`}
              >
                Out-of-range LP wallet
              </button>
              <button
                type="button"
                onClick={() => selectDemoWallet(DEMO_WALLETS.healthy)}
                className={`rounded-full border px-3.5 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                  activeWallet.toLowerCase() ===
                  DEMO_WALLETS.healthy.toLowerCase()
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-[#F4F5F3] text-[#111318] border-[#D0D5DD] hover:border-[#111318]"
                }`}
              >
                Healthy LP wallet
              </button>
            </div>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleInspectSubmit}
            className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <label htmlFor="wallet-address-input" className="sr-only">
              Base wallet address
            </label>
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="wallet-address-input"
                type="text"
                value={walletInput}
                onChange={(e) => setWalletInput(e.target.value)}
                placeholder="Paste any Base 0x wallet address..."
                className="w-full rounded-xl border border-[#D0D5DD] bg-[#F4F5F3] pl-10 pr-4 min-h-[46px] text-sm font-mono-tabular text-[#111318] placeholder:text-[#4B5563] focus:bg-white focus:border-[#111318] focus-visible:outline-2 focus-visible:outline-[#D94A26] focus-visible:outline-offset-2 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loadingPositions}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111318] text-white px-5 min-h-[46px] text-sm font-medium hover:bg-[#1E222B] transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {loadingPositions ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>Check now</span>
            </button>
          </form>

          {/* Edge Buffer & Auto-Check Controls */}
          <div className="mt-4 pt-4 border-t border-[#E0E3E7] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-tabular text-[#4B5563]">
                  Edge buffer:
                </span>
                <div className="inline-flex rounded-lg border border-[#E0E3E7] bg-[#F4F5F3] p-0.5">
                  {[5, 10, 20].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setEdgeBuffer(b)}
                      className={`px-2.5 min-h-[36px] rounded-md text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                        edgeBuffer === b
                          ? "bg-[#111318] text-white"
                          : "text-[#374151] hover:text-[#111318]"
                      }`}
                    >
                      {b}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-tabular text-[#4B5563]">
                  Auto-check:
                </span>
                <div className="inline-flex rounded-lg border border-[#E0E3E7] bg-[#F4F5F3] p-0.5">
                  {AUTO_INTERVALS.map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => setAutoSec(opt.sec)}
                      className={`px-2.5 min-h-[36px] rounded-md text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                        autoSec === opt.sec
                          ? "bg-[#111318] text-white"
                          : "text-[#374151] hover:text-[#111318]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {positionsData && (
              <div className="text-xs font-mono-tabular text-[#4B5563]">
                Block #{Number(positionsData.blockNumber).toLocaleString("en-US")}{" "}
                · {positionsData.rpc.providerLabel}
              </div>
            )}
          </div>
        </section>

        {/* Error banner */}
        {positionsError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#C92A2A]/30 bg-[#FEF2F2] px-4 py-3.5 text-sm text-[#991B1B] flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{positionsError}</span>
          </div>
        )}

        {/* 4 Stat Cards */}
        <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-[#E0E3E7] bg-white p-4 sm:p-5">
            <div className="text-xs font-mono-tabular text-[#4B5563]">
              Active LP positions
            </div>
            <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#111318]">
              {positionsData ? positionsData.activeCount : "--"}
            </div>
            <div className="mt-1 text-xs text-[#4B5563]">
              {positionsData
                ? `Scanned ${positionsData.totalNftsChecked} NFTs`
                : "Reading Base mainnet"}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E0E3E7] bg-white p-4 sm:p-5">
            <div className="text-xs font-mono-tabular text-[#4B5563]">
              Out of range ($0 fees)
            </div>
            <div
              className={`mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold ${
                (positionsData?.outOfRangeCount ?? 0) > 0
                  ? "text-[#C92A2A]"
                  : "text-[#111318]"
              }`}
            >
              {positionsData ? positionsData.outOfRangeCount : "--"}
            </div>
            <div className="mt-1 text-xs text-[#4B5563]">
              {(positionsData?.outOfRangeCount ?? 0) > 0
                ? "Needs rebalance review"
                : "None idle right now"}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E0E3E7] bg-white p-4 sm:p-5">
            <div className="text-xs font-mono-tabular text-[#4B5563]">
              Near range edge
            </div>
            <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#B45309]">
              {positionsData ? positionsData.nearEdgeCount : "--"}
            </div>
            <div className="mt-1 text-xs text-[#4B5563]">
              Within {edgeBuffer}% edge buffer
            </div>
          </div>

          <div className="rounded-2xl border border-[#E0E3E7] bg-white p-4 sm:p-5">
            <div className="text-xs font-mono-tabular text-[#4B5563]">
              Healthy in range
            </div>
            <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#0D7A4D]">
              {positionsData ? positionsData.inRangeCount : "--"}
            </div>
            <div className="mt-1 text-xs text-[#4B5563]">
              Actively earning pool fees
            </div>
          </div>
        </section>

        {/* Main 2-Column Desk: Positions List + Rebalance Planner */}
        <section className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Positions List */}
          <div className="lg:col-span-7 space-y-4">
            {loadingPositions ? (
              <div className="rounded-2xl border border-[#E0E3E7] bg-white p-10 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#D94A26] mx-auto" />
                <p className="mt-3 text-sm text-[#4B5563]">
                  Scanning Uniswap v3 and Aerodrome Slipstream LP NFTs on Base…
                </p>
              </div>
            ) : positionsData && positionsData.positions.length === 0 ? (
              <div className="rounded-2xl border border-[#E0E3E7] bg-white p-8 text-center">
                <h2 className="font-display text-lg font-bold text-[#111318]">
                  No active LP positions found for this wallet
                </h2>
                <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto">
                  Try either verified live Base LP wallet above, or open the
                  4-step Simulated Price Move Replay.
                </p>
              </div>
            ) : (
              positionsData?.positions.map((pos) => {
                const pill = statusPill(pos);
                const selected = selectedPos?.id === pos.id;
                return (
                  <article
                    key={pos.id}
                    className={`rounded-2xl border bg-white p-5 transition-all ${
                      selected
                        ? "border-[#111318] shadow-[0_10px_30px_rgba(17,19,24,0.08)]"
                        : "border-[#E0E3E7] hover:border-[#B8C0CC]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg font-bold text-[#111318]">
                            {pos.pairLabel}
                          </span>
                          <span className="rounded-md border border-[#E0E3E7] bg-[#F4F5F3] px-2 py-0.5 text-[11px] font-mono-tabular text-[#374151]">
                            {pos.protocolLabel} · {formatFeeTier(pos.fee)}
                          </span>
                          <span className="text-xs font-mono-tabular text-[#4B5563]">
                            #{pos.tokenId}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-mono-tabular text-[#4B5563]">
                          {pos.priceUnitLabel} · Ticks [{pos.tickLower},{" "}
                          {pos.tickUpper}]
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-mono-tabular font-semibold ${pill.cls}`}
                      >
                        {pill.text}
                      </span>
                    </div>

                    <div className="mt-4">
                      <TickRuler
                        minPrice={pos.minPrice}
                        maxPrice={pos.maxPrice}
                        currentPrice={pos.currentPrice}
                        status={positionTone(pos)}
                        unitPrefix=""
                        minLabel={formatPrice(pos.minPrice)}
                        maxLabel={formatPrice(pos.maxPrice)}
                        currentLabel={`Now ${formatPrice(pos.currentPrice)}`}
                        edgeBufferPct={edgeBuffer}
                        compact
                      />
                    </div>

                    <div className="mt-4 pt-4 border-t border-[#E0E3E7] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#F4F5F3] p-3">
                        <div className="font-mono-tabular text-[#4B5563]">
                          Token mix
                        </div>
                        <div className="mt-1 font-mono-tabular font-semibold text-[#111318]">
                          {Math.round(pos.token0SharePct)}% {pos.token0.symbol}{" "}
                          / {Math.round(pos.token1SharePct)}%{" "}
                          {pos.token1.symbol}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#F4F5F3] p-3">
                        <div className="font-mono-tabular text-[#4B5563]">
                          Uncollected fees
                        </div>
                        <div className="mt-1 font-mono-tabular font-semibold text-[#111318]">
                          {formatFeeAmount(pos.uncollectedFee0)}{" "}
                          {pos.token0.symbol} +{" "}
                          {formatFeeAmount(pos.uncollectedFee1)}{" "}
                          {pos.token1.symbol}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#4B5563]">
                        {isOutOfRange(pos.status)
                          ? "Price is outside your active range rails."
                          : "Currently earning trading fees on swaps."}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPos(pos);
                          setSignedHashes({});
                        }}
                        className={`rounded-full px-4 min-h-[42px] text-xs sm:text-sm font-medium transition-colors cursor-pointer shrink-0 ${
                          selected
                            ? "bg-[#111318] text-white"
                            : "border border-[#111318] bg-white text-[#111318] hover:bg-[#111318] hover:text-white"
                        }`}
                      >
                        {selected
                          ? "Selected in planner"
                          : "Plan & simulate rebalance"}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right: Sticky Rebalance Planner & eth_call Simulator */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl border border-[#D6DBE2] bg-white shadow-[0_12px_36px_rgba(17,19,24,0.06)] overflow-hidden">
            <div className="px-5 py-4 bg-[#0E1014] text-[#F4F5F3] flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono-tabular uppercase tracking-[0.1em] text-[#F26843] font-semibold">
                  REBALANCE PLANNER &amp; ETH_CALL SIMULATOR
                </div>
                <div className="font-display text-base font-bold mt-0.5">
                  {selectedPos
                    ? `${selectedPos.pairLabel} · NFT #${selectedPos.tokenId}`
                    : "Select a position"}
                </div>
              </div>
              {simLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-[#F26843]" />
              )}
            </div>

            {!selectedPos ? (
              <div className="p-6 text-center">
                <h2 className="font-display text-base font-bold text-[#111318]">
                  Select any position to simulate a rebalance
                </h2>
                <p className="mt-2 text-sm text-[#4B5563]">
                  Click &ldquo;Plan &amp; simulate rebalance&rdquo; on any
                  position card. Drift will calculate a tick-aligned range around
                  the live pool price and run a real Base mainnet eth_call check.
                </p>
              </div>
            ) : (
              <div className="p-5 space-y-5">
                {/* Width & Slippage Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[#E0E3E7]">
                  <div>
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563] mb-1.5">
                      NEW RANGE WIDTH
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {WIDTH_PRESETS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setPreset(w.id)}
                          className={`min-h-[40px] rounded-lg text-xs font-mono-tabular font-semibold border transition-colors cursor-pointer ${
                            preset === w.id
                              ? "bg-[#111318] text-white border-[#111318]"
                              : "bg-[#F4F5F3] text-[#111318] border-[#E0E3E7] hover:border-[#111318]"
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563] mb-1.5">
                      SWAP SLIPPAGE
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {SLIPPAGE_OPTIONS.map((s) => (
                        <button
                          key={s.bps}
                          type="button"
                          onClick={() => setSlippageBps(s.bps)}
                          className={`min-h-[40px] rounded-lg text-xs font-mono-tabular font-semibold border transition-colors cursor-pointer ${
                            slippageBps === s.bps
                              ? "bg-[#111318] text-white border-[#111318]"
                              : "bg-[#F4F5F3] text-[#111318] border-[#E0E3E7] hover:border-[#111318]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {simError && (
                  <div className="rounded-xl border border-[#C92A2A]/30 bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]">
                    {simError}
                  </div>
                )}

                {plan && (
                  <>
                    {/* Current vs Fresh Range */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-3">
                        <div className="font-mono-tabular text-[#4B5563]">
                          Current range
                        </div>
                        <div className="mt-1 font-mono-tabular font-semibold text-[#111318]">
                          {formatPrice(selectedPos.minPrice)} –{" "}
                          {formatPrice(selectedPos.maxPrice)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#0D7A4D]/30 bg-[#0D7A4D]/5 p-3">
                        <div className="font-mono-tabular text-[#0A5C3A] font-semibold">
                          Fresh centered range
                        </div>
                        <div className="mt-1 font-mono-tabular font-bold text-[#111318]">
                          {formatPrice(plan.newMinPrice)} –{" "}
                          {formatPrice(plan.newMaxPrice)}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs font-mono-tabular text-[#4B5563]">
                      Aligned ticks (spacing {selectedPos.tickSpacing}): [
                      {plan.newTickLower}, {plan.newTickUpper}]
                    </div>

                    {/* eth_call simulation result */}
                    <div
                      className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                        plan.withdrawSimulationPassed
                          ? "border-[#0D7A4D]/30 bg-[#0D7A4D]/5 text-[#0A5C3A]"
                          : "border-[#B45309]/30 bg-[#FFFBEB] text-[#92400E]"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          {plan.withdrawSimulationPassed
                            ? "Base mainnet eth_call simulation passed"
                            : "Simulation warning"}
                        </div>
                        <div className="mt-0.5 text-[#374151]">
                          {plan.withdrawSimulationMessage}
                        </div>
                      </div>
                    </div>

                    {/* Cost & risk breakdown */}
                    <div className="rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-4 space-y-2 text-xs">
                      <div className="font-mono-tabular uppercase tracking-wider text-[#4B5563] font-semibold">
                        Cost &amp; risk breakdown
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4B5563]">
                          Estimated total Base gas
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#111318]">
                          {formatEthGas(plan.estimatedTotalGasEth)} (~
                          {formatUsdGas(plan.estimatedTotalGasUsd)})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4B5563]">
                          Uncollected fees claimed in Step 1
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#111318]">
                          {formatFeeAmount(selectedPos.uncollectedFee0)}{" "}
                          {selectedPos.token0.symbol} +{" "}
                          {formatFeeAmount(selectedPos.uncollectedFee1)}{" "}
                          {selectedPos.token1.symbol}
                        </span>
                      </div>
                      <p className="pt-2 border-t border-[#E0E3E7] text-[#374151] leading-relaxed">
                        {plan.impermanentLossNote}
                      </p>
                    </div>

                    {/* Owner check / Connect prompt */}
                    {!connectedWallet ? (
                      <button
                        type="button"
                        onClick={handleConnectWallet}
                        className="w-full rounded-xl bg-[#111318] text-white min-h-[46px] text-sm font-medium hover:bg-[#1E222B] transition-colors cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Wallet className="w-4 h-4 text-[#F26843]" />
                        <span>Connect wallet to sign rebalance steps</span>
                      </button>
                    ) : !ownerMatches ? (
                      <div className="rounded-xl border border-[#B45309]/30 bg-[#FFFBEB] p-3.5 text-xs text-[#92400E] flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Viewing read-only wallet {shortAddress(activeWallet)}.
                          Connect this owner wallet to send transactions.
                        </span>
                      </div>
                    ) : null}

                    {signError && (
                      <div className="rounded-xl border border-[#C92A2A]/30 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                        {signError}
                      </div>
                    )}

                    {/* Prepared Wallet Steps */}
                    <div>
                      <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563] font-semibold mb-2.5">
                        PREPARED WALLET STEPS ({plan.steps.length})
                      </div>
                      <div className="space-y-2.5">
                        {plan.steps.map((step) => {
                          const txHash = signedHashes[step.id];
                          const isSigning = signingStepId === step.id;
                          return (
                            <div
                              key={step.id}
                              className="rounded-xl border border-[#E0E3E7] bg-white p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#111318]">
                                    {step.stepNumber}. {step.title}
                                  </div>
                                  <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">
                                    {step.description}
                                  </p>
                                  <div className="mt-1.5 text-[11px] font-mono-tabular text-[#4B5563]">
                                    To: {shortAddress(step.to, 8, 6)} · Est.{" "}
                                    {Number(step.estimatedGas).toLocaleString(
                                      "en-US"
                                    )}{" "}
                                    gas
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 flex items-center justify-between gap-2">
                                {txHash ? (
                                  <a
                                    href={`https://basescan.org/tx/${txHash}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-[#0D7A4D] underline"
                                  >
                                    <span>Signed · View tx</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSignStep(step)}
                                    disabled={isSigning}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111318] text-white px-3.5 min-h-[40px] text-xs font-medium hover:bg-[#1E222B] transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    {isSigning && (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    )}
                                    <span>Sign Step {step.stepNumber}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </aside>
        </section>

        {/* Collapsible Developer & Webhook Inspector */}
        <DeveloperInspector />

        {/* Compact Desk Footer */}
        <footer className="mt-10 pt-6 border-t border-[#E0E3E7] flex flex-wrap items-center justify-between gap-4 text-xs text-[#4B5563]">
          <span>
            Non-custodial. Every transaction is signed directly in your own
            wallet. · Base Mainnet (Chain ID 8453)
          </span>
          <QuicknodeBadge variant="light" />
        </footer>
      </main>
    </div>
  );
}
