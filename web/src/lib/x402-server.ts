import "server-only";
import { x402Facilitator } from "@x402/core/facilitator";
import {
  HTTPFacilitatorClient,
  x402ResourceServer,
  type FacilitatorClient,
} from "@x402/core/server";
import { x402HTTPResourceServer, type HTTPAdapter } from "@x402/core/http";
import { createEd25519Signer } from "@x402/stellar";
import { ExactStellarScheme as ExactStellarFacilitator } from "@x402/stellar/exact/facilitator";
import { ExactStellarScheme } from "@x402/stellar/exact/server";
import {
  APP_URL,
  HORIZON_URL,
  RPC_URL,
  USDC_SAC_ID,
  VAULT_ID,
  X402_FACILITATOR_URL,
  X402_PRICE_STROOPS,
} from "./config";

export const PAID_ROUTE = "GET /api/x402/market-brief";

let cached: Promise<x402HTTPResourceServer> | null = null;

function createFacilitatorClient(): FacilitatorClient {
  const customUrl = process.env.X402_FACILITATOR_URL;
  const deployerSecret = process.env.ACCRUA_DEPLOYER_SECRET;
  // Use an in-process self-hosted Stellar x402 facilitator when ACCRUA_DEPLOYER_SECRET
  // is configured (unless an explicit X402_FACILITATOR_URL override is provided).
  // Raises maxTransactionFeeStroops above the 50,000-stroop default ceiling so Soroban
  // SAC transfers into Revenue Vaults settle reliably on Stellar Testnet.
  if (!customUrl && deployerSecret) {
    const signer = createEd25519Signer(deployerSecret, "stellar:testnet");
    const scheme = new ExactStellarFacilitator([signer], {
      areFeesSponsored: true,
      maxTransactionFeeStroops: 5_000_000,
      inclusionFeeStroops: 10_000,
      rpcConfig: { url: RPC_URL, horizonUrl: HORIZON_URL },
    });
    const fac = new x402Facilitator().register("stellar:testnet", scheme);
    return {
      verify: (payload, requirements) => fac.verify(payload, requirements),
      settle: (payload, requirements) => fac.settle(payload, requirements),
      getSupported: async () =>
        fac.getSupported() as Awaited<ReturnType<FacilitatorClient["getSupported"]>>,
    };
  }
  return new HTTPFacilitatorClient({ url: customUrl ?? X402_FACILITATOR_URL });
}

async function build() {
  const facilitator = createFacilitatorClient();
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

export function resolvePublicUrl(req: Request): string {
  const url = new URL(req.url);
  const configured = (APP_URL || "").replace(/\/$/, "");
  if (configured && !/0\.0\.0\.0|127\.0\.0\.1|localhost/.test(configured)) {
    return `${configured}${url.pathname}${url.search}`;
  }
  const fwdHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const fwdProto = (req.headers.get("x-forwarded-proto") ?? "https").split(",")[0].trim();
  if (fwdHost && !/0\.0\.0\.0|127\.0\.0\.1|localhost/.test(fwdHost)) {
    return `${fwdProto}://${fwdHost}${url.pathname}${url.search}`;
  }
  return `https://accrua.ovlelab.com${url.pathname}${url.search}`;
}

export function adapterFor(req: Request): HTTPAdapter {
  const url = new URL(req.url);
  const publicUrl = resolvePublicUrl(req);
  return {
    getHeader: (name: string) => req.headers.get(name) ?? undefined,
    getMethod: () => req.method,
    getPath: () => url.pathname,
    getUrl: () => publicUrl,
    getAcceptHeader: () => req.headers.get("accept") ?? "*/*",
    getUserAgent: () => req.headers.get("user-agent") ?? "",
    getQueryParams: () => Object.fromEntries(url.searchParams.entries()),
    getQueryParam: (name: string) => url.searchParams.get(name) ?? undefined,
  };
}
