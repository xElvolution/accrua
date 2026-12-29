import { NextResponse } from "next/server";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Operation,
  StrKey,
  TransactionBuilder,
  contract,
} from "@stellar/stellar-sdk";
import {
  FACTORY_ID,
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  RPC_URL,
  USDC_ISSUER,
  USDC_SAC_ID,
} from "@/lib/config";
import { clearOverviewCache, listVaults, readVault } from "@/lib/chain";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

let busy: Promise<unknown> | null = null;
let lastRun = 0;

function unwrapVal(r: unknown): unknown {
  if (r && typeof r === "object" && "isOk" in (r as Record<string, unknown>)) {
    const res = r as { isOk: () => boolean; unwrap: () => unknown; unwrapErr?: () => unknown };
    if (!res.isOk()) {
      throw new Error("Contract returned error: " + String(res.unwrapErr?.() ?? "unknown"));
    }
    return res.unwrap();
  }
  if (r && typeof r === "object" && "value" in (r as Record<string, unknown>)) {
    return (r as { value: unknown }).value;
  }
  return r;
}

async function signAndSendContract(
  kp: Keypair,
  contractId: string,
  method: string,
  args: Record<string, unknown>,
) {
  const c = await contract.Client.from({
    contractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: kp.publicKey(),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tx = await (c as any)[method](args, { fee: String(Number(BASE_FEE) * 200) });
  const sent = await tx.signAndSend({
    signTransaction: async (xdrStr: string) => {
      const t = TransactionBuilder.fromXDR(xdrStr, NETWORK_PASSPHRASE);
      t.sign(kp);
      return { signedTxXdr: t.toXDR() };
    },
  });
  const hash: string =
    sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? "";
  return { hash, result: unwrapVal(sent.result) };
}

async function ensureUsdcTrustline(kp: Keypair) {
  const horizon = new Horizon.Server(HORIZON_URL);
  const acct = await horizon.loadAccount(kp.publicKey());
  const hasTrust = acct.balances.some(
    (b) =>
      b.asset_type === "credit_alphanum4" &&
      b.asset_code === "USDC" &&
      b.asset_issuer === USDC_ISSUER,
  );
  if (hasTrust) return;
  const tx = new TransactionBuilder(acct, {
    fee: String(Number(BASE_FEE) * 10),
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(Operation.changeTrust({ asset: new Asset("USDC", USDC_ISSUER) }))
    .setTimeout(60)
    .build();
  tx.sign(kp);
  await horizon.submitTransaction(tx);
}

async function handleFund(body: { vault?: string; noteId?: number; amountUsdc?: number }) {
  const backerSecret = process.env.ACCRUA_PAYER_2_SECRET ?? process.env.ACCRUA_PAYER_1_SECRET;
  if (!backerSecret) throw new Error("Testnet demo backer is not configured on this server.");
  if (!body.vault || !StrKey.isValidContract(body.vault)) {
    throw new Error("Select a valid open vault.");
  }
  const noteId = Number(body.noteId);
  if (!Number.isInteger(noteId) || noteId <= 0) throw new Error("Invalid note ID.");

  const v = await readVault(body.vault);
  const note = v.notes.find((n) => n.id === noteId);
  if (!note || note.status !== "Funding") {
    throw new Error("This note is no longer in the Funding window.");
  }

  const remainingStroops = BigInt(note.raiseTarget) - BigInt(note.raised);
  if (remainingStroops <= 0n) throw new Error("This note is already fully funded.");

  const reqUsdc = Math.min(25, Math.max(1, Number(body.amountUsdc ?? 5)));
  let amountStroops = BigInt(Math.round(reqUsdc * 1e7));
  if (amountStroops > remainingStroops) amountStroops = remainingStroops;

  const backer = Keypair.fromSecret(backerSecret);
  const res = await signAndSendContract(backer, body.vault, "buy_shares", {
    backer: backer.publicKey(),
    note_id: noteId,
    amount: amountStroops,
  });

  clearOverviewCache();
  return {
    action: "fund",
    vault: body.vault,
    noteId,
    backer: backer.publicKey(),
    amountStroops: amountStroops.toString(),
    hash: res.hash,
  };
}

async function handleIssue(body: {
  raiseUsdc?: number;
  capBps?: number;
  takeRateBps?: number;
  windowDays?: number;
  termDays?: number;
  stageCount?: number;
}) {
  const raiseUsdc = Math.min(2000, Math.max(20, Math.round(Number(body.raiseUsdc ?? 200))));
  const capBps = Math.min(13000, Math.max(11000, Math.round(Number(body.capBps ?? 12000))));
  const takeRateBps = Math.min(6000, Math.max(500, Math.round(Number(body.takeRateBps ?? 2000))));
  const windowDays = Math.min(30, Math.max(1, Math.round(Number(body.windowDays ?? 14))));
  const termDays = Math.min(180, Math.max(1, Math.round(Number(body.termDays ?? 30))));
  const stageCount = Math.min(12, Math.max(1, Math.round(Number(body.stageCount ?? 4))));

  const sandboxSecret = process.env.ACCRUA_SANDBOX_SELLER_SECRET;
  let sellerKp: Keypair | null = null;
  let targetVault: string | null = null;
  let deployHash: string | null = null;
  let replacedNoteId: number | null = null;

  if (sandboxSecret) {
    const kp = Keypair.fromSecret(sandboxSecret);
    const factoryVaults = await listVaults();
    for (const vid of factoryVaults) {
      const v = await readVault(vid);
      if (v.seller === kp.publicKey()) {
        // Reuse sandbox vault if idle OR if its active Funding note has $0 raised yet.
        const active = v.activeNote ? v.notes.find((n) => n.id === v.activeNote) : null;
        if (!active) {
          sellerKp = kp;
          targetVault = vid;
        } else if (active.status === "Funding" && active.raised === "0") {
          await signAndSendContract(kp, vid, "cancel_note", { note_id: active.id });
          replacedNoteId = active.id;
          sellerKp = kp;
          targetVault = vid;
        }
        break;
      }
    }
  }

  // If sandbox vault is already backed or not configured, deploy a fresh Testnet
  // sandbox vault via the live Factory (capped at 10 vaults so RPC stays instant).
  if (!sellerKp || !targetVault) {
    const allVaults = await listVaults();
    if (allVaults.length >= 10) {
      throw new Error(
        "Demo sandbox vault limit reached on Testnet. Connect Freighter to deploy your own personal Soroban vault via the Factory.",
      );
    }
    const fresh = Keypair.random();
    const fb = await fetch("https://friendbot.stellar.org/?addr=" + fresh.publicKey());
    if (!fb.ok) throw new Error("Stellar Friendbot could not fund sandbox seller account.");
    await ensureUsdcTrustline(fresh);
    const deployed = await signAndSendContract(fresh, FACTORY_ID, "create_vault", {
      seller: fresh.publicKey(),
      asset: USDC_SAC_ID,
    });
    sellerKp = fresh;
    targetVault = String(deployed.result);
    deployHash = deployed.hash;
  }

  const method = stageCount > 1 ? "open_note_staged" : "open_note";
  const args: Record<string, unknown> = {
    raise_target: BigInt(Math.round(raiseUsdc * 1e7)),
    cap_bps: capBps,
    take_rate_bps: takeRateBps,
    funding_window_secs: BigInt(windowDays * 86400),
    term_secs: BigInt(termDays * 86400),
  };
  if (stageCount > 1) args.stage_count = stageCount;

  const opened = await signAndSendContract(sellerKp, targetVault, method, args);
  clearOverviewCache();

  return {
    action: "issue",
    vault: targetVault,
    seller: sellerKp.publicKey(),
    noteId: Number(opened.result),
    hash: opened.hash,
    deployHash,
    replacedNoteId,
  };
}

export async function POST(req: Request) {
  if (NETWORK_PASSPHRASE !== "Test SDF Network ; September 2015") {
    return NextResponse.json({ error: "Demo actions are Testnet-only." }, { status: 403 });
  }
  const now = Date.now();
  if (busy) {
    return NextResponse.json({ error: "Another Testnet action is running. Try again in a moment." }, { status: 429 });
  }
  if (now - lastRun < 4000) {
    return NextResponse.json({ error: "Please wait a few seconds before sending another Testnet action." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const job =
    body.action === "fund"
      ? handleFund(body as { vault?: string; noteId?: number; amountUsdc?: number })
      : body.action === "issue"
        ? handleIssue(body as Record<string, number>)
        : Promise.reject(new Error("Unsupported action."));

  busy = job;
  try {
    const out = await job;
    return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Testnet action failed." },
      { status: 500 },
    );
  } finally {
    busy = null;
    lastRun = Date.now();
  }
}
