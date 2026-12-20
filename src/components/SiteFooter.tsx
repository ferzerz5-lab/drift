import React from "react";
import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { QuicknodeCredit } from "./QuicknodeCredit";

export function SiteFooter() {
  return (
    <footer className="bg-[#0B1220] text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <BrandMark theme="dark" />
            <p className="mt-3 text-sm text-slate-400 max-w-sm leading-relaxed">
              Live out-of-range monitor and non-custodial rebalance desk for Uniswap v3 and Aerodrome Slipstream liquidity providers on Base mainnet.
            </p>
            <div className="mt-5">
              <QuicknodeCredit align="left" />
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
              Navigation
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-white transition-colors">
                  Live Rebalance Desk
                </Link>
              </li>
              <li>
                <Link href="/app?mode=replay" className="hover:text-white transition-colors">
                  Simulated Range Replay
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
              Verified Base Mainnet Contracts
            </p>
            <ul className="space-y-1.5 text-xs font-mono text-slate-400">
              <li>Uniswap v3 NFPM: 0x03a5...d34f1</li>
              <li>Uniswap v3 SwapRouter02: 0x2626...1e481</li>
              <li>Aerodrome Slipstream NFPM: 0x8279...485b72</li>
              <li>Webhook receiver: /api/webhooks/quicknode</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>Non-custodial. Every transaction is signed directly in your own wallet.</span>
          <span>Base Mainnet (Chain ID 8453)</span>
        </div>
      </div>
    </footer>
  );
}
