import { createPublicClient, fallback, http } from "viem";
import { base } from "viem/chains";

const FALLBACK_BASE_RPCS = [
  "https://base-rpc.publicnode.com",
  "https://mainnet.base.org",
];

export interface RpcStatus {
  providerLabel: string;
  usingQuicknode: boolean;
  chainId: number;
  chainName: string;
}

export function getRpcStatus(): RpcStatus {
  const customUrl = process.env.QUICKNODE_BASE_RPC_URL?.trim();
  const usingQuicknode = Boolean(customUrl && customUrl.startsWith("http"));
  return {
    providerLabel: usingQuicknode ? "Quicknode Base RPC" : "Base Public RPC",
    usingQuicknode,
    chainId: 8453,
    chainName: "Base Mainnet",
  };
}

function buildBaseClient() {
  const customUrl = process.env.QUICKNODE_BASE_RPC_URL?.trim();
  const urls =
    customUrl && customUrl.startsWith("http")
      ? [customUrl, ...FALLBACK_BASE_RPCS]
      : FALLBACK_BASE_RPCS;

  return createPublicClient({
    chain: base,
    batch: { multicall: true },
    transport: fallback(
      urls.map((url) =>
        http(url, {
          timeout: 12_000,
          retryCount: 1,
          retryDelay: 350,
        })
      ),
      { rank: false }
    ),
  });
}

type BasePublicClient = ReturnType<typeof buildBaseClient>;
let cachedClient: BasePublicClient | null = null;

export function getBaseClient(): BasePublicClient {
  if (!cachedClient) {
    cachedClient = buildBaseClient();
  }
  return cachedClient;
}
