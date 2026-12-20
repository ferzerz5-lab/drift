export type RangeStatus =
  | "out_of_range_below"
  | "out_of_range_above"
  | "near_edge"
  | "in_range";

export type RebalancePreset = "tight" | "balanced" | "wide";

export const MIN_TICK = -887272;
export const MAX_TICK = 887272;

const Q96 = 2 ** 96;

export function tickToPrice(
  tick: number,
  decimals0: number,
  decimals1: number
): number {
  const raw = Math.pow(1.0001, tick);
  const scale = Math.pow(10, decimals0 - decimals1);
  return raw * scale;
}

export function sqrtPriceX96ToPrice(
  sqrtPriceX96: bigint,
  decimals0: number,
  decimals1: number
): number {
  const sqrt = Number(sqrtPriceX96) / Q96;
  const raw = sqrt * sqrt;
  return raw * Math.pow(10, decimals0 - decimals1);
}

/**
 * Computes live token0 and token1 balances inside a concentrated liquidity position.
 */
export function getTokenAmountsForLiquidity(
  sqrtPriceX96: bigint,
  tickLower: number,
  tickUpper: number,
  liquidity: bigint,
  decimals0: number,
  decimals1: number
): {
  amount0: number;
  amount1: number;
  amount0Raw: bigint;
  amount1Raw: bigint;
  token0SharePct: number;
  token1SharePct: number;
} {
  const L = Number(liquidity);
  if (L <= 0) {
    return {
      amount0: 0,
      amount1: 0,
      amount0Raw: 0n,
      amount1Raw: 0n,
      token0SharePct: 0,
      token1SharePct: 0,
    };
  }

  const sqrtP = Number(sqrtPriceX96) / Q96;
  const sqrtPa = Math.pow(1.0001, tickLower / 2);
  const sqrtPb = Math.pow(1.0001, tickUpper / 2);

  let raw0 = 0;
  let raw1 = 0;

  if (sqrtP <= sqrtPa) {
    raw0 = L * ((sqrtPb - sqrtPa) / (sqrtPa * sqrtPb));
    raw1 = 0;
  } else if (sqrtP >= sqrtPb) {
    raw0 = 0;
    raw1 = L * (sqrtPb - sqrtPa);
  } else {
    raw0 = L * ((sqrtPb - sqrtP) / (sqrtP * sqrtPb));
    raw1 = L * (sqrtP - sqrtPa);
  }

  const amount0 = raw0 / Math.pow(10, decimals0);
  const amount1 = raw1 / Math.pow(10, decimals1);

  // Value both in token1 units using current price so composition % is accurate
  const price0In1 = sqrtP * sqrtP * Math.pow(10, decimals0 - decimals1);
  const val0In1 = amount0 * price0In1;
  const totalVal1 = val0In1 + amount1;

  const token0SharePct = totalVal1 > 0 ? Math.round((val0In1 / totalVal1) * 100) : 0;
  const token1SharePct = totalVal1 > 0 ? 100 - token0SharePct : 0;

  return {
    amount0,
    amount1,
    amount0Raw: BigInt(Math.max(0, Math.floor(raw0))),
    amount1Raw: BigInt(Math.max(0, Math.floor(raw1))),
    token0SharePct,
    token1SharePct,
  };
}

export function computeRangeHealth(
  currentTick: number,
  tickLower: number,
  tickUpper: number,
  edgeBufferPct: number
): {
  status: RangeStatus;
  inRange: boolean;
  positionPct: number;
  distanceToEdgePct: number;
} {
  const span = Math.max(1, tickUpper - tickLower);
  const positionPct = ((currentTick - tickLower) / span) * 100;

  if (currentTick < tickLower) {
    const outPct = ((tickLower - currentTick) / span) * 100;
    return {
      status: "out_of_range_below",
      inRange: false,
      positionPct,
      distanceToEdgePct: -outPct,
    };
  }

  if (currentTick >= tickUpper) {
    const outPct = ((currentTick - tickUpper) / span) * 100;
    return {
      status: "out_of_range_above",
      inRange: false,
      positionPct,
      distanceToEdgePct: -outPct,
    };
  }

  const distFromLowerPct = ((currentTick - tickLower) / span) * 100;
  const distFromUpperPct = ((tickUpper - currentTick) / span) * 100;
  const nearest = Math.min(distFromLowerPct, distFromUpperPct);

  if (nearest <= edgeBufferPct) {
    return {
      status: "near_edge",
      inRange: true,
      positionPct,
      distanceToEdgePct: nearest,
    };
  }

  return {
    status: "in_range",
    inRange: true,
    positionPct,
    distanceToEdgePct: nearest,
  };
}

export function computeTargetRange(
  currentTick: number,
  tickSpacing: number,
  preset: RebalancePreset
): {
  tickLower: number;
  tickUpper: number;
  bandPct: number;
} {
  const bandPct = preset === "tight" ? 5 : preset === "wide" ? 30 : 15;
  const halfTicks = Math.max(
    tickSpacing * 2,
    Math.round(Math.log(1 + bandPct / 100) / Math.log(1.0001))
  );

  const spacing = Math.max(1, tickSpacing);
  let tickLower = Math.floor((currentTick - halfTicks) / spacing) * spacing;
  let tickUpper = Math.ceil((currentTick + halfTicks) / spacing) * spacing;

  if (tickLower >= currentTick) tickLower -= spacing;
  if (tickUpper <= currentTick) tickUpper += spacing;

  const minAligned = Math.ceil(MIN_TICK / spacing) * spacing;
  const maxAligned = Math.floor(MAX_TICK / spacing) * spacing;

  tickLower = Math.max(minAligned, tickLower);
  tickUpper = Math.min(maxAligned, tickUpper);

  if (tickLower >= tickUpper) {
    tickLower = Math.max(minAligned, tickUpper - spacing * 2);
  }

  return { tickLower, tickUpper, bandPct };
}

export function formatNumber(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs === 0) return "0";
  if (abs >= 1_000_000) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  if (abs >= 100) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  if (abs >= 1) {
    return value.toLocaleString("en-US", { maximumFractionDigits: Math.min(maxDecimals, 4) });
  }
  if (abs >= 0.0001) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 6 });
  }
  return value.toExponential(2);
}

export function formatFeeTier(fee: number): string {
  return `${(fee / 10000).toFixed(fee % 1000 === 0 ? 2 : 3)}%`;
}
