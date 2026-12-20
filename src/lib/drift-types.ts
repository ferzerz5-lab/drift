export interface RpcMeta {
  providerLabel: string;
  usingQuicknode: boolean;
  chainId: number;
  chainName: string;
}

export interface PulseEvent {
  type: string;
  blockNumber: string;
  txHash: string;
  tick: number;
  summary: string;
}

export interface PulseData {
  blockNumber: string;
  blockTimestamp: number;
  gasPriceGwei: number;
  ethPriceUsd: number;
  wethUsdcTick: number;
  wethUsdcPool: string;
  rpc: RpcMeta;
  recentEvents: PulseEvent[];
}

export interface TokenInfo {
  address: string;
  symbol: string;
  decimals: number;
}

export type PositionStatus =
  | "out_of_range_below"
  | "out_of_range_above"
  | "near_edge"
  | "in_range";

export interface LpPosition {
  id: string;
  protocol: string;
  protocolLabel: string;
  positionManager: string;
  tokenId: string;
  poolAddress: string;
  token0: TokenInfo;
  token1: TokenInfo;
  pairLabel: string;
  priceUnitLabel: string;
  invertDisplayPrice?: boolean;
  fee: number;
  tickSpacing: number;
  tickLower: number;
  tickUpper: number;
  currentTick: number;
  sqrtPriceX96: string;
  liquidity: string;
  currentPrice: number;
  minPrice: number;
  maxPrice: number;
  amount0: number;
  amount1: number;
  amount0Raw: string;
  amount1Raw: string;
  token0SharePct: number;
  token1SharePct: number;
  uncollectedFee0: number;
  uncollectedFee1: number;
  status: PositionStatus;
  inRange: boolean;
  positionPct: number;
  distanceToEdgePct: number;
}

export interface PositionsResponseData {
  wallet: string;
  blockNumber: string;
  checkedAt: string;
  rpc: RpcMeta;
  totalNftsChecked: number;
  activeCount: number;
  outOfRangeCount: number;
  nearEdgeCount: number;
  inRangeCount: number;
  positions: LpPosition[];
}

export type RangePreset = "tight" | "balanced" | "wide";

export interface RebalanceStep {
  stepNumber: number;
  id: string;
  title: string;
  description: string;
  to: string;
  data: string;
  value: string;
  simulated: boolean;
  simulationOk: boolean;
  simulationNote: string;
  estimatedGas: string;
}

export interface RebalancePlanData {
  positionId: string;
  tokenId: string;
  protocol: string;
  owner: string;
  preset: RangePreset;
  slippageBps: number;
  newTickLower: number;
  newTickUpper: number;
  newMinPrice: number;
  newMaxPrice: number;
  currentPrice: number;
  estimatedTotalGasEth: number;
  estimatedTotalGasUsd: number;
  ethPriceUsd: number;
  withdrawSimulationPassed: boolean;
  withdrawSimulationMessage: string;
  needsSwap: boolean;
  swapSummary: string;
  impermanentLossNote: string;
  steps: RebalanceStep[];
}

export interface WebhookDelivery {
  id: string;
  receivedAt: string;
  eventCount: number;
  poolMatches: number;
  source: string;
  events: Array<{
    eventName: string;
    poolAddress: string;
    blockNumber: string;
    txHash: string;
    source: string;
  }>;
}

export interface WebhookStatusResponse {
  ok: boolean;
  webhookSecured: boolean;
  endpointPath: string;
  supportedEvents: string[];
  recentDeliveries: WebhookDelivery[];
}

export const DEMO_WALLETS = {
  outOfRange: "0xD5453D8A019Be156E0D446F82c7d826f8A7635d7",
  healthy: "0x9313898d7eA0D0a0c0fed1672469Fcc098d7d6A0",
} as const;

export const BASE_CONTRACTS = [
  {
    label: "Uniswap v3 NFPM",
    address: "0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1",
  },
  {
    label: "Uniswap v3 SwapRouter02",
    address: "0x2626664c2603336E57B271c5C0b26F421741e481",
  },
  {
    label: "Aerodrome Slipstream NFPM",
    address: "0x827922686190790b37229fd06084350E74485b72",
  },
  {
    label: "WETH / USDC 0.05% Reference Pool",
    address: "0xd0b53D9277642d899DF5C87A3966A349A798F224",
  },
] as const;

export const FALLBACK_PULSE: PulseData = {
  blockNumber: "73073481",
  blockTimestamp: 1797805071,
  gasPriceGwei: 0.006,
  ethPriceUsd: 1537.77,
  wethUsdcTick: -202940,
  wethUsdcPool: "0xd0b53D9277642d899DF5C87A3966A349A798F224",
  rpc: {
    providerLabel: "Base Public RPC",
    usingQuicknode: false,
    chainId: 8453,
    chainName: "Base Mainnet",
  },
  recentEvents: [
    {
      type: "Swap",
      blockNumber: "73073423",
      txHash: "0xe4c3b87d9b8c0e3db4aeaef23788d966dc9ade17930cca1d0e69ea4d5870193d",
      tick: -202940,
      summary: "0.002 WETH / 3 USDC at tick -202940",
    },
    {
      type: "Swap",
      blockNumber: "73073402",
      txHash: "0x40c8e368f9b326f6f32656c6ff8ea4d4e121359f3eea0f6a4483939cf5cd571b",
      tick: -202940,
      summary: "0.007 WETH / 10 USDC at tick -202940",
    },
    {
      type: "Swap",
      blockNumber: "73073382",
      txHash: "0x21ab13e78b7fb010c8434dba7a7031e3ac540b38edad49623b3df222a67519a6",
      tick: -202940,
      summary: "0.001 WETH / 2 USDC at tick -202940",
    },
  ],
};

export function shortAddress(addr: string, head = 6, tail = 4): string {
  if (!addr || addr.length <= head + tail + 2) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "--";
  const abs = Math.abs(value);
  if (abs === 0) return "0";
  if (abs >= 1000) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  if (abs >= 1) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  }
  if (abs >= 0.0001) {
    return value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
  }
  return "<0.0001";
}

/** Human-readable fee formatter that never outputs scientific notation like 4.23e-5 */
export function formatFeeAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value < 0.000001) return "<0.000001";
  if (value < 0.0001) return value.toFixed(6).replace(/0+$/, "");
  if (value < 1) return value.toFixed(4).replace(/0+$/, "");
  if (value < 1000) return value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function formatFeeTier(fee: number): string {
  return `${(fee / 10000).toFixed(2)}%`;
}

export function formatUsdGas(usd: number): string {
  if (!Number.isFinite(usd)) return "<$0.01";
  if (usd < 0.01) return "<$0.01";
  return `$${usd.toFixed(2)}`;
}

export function formatEthGas(eth: number): string {
  if (!Number.isFinite(eth) || eth <= 0) return "0.000000 ETH";
  return `${eth.toFixed(6)} ETH`;
}

export function isOutOfRange(status: PositionStatus): boolean {
  return status === "out_of_range_above" || status === "out_of_range_below";
}
