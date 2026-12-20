import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Drift | Base LP Out-of-Range Guard & Rebalance Desk",
  description:
    "Watch your Uniswap v3 and Aerodrome Slipstream positions on Base live, catch out-of-range pools earning $0, and prepare the rebalance move for your wallet to sign. Powered by Quicknode.",
  openGraph: {
    title: "Drift | Base LP Out-of-Range Guard & Rebalance Desk",
    description:
      "Live out-of-range monitor and non-custodial rebalance desk for Base liquidity providers, powered by Quicknode Base RPC and Streams.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased min-h-screen flex flex-col bg-[#F6F7F9] text-[#0B1220]">
        {children}
      </body>
    </html>
  );
}
