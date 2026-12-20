import { NextResponse } from "next/server";
import { getBasePulse } from "@/lib/positions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBasePulse();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to read Base mainnet pulse.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
