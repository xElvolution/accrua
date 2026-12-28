import { NextResponse } from "next/server";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { HORIZON_URL, NETWORK_PASSPHRASE, USDC_ISSUER } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DRIP_USDC = "50.0000000";
const MAX_HOLD_USDC = 100;
const COOLDOWN_MS = 10 * 60 * 1000;
const lastDripByAddress = new Map<string, number>();
let lastGlobalDrip = 0;

export async function POST(req: Request) {
  try {
    if (NETWORK_PASSPHRASE !== "Test SDF Network ; September 2015") {
      return NextResponse.json({ error: "Faucet is Testnet-only." }, { status: 403 });
    }
    const { address } = (await req.json()) as { address?: string };
    if (!address || !StrKey.isValidEd25519PublicKey(address)) {
      return NextResponse.json({ error: "Connect a valid Stellar address first." }, { status: 400 });
    }

    const now = Date.now();
    if (now - lastGlobalDrip < 3000) {
      return NextResponse.json({ error: "Faucet is busy. Try again in a few seconds." }, { status: 429 });
    }
    const prev = lastDripByAddress.get(address) ?? 0;
    if (now - prev < COOLDOWN_MS) {
      const waitMins = Math.ceil((COOLDOWN_MS - (now - prev)) / 60000);
      return NextResponse.json(
        { error: `This address already received Test USDC recently. Wait ~${waitMins} min.` },
        { status: 429 },
      );
    }

    const funderSecret = process.env.ACCRUA_PAYER_2_SECRET ?? process.env.ACCRUA_PAYER_1_SECRET;
    if (!funderSecret) {
      return NextResponse.json({ error: "Testnet USDC faucet is not configured on this server." }, { status: 503 });
    }

    const horizon = new Horizon.Server(HORIZON_URL);
    let destAcct;
    try {
      destAcct = await horizon.loadAccount(address);
    } catch {
      return NextResponse.json(
        { error: "Fund your account with Friendbot XLM first, then add the USDC trustline." },
        { status: 409 },
      );
    }

    const usdcBal = destAcct.balances.find(
      (b): b is Horizon.HorizonApi.BalanceLineAsset<"credit_alphanum4"> =>
        b.asset_type === "credit_alphanum4" &&
        b.asset_code === "USDC" &&
        b.asset_issuer === USDC_ISSUER,
    );
    if (!usdcBal) {
      return NextResponse.json(
        { error: "Add the Test USDC trustline first (Step 3) before requesting Test USDC." },
        { status: 409 },
      );
    }
    if (Number(usdcBal.balance) >= MAX_HOLD_USDC) {
      return NextResponse.json(
        { error: `Your wallet already holds ${Number(usdcBal.balance).toFixed(2)} Test USDC.` },
        { status: 409 },
      );
    }

    const funder = Keypair.fromSecret(funderSecret);
    const sourceAcct = await horizon.loadAccount(funder.publicKey());
    const tx = new TransactionBuilder(sourceAcct, {
      fee: String(Number(BASE_FEE) * 10),
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        Operation.payment({
          destination: address,
          asset: new Asset("USDC", USDC_ISSUER),
          amount: DRIP_USDC,
        }),
      )
      .setTimeout(60)
      .build();
    tx.sign(funder);

    const submitted = await horizon.submitTransaction(tx);
    lastDripByAddress.set(address, now);
    lastGlobalDrip = now;

    return NextResponse.json({
      hash: submitted.hash,
      amount: "50.00",
      address,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not send Test USDC." },
      { status: 500 },
    );
  }
}
