import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { simulateRebalancePlan } from "@/lib/rebalance";
import type { LivePosition } from "@/lib/positions";
import type { RebalancePreset } from "@/lib/math";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: {
    owner?: string;
    position?: LivePosition;
    preset?: RebalancePreset;
    slippageBps?: number;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.owner || !isAddress(body.owner)) {
    return NextResponse.json({ ok: false, error: "Invalid owner address." }, { status: 400 });
  }
  if (!body.position || !body.position.tokenId) {
    return NextResponse.json({ ok: false, error: "Position payload is required." }, { status: 400 });
  }

  const preset: RebalancePreset =
    body.preset === "tight" || body.preset === "wide" ? body.preset : "balanced";
  const slippageBps =
    typeof body.slippageBps === "number" && body.slippageBps >= 5 && body.slippageBps <= 500
      ? Math.round(body.slippageBps)
      : 50;

  try {
    const data = await simulateRebalancePlan({
      owner: body.owner,
      position: body.position,
      preset,
      slippageBps,
    });
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to simulate rebalance on Base mainnet.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
