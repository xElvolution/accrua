import "server-only";
import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import { x402HTTPResourceServer, type HTTPAdapter } from "@x402/core/http";
import { ExactStellarScheme } from "@x402/stellar/exact/server";
import {
  USDC_SAC_ID,
  VAULT_ID,
  X402_FACILITATOR_URL,
  X402_PRICE_STROOPS,
} from "./config";

export const PAID_ROUTE = "GET /api/x402/market-brief";

let cached: Promise<x402HTTPResourceServer> | null = null;

async function build() {
  const facilitator = new HTTPFacilitatorClient({ url: X402_FACILITATOR_URL });
  const server = new x402ResourceServer(facilitator).register(
    "stellar:testnet",
    new ExactStellarScheme(),
  );
  const http = new x402HTTPResourceServer(server, {
    [PAID_ROUTE]: {
      accepts: {
        scheme: "exact",
        network: "stellar:testnet",
        payTo: VAULT_ID,
        price: { asset: USDC_SAC_ID, amount: X402_PRICE_STROOPS },
        maxTimeoutSeconds: 120,
      },
      description:
        "Accrua market brief: a paid data endpoint whose revenue lands in the seller vault",
      mimeType: "application/json",
      serviceName: "Accrua Market Brief",
    },
  });
  await http.initialize();
  return http;
}

export function getPaidServer() {
  if (!cached) {
    cached = build().catch((e) => {
      cached = null;
      throw e;
    });
  }
  return cached;
}

export function adapterFor(req: Request): HTTPAdapter {
  const url = new URL(req.url);
  return {
    getHeader: (name: string) => req.headers.get(name) ?? undefined,
    getMethod: () => req.method,
    getPath: () => url.pathname,
    getUrl: () => req.url,
    getAcceptHeader: () => req.headers.get("accept") ?? "*/*",
    getUserAgent: () => req.headers.get("user-agent") ?? "",
    getQueryParams: () => Object.fromEntries(url.searchParams.entries()),
    getQueryParam: (name: string) => url.searchParams.get(name) ?? undefined,
  };
}
