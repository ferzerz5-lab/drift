"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Radio, Send, ShieldCheck } from "lucide-react";

interface WebhookDelivery {
  id: string;
  receivedAt: string;
  eventCount: number;
  poolMatches: number;
  source: "quicknode-stream" | "sample-check";
  events: {
    eventName: string;
    poolAddress: string | null;
    blockNumber: string | null;
    txHash: string | null;
  }[];
}

interface WebhookState {
  webhookSecured: boolean;
  endpointPath: string;
  recentDeliveries: WebhookDelivery[];
}

export function WebhookPanel() {
  const [state, setState] = useState<WebhookState | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [sendingSample, setSendingSample] = useState(false);
  const [sampleMsg, setSampleMsg] = useState<string | null>(null);

  async function loadWebhooks() {
    try {
      const res = await fetch("/api/webhooks/quicknode", { cache: "no-store" });
      const json = (await res.json()) as {
        ok: boolean;
        webhookSecured: boolean;
        endpointPath: string;
        recentDeliveries: WebhookDelivery[];
      };
      if (json.ok) {
        setState({
          webhookSecured: json.webhookSecured,
          endpointPath: json.endpointPath,
          recentDeliveries: json.recentDeliveries,
        });
      }
    } catch {
      // ignore transient error
    }
  }

  useEffect(() => {
    setOrigin(window.location.origin);
    void loadWebhooks();
  }, []);

  const fullUrl = `${origin || "https://your-drift-app.vercel.app"}/api/webhooks/quicknode`;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function sendSampleCheck() {
    setSendingSample(true);
    setSampleMsg(null);
    try {
      const samplePayload = [
        {
          address: "0xd0b53D9277642d899DF5C87A3966A349A798F224",
          blockNumber: "73065000",
          transactionHash:
            "0x1111111111111111111111111111111111111111111111111111111111111111",
          topics: [
            "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67",
          ],
        },
      ];
      const res = await fetch("/api/webhooks/quicknode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-drift-sample": "1",
        },
        body: JSON.stringify(samplePayload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (json.ok) {
        setSampleMsg("Sample Swap payload received and decoded.");
        await loadWebhooks();
      } else {
        setSampleMsg(json.error || "Receiver rejected request (secret required).");
      }
    } catch {
      setSampleMsg("Could not reach webhook receiver.");
    } finally {
      setSendingSample(false);
    }
  }

  return (
    <section className="mt-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#0052FF]" />
            <h2 className="text-base font-semibold text-[#0B1220]">
              Quicknode Streams / Webhooks Receiver
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Point a Quicknode Stream or Webhook on Base Mainnet (Swap, Mint, Burn logs) to this endpoint for live push notifications.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          {state?.webhookSecured ? "HMAC Secret Active" : "Ready for Quicknode Secret"}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="flex-1 bg-[#F6F7F9] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-[#0B1220] truncate">
          {fullUrl}
        </div>
        <button
          type="button"
          onClick={() => void copyUrl()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-[#0B1220] hover:bg-slate-50 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy URL"}
        </button>
        <button
          type="button"
          onClick={() => void sendSampleCheck()}
          disabled={sendingSample}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1220] text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {sendingSample ? "Sending..." : "Send sample payload check"}
        </button>
      </div>

      {sampleMsg && (
        <p className="text-xs text-[#0052FF] mb-3 font-medium">{sampleMsg}</p>
      )}

      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-[#F6F7F9] border-b border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-600">
          Recent webhook deliveries ({state?.recentDeliveries.length ?? 0})
        </div>
        {state && state.recentDeliveries.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {state.recentDeliveries.slice(0, 5).map((d) => (
              <div
                key={d.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono px-1.5 py-0.5 rounded bg-blue-50 text-[#0052FF] text-[11px]">
                    {d.source === "sample-check" ? "Sample check" : "Quicknode Stream"}
                  </span>
                  <span className="text-[#0B1220] font-medium">
                    {d.poolMatches} pool event{d.poolMatches === 1 ? "" : "s"} decoded
                  </span>
                  {d.events[0]?.eventName && (
                    <span className="font-mono text-slate-500">({d.events[0].eventName})</span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(d.receivedAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-4 py-4 text-xs text-slate-500">
            No deliveries logged yet. Click &quot;Send sample payload check&quot; or connect a Quicknode Stream targeting Base pool Swap events.
          </div>
        )}
      </div>
    </section>
  );
}
