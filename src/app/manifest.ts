import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Drift: Base LP Out-of-Range Guard & Rebalance Desk",
    short_name: "Drift",
    description:
      "Watch Uniswap v3 and Aerodrome Slipstream positions on Base live, catch out-of-range pools earning $0, and prepare wallet-signed rebalance steps.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F5F3",
    theme_color: "#111318",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
