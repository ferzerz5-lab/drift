"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ArrowDiscLink, DriftLockup } from "@/components/BrandMark";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#signals", label: "Live signals" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
];

export function FloatingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-5xl mx-auto pointer-events-auto">
        <nav
          aria-label="Primary navigation"
          className={`flex items-center justify-between gap-3 rounded-full border px-3.5 sm:px-4 py-2 transition-all duration-200 ${
            scrolled
              ? "bg-white/95 border-[#D6DBE2] shadow-[0_8px_28px_rgba(17,19,24,0.10)] backdrop-blur-md"
              : "bg-white/88 border-[#E0E3E7] shadow-[0_2px_12px_rgba(17,19,24,0.05)] backdrop-blur-md"
          }`}
        >
          <Link
            href="/"
            className="inline-flex items-center min-h-[40px] pl-1 pr-2 rounded-full"
            aria-label="Drift home"
          >
            <DriftLockup variant="light" size="sm" />
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center px-3.5 min-h-[40px] rounded-full text-sm font-medium text-[#374151] hover:text-[#111318] hover:bg-[#F4F5F3] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/app?mode=replay"
              className="inline-flex items-center px-3.5 min-h-[40px] rounded-full text-sm font-medium text-[#374151] hover:text-[#111318] hover:bg-[#F4F5F3] transition-colors"
            >
              Price Replay
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ArrowDiscLink href="/app" size="sm" variant="dark">
                Open Desk
              </ArrowDiscLink>
            </div>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#E0E3E7] bg-[#F4F5F3] text-[#111318] hover:bg-[#E9ECEF] transition-colors cursor-pointer"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile drawer */}
        {open && (
          <div
            id="mobile-nav-drawer"
            className="md:hidden mt-2 rounded-2xl border border-[#E0E3E7] bg-white shadow-[0_18px_42px_rgba(17,19,24,0.14)] p-4 flex flex-col gap-1"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3.5 min-h-[46px] rounded-xl text-[15px] font-medium text-[#111318] hover:bg-[#F4F5F3] transition-colors"
              >
                <span>{item.label}</span>
              </a>
            ))}
            <Link
              href="/app?mode=replay"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between px-3.5 min-h-[46px] rounded-xl text-[15px] font-medium text-[#111318] hover:bg-[#F4F5F3] transition-colors"
            >
              <span>Simulated Price Replay</span>
            </Link>
            <div className="pt-3 mt-2 border-t border-[#E0E3E7]">
              <ArrowDiscLink
                href="/app"
                variant="dark"
                className="w-full justify-between"
                onClick={() => setOpen(false)}
              >
                Open Live Rebalance Desk
              </ArrowDiscLink>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
