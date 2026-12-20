"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { LivePosition } from "@/lib/positions";
import type { RebalanceSimulationResult, PreparedTxStep } from "@/lib/rebalance";
import { formatNumber, type RebalancePreset } from "@/lib/math";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface Props {
  owner: string;
  connectedWallet: string | null;
  position: LivePosition | null;
  preset: RebalancePreset;
  onPresetChange: (p: RebalancePreset) => void;
  onConnectWallet: () => void;
}

const SLIPPAGE_OPTIONS = [
  { bps: 25, label: "0.25%" },
  { bps: 50, label: "0.50%" },
  { bps: 100, label: "1.00%" },
];

export function RebalancePlanner({
  owner,
  connectedWallet,
  position,
  preset,
  onPresetChange,
  onConnectWallet,
}: Props) {
  const [slippageBps, setSlippageBps] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sim, setSim] = useState<RebalanceSimulationResult | null>(null);
  const [txHashes, setTxHashes] = useState<Record<string, string>>({});
  const [signingStepId, setSigningStepId] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);

  useEffect(() => {
    if (!position || !owner) {
      setSim(null);
      return;
    }

    let cancelled = false;
    async function runSim() {
      setLoading(true);
      setError(null);
      setWalletError(null);
      try {
        const res = await fetch("/api/rebalance/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            owner,
            position,
            preset,
            slippageBps,
          }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          data?: RebalanceSimulationResult;
          error?: string;
        };
        if (!cancelled) {
          if (json.ok && json.data) {
            setSim(json.data);
          } else {
            setError(json.error || "Simulation failed.");
          }
        }
      } catch {
        if (!cancelled) setError("Could not reach Base mainnet simulation API.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void runSim();
    return () => {
      cancelled = true;
    };
  }, [owner, position, preset, slippageBps]);

  const walletOwnsPosition =
    Boolean(connectedWallet) &&
    connectedWallet!.toLowerCase() === owner.toLowerCase();

  async function signStep(step: PreparedTxStep) {
    setWalletError(null);
    if (!window.ethereum) {
      setWalletError("No browser wallet detected. Install MetaMask, Coinbase Wallet, or Rabby.");
      return;
    }
    if (!connectedWallet) {
      onConnectWallet();
      return;
    }
    if (!walletOwnsPosition) {
      setWalletError(
        "Connected wallet does not match the inspected position owner. Connect the owner wallet to sign."
      );
      return;
    }

    setSigningStepId(step.id);
    try {
      const chainIdHex = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;

      if (chainIdHex.toLowerCase() !== "0x2105") {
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
            value: step.value,
          },
        ],
      })) as string;

      setTxHashes((prev) => ({ ...prev, [step.id]: txHash }));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Transaction cancelled or failed in wallet.";
      setWalletError(msg.slice(0, 160));
    } finally {
      setSigningStepId(null);
    }
  }

  if (!position) {
    return (
      <aside className="bg-white border border-slate-200 rounded-xl p-6 sticky top-20">
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">
          Rebalance Planner
        </p>
        <h2 className="text-base font-semibold text-[#0B1220]">
          Select any position to simulate a rebalance
        </h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Click &quot;Plan &amp; simulate rebalance&quot; on any position card. Drift will calculate a tick-aligned range around the live pool price and run a real Base mainnet eth_call check.
        </p>
      </aside>
    );
  }

  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 sticky top-20">
      <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#0052FF]">
            Rebalance Planner &amp; eth_call Simulator
          </p>
          <h2 className="text-lg font-semibold text-[#0B1220] mt-0.5">
            {position.pairLabel} #{position.tokenId}
          </h2>
          <p className="text-xs text-slate-500">{position.protocolLabel}</p>
        </div>
        {loading && <Loader2 className="w-4 h-4 text-[#0052FF] animate-spin mt-1" />}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-3 py-4 border-b border-slate-200">
        <div>
          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 block mb-1.5">
            New range width
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: "tight", label: "+-5%" },
                { id: "balanced", label: "+-15%" },
                { id: "wide", label: "+-30%" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPresetChange(opt.id)}
                className={`py-1.5 rounded text-xs font-mono font-medium border transition-colors cursor-pointer ${
                  preset === opt.id
                    ? "bg-[#0B1220] text-white border-[#0B1220]"
                    : "bg-[#F6F7F9] text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 block mb-1.5">
            Swap slippage
          </label>
          <div className="grid grid-cols-3 gap-1">
            {SLIPPAGE_OPTIONS.map((opt) => (
              <button
                key={opt.bps}
                type="button"
                onClick={() => setSlippageBps(opt.bps)}
                className={`py-1.5 rounded text-xs font-mono font-medium border transition-colors cursor-pointer ${
                  slippageBps === opt.bps
                    ? "bg-[#0B1220] text-white border-[#0B1220]"
                    : "bg-[#F6F7F9] text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {sim && (
        <div className="mt-4 space-y-4">
          {/* Current vs New range */}
          <div className="bg-[#F6F7F9] border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Current range</span>
              <span className="font-mono text-slate-700">
                {formatNumber(position.minPrice)} to {formatNumber(position.maxPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Fresh centered range</span>
              <span className="font-mono font-semibold text-[#0052FF]">
                {formatNumber(sim.newMinPrice)} to {formatNumber(sim.newMaxPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Aligned ticks (spacing {position.tickSpacing})</span>
              <span className="font-mono text-slate-700">
                [{sim.newTickLower}, {sim.newTickUpper}]
              </span>
            </div>
          </div>

          {/* Live eth_call status */}
          <div
            className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
              sim.withdrawSimulationPassed
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                sim.withdrawSimulationPassed ? "text-emerald-600" : "text-amber-600"
              }`}
            />
            <div>
              <p className="font-semibold">
                {sim.withdrawSimulationPassed
                  ? "Base mainnet eth_call simulation passed"
                  : "Simulation note"}
              </p>
              <p className="mt-0.5 opacity-90">{sim.withdrawSimulationMessage}</p>
            </div>
          </div>

          {/* Honest cost & risk breakdown */}
          <div className="border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
            <p className="font-semibold text-[#0B1220]">Cost &amp; risk breakdown</p>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Estimated total Base gas</span>
              <span className="font-mono font-medium text-[#0B1220] tabular-nums">
                {sim.estimatedTotalGasEth.toFixed(6)} ETH (~$
                {sim.estimatedTotalGasUsd < 0.01
                  ? "<0.01"
                  : sim.estimatedTotalGasUsd.toFixed(2)}
                )
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Uncollected fees claimed in Step 1</span>
              <span className="font-mono text-[#0B1220]">
                {formatNumber(position.uncollectedFee0, 5)} {position.token0.symbol} +{" "}
                {formatNumber(position.uncollectedFee1, 5)} {position.token1.symbol}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{sim.impermanentLossNote}</span>
            </div>
          </div>

          {/* Wallet status */}
          {!connectedWallet ? (
            <button
              type="button"
              onClick={onConnectWallet}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0052FF] hover:bg-[#0045D8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              Connect wallet to sign rebalance steps
            </button>
          ) : !walletOwnsPosition ? (
            <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
              Viewing read-only wallet <span className="font-mono">{owner.slice(0, 6)}...{owner.slice(-4)}</span>.
              Connect this owner wallet to send transactions.
            </div>
          ) : null}

          {walletError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {walletError}
            </div>
          )}

          {/* Prepared transaction steps */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              Prepared wallet steps ({sim.steps.length})
            </p>
            {sim.steps.map((step) => {
              const hash = txHashes[step.id];
              const isSigning = signingStepId === step.id;
              return (
                <div
                  key={step.id}
                  className="p-3 rounded-lg border border-slate-200 bg-[#F6F7F9] text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-[#0B1220]">
                      Step {step.stepNumber}: {step.title}
                    </div>
                    {step.simulated && step.simulationOk && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        eth_call OK
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{step.description}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      To: {step.to.slice(0, 8)}...{step.to.slice(-6)}
                    </span>

                    {hash ? (
                      <a
                        href={`https://basescan.org/tx/${hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-emerald-700 hover:underline"
                      >
                        Sent: {hash.slice(0, 8)}...
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={!walletOwnsPosition || isSigning}
                        onClick={() => void signStep(step)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0B1220] text-white text-[11px] font-medium hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isSigning ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Check wallet...
                          </>
                        ) : (
                          `Sign Step ${step.stepNumber}`
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
