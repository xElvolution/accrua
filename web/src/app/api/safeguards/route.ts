import { NextResponse } from "next/server";
import { readOverview } from "@/lib/chain";
import {
  analyzeOneHopSybil,
  computeSafeguardsReport,
  verifyX402Routing,
} from "@/lib/safeguards";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const simulateDiversion = url.searchParams.get("simulateDiversion") === "1";
    const origin = process.env.INTERNAL_APP_URL ?? url.origin;

    const [overview, routing] = await Promise.all([
      readOverview(),
      verifyX402Routing(origin, simulateDiversion),
    ]);

    const vault = overview.vaults[0];
    if (!vault) {
      return NextResponse.json({ error: "No vault found on Stellar Testnet." }, { status: 404 });
    }

    const sybil = await analyzeOneHopSybil(vault.seller, overview.activity);
    const report = computeSafeguardsReport(vault, routing, sybil);

    return NextResponse.json(report, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to compute safeguards report" },
      { status: 502 },
    );
  }
}
