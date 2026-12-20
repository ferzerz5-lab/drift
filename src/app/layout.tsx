import type { Metadata, Viewport } from "next";
import { Space_Grotesk, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://drift-base-chi.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Drift | Base LP Out-of-Range Guard & Rebalance Desk",
    template: "%s | Drift",
  },
  description:
    "Watch your Uniswap v3 and Aerodrome Slipstream positions on Base live, catch out-of-range pools earning $0, and prepare the rebalance move for your wallet to sign. Powered by Quicknode.",
  openGraph: {
    type: "website",
    siteName: "Drift",
    title: "Drift | Base LP Out-of-Range Guard & Rebalance Desk",
    description:
      "Live out-of-range monitor and non-custodial rebalance desk for Base liquidity providers, powered by Quicknode Base RPC and Streams.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Drift | Base LP Out-of-Range Guard & Rebalance Desk",
    description:
      "Live out-of-range monitor and non-custodial rebalance desk for Base liquidity providers, powered by Quicknode Base RPC and Streams.",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#111318",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased bg-[#F4F5F3] text-[#111318]">
        {children}
      </body>
    </html>
  );
}
