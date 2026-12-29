import { NextResponse } from "next/server";
import { StrKey, contract, rpc } from "@stellar/stellar-sdk";
import { FACTORY_ID, NETWORK_PASSPHRASE, RPC_URL, USDC_ISSUER, USDC_SAC_ID, VAULT_ID } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Kind = "address" | "u32" | "i128" | "u64" | "bytes32";
const ALLOWED: Record<string, Record<string, Kind>> = {
  ["vault:open_note"]: {
    raise_target: "i128",
    cap_bps: "u32",
    take_rate_bps: "u32",
    funding_window_secs: "u64",
    term_secs: "u64",
  },
  ["vault:open_note_staged"]: {
    raise_target: "i128",
    cap_bps: "u32",
    take_rate_bps: "u32",
    funding_window_secs: "u64",
    term_secs: "u64",
    stage_count: "u32",
  },
  ["vault:set_endpoint_commitment"]: { origin_hash: "bytes32" },
  ["vault:buy_shares"]: { backer: "address", note_id: "u32", amount: "i128" },
  ["vault:cancel_note"]: { note_id: "u32" },
  ["vault:refund"]: { backer: "address", note_id: "u32" },
  ["vault:claim"]: { backer: "address", note_id: "u32" },
  ["vault:sync"]: {},
  ["vault:mark_delinquent"]: { note_id: "u32" },
  ["factory:create_vault"]: { seller: "address", asset: "address" },
  ["usdc:trust"]: {},
};

function toNative(kind: Kind, v: unknown): unknown {
  switch (kind) {
    case "address":
      return String(v);
    case "u32":
      return Number(v);
    case "i128":
    case "u64":
      return BigInt(String(v));
    case "bytes32": {
      const hex = String(v).replace(/^0x/i, "").trim();
      if (!/^[0-9a-f]{64}$/i.test(hex)) {
        throw new Error("Expected a 64-character hex SHA-256 hash");
      }
      return Buffer.from(hex, "hex");
    }
  }
}

function friendly(msg: string) {
  const m = msg.match(/Error\(Contract, #(\d+)\)/);
  if (!m) return msg.slice(0, 300);
  const map: Record<string, string> = {
    "1": "Amount must be greater than zero.",
    "2": "Cap must be between 1.10x and 1.30x.",
    "3": "Take rate is out of range.",
    "4": "Duration is out of range.",
    "5": "The vault already has an active note.",
    "6": "Note not found.",
    "7": "This note is not funding.",
    "8": "This note is not in repayment.",
    "9": "The funding window has closed.",
    "10": "The funding window is still open.",
    "11": "Amount is more than what is left to raise.",
    "12": "The note term has not ended yet.",
    "13": "Nothing to claim or refund for this account.",
    "14": "This note is not refundable.",
    "15": "Not enough note shares.",
    "16": "Cannot transfer shares to the same address.",
    "17": "Arithmetic overflow.",
    "18": "This note is already settled as defaulted.",
    "19": "This note is already flagged delinquent.",
    "20": "Stage count must be between 1 and 12.",
    "21": "API endpoint commitment is locked while a note is active.",
    "22": "Delinquent workout period (30 days) has not ended yet.",
  };
  return map[m[1]] ?? "Contract error #" + m[1];
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      source: string;
      target: "vault" | "factory" | "usdc";
      method: string;
      args?: Record<string, unknown>;
      vault?: string;
    };
    if (!StrKey.isValidEd25519PublicKey(body.source)) {
      return NextResponse.json({ error: "Connect a Stellar wallet first." }, { status: 400 });
    }
    const key = body.target + ":" + body.method;
    const spec = ALLOWED[key];
    if (!spec) return NextResponse.json({ error: "Unsupported action." }, { status: 400 });

    const server = new rpc.Server(RPC_URL);
    try {
      await server.getAccount(body.source);
    } catch {
      return NextResponse.json(
        { error: "This account is not funded on testnet yet.", code: "UNFUNDED" },
        { status: 409 },
      );
    }

    if (key === "usdc:trust") {
      const { TransactionBuilder, Operation, Asset, BASE_FEE, Account } = await import("@stellar/stellar-sdk");
      const acct = await server.getAccount(body.source);
      void Account;
      const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
        .addOperation(
          Operation.changeTrust({ asset: new Asset("USDC", USDC_ISSUER) }),
        )
        .setTimeout(180)
        .build();
      return NextResponse.json({ xdr: tx.toXDR() });
    }

    const contractId =
      body.target === "factory"
        ? FACTORY_ID
        : body.target === "usdc"
          ? USDC_SAC_ID
          : body.vault && StrKey.isValidContract(body.vault)
            ? body.vault
            : VAULT_ID;
    const c = await contract.Client.from({
      contractId,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
      publicKey: body.source,
    });
    const args: Record<string, unknown> = {};
    for (const [name, kind] of Object.entries(spec)) {
      const v = body.args?.[name];
      if (v === undefined || v === null || v === "") {
        return NextResponse.json({ error: "Missing " + name }, { status: 400 });
      }
      args[name] = toNative(kind, v);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tx = await (c as any)[body.method](args);
    if (tx.simulation && rpc.Api.isSimulationError(tx.simulation)) {
      return NextResponse.json({ error: friendly(tx.simulation.error) }, { status: 422 });
    }
    let simulated: unknown = null;
    try {
      const r = tx.result;
      const val = r && typeof r === "object" && "value" in r ? r.value : r;
      simulated =
        typeof val === "bigint"
          ? val.toString()
          : val === undefined || val === null
            ? null
            : JSON.parse(JSON.stringify(val, (_, x) => (typeof x === "bigint" ? x.toString() : x)));
    } catch {
      simulated = null;
    }
    return NextResponse.json({ xdr: tx.toXDR(), simulated });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "could not build transaction";
    return NextResponse.json({ error: friendly(msg) }, { status: 500 });
  }
}
