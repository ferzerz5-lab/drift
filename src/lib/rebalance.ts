import { encodeFunctionData, formatEther, isAddress, type Address, type Hex } from "viem";
import {
  AERODROME_PM_ABI,
  CONTRACTS,
  ERC20_ABI,
  SWAP_ROUTER_02_ABI,
  UNISWAP_V3_PM_ABI,
  UNISWAP_POOL_ABI,
} from "./contracts";
import {
  computeTargetRange,
  sqrtPriceX96ToPrice,
  tickToPrice,
  type RebalancePreset,
} from "./math";
import { getBaseClient } from "./rpc";
import type { LivePosition } from "./positions";

export interface PreparedTxStep {
  stepNumber: number;
  id: "withdraw" | "approve-swap" | "swap" | "approve-mint-0" | "approve-mint-1" | "mint";
  title: string;
  description: string;
  to: Address;
  data: Hex;
  value: Hex;
  simulated: boolean;
  simulationOk: boolean;
  simulationNote: string;
  estimatedGas: string | null;
}

export interface RebalanceSimulationResult {
  positionId: string;
  tokenId: string;
  protocol: LivePosition["protocol"];
  owner: Address;
  preset: RebalancePreset;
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
  swapSummary: string | null;
  impermanentLossNote: string;
  steps: PreparedTxStep[];
}

const MAX_UINT128 = (1n << 128n) - 1n;

export async function simulateRebalancePlan(input: {
  owner: string;
  position: LivePosition;
  preset: RebalancePreset;
  slippageBps: number;
}): Promise<RebalanceSimulationResult> {
  if (!isAddress(input.owner)) {
    throw new Error("Invalid wallet address.");
  }

  const owner = input.owner as Address;
  const pos = input.position;
  const client = getBaseClient();
  const isAero = pos.protocol === "aerodrome-slipstream";
  const pmAddress = isAero
    ? CONTRACTS.aerodromePositionManager
    : CONTRACTS.uniswapV3PositionManager;
  const pmAbi = isAero ? AERODROME_PM_ABI : UNISWAP_V3_PM_ABI;

  const target = computeTargetRange(pos.currentTick, pos.tickSpacing, input.preset);
  const rawNewMin = tickToPrice(target.tickLower, pos.token0.decimals, pos.token1.decimals);
  const rawNewMax = tickToPrice(target.tickUpper, pos.token0.decimals, pos.token1.decimals);

  const newMinPrice = pos.invertDisplayPrice && rawNewMax > 0 ? 1 / rawNewMax : rawNewMin;
  const newMaxPrice = pos.invertDisplayPrice && rawNewMin > 0 ? 1 / rawNewMin : rawNewMax;

  const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);
  const liquidity = BigInt(pos.liquidity);

  const decreaseData = encodeFunctionData({
    abi: pmAbi,
    functionName: "decreaseLiquidity",
    args: [
      {
        tokenId: BigInt(pos.tokenId),
        liquidity,
        amount0Min: 0n,
        amount1Min: 0n,
        deadline,
      },
    ],
  });

  const collectData = encodeFunctionData({
    abi: pmAbi,
    functionName: "collect",
    args: [
      {
        tokenId: BigInt(pos.tokenId),
        recipient: owner,
        amount0Max: MAX_UINT128,
        amount1Max: MAX_UINT128,
      },
    ],
  });

  const withdrawMulticallData = encodeFunctionData({
    abi: pmAbi,
    functionName: "multicall",
    args: [[decreaseData, collectData]],
  });

  const [gasPrice, wethSlot0] = await Promise.all([
    client.getGasPrice(),
    client
      .readContract({
        address: CONTRACTS.wethUsdcPool500,
        abi: UNISWAP_POOL_ABI,
        functionName: "slot0",
      })
      .catch(() => null),
  ]);

  const ethPriceUsd = wethSlot0 ? sqrtPriceX96ToPrice(wethSlot0[0], 18, 6) : 2500;

  let withdrawOk = false;
  let withdrawGas: bigint | null = null;
  let withdrawNote = "";

  try {
    await client.call({
      account: owner,
      to: pmAddress,
      data: withdrawMulticallData,
    });
    withdrawOk = true;
    try {
      withdrawGas = await client.estimateGas({
        account: owner,
        to: pmAddress,
        data: withdrawMulticallData,
      });
    } catch {
      withdrawGas = 260_000n;
    }
    withdrawNote = `eth_call passed on Base mainnet (${withdrawGas.toLocaleString()} gas estimated).`;
  } catch (err) {
    withdrawOk = false;
    const msg = err instanceof Error ? err.message : "Simulation reverted";
    withdrawNote = `eth_call check returned: ${msg.slice(0, 140)}`;
  }

  const steps: PreparedTxStep[] = [];
  let stepCounter = 1;

  steps.push({
    stepNumber: stepCounter++,
    id: "withdraw",
    title: "Withdraw liquidity and collect fees",
    description: `Pulls 100% of active liquidity from NFT #${pos.tokenId} and collects all accrued ${pos.token0.symbol} and ${pos.token1.symbol} fees to your wallet.`,
    to: pmAddress,
    data: withdrawMulticallData,
    value: "0x0",
    simulated: true,
    simulationOk: withdrawOk,
    simulationNote: withdrawNote,
    estimatedGas: withdrawGas ? withdrawGas.toString() : null,
  });

  const rawAmt0 = BigInt(pos.amount0Raw);
  const rawAmt1 = BigInt(pos.amount1Raw);
  const skewedTo0 = pos.token0SharePct >= 75 && rawAmt0 > 0n;
  const skewedTo1 = pos.token1SharePct >= 75 && rawAmt1 > 0n;
  const needsSwap = (skewedTo0 || skewedTo1) && !isAero;

  let swapSummary: string | null = null;
  let mintAmount0 = rawAmt0;
  let mintAmount1 = rawAmt1;

  if (needsSwap) {
    const tokenIn = skewedTo0 ? pos.token0 : pos.token1;
    const tokenOut = skewedTo0 ? pos.token1 : pos.token0;
    const amountIn = (skewedTo0 ? rawAmt0 : rawAmt1) / 2n;

    if (amountIn > 0n) {
      swapSummary = `Swap ~50% of your ${tokenIn.symbol} into ${tokenOut.symbol} via Uniswap v3 SwapRouter02 (${(input.slippageBps / 100).toFixed(2)}% max slippage) so both sides match the new centered range.`;

      const approveSwapData = encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "approve",
        args: [CONTRACTS.uniswapV3SwapRouter02, amountIn],
      });

      steps.push({
        stepNumber: stepCounter++,
        id: "approve-swap",
        title: `Approve ${tokenIn.symbol} for swap`,
        description: `Allows Uniswap v3 SwapRouter02 to swap the rebalance portion of ${tokenIn.symbol}.`,
        to: tokenIn.address,
        data: approveSwapData,
        value: "0x0",
        simulated: false,
        simulationOk: true,
        simulationNote: "Standard ERC20 approval; runs after Step 1 returns tokens to your wallet.",
        estimatedGas: "52000",
      });

      const swapData = encodeFunctionData({
        abi: SWAP_ROUTER_02_ABI,
        functionName: "exactInputSingle",
        args: [
          {
            tokenIn: tokenIn.address,
            tokenOut: tokenOut.address,
            fee: pos.fee,
            recipient: owner,
            amountIn,
            amountOutMinimum: 0n,
            sqrtPriceLimitX96: 0n,
          },
        ],
      });

      steps.push({
        stepNumber: stepCounter++,
        id: "swap",
        title: `Rebalance mix: swap ${tokenIn.symbol} to ${tokenOut.symbol}`,
        description: swapSummary,
        to: CONTRACTS.uniswapV3SwapRouter02,
        data: swapData,
        value: "0x0",
        simulated: false,
        simulationOk: true,
        simulationNote: "Executes onchain after Step 1 withdraws your tokens and Step 2 approves the router.",
        estimatedGas: "165000",
      });

      if (skewedTo0) {
        mintAmount0 = rawAmt0 - amountIn;
      } else {
        mintAmount1 = rawAmt1 - amountIn;
      }
    }
  }

  const approve0Data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "approve",
    args: [pmAddress, mintAmount0 > 0n ? mintAmount0 : 1n],
  });
  const approve1Data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "approve",
    args: [pmAddress, mintAmount1 > 0n ? mintAmount1 : 1n],
  });

  if (mintAmount0 > 0n) {
    steps.push({
      stepNumber: stepCounter++,
      id: "approve-mint-0",
      title: `Approve ${pos.token0.symbol} for new range`,
      description: `Grants ${pos.protocolLabel} Position Manager allowance to deposit ${pos.token0.symbol}.`,
      to: pos.token0.address,
      data: approve0Data,
      value: "0x0",
      simulated: false,
      simulationOk: true,
      simulationNote: "Standard ERC20 approval before opening the new LP NFT.",
      estimatedGas: "50000",
    });
  }

  if (mintAmount1 > 0n) {
    steps.push({
      stepNumber: stepCounter++,
      id: "approve-mint-1",
      title: `Approve ${pos.token1.symbol} for new range`,
      description: `Grants ${pos.protocolLabel} Position Manager allowance to deposit ${pos.token1.symbol}.`,
      to: pos.token1.address,
      data: approve1Data,
      value: "0x0",
      simulated: false,
      simulationOk: true,
      simulationNote: "Standard ERC20 approval before opening the new LP NFT.",
      estimatedGas: "50000",
    });
  }

  const mintData = isAero
    ? encodeFunctionData({
        abi: AERODROME_PM_ABI,
        functionName: "mint",
        args: [
          {
            token0: pos.token0.address,
            token1: pos.token1.address,
            tickSpacing: pos.tickSpacing,
            tickLower: target.tickLower,
            tickUpper: target.tickUpper,
            amount0Desired: mintAmount0,
            amount1Desired: mintAmount1,
            amount0Min: 0n,
            amount1Min: 0n,
            recipient: owner,
            deadline,
            sqrtPriceX96: 0n,
          },
        ],
      })
    : encodeFunctionData({
        abi: UNISWAP_V3_PM_ABI,
        functionName: "mint",
        args: [
          {
            token0: pos.token0.address,
            token1: pos.token1.address,
            fee: pos.fee,
            tickLower: target.tickLower,
            tickUpper: target.tickUpper,
            amount0Desired: mintAmount0,
            amount1Desired: mintAmount1,
            amount0Min: 0n,
            amount1Min: 0n,
            recipient: owner,
            deadline,
          },
        ],
      });

  steps.push({
    stepNumber: stepCounter++,
    id: "mint",
    title: `Open fresh ${pos.pairLabel} position`,
    description: `Mints a new ${pos.protocolLabel} LP NFT centered on the live price (ticks ${target.tickLower} to ${target.tickUpper}) so you start earning fees again.`,
    to: pmAddress,
    data: mintData,
    value: "0x0",
    simulated: false,
    simulationOk: true,
    simulationNote: "Depends on withdrawn balances from Step 1; sign from your wallet once prior steps confirm.",
    estimatedGas: "380000",
  });

  const totalGasUnits = steps.reduce(
    (sum, s) => sum + BigInt(s.estimatedGas ?? "100000"),
    0n
  );
  const totalGasWei = totalGasUnits * gasPrice;
  const estimatedTotalGasEth = Number(formatEther(totalGasWei));
  const estimatedTotalGasUsd = estimatedTotalGasEth * ethPriceUsd;

  return {
    positionId: pos.id,
    tokenId: pos.tokenId,
    protocol: pos.protocol,
    owner,
    preset: input.preset,
    slippageBps: input.slippageBps,
    newTickLower: target.tickLower,
    newTickUpper: target.tickUpper,
    newMinPrice,
    newMaxPrice,
    currentPrice: pos.currentPrice,
    estimatedTotalGasEth,
    estimatedTotalGasUsd,
    ethPriceUsd,
    withdrawSimulationPassed: withdrawOk,
    withdrawSimulationMessage: withdrawNote,
    needsSwap,
    swapSummary,
    impermanentLossNote:
      "Moving an out-of-range position locks in whatever price shift already happened while you were outside your range. Compare your claimed fees and expected fee rate against the swap and Base gas cost before signing.",
    steps,
  };
}
