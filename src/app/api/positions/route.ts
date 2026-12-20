import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { getWalletPositions } from "@/lib/positions";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wallet = searchParams.get("wallet")?.trim() ?? "";
  const bufferRaw = Number(searchParams.get("buffer") ?? "10");
  const edgeBufferPct = Number.isFinite(bufferRaw)
    ? Math.min(40, Math.max(1, bufferRaw))
    : 10;

  if (!wallet || !isAddress(wallet)) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid Base wallet address starting with 0x." },
      { status: 400 }
    );
  }

  try {
    const data = await getWalletPositions(wallet, edgeBufferPct);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not read positions from Base mainnet.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
