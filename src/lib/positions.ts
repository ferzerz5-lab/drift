import { formatUnits, isAddress, parseAbiItem, type Address } from "viem";
import {
  AERODROME_FACTORY_ABI,
  AERODROME_PM_ABI,
  AERODROME_POOL_ABI,
  CONTRACTS,
  ERC20_ABI,
  FEE_TO_TICK_SPACING,
  UNISWAP_FACTORY_ABI,
  UNISWAP_V3_PM_ABI,
  UNISWAP_POOL_ABI,
} from "./contracts";
import {
  computeRangeHealth,
  getTokenAmountsForLiquidity,
  sqrtPriceX96ToPrice,
  tickToPrice,
  type RangeStatus,
} from "./math";
import { getBaseClient, getRpcStatus, type RpcStatus } from "./rpc";

export type ProtocolId = "uniswap-v3" | "aerodrome-slipstream";

export interface LivePosition {
  id: string;
  protocol: ProtocolId;
  protocolLabel: string;
  positionManager: Address;
  tokenId: string;
  poolAddress: Address;
  token0: {
    address: Address;
    symbol: string;
    decimals: number;
  };
  token1: {
    address: Address;
    symbol: string;
    decimals: number;
  };
  pairLabel: string;
  priceUnitLabel: string;
  invertDisplayPrice: boolean;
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
  status: RangeStatus;
  inRange: boolean;
  positionPct: number;
  distanceToEdgePct: number;
}

export interface WalletPositionsResponse {
  wallet: Address;
  blockNumber: string;
  checkedAt: string;
  rpc: RpcStatus;
  totalNftsChecked: number;
  activeCount: number;
  outOfRangeCount: number;
  nearEdgeCount: number;
  inRangeCount: number;
  positions: LivePosition[];
}

export interface BasePulseEvent {
  type: "Swap" | "Mint" | "Burn";
  blockNumber: string;
  txHash: string;
  tick: number | null;
  summary: string;
}

export interface BasePulseResponse {
  blockNumber: string;
  blockTimestamp: number;
  gasPriceGwei: number;
  ethPriceUsd: number;
  wethUsdcTick: number;
  wethUsdcPool: Address;
  rpc: RpcStatus;
  recentEvents: BasePulseEvent[];
}

const MAX_UINT128 = (1n << 128n) - 1n;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const STABLE_SYMBOLS = new Set(["USDC", "USDBC", "USDT", "DAI", "EURC", "USDS", "DOLA"]);
const MAX_NFTS_PER_PROTOCOL = 30;

const tokenMetaCache = new Map<string, { symbol: string; decimals: number }>();

async function resolveTokenMeta(
  addresses: Address[]
): Promise<Map<string, { symbol: string; decimals: number }>> {
  const client = getBaseClient();
  const unique = [...new Set(addresses.map((a) => a.toLowerCase()))];
  const missing = unique.filter((a) => !tokenMetaCache.has(a));

  if (missing.length > 0) {
    const calls = missing.flatMap((addr) => [
      { address: addr as Address, abi: ERC20_ABI, functionName: "symbol" as const },
      { address: addr as Address, abi: ERC20_ABI, functionName: "decimals" as const },
    ]);
    const results = await client.multicall({ contracts: calls, allowFailure: true });
    for (let i = 0; i < missing.length; i++) {
      const symRes = results[i * 2];
      const decRes = results[i * 2 + 1];
      const symbol =
        symRes.status === "success" && typeof symRes.result === "string" && symRes.result.trim()
          ? symRes.result.trim().slice(0, 18)
          : `${missing[i].slice(0, 6)}..${missing[i].slice(-3)}`;
      const decimals =
        decRes.status === "success" && typeof decRes.result === "number"
          ? decRes.result
          : 18;
      tokenMetaCache.set(missing[i], { symbol, decimals });
    }
  }

  return tokenMetaCache;
}

function shouldInvertPair(symbol0: string, symbol1: string): boolean {
  const s0 = symbol0.toUpperCase();
  const s1 = symbol1.toUpperCase();
  if (STABLE_SYMBOLS.has(s0) && !STABLE_SYMBOLS.has(s1)) return true;
  if (s0 === "WETH" && s1 === "CBBTC") return true;
  return false;
}

async function fetchProtocolPositions(
  wallet: Address,
  protocol: ProtocolId,
  edgeBufferPct: number
): Promise<{ checked: number; positions: LivePosition[] }> {
  const client = getBaseClient();
  const isAero = protocol === "aerodrome-slipstream";
  const pmAddress = isAero
    ? CONTRACTS.aerodromePositionManager
    : CONTRACTS.uniswapV3PositionManager;
  const pmAbi = isAero ? AERODROME_PM_ABI : UNISWAP_V3_PM_ABI;

  const balance = await client
    .readContract({
      address: pmAddress,
      abi: pmAbi,
      functionName: "balanceOf",
      args: [wallet],
    })
    .catch(() => 0n);

  const totalCount = Number(balance);
  if (totalCount === 0) return { checked: 0, positions: [] };

  const countToScan = Math.min(totalCount, MAX_NFTS_PER_PROTOCOL);
  const startIndex = totalCount - countToScan;

  const idCalls = Array.from({ length: countToScan }, (_, i) => ({
    address: pmAddress,
    abi: pmAbi,
    functionName: "tokenOfOwnerByIndex" as const,
    args: [wallet, BigInt(startIndex + i)] as const,
  }));

  const idResults = await client.multicall({ contracts: idCalls, allowFailure: true });
  const tokenIds: bigint[] = [];
  for (const r of idResults) {
    if (r.status === "success" && typeof r.result === "bigint") {
      tokenIds.push(r.result);
    }
  }
  if (tokenIds.length === 0) return { checked: 0, positions: [] };

  const posCalls = tokenIds.map((tid) => ({
    address: pmAddress,
    abi: pmAbi,
    functionName: "positions" as const,
    args: [tid] as const,
  }));

  const posResults = await client.multicall({ contracts: posCalls, allowFailure: true });

  interface RawPos {
    tokenId: bigint;
    token0: Address;
    token1: Address;
    feeOrSpacing: number;
    tickLower: number;
    tickUpper: number;
    liquidity: bigint;
    tokensOwed0: bigint;
    tokensOwed1: bigint;
  }

  const activeRaw: RawPos[] = [];
  for (let i = 0; i < tokenIds.length; i++) {
    const r = posResults[i];
    if (r.status !== "success" || !Array.isArray(r.result)) continue;
    const tuple = r.result as unknown as readonly [
      bigint,
      Address,
      Address,
      Address,
      number,
      number,
      number,
      bigint,
      bigint,
      bigint,
      bigint,
      bigint,
    ];
    if (tuple[7] <= 0n) continue;
    activeRaw.push({
      tokenId: tokenIds[i],
      token0: tuple[2],
      token1: tuple[3],
      feeOrSpacing: Number(tuple[4]),
      tickLower: Number(tuple[5]),
      tickUpper: Number(tuple[6]),
      liquidity: tuple[7],
      tokensOwed0: tuple[10],
      tokensOwed1: tuple[11],
    });
  }

  if (activeRaw.length === 0) return { checked: tokenIds.length, positions: [] };

  const poolCalls = activeRaw.map((p) =>
    isAero
      ? {
          address: CONTRACTS.aerodromeFactory,
          abi: AERODROME_FACTORY_ABI,
          functionName: "getPool" as const,
          args: [p.token0, p.token1, p.feeOrSpacing] as const,
        }
      : {
          address: CONTRACTS.uniswapV3Factory,
          abi: UNISWAP_FACTORY_ABI,
          functionName: "getPool" as const,
          args: [p.token0, p.token1, p.feeOrSpacing] as const,
        }
  );

  const [poolResults, metaMap] = await Promise.all([
    client.multicall({ contracts: poolCalls, allowFailure: true }),
    resolveTokenMeta(activeRaw.flatMap((p) => [p.token0, p.token1])),
  ]);

  const validPairs: { raw: RawPos; pool: Address }[] = [];
  for (let i = 0; i < activeRaw.length; i++) {
    const pr = poolResults[i];
    if (
      pr.status === "success" &&
      typeof pr.result === "string" &&
      pr.result.toLowerCase() !== ZERO_ADDRESS
    ) {
      validPairs.push({ raw: activeRaw[i], pool: pr.result as Address });
    }
  }

  if (validPairs.length === 0) return { checked: tokenIds.length, positions: [] };

  const uniquePools = [...new Set(validPairs.map((v) => v.pool.toLowerCase()))] as Address[];
  const poolStateResults = isAero
    ? await client.multicall({
        contracts: uniquePools.flatMap((pool) => [
          { address: pool, abi: AERODROME_POOL_ABI, functionName: "slot0" as const },
          { address: pool, abi: AERODROME_POOL_ABI, functionName: "fee" as const },
        ]),
        allowFailure: true,
      })
    : await client.multicall({
        contracts: uniquePools.flatMap((pool) => [
          { address: pool, abi: UNISWAP_POOL_ABI, functionName: "slot0" as const },
          { address: pool, abi: UNISWAP_POOL_ABI, functionName: "tickSpacing" as const },
        ]),
        allowFailure: true,
      });

  const poolStateMap = new Map<
    string,
    { sqrtPriceX96: bigint; tick: number; secondVal: number }
  >();
  for (let i = 0; i < uniquePools.length; i++) {
    const slotRes = poolStateResults[i * 2];
    const secondRes = poolStateResults[i * 2 + 1];
    if (slotRes.status !== "success" || !Array.isArray(slotRes.result)) continue;
    const s0 = slotRes.result as unknown as readonly [bigint, number, ...unknown[]];
    poolStateMap.set(uniquePools[i].toLowerCase(), {
      sqrtPriceX96: s0[0],
      tick: Number(s0[1]),
      secondVal:
        secondRes.status === "success" ? Number(secondRes.result) : isAero ? 500 : 60,
    });
  }

  const feePromises = validPairs.map(async ({ raw }) => {
    try {
      const sim = await client.simulateContract({
        address: pmAddress,
        abi: pmAbi,
        functionName: "collect",
        account: wallet,
        args: [
          {
            tokenId: raw.tokenId,
            recipient: wallet,
            amount0Max: MAX_UINT128,
            amount1Max: MAX_UINT128,
          },
        ],
      });
      return sim.result as readonly [bigint, bigint];
    } catch {
      return [raw.tokensOwed0, raw.tokensOwed1] as const;
    }
  });

  const feeResults = await Promise.all(feePromises);

  const positions: LivePosition[] = [];
  for (let i = 0; i < validPairs.length; i++) {
    const { raw, pool } = validPairs[i];
    const state = poolStateMap.get(pool.toLowerCase());
    if (!state) continue;

    const meta0 = metaMap.get(raw.token0.toLowerCase()) ?? { symbol: "TKN0", decimals: 18 };
    const meta1 = metaMap.get(raw.token1.toLowerCase()) ?? { symbol: "TKN1", decimals: 18 };

    const fee = isAero ? state.secondVal : raw.feeOrSpacing;
    const tickSpacing = isAero
      ? raw.feeOrSpacing
      : state.secondVal || FEE_TO_TICK_SPACING[raw.feeOrSpacing] || 60;

    const rawCurrentPrice = sqrtPriceX96ToPrice(
      state.sqrtPriceX96,
      meta0.decimals,
      meta1.decimals
    );
    const rawMinPrice = tickToPrice(raw.tickLower, meta0.decimals, meta1.decimals);
    const rawMaxPrice = tickToPrice(raw.tickUpper, meta0.decimals, meta1.decimals);

    const invert = shouldInvertPair(meta0.symbol, meta1.symbol);
    const currentPrice = invert && rawCurrentPrice > 0 ? 1 / rawCurrentPrice : rawCurrentPrice;
    const minPrice = invert && rawMaxPrice > 0 ? 1 / rawMaxPrice : rawMinPrice;
    const maxPrice = invert && rawMinPrice > 0 ? 1 / rawMinPrice : rawMaxPrice;

    const pairLabel = invert
      ? `${meta1.symbol}/${meta0.symbol}`
      : `${meta0.symbol}/${meta1.symbol}`;
    const priceUnitLabel = invert
      ? `${meta0.symbol} per ${meta1.symbol}`
      : `${meta1.symbol} per ${meta0.symbol}`;

    const amounts = getTokenAmountsForLiquidity(
      state.sqrtPriceX96,
      raw.tickLower,
      raw.tickUpper,
      raw.liquidity,
      meta0.decimals,
      meta1.decimals
    );

    const health = computeRangeHealth(
      state.tick,
      raw.tickLower,
      raw.tickUpper,
      edgeBufferPct
    );

    const [fee0Raw, fee1Raw] = feeResults[i];
    const uncollectedFee0 = Number(formatUnits(fee0Raw, meta0.decimals));
    const uncollectedFee1 = Number(formatUnits(fee1Raw, meta1.decimals));

    positions.push({
      id: `${protocol}-${raw.tokenId.toString()}`,
      protocol,
      protocolLabel: isAero ? "Aerodrome Slipstream" : "Uniswap v3",
      positionManager: pmAddress,
      tokenId: raw.tokenId.toString(),
      poolAddress: pool,
      token0: { address: raw.token0, symbol: meta0.symbol, decimals: meta0.decimals },
      token1: { address: raw.token1, symbol: meta1.symbol, decimals: meta1.decimals },
      pairLabel,
      priceUnitLabel,
      invertDisplayPrice: invert,
      fee,
      tickSpacing,
      tickLower: raw.tickLower,
      tickUpper: raw.tickUpper,
      currentTick: state.tick,
      sqrtPriceX96: state.sqrtPriceX96.toString(),
      liquidity: raw.liquidity.toString(),
      currentPrice,
      minPrice,
      maxPrice,
      amount0: amounts.amount0,
      amount1: amounts.amount1,
      amount0Raw: amounts.amount0Raw.toString(),
      amount1Raw: amounts.amount1Raw.toString(),
      token0SharePct: amounts.token0SharePct,
      token1SharePct: amounts.token1SharePct,
      uncollectedFee0,
      uncollectedFee1,
      status: health.status,
      inRange: health.inRange,
      positionPct: invert ? 100 - health.positionPct : health.positionPct,
      distanceToEdgePct: health.distanceToEdgePct,
    });
  }

  return { checked: tokenIds.length, positions };
}

export async function getWalletPositions(
  walletInput: string,
  edgeBufferPct = 10
): Promise<WalletPositionsResponse> {
  if (!isAddress(walletInput)) {
    throw new Error("Please enter a valid Base wallet address starting with 0x.");
  }

  const wallet = walletInput as Address;
  const client = getBaseClient();

  const [blockNumber, uniRes, aeroRes] = await Promise.all([
    client.getBlockNumber(),
    fetchProtocolPositions(wallet, "uniswap-v3", edgeBufferPct),
    fetchProtocolPositions(wallet, "aerodrome-slipstream", edgeBufferPct),
  ]);

  const allPositions = [...uniRes.positions, ...aeroRes.positions];

  const priority: Record<RangeStatus, number> = {
    out_of_range_below: 0,
    out_of_range_above: 0,
    near_edge: 1,
    in_range: 2,
  };
  allPositions.sort((a, b) => priority[a.status] - priority[b.status]);

  const outOfRangeCount = allPositions.filter((p) => !p.inRange).length;
  const nearEdgeCount = allPositions.filter((p) => p.status === "near_edge").length;
  const inRangeCount = allPositions.filter((p) => p.status === "in_range").length;

  return {
    wallet,
    blockNumber: blockNumber.toString(),
    checkedAt: new Date().toISOString(),
    rpc: getRpcStatus(),
    totalNftsChecked: uniRes.checked + aeroRes.checked,
    activeCount: allPositions.length,
    outOfRangeCount,
    nearEdgeCount,
    inRangeCount,
    positions: allPositions,
  };
}

export async function getBasePulse(): Promise<BasePulseResponse> {
  const client = getBaseClient();
  const [block, gasPrice, slot0] = await Promise.all([
    client.getBlock({ blockTag: "latest" }),
    client.getGasPrice(),
    client.readContract({
      address: CONTRACTS.wethUsdcPool500,
      abi: UNISWAP_POOL_ABI,
      functionName: "slot0",
    }),
  ]);

  const ethPriceUsd = sqrtPriceX96ToPrice(slot0[0], 18, 6);
  const wethUsdcTick = Number(slot0[1]);

  const fromBlock = block.number > 150n ? block.number - 150n : 0n;
  const recentEvents: BasePulseEvent[] = [];

  try {
    const swapLogs = await client.getLogs({
      address: CONTRACTS.wethUsdcPool500,
      event: parseAbiItem(
        "event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)"
      ),
      fromBlock,
      toBlock: block.number,
    });

    for (const log of swapLogs.slice(-5).reverse()) {
      const tick = log.args.tick !== undefined ? Number(log.args.tick) : null;
      const usdcAmt =
        log.args.amount1 !== undefined
          ? Math.abs(Number(formatUnits(log.args.amount1, 6)))
          : 0;
      const ethAmt =
        log.args.amount0 !== undefined
          ? Math.abs(Number(formatUnits(log.args.amount0, 18)))
          : 0;
      recentEvents.push({
        type: "Swap",
        blockNumber: log.blockNumber.toString(),
        txHash: log.transactionHash,
        tick,
        summary: `${ethAmt.toFixed(3)} WETH / ${usdcAmt.toLocaleString("en-US", { maximumFractionDigits: 0 })} USDC at tick ${tick ?? "n/a"}`,
      });
    }
  } catch {
    // Public RPCs occasionally throttle getLogs; return live block and slot0 cleanly
  }

  return {
    blockNumber: block.number.toString(),
    blockTimestamp: Number(block.timestamp),
    gasPriceGwei: Number(gasPrice) / 1e9,
    ethPriceUsd,
    wethUsdcTick,
    wethUsdcPool: CONTRACTS.wethUsdcPool500,
    rpc: getRpcStatus(),
    recentEvents,
  };
}
