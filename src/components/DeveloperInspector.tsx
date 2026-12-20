"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Send,
  Terminal,
} from "lucide-react";
import {
  BASE_CONTRACTS,
  shortAddress,
  type WebhookStatusResponse,
} from "@/lib/drift-types";

export function DeveloperInspector() {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<string>("");
  const [status, setStatus] = useState<WebhookStatusResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadWebhook = useCallback(async () => {
    try {
      const res = await fetch("/api/webhooks/quicknode", { cache: "no-store" });
      const json = await res.json();
      if (json?.ok) setStatus(json);
    } catch {
      // Ignore if endpoint unavailable
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    loadWebhook();
  }, [loadWebhook]);

  // Neutral path on SSR, full origin after hydration (zero hardcoded placeholder domains)
  const endpointUrl = origin
    ? `${origin}/api/webhooks/quicknode`
    : "/api/webhooks/quicknode";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(endpointUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback("Clipboard access unavailable in this browser.");
    }
  }

  async function handleSampleSend() {
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/webhooks/quicknode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-drift-sample": "1",
        },
        body: JSON.stringify([
          {
            address: "0xd0b53D9277642d899DF5C87A3966A349A798F224",
            blockNumber: "73065000",
            transactionHash:
              "0x1111111111111111111111111111111111111111111111111111111111111111",
            topics: [
              "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67",
            ],
          },
        ]),
      });
      const json = await res.json();
      if (json?.ok) {
        setFeedback("Sample Swap payload received and decoded.");
        await loadWebhook();
      } else {
        setFeedback(
          json?.error || "Receiver rejected request (secret required)."
        );
      }
    } catch {
      setFeedback("Could not reach webhook receiver.");
    } finally {
      setSending(false);
    }
  }

  const deliveries = status?.recentDeliveries ?? [];

  return (
    <section
      aria-label="Developer and Webhook Inspector"
      className="mt-10 rounded-2xl border border-[#E0E3E7] bg-white overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-5 sm:px-6 py-4 min-h-[60px] flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-[#F4F5F3] border border-[#E0E3E7] flex items-center justify-center text-[#111318] shrink-0">
            <Terminal className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-base font-bold text-[#111318]">
              Developer &amp; Webhook Inspector
            </div>
            <div className="text-xs text-[#4B5563] truncate">
              Quicknode Streams receiver, sample payload test, and verified Base
              mainnet contracts
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-[#4B5563] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#111318]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#E0E3E7] grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Quicknode Webhook Receiver */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#111318]">
                  Quicknode Streams / Webhooks Receiver
                </h3>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Point a Quicknode Stream or Webhook on Base Mainnet (Swap,
                  Mint, Burn logs) to this endpoint for live push notifications.
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-mono-tabular font-semibold ${
                  status?.webhookSecured
                    ? "bg-[#0A5C3A] text-white"
                    : "bg-[#F4F5F3] border border-[#D0D5DD] text-[#374151]"
                }`}
              >
                {status?.webhookSecured
                  ? "HMAC Secret Active"
                  : "Ready for Quicknode Secret"}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] px-3.5 py-2.5 text-xs font-mono-tabular text-[#111318] overflow-x-auto">
                {endpointUrl}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-4 min-h-[42px] text-xs font-medium text-[#111318] hover:border-[#111318] transition-colors cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0D7A4D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSampleSend}
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111318] text-white px-4 min-h-[42px] text-xs font-medium hover:bg-[#1F242D] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {sending ? "Sending..." : "Send sample payload check"}
                </span>
              </button>
              {feedback && (
                <span className="text-xs font-medium text-[#0D7A4D]">
                  {feedback}
                </span>
              )}
            </div>

            <div>
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#4B5563] mb-2">
                RECENT WEBHOOK DELIVERIES ({deliveries.length})
              </div>
              {deliveries.length === 0 ? (
                <div className="rounded-xl border border-[#E0E3E7] bg-[#F4F5F3] p-4 text-xs text-[#4B5563]">
                  No deliveries logged yet. Click &ldquo;Send sample payload
                  check&rdquo; or connect a Quicknode Stream targeting Base pool
                  Swap events.
                </div>
              ) : (
                <div className="rounded-xl border border-[#E0E3E7] divide-y divide-[#E0E3E7] bg-[#F4F5F3]">
                  {deliveries.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular"
                    >
                      <span className="text-[#111318] font-medium">
                        {d.events?.[0]?.eventName || "Swap"} · {d.eventCount}{" "}
                        event · {d.source}
                      </span>
                      <span className="text-[#4B5563]">
                        {new Date(d.receivedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Verified Base Mainnet Contracts */}
          <div className="lg:col-span-5">
            <h3 className="font-display text-base font-bold text-[#111318]">
              Verified Base Mainnet Contracts
            </h3>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Drift only builds calldata against official Base (Chain 8453)
              protocol contracts.
            </p>
            <div className="mt-3 rounded-xl border border-[#E0E3E7] divide-y divide-[#E0E3E7] bg-[#F4F5F3]">
              {BASE_CONTRACTS.map((c) => (
                <div
                  key={c.address}
                  className="px-3.5 py-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#111318]">{c.label}</div>
                    <div className="font-mono-tabular text-[#4B5563] mt-0.5">
                      {shortAddress(c.address, 8, 6)}
                    </div>
                  </div>
                  <a
                    href={`https://basescan.org/address/${c.address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 min-h-[34px] font-mono-tabular text-[11px] text-[#111318] hover:border-[#111318] shrink-0"
                  >
                    <span>Basescan</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
