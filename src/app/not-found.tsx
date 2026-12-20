import Link from "next/link";
import { ArrowDiscLink, DriftLockup } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F4F5F3] text-[#111318] tick-grid-light flex flex-col justify-between px-4 sm:px-6 py-8">
      <div className="max-w-5xl w-full mx-auto">
        <Link href="/" aria-label="Drift home">
          <DriftLockup variant="light" size="sm" />
        </Link>
      </div>

      <div className="max-w-xl w-full mx-auto my-12 rounded-2xl border border-[#D6DBE2] bg-white shadow-[0_18px_48px_rgba(17,19,24,0.07)] overflow-hidden">
        <div className="px-6 py-4 bg-[#0E1014] text-[#F4F5F3] flex items-center justify-between">
          <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#F26843] font-semibold">
            Error 404 · Out of Range
          </span>
          <span className="text-xs font-mono-tabular text-[#A6AFBE]">
            Chain 8453
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111318]">
            This desk route is outside our active ticks.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4B5563]">
            The page you requested does not exist on Drift. Return to the
            overview or jump straight into the live Base LP rebalance desk.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ArrowDiscLink href="/app" variant="dark" size="md">
              Open Live Desk
            </ArrowDiscLink>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-[#F4F5F3] px-5 min-h-[48px] text-[15px] font-medium text-[#111318] hover:border-[#111318] transition-colors"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto text-xs font-mono-tabular text-[#4B5563]">
        Drift · Base LP Out-of-Range Guard &amp; Rebalance Desk
      </div>
    </main>
  );
}
