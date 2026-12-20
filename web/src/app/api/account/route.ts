import { NextResponse } from "next/server";
import { Horizon, StrKey } from "@stellar/stellar-sdk";
import { HORIZON_URL, USDC_ISSUER } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const address = new URL(req.url).searchParams.get("address") ?? "";
  if (!StrKey.isValidEd25519PublicKey(address)) {
    return NextResponse.json({ error: "invalid address" }, { status: 400 });
  }
  const horizon = new Horizon.Server(HORIZON_URL);
  try {
    const acct = await horizon.loadAccount(address);
    let xlm = "0";
    let usdc = "0";
    let trustline = false;
    for (const b of acct.balances) {
      if (b.asset_type === "native") xlm = b.balance;
      else if ("asset_code" in b && b.asset_code === "USDC" && "asset_issuer" in b && b.asset_issuer === USDC_ISSUER) {
        usdc = b.balance;
        trustline = true;
      }
    }
    return NextResponse.json({ exists: true, xlm, usdc, trustline });
  } catch {
    return NextResponse.json({ exists: false, xlm: "0", usdc: "0", trustline: false });
  }
}
