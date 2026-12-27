import "server-only";
import { createHash } from "node:crypto";
import { Address, nativeToScVal, rpc, scValToNative } from "@stellar/stellar-sdk";
import {
  APP_URL,
  CANONICAL_API_PATH,
  CANONICAL_API_URL,
  HORIZON_URL,
  RPC_URL,
  USDC_SAC_ID,
  VAULT_ID,
} from "./config";
import type {
  ActivityItem,
  RoutingCheck,
  SafeguardsReport,
  SybilCheck,
  SybilPayerDetail,
  TrustFactor,
  VaultView,
} from "./types";

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function decodeChallenge(header: string | null): Record<string, unknown> | null {
  if (!header) return null;
  try {
    return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyX402Routing(
  origin: string,
  simulateDiversion = false,
): Promise<RoutingCheck> {
  const endpointUrl = CANONICAL_API_URL;
  const probeBase = origin + CANONICAL_API_PATH;
  const probeUrl = simulateDiversion ? probeBase + "?simulateDiversion=1" : probeBase;
  const endpointSha256 = sha256Hex(CANONICAL_API_URL);
  const checkedAt = Date.now();

  try {
    const res = await fetch(probeUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const parsed = decodeChallenge(res.headers.get("payment-required"));
    const accepts = Array.isArray(parsed?.accepts)
      ? (parsed.accepts as Record<string, unknown>[])
      : [];
    const first = accepts[0] ?? null;
    const observedPayTo = typeof first?.payTo === "string" ? first.payTo : null;
    const observedAsset = typeof first?.asset === "string" ? first.asset : null;

    if (res.status !== 402 || !observedPayTo) {
      return {
        status: "unreachable",
        expectedVault: VAULT_ID,
        observedPayTo,
        expectedAsset: USDC_SAC_ID,
        observedAsset,
        endpointUrl,
        endpointSha256,
        simulatedDiversion: simulateDiversion,
        checkedAt,
        reason: "Endpoint did not return a valid HTTP 402 payment-required challenge.",
      };
    }

    if (observedPayTo !== VAULT_ID || (observedAsset && observedAsset !== USDC_SAC_ID)) {
      return {
        status: "diverted",
        expectedVault: VAULT_ID,
        observedPayTo,
        expectedAsset: USDC_SAC_ID,
        observedAsset,
        endpointUrl,
        endpointSha256,
        simulatedDiversion: simulateDiversion,
        checkedAt,
        reason:
          "Routing Guard mismatch: HTTP 402 payTo (" +
          observedPayTo.slice(0, 8) +
          "...) does not match committed Soroban Vault (" +
          VAULT_ID.slice(0, 8) +
          "...).",
      };
    }

    return {
      status: "verified",
      expectedVault: VAULT_ID,
      observedPayTo,
      expectedAsset: USDC_SAC_ID,
      observedAsset,
      endpointUrl,
      endpointSha256,
      simulatedDiversion: simulateDiversion,
      checkedAt,
      reason: "Live HTTP 402 payTo and USDC SAC asset match the committed Soroban Revenue Vault.",
    };
  } catch (e) {
    return {
      status: "unreachable",
      expectedVault: VAULT_ID,
      observedPayTo: null,
      expectedAsset: USDC_SAC_ID,
      observedAsset: null,
      endpointUrl,
      endpointSha256,
      simulatedDiversion: simulateDiversion,
      checkedAt,
      reason: e instanceof Error ? e.message : "Could not probe x402 endpoint.",
    };
  }
}

async function lookupAccountFunder(payer: string, seller: string): Promise<SybilPayerDetail> {
  try {
    const res = await fetch(
      `${HORIZON_URL}/accounts/${payer}/operations?order=asc&limit=5`,
      { cache: "no-store", signal: AbortSignal.timeout(3500) },
    );
    if (!res.ok) {
      return { payer, funder: null, fundedBySeller: false, createdAt: null };
    }
    const json = (await res.json()) as {
      _embedded?: {
        records?: Array<{
          type?: string;
          funder?: string;
          source_account?: string;
          created_at?: string;
        }>;
      };
    };
    const records = json._embedded?.records ?? [];
    const createOp = records.find((r) => r.type === "create_account");
    const funder = createOp?.funder ?? createOp?.source_account ?? null;
    return {
      payer,
      funder,
      fundedBySeller: Boolean(funder && funder === seller),
      createdAt: createOp?.created_at ?? null,
    };
  } catch {
    return { payer, funder: null, fundedBySeller: false, createdAt: null };
  }
}

async function discoverVaultTransferPayers(seller: string): Promise<string[]> {
  try {
    const server = new rpc.Server(RPC_URL);
    const health = await server.getHealth();
    const startLedger = Math.max(health.oldestLedger + 1, health.latestLedger - 120_000);
    const transferSym = nativeToScVal("transfer", { type: "symbol" }).toXDR("base64");
    const vaultScVal = new Address(VAULT_ID).toScVal().toXDR("base64");
    const res = await server.getEvents({
      startLedger,
      filters: [
        {
          type: "contract",
          contractIds: [USDC_SAC_ID],
          topics: [[transferSym, "*", vaultScVal, "**"]],
        },
      ],
      limit: 60,
    });
    const payers: string[] = [];
    for (const ev of res.events) {
      if (ev.topic.length < 3) continue;
      const from = scValToNative(ev.topic[1]);
      if (
        typeof from === "string" &&
        from.startsWith("G") &&
        from !== seller &&
        !payers.includes(from)
      ) {
        payers.push(from);
        if (payers.length >= 8) break;
      }
    }
    return payers;
  } catch {
    return [];
  }
}

export async function analyzeOneHopSybil(
  seller: string,
  activity: ActivityItem[],
): Promise<SybilCheck> {
  const uniquePayers: string[] = [];
  for (const item of activity) {
    if (
      item.kind === "revenue_routed" &&
      item.actor &&
      item.actor.startsWith("G") &&
      item.actor !== seller &&
      !uniquePayers.includes(item.actor)
    ) {
      uniquePayers.push(item.actor);
      if (uniquePayers.length >= 8) break;
    }
  }

  // Fallback for direct x402 SAC transfer + sync() settlements where vault revenue_routed
  // has actor=null: recover true payer G... addresses from USDC SAC transfer events to VAULT_ID.
  if (uniquePayers.length === 0) {
    const sacPayers = await discoverVaultTransferPayers(seller);
    for (const p of sacPayers) {
      if (!uniquePayers.includes(p)) uniquePayers.push(p);
    }
  }

  if (uniquePayers.length === 0) {
    return {
      status: "no_payers",
      checkedPayers: 0,
      flaggedSybilPayers: [],
      sharedFunderCluster: 0,
      details: [],
    };
  }

  const details = await Promise.all(uniquePayers.map((p) => lookupAccountFunder(p, seller)));
  const flaggedSybilPayers = details.filter((d) => d.fundedBySeller).map((d) => d.payer);

  const funderCounts = new Map<string, number>();
  for (const d of details) {
    if (d.funder) {
      funderCounts.set(d.funder, (funderCounts.get(d.funder) ?? 0) + 1);
    }
  }
  let sharedFunderCluster = 0;
  for (const count of funderCounts.values()) {
    if (count > 1 && count > sharedFunderCluster) sharedFunderCluster = count;
  }

  return {
    status: flaggedSybilPayers.length > 0 ? "warning" : "clean",
    checkedPayers: details.length,
    flaggedSybilPayers,
    sharedFunderCluster,
    details,
  };
}

export function computeSafeguardsReport(
  vault: VaultView,
  routing: RoutingCheck,
  sybil: SybilCheck,
): SafeguardsReport {
  const notes = vault.notes;
  let totalRev = 0n;
  let totalSelfPaid = 0n;
  for (const n of notes) {
    totalRev += BigInt(n.revenueTotal);
    totalSelfPaid += BigInt(n.selfPaidRevenue);
  }
  const selfPaidPct =
    totalRev > 0n ? Number((totalSelfPaid * 10000n) / totalRev) / 100 : 0;

  const activeOrLatest =
    (vault.activeNote ? notes.find((n) => n.id === vault.activeNote) : null) ?? notes[0] ?? null;
  const distinctPayers = activeOrLatest?.distinctPayers ?? 0;
  const topSharePct = activeOrLatest ? activeOrLatest.topPayerShareBps / 100 : 0;

  const routingScore =
    routing.status === "verified" ? 35 : routing.status === "unreachable" ? 15 : 0;

  const selfPayScore =
    selfPaidPct === 0
      ? 20
      : selfPaidPct <= 5
        ? 17
        : selfPaidPct <= 15
          ? 12
          : Math.max(0, Math.round(20 * (1 - selfPaidPct / 100)));

  const sybilScore = sybil.flaggedSybilPayers.length === 0 ? 20 : 0;

  let diversityScore = 12;
  if (distinctPayers >= 3 && topSharePct <= 60) diversityScore = 15;
  else if (distinctPayers >= 2) diversityScore = 13;
  else if (activeOrLatest && BigInt(activeOrLatest.directRevenue) > 0n) diversityScore = 12;

  const repaid = vault.stats.notesRepaid;
  const defaulted = vault.stats.notesDefaulted;
  const trackScore =
    repaid > 0 && defaulted === 0
      ? 10
      : repaid > 0 && defaulted > 0
        ? 7
        : defaulted > 0
          ? 2
          : 6;

  const factors: TrustFactor[] = [
    {
      key: "routing",
      label: "x402 payTo Routing Binding",
      score: routingScore,
      max: 35,
      status:
        routing.status === "verified"
          ? "pass"
          : routing.status === "diverted"
            ? "fail"
            : "warn",
      detail:
        routing.status === "verified"
          ? "Live HTTP 402 header points directly to Soroban Vault."
          : routing.reason,
    },
    {
      key: "self_pay",
      label: "On-Chain Self-Paid Filter",
      score: selfPayScore,
      max: 20,
      status: selfPaidPct <= 5 ? "pass" : selfPaidPct <= 20 ? "warn" : "fail",
      detail:
        selfPaidPct === 0
          ? "0.0% self-paid revenue across all notes."
          : `${selfPaidPct.toFixed(1)}% self-paid revenue flagged on-chain.`,
    },
    {
      key: "sybil",
      label: "Horizon 1-Hop Sybil Scan",
      score: sybilScore,
      max: 20,
      status: sybil.flaggedSybilPayers.length === 0 ? "pass" : "fail",
      detail:
        sybil.checkedPayers === 0
          ? "No identified G-address payers in recent window yet (x402 facilitator syncs active)."
          : sybil.flaggedSybilPayers.length === 0
            ? `0 of ${sybil.checkedPayers} checked payers funded by seller wallet.`
            : `${sybil.flaggedSybilPayers.length} payer(s) funded directly by seller wallet.`,
    },
    {
      key: "diversity",
      label: "Payer Diversity & Telemetry",
      score: diversityScore,
      max: 15,
      status: diversityScore >= 12 ? "pass" : "warn",
      detail:
        distinctPayers > 0
          ? `${distinctPayers} distinct payer(s); largest share ${topSharePct.toFixed(0)}%.`
          : "Live x402 facilitator payments synced directly into vault.",
    },
    {
      key: "track",
      label: "On-Chain Repayment History",
      score: trackScore,
      max: 10,
      status: repaid > 0 ? "pass" : "warn",
      detail: `${repaid} repaid · ${defaulted} defaulted · ${vault.stats.notesOpened} total notes.`,
    },
  ];

  const rawScore = factors.reduce((sum, f) => sum + f.score, 0);
  const score = routing.status === "diverted" ? Math.min(rawScore, 40) : rawScore;
  const grade: SafeguardsReport["grade"] =
    routing.status === "diverted"
      ? "F"
      : score >= 90
        ? "A"
        : score >= 80
          ? "B+"
          : score >= 70
            ? "B"
            : score >= 55
              ? "C"
              : "D";

  return {
    vaultId: vault.id,
    seller: vault.seller,
    grade,
    score,
    routing,
    sybil,
    factors,
    manifestUrl: APP_URL + "/.well-known/accrua-x402.json",
    checkedAt: Date.now(),
  };
}
