import type { Metadata } from "next";
import { Suspense } from "react";
import { DriftDeskClient } from "@/components/DriftDeskClient";

export const metadata: Metadata = {
  title: "Live Base LP Guard & Rebalance Desk",
  description:
    "Inspect any Base mainnet wallet for active Uniswap v3 and Aerodrome Slipstream LP NFTs, run eth_call rebalance simulations, and sign each step in your own wallet.",
};

export default function DeskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F5F3] flex items-center justify-center text-sm font-mono-tabular text-[#4B5563]">
          Loading Base LP Rebalance Desk…
        </div>
      }
    >
      <DriftDeskClient />
    </Suspense>
  );
}
