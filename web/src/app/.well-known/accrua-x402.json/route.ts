import { NextResponse } from "next/server";
import {
  APP_URL,
  CANONICAL_API_PATH,
  CANONICAL_API_URL,
  FACTORY_ID,
  SELLER_ID,
  USDC_SAC_ID,
  VAULT_ID,
  X402_PRICE_STROOPS,
} from "@/lib/config";
import { sha256Hex } from "@/lib/safeguards";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const endpointSha256 = sha256Hex(CANONICAL_API_URL);
  return NextResponse.json(
    {
      protocol: "accrua-x402-v2",
      network: "stellar:testnet",
      origin: APP_URL,
      endpoint: CANONICAL_API_PATH,
      canonicalUrl: CANONICAL_API_URL,
      endpointSha256,
      factoryId: FACTORY_ID,
      vaultId: VAULT_ID,
      seller: SELLER_ID,
      settlementAsset: {
        symbol: "USDC",
        contractId: USDC_SAC_ID,
        decimals: 7,
        priceStroops: X402_PRICE_STROOPS,
      },
      safeguards: {
        clientPayToVerification: true,
        stagedPayouts: "Supported in accrua-vault v2 (open_note_staged, 1-12 milestone stages; locked principal returns pro-rata to backers on delinquency)",
        endpointCommitmentLock: "SHA-256 origin hash locked while any revenue note is active",
        oneHopSybilScan: true,
        selfPayOnChainTracking: true,
      },
      verifiedAt: new Date().toISOString(),
    },
    {
      headers: {
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      },
    },
  );
}
