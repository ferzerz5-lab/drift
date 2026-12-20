import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function TickBracketMark({
  variant = "light",
  className = "w-7 h-7",
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const stroke = variant === "dark" ? "#F4F5F3" : "#111318";
  const cursor = variant === "dark" ? "#F26843" : "#D94A26";
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <line
        x1="12"
        y1="24"
        x2="36"
        y2="24"
        stroke={stroke}
        strokeOpacity="0.24"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <line
        x1="18"
        y1="20"
        x2="18"
        y2="28"
        stroke={stroke}
        strokeOpacity="0.28"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <line
        x1="24"
        y1="19"
        x2="24"
        y2="29"
        stroke={stroke}
        strokeOpacity="0.36"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <line
        x1="30"
        y1="20"
        x2="30"
        y2="28"
        stroke={stroke}
        strokeOpacity="0.28"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <path
        d="M16 9H7V39H16"
        stroke={stroke}
        strokeWidth="3.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M32 9H41V39H32"
        stroke={stroke}
        strokeWidth="3.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="27" y="12" width="4.5" height="24" rx="1" fill={cursor} />
    </svg>
  );
}

export function DriftLockup({
  variant = "light",
  size = "md",
}: {
  variant?: "light" | "dark";
  size?: "sm" | "md";
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <TickBracketMark
        variant={variant}
        className={size === "sm" ? "w-6 h-6 shrink-0" : "w-7 h-7 shrink-0"}
      />
      <span
        className={`font-display font-bold tracking-[-0.04em] leading-none ${
          size === "sm" ? "text-[19px]" : "text-[22px]"
        } ${variant === "dark" ? "text-[#F4F5F3]" : "text-[#111318]"}`}
      >
        Drift
      </span>
    </span>
  );
}

export function ArrowDiscLink({
  href,
  children,
  variant = "dark",
  size = "md",
  className = "",
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "dark" | "light";
  size?: "sm" | "md";
  className?: string;
  onClick?: () => void;
}) {
  const isDark = variant === "dark";
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group inline-flex items-center gap-3 rounded-full font-medium transition-all duration-200 whitespace-nowrap ${
        size === "sm"
          ? "pl-4 pr-1.5 py-1.5 text-sm min-h-[40px]"
          : "pl-5 pr-2 py-2 text-[15px] min-h-[48px]"
      } ${
        isDark
          ? "bg-[#111318] text-[#F4F5F3] hover:bg-[#1E222B] shadow-[0_1px_2px_rgba(17,19,24,0.18)]"
          : "bg-[#F4F5F3] text-[#111318] hover:bg-white shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
      } ${className}`}
    >
      <span>{children}</span>
      <span
        className={`inline-flex items-center justify-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 ${
          size === "sm" ? "w-7 h-7" : "w-8 h-8"
        } ${
          isDark
            ? "bg-[#D94A26] text-white"
            : "bg-[#111318] text-[#F4F5F3]"
        }`}
      >
        <ArrowRight className={size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} />
      </span>
    </Link>
  );
}

export function QuicknodeBadge({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  return (
    <a
      href="https://www.quicknode.com"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Powered by Quicknode"
      className={`inline-flex flex-col items-start gap-1 rounded-lg transition-opacity group ${
        variant === "dark"
          ? "py-1 opacity-95 hover:opacity-100"
          : "bg-[#0E1014] border border-[#262B36] px-3 py-2 opacity-95 hover:opacity-100"
      }`}
    >
      <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#A6AFBE] group-hover:text-white transition-colors leading-none">
        POWERED BY
      </span>
      <img
        src="/quicknode-logo.svg"
        alt="Quicknode"
        width={118}
        height={19}
        className="h-[19px] w-auto"
      />
    </a>
  );
}
