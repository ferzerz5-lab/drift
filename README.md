# Drift

**Live out-of-range guard and non-custodial rebalance desk for Base liquidity providers, powered by Quicknode.**

When you provide concentrated liquidity on Uniswap v3 or Aerodrome Slipstream on Base, you only earn trading fees while the pool price stays inside your chosen range. Once price leaves your range, your position sits idle earning $0 until you move it.

Drift watches real Base mainnet positions live, flags positions that are out of range or approaching their edge, calculates a fresh tick-aligned range centered on the live pool price, simulates the withdrawal via `eth_call`, and prepares each onchain step for your wallet to sign.

## What Drift does today

- **Live Base Mainnet Position Inspector:** Reads active (`liquidity > 0`) Uniswap v3 and Aerodrome Slipstream NFT positions directly from Base mainnet for any pasted `0x...` address or connected EIP-1193 wallet.
- **Live Range & Fee Visibility:** Shows current pool price vs. `[minPrice, maxPrice]`, live token split (for example, 100% single-sided when out of range), and live uncollected fees via static `collect` simulation.
- **Automatic Monitor:** Re-checks positions every 15s, 30s, or 60s with configurable edge warning buffers (5%, 10%, 20%).
- **Rebalance Planner & `eth_call` Simulator:** Calculates a tick-spacing-aligned target range (`+-5%`, `+-15%`, or `+-30%`), estimates Base gas in ETH and USD, shows a clear impermanent loss note, runs a live Base mainnet `eth_call` on Step 1 (`decreaseLiquidity` + `collect`), and builds wallet-ready calldata for withdraw, rebalance swap via `SwapRouter02`, approvals, and mint.
- **Simulated Range Replay:** Optional walkthrough toggle (`/app?mode=replay`) comparing a rebalanced WETH/USDC position vs. one left idle earning $0.
- **Quicknode Streams / Webhooks Receiver:** Live `POST /api/webhooks/quicknode` endpoint that verifies HMAC-SHA256 signatures when `QUICKNODE_WEBHOOK_SECRET` is set and decodes Base pool `Swap`, `Mint`, and `Burn` logs.

## Verified Base Mainnet Contracts

| Contract | Address |
| --- | --- |
| Uniswap v3 NonfungiblePositionManager | `0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1` |
| Uniswap v3 Factory | `0x33128a8fC17869897dcE68Ed026d694621f6FDfD` |
| Uniswap v3 SwapRouter02 | `0x2626664c2603336E57B271c5C0b26F421741e481` |
| Aerodrome Slipstream NonfungiblePositionManager | `0x827922686190790b37229fd06084350E74485b72` |
| Aerodrome Slipstream Factory | `0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A` |

## Environment Variables

Copy `.env.example` to `.env.local` for local development or add these in your Vercel project settings:

- `QUICKNODE_BASE_RPC_URL` (optional): Your Quicknode Base Mainnet HTTPS RPC endpoint. If omitted, Drift falls back to public Base mainnet RPC so the app works immediately out of the box.
- `QUICKNODE_WEBHOOK_SECRET` (optional): Secret key used to verify incoming Quicknode Streams / Webhooks `POST` requests at `/api/webhooks/quicknode`.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the overview or `http://localhost:3000/app` for the live desk.

## Powered by Quicknode

Built for Base Mainnet using Quicknode Base RPC and Quicknode Streams / Webhooks.
