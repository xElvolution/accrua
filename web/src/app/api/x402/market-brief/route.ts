import { NextResponse } from "next/server";
import { adapterFor, getPaidServer } from "@/lib/x402-server";
import { CANONICAL_API_URL, HORIZON_URL, SELLER_ID, USDC_SAC_ID, VAULT_ID, X402_PRICE_STROOPS } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAINNET_HORIZON = "https://horizon.stellar.org";
const MAINNET_USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

interface HorizonOrderBook {
  bids?: Array<{ price: string; amount: string }>;
  asks?: Array<{ price: string; amount: string }>;
}

interface HorizonLedgersResponse {
  _embedded?: {
    records?: Array<{
      sequence: number;
      closed_at: string;
      successful_transaction_count: number;
      operation_count: number;
      base_fee_in_stroops: number;
    }>;
  };
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function buildLiveBrief() {
  const now = new Date();
  const orderBookUrl =
    `${MAINNET_HORIZON}/order_book?selling_asset_type=native` +
    `&buying_asset_type=credit_alphanum4&buying_asset_code=USDC` +
    `&buying_asset_issuer=${MAINNET_USDC_ISSUER}&limit=5`;

  const [orderBook, mainnetLedgers, testnetLedgers] = await Promise.all([
    fetchJson<HorizonOrderBook>(orderBookUrl),
    fetchJson<HorizonLedgersResponse>(`${MAINNET_HORIZON}/ledgers?limit=1&order=desc`),
    fetchJson<HorizonLedgersResponse>(`${HORIZON_URL}/ledgers?limit=1&order=desc`),
  ]);

  const bestBid = orderBook?.bids?.[0]?.price ? Number(orderBook.bids[0].price) : null;
  const bestAsk = orderBook?.asks?.[0]?.price ? Number(orderBook.asks[0].price) : null;
  const mid =
    bestBid !== null && bestAsk !== null && isFinite(bestBid) && isFinite(bestAsk)
      ? (bestBid + bestAsk) / 2
      : null;
  const spreadBps =
    mid !== null && mid > 0 && bestBid !== null && bestAsk !== null
      ? ((bestAsk - bestBid) / mid) * 10000
      : null;

  const bidDepthUsdc = orderBook?.bids?.length
    ? orderBook.bids.reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
    : null;
  const askDepthXlm = orderBook?.asks?.length
    ? orderBook.asks.reduce((sum, a) => sum + (Number(a.amount) || 0), 0)
    : null;

  const mainRec = mainnetLedgers?._embedded?.records?.[0] ?? null;
  const testRec = testnetLedgers?._embedded?.records?.[0] ?? null;

  const mainnetLedger = mainRec
    ? {
        sequence: mainRec.sequence,
        closedAt: mainRec.closed_at,
        txCount: mainRec.successful_transaction_count,
        opCount: mainRec.operation_count,
        baseFeeStroops: mainRec.base_fee_in_stroops,
      }
    : null;

  const testnetLedger = testRec
    ? {
        sequence: testRec.sequence,
        closedAt: testRec.closed_at,
        txCount: testRec.successful_transaction_count,
      }
    : null;

  return {
    product: "Accrua Live Stellar Market Brief",
    generatedAt: now.toISOString(),
    source: "Stellar Horizon Mainnet SDEX & Testnet RPC",
    network: "stellar:testnet",
    settledTo: VAULT_ID,
    market: {
      pair: "XLM/USDC",
      dexVenue: "Stellar SDEX (horizon.stellar.org)",
      bid: bestBid !== null ? Number(bestBid.toFixed(6)) : null,
      ask: bestAsk !== null ? Number(bestAsk.toFixed(6)) : null,
      mid: mid !== null ? Number(mid.toFixed(6)) : null,
      spreadBps: spreadBps !== null ? Number(spreadBps.toFixed(2)) : null,
      bidDepthUsdc: bidDepthUsdc !== null ? Number(bidDepthUsdc.toFixed(2)) : null,
      askDepthXlm: askDepthXlm !== null ? Number(askDepthXlm.toFixed(2)) : null,
      mainnetLedger,
      testnetLedger,
    },
    brief: [
      {
        pair: "XLM/USDC (Stellar SDEX)",
        signal:
          bestBid !== null && bestAsk !== null && spreadBps !== null
            ? `Bid $${bestBid.toFixed(5)} / Ask $${bestAsk.toFixed(5)} (${spreadBps.toFixed(1)} bps spread, top-5 bid depth $${(bidDepthUsdc ?? 0).toLocaleString("en-US", { maximumFractionDigits: 0 })} USDC)`
            : "Live SDEX orderbook temporarily unreachable",
      },
      {
        pair: "Stellar Mainnet Ledger",
        signal: mainnetLedger
          ? `Ledger #${mainnetLedger.sequence.toLocaleString("en-US")} closed with ${mainnetLedger.txCount} txs / ${mainnetLedger.opCount} ops (base fee ${mainnetLedger.baseFeeStroops} stroops)`
          : "Mainnet Horizon telemetry temporarily unreachable",
      },
      {
        pair: "x402 Revenue Settlement",
        signal: testnetLedger
          ? `Testnet Ledger #${testnetLedger.sequence.toLocaleString("en-US")} · payment routed directly to Soroban Vault ${VAULT_ID.slice(0, 6)}...${VAULT_ID.slice(-4)}`
          : `Payment routed directly to Soroban Vault ${VAULT_ID.slice(0, 6)}...${VAULT_ID.slice(-4)}`,
      },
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
          description: "Accrua live Stellar market brief: a paid data endpoint whose revenue lands in the seller vault",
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
      const livePayload = await buildLiveBrief();
      return NextResponse.json(
        {
          ...livePayload,
          settlement: { transaction: settle.transaction, payer: settle.payer, network: settle.network },
        },
        { headers: { ...settle.headers, "cache-control": "no-store" } },
      );
    }
    return NextResponse.json(await buildLiveBrief());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "payment processing failed" },
      { status: 500 },
    );
  }
}
