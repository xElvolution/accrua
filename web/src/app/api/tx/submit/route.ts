import { NextResponse } from "next/server";
import { TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "@/lib/config";
import { clearOverviewCache } from "@/lib/chain";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { xdr } = (await req.json()) as { xdr: string };
    const tx = TransactionBuilder.fromXDR(xdr, NETWORK_PASSPHRASE);
    const server = new rpc.Server(RPC_URL);
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") {
      return NextResponse.json(
        { error: "Transaction rejected", detail: JSON.stringify(sent.errorResult ?? {}).slice(0, 300) },
        { status: 422 },
      );
    }
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      const got = await server.getTransaction(sent.hash);
      if (got.status === "SUCCESS") {
        clearOverviewCache();
        return NextResponse.json({ hash: sent.hash, status: "SUCCESS", ledger: got.ledger });
      }
      if (got.status === "FAILED") {
        return NextResponse.json({ hash: sent.hash, status: "FAILED", error: "Transaction failed on chain" }, { status: 422 });
      }
    }
    return NextResponse.json({ hash: sent.hash, status: "PENDING" });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "submit failed" },
      { status: 500 },
    );
  }
}
