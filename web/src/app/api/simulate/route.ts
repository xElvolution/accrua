import { NextResponse } from "next/server";
import { x402Client } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createEd25519Signer } from "@x402/stellar";
import { ExactStellarScheme } from "@x402/stellar/exact/client";
import { BASE_FEE, Keypair, TransactionBuilder, contract, rpc } from "@stellar/stellar-sdk";
import {
  NETWORK_PASSPHRASE,
  RPC_URL,
  USDC_SAC_ID,
  VAULT_ID,
} from "@/lib/config";
import { clearOverviewCache, readVault } from "@/lib/chain";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export interface SimStep {
  key: string;
  label: string;
  status: number | null;
  txHash: string | null;
  detail: string;
  at: number;
}

let running: Promise<unknown> | null = null;
let lastRun = 0;

function decodePaymentResponse(h: string | null) {
  if (!h) return null;
  try {
    return JSON.parse(Buffer.from(h, "base64").toString("utf8")) as {
      success: boolean;
      payer?: string;
      transaction?: string;
    };
  } catch {
    return null;
  }
}

async function submitSync() {
  const secret = process.env.ACCRUA_DEPLOYER_SECRET;
  if (!secret) throw new Error("routing key not configured on this server");
  const kp = Keypair.fromSecret(secret);
  const c = await contract.Client.from({
    contractId: VAULT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: kp.publicKey(),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tx = await (c as any).sync({}, { fee: String(Number(BASE_FEE) * 100) });
  const sent = await tx.signAndSend({
    signTransaction: async (xdrStr: string) => {
      const t = TransactionBuilder.fromXDR(xdrStr, NETWORK_PASSPHRASE);
      t.sign(kp);
      return { signedTxXdr: t.toXDR() };
    },
  });
  const hash: string | null =
    sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? null;
  const r = sent.result;
  const v = r && typeof r === "object" && "value" in r ? r.value : r;
  const route = v
    ? {
        noteId: Number(v.note_id),
        amount: String(v.amount),
        toBackers: String(v.to_backers),
        toSeller: String(v.to_seller),
      }
    : null;
  return { hash, route };
}

async function runOnce(origin: string, payerRole: "1" | "2", simulateDiversion = false) {
  const steps: SimStep[] = [];
  const secret =
    payerRole === "2" ? process.env.ACCRUA_PAYER_2_SECRET : process.env.ACCRUA_PAYER_1_SECRET;
  if (!secret) throw new Error("test payer not configured on this server");
  const payer = Keypair.fromSecret(secret).publicKey();

  clearOverviewCache();
  const before = await readVault(VAULT_ID);

  const url =
    origin +
    "/api/x402/market-brief" +
    (simulateDiversion ? "?simulateDiversion=1" : "");
  const t0 = Date.now();
  const probe = await fetch(url, { cache: "no-store" });
  const prHeader = probe.headers.get("payment-required");
  let required: Record<string, unknown> | null = null;
  if (prHeader) {
    try {
      required = JSON.parse(Buffer.from(prHeader, "base64").toString("utf8"));
    } catch {
      required = null;
    }
  }
  steps.push({
    key: "402",
    label: "Unpaid request gets HTTP 402",
    status: probe.status,
    txHash: null,
    detail: prHeader ? "payment-required header returned with price and payTo" : "no challenge header",
    at: Date.now() - t0,
  });

  // Pre-payment x402 Routing Guard: verify payTo matches the committed Soroban Vault
  // before signing or authorizing a single stroop of USDC.
  const accepts = Array.isArray(required?.accepts)
    ? (required.accepts as Record<string, unknown>[])
    : [];
  const observedPayTo = typeof accepts[0]?.payTo === "string" ? accepts[0].payTo : null;
  const observedAsset = typeof accepts[0]?.asset === "string" ? accepts[0].asset : null;

  if (!observedPayTo || observedPayTo !== VAULT_ID || (observedAsset && observedAsset !== USDC_SAC_ID)) {
    steps.push({
      key: "guard",
      label: "Routing Guard intercepted payment diversion",
      status: 409,
      txHash: null,
      detail:
        "Blocked before signing: payTo (" +
        (observedPayTo ?? "missing") +
        ") does not match committed Soroban Vault (" +
        VAULT_ID +
        ").",
      at: Date.now() - t0,
    });
    const activeId = before.activeNote;
    const noteBefore = activeId ? before.notes.find((n) => n.id === activeId) ?? null : null;
    return {
      blocked: true,
      guardReason:
        "Accrua x402 Routing Guard blocked this request before signing. The API returned payTo " +
        (observedPayTo ?? "unknown") +
        " instead of the committed Soroban Vault " +
        VAULT_ID +
        ". Zero USDC left the payer wallet.",
      expectedVault: VAULT_ID,
      observedPayTo,
      payer,
      payerRole,
      required,
      settlement: null,
      product: null,
      route: null,
      steps,
      before: { activeNote: before.activeNote, note: noteBefore, stats: before.stats },
      after: { activeNote: before.activeNote, note: noteBefore, stats: before.stats },
      finishedAt: Date.now(),
    };
  }

  steps.push({
    key: "guard",
    label: "Routing Guard verified payTo matches Soroban Vault",
    status: 200,
    txHash: null,
    detail: "Committed vault " + VAULT_ID.slice(0, 8) + "... confirmed before signing",
    at: Date.now() - t0,
  });

  const signer = createEd25519Signer(secret, "stellar:testnet");
  const client = new x402Client().register("stellar:*", new ExactStellarScheme(signer));
  client.setSpendControls({
    allowedAssets: [{ network: "stellar:testnet", asset: USDC_SAC_ID }],
  });
  const paidFetch = wrapFetchWithPayment(fetch, client);
  const t1 = Date.now();
  let paid: Response;
  try {
    paid = await paidFetch(url, { cache: "no-store" });
  } catch (e) {
    const detail =
      e instanceof Error ? e.message : typeof e === "string" ? e : JSON.stringify(e);
    throw new Error("x402 paidFetch failed: " + detail);
  }
  const settle = decodePaymentResponse(paid.headers.get("payment-response"));
  const body = await paid.json().catch(() => null);
  steps.push({
    key: "paid",
    label: "Payer signs the Stellar USDC authorization, facilitator settles to the vault",
    status: paid.status,
    txHash: settle?.transaction ?? null,
    detail: settle?.success
      ? "settled, fees sponsored by the facilitator"
      : "settlement failed (" + paid.status + "): " + JSON.stringify(body).slice(0, 180),
    at: Date.now() - t1,
  });

  if (!paid.ok || !settle?.success) {
    throw new Error(
      "x402 settlement failed (HTTP " +
        paid.status +
        "): " +
        JSON.stringify(body ?? settle ?? "no response body").slice(0, 300),
    );
  }

  const t2 = Date.now();
  const synced = await submitSync();
  steps.push({
    key: "sync",
    label: "Vault sync routes the new revenue",
    status: synced.hash ? 200 : null,
    txHash: synced.hash,
    detail: synced.route
      ? "routed " + synced.route.amount + " units"
      : "no route result",
    at: Date.now() - t2,
  });

  clearOverviewCache();
  const after = await readVault(VAULT_ID);
  const activeId = after.activeNote;
  const noteAfter = activeId ? after.notes.find((n) => n.id === activeId) ?? null : null;
  const noteBefore = activeId ? before.notes.find((n) => n.id === activeId) ?? null : null;

  return {
    payer,
    payerRole,
    required,
    settlement: settle,
    product: body,
    route: synced.route,
    steps,
    before: { activeNote: before.activeNote, note: noteBefore, stats: before.stats },
    after: { activeNote: after.activeNote, note: noteAfter, stats: after.stats },
    finishedAt: Date.now(),
  };
}

export async function POST(req: Request) {
  const now = Date.now();
  if (running) {
    return NextResponse.json({ error: "A paid call is already running. Try again in a few seconds." }, { status: 429 });
  }
  if (now - lastRun < 4000) {
    return NextResponse.json({ error: "Please wait a moment before sending another paid call." }, { status: 429 });
  }
  let role: "1" | "2" = "1";
  let simulateDiversion = false;
  try {
    const b = await req.json();
    if (b && b.payer === "2") role = "2";
    if (b && b.simulateDiversion === true) simulateDiversion = true;
  } catch {
    role = "1";
  }
  const origin = process.env.INTERNAL_APP_URL ?? new URL(req.url).origin;
  const job = runOnce(origin, role, simulateDiversion);
  running = job;
  try {
    const out = await job;
    return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[simulate] error:", e);
    let msg = "paid call failed";
    if (e instanceof Error && e.message) {
      msg = e.message;
    } else if (typeof e === "string" && e) {
      msg = e;
    } else if (e && typeof e === "object") {
      try {
        msg = JSON.stringify(e);
      } catch {
        msg = String(e);
      }
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  } finally {
    running = null;
    lastRun = Date.now();
  }
}

export async function GET() {
  const configured = Boolean(process.env.ACCRUA_PAYER_1_SECRET && process.env.ACCRUA_DEPLOYER_SECRET);
  return NextResponse.json({ configured, busy: Boolean(running) });
}
