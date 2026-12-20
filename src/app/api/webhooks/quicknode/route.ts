import crypto from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface DecodedPoolEvent {
  eventName: "Swap" | "Mint" | "Burn" | "Unknown";
  poolAddress: string | null;
  blockNumber: string | null;
  txHash: string | null;
  source: "quicknode-stream" | "sample-check";
}

interface WebhookDelivery {
  id: string;
  receivedAt: string;
  eventCount: number;
  poolMatches: number;
  source: "quicknode-stream" | "sample-check";
  events: DecodedPoolEvent[];
}

const POOL_TOPICS: Record<string, DecodedPoolEvent["eventName"]> = {
  // Uniswap v3 / Slipstream Swap(address,address,int256,int256,uint160,uint128,int24)
  "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67": "Swap",
  // Mint(address,address,int24,int24,uint128,uint256,uint256)
  "0x7a53080ba414158be7ec69b987b5fb7d07dee101fe85488f0853ae16239d0bde": "Mint",
  // Burn(address,int24,int24,uint128,uint256,uint256)
  "0x0c396cd989a39f4459b5fa1aed6a9a8dcdbc45908acfd67e028cd568da98982c": "Burn",
};

const recentDeliveries: WebhookDelivery[] = [];
const MAX_DELIVERIES = 20;

function verifyRequest(request: Request, rawBody: string): boolean {
  const secret = process.env.QUICKNODE_WEBHOOK_SECRET?.trim();
  if (!secret) return true;

  const headerSecret =
    request.headers.get("x-qn-secret") ||
    request.headers.get("x-webhook-secret") ||
    request.headers.get("authorization")?.replace(/^Bearers+/i, "") ||
    "";

  if (headerSecret && headerSecret === secret) return true;

  const signature =
    request.headers.get("x-qn-signature") ||
    request.headers.get("x-hub-signature-256") ||
    "";

  if (signature) {
    const cleanSig = signature.replace(/^sha256=/i, "");
    const timestamp = request.headers.get("x-qn-timestamp") || "";
    const nonce = request.headers.get("x-qn-nonce") || "";
    const payloadToSign = timestamp && nonce ? nonce + timestamp + rawBody : rawBody;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(payloadToSign)
      .digest("hex");

    const a = Buffer.from(cleanSig);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

function extractLogs(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    const flat: Record<string, unknown>[] = [];
    for (const item of payload) {
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        if (Array.isArray(obj.logs)) {
          for (const l of obj.logs) {
            if (l && typeof l === "object") flat.push(l as Record<string, unknown>);
          }
        } else {
          flat.push(obj);
        }
      }
    }
    return flat;
  }

  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return extractLogs(obj.data);
    if (Array.isArray(obj.logs)) return extractLogs(obj.logs);
    return [obj];
  }

  return [];
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    webhookSecured: Boolean(process.env.QUICKNODE_WEBHOOK_SECRET?.trim()),
    endpointPath: "/api/webhooks/quicknode",
    supportedEvents: ["Swap", "Mint", "Burn"],
    recentDeliveries,
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!verifyRequest(request, rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Invalid Quicknode webhook signature or secret." },
      { status: 401 }
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const isSample = request.headers.get("x-drift-sample") === "1";
  const logs = extractLogs(payload);

  const decoded: DecodedPoolEvent[] = logs.slice(0, 25).map((entry) => {
    const topics = Array.isArray(entry.topics) ? entry.topics : [];
    const topic0 = typeof topics[0] === "string" ? topics[0].toLowerCase() : "";
    const eventName =
      POOL_TOPICS[topic0] ||
      (entry.eventName === "Swap" || entry.eventName === "Mint" || entry.eventName === "Burn"
        ? entry.eventName
        : "Unknown");

    return {
      eventName,
      poolAddress: typeof entry.address === "string" ? entry.address : null,
      blockNumber:
        entry.blockNumber !== undefined && entry.blockNumber !== null
          ? String(entry.blockNumber)
          : null,
      txHash: typeof entry.transactionHash === "string" ? entry.transactionHash : null,
      source: isSample ? "sample-check" : "quicknode-stream",
    };
  });

  const poolMatches = decoded.filter((e) => e.eventName !== "Unknown").length;

  const delivery: WebhookDelivery = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    eventCount: logs.length,
    poolMatches,
    source: isSample ? "sample-check" : "quicknode-stream",
    events: decoded.slice(0, 8),
  };

  recentDeliveries.unshift(delivery);
  if (recentDeliveries.length > MAX_DELIVERIES) {
    recentDeliveries.length = MAX_DELIVERIES;
  }

  return NextResponse.json({
    ok: true,
    delivery,
  });
}
