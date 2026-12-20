import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Drift: Base LP Out-of-Range Guard & Rebalance Desk";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0E1014",
          color: "#F4F5F3",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
            <line x1="12" y1="24" x2="36" y2="24" stroke="#F4F5F3" strokeOpacity="0.3" strokeWidth="2" />
            <path d="M16 9H7V39H16" stroke="#F4F5F3" strokeWidth="4" />
            <path d="M32 9H41V39H32" stroke="#F4F5F3" strokeWidth="4" />
            <rect x="27" y="12" width="4.5" height="24" rx="1" fill="#F26843" />
          </svg>
          <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-0.04em" }}>
            Drift
          </span>
          <span
            style={{
              marginLeft: "auto",
              fontSize: 18,
              color: "#A6AFBE",
              border: "1px solid #262B36",
              padding: "8px 18px",
              borderRadius: 999,
            }}
          >
            Base Mainnet · Chain 8453
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.06, letterSpacing: "-0.03em", maxWidth: 960 }}>
            Stop letting Base LP positions sit out of range earning $0.
          </div>
          <div style={{ fontSize: 24, color: "#A6AFBE", maxWidth: 880, lineHeight: 1.4 }}>
            Non-custodial monitor and eth_call rebalance desk for Uniswap v3 and Aerodrome Slipstream on Base.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #262B36", paddingTop: "24px", fontSize: 18, color: "#A6AFBE" }}>
          <span>Zero custody · Zero private keys · Wallet-signed steps</span>
          <span style={{ color: "#F26843", fontWeight: 600 }}>Powered by Quicknode</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
