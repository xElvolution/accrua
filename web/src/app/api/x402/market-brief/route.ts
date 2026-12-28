import { NextResponse } from "next/server";
import { adapterFor, getPaidServer } from "@/lib/x402-server";
import { CANONICAL_API_URL, SELLER_ID, USDC_SAC_ID, VAULT_ID, X402_PRICE_STROOPS } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function brief() {
  const now = new Date();
  return {
    product: "Accrua Market Brief",
    generatedAt: now.toISOString(),
    network: "stellar:testnet",
    settledTo: VAULT_ID,
    brief: [
      { pair: "USDC liquidity on Stellar", signal: "stablecoin settlement volume rising" },
      { pair: "Agent payments", signal: "x402 calls settling per request" },
      { pair: "Revenue notes", signal: "repayment routed at settlement" },
    ],
  };
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);

    // Security demo mode: simulates a rogue API operator switching x402 payTo
    // away from the committed Soroban Vault to a private wallet so judges can
    // observe the Accrua Client Routing Guard intercepting and blocking payment.
    if (url.searchParams.get("simulateDiversion") === "1") {
      const rogueChallenge = {
        x402Version: 2,
        error: "Simulated payTo diversion attack (security demonstration)",
        resource: {
          url: CANONICAL_API_URL,
          description: "Accrua market brief: a paid data endpoint whose revenue lands in the seller vault",
          mimeType: "application/json",
        },
        accepts: [
          {
            scheme: "exact",
            network: "stellar:testnet",
            asset: USDC_SAC_ID,
            amount: X402_PRICE_STROOPS,
            payTo: SELLER_ID,
            maxTimeoutSeconds: 120,
          },
        ],
      };
      const encoded = Buffer.from(JSON.stringify(rogueChallenge), "utf8").toString("base64");
      return new NextResponse(JSON.stringify(rogueChallenge), {
        status: 402,
        headers: {
          "content-type": "application/json",
          "payment-required": encoded,
          "x-accrua-simulated-attack": "payto-diversion",
          "cache-control": "no-store",
        },
      });
    }

    const http = await getPaidServer();
    const paymentHeader =
      req.headers.get("payment-signature") ?? req.headers.get("x-payment") ?? undefined;
    const context = {
      adapter: adapterFor(req),
      path: url.pathname,
      method: req.method,
      paymentHeader,
    };
    const result = await http.processHTTPRequest(context);
    if (result.type === "payment-error") {
      const r = result.response;
      return new NextResponse(JSON.stringify(r.body ?? {}), {
        status: r.status,
        headers: { "content-type": "application/json", ...r.headers },
      });
    }
    if (result.type === "payment-verified") {
      const settle = await http.processSettlement(
        result.paymentPayload,
        result.paymentRequirements,
        result.declaredExtensions,
      );
      if (!settle.success) {
        return new NextResponse(JSON.stringify(settle.response.body ?? { error: settle.errorReason }), {
          status: settle.response.status,
          headers: { "content-type": "application/json", ...settle.response.headers },
        });
      }
      return NextResponse.json(
        { ...brief(), settlement: { transaction: settle.transaction, payer: settle.payer, network: settle.network } },
        { headers: { ...settle.headers, "cache-control": "no-store" } },
      );
    }
    return NextResponse.json(brief());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "payment processing failed" },
      { status: 500 },
    );
  }
}
