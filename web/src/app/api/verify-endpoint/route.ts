import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";
import { APP_URL, USDC_SAC_ID, VAULT_ID } from "@/lib/config";
import { getClient } from "@/lib/chain";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isDisallowedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "0.0.0.0" || h === "::1" || h.endsWith(".local") || h.endsWith(".internal")) {
    return true;
  }
  if (/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
    return true;
  }
  return false;
}

async function readOnChainCommitment(vaultId: string): Promise<string | null> {
  if (!StrKey.isValidContract(vaultId)) return null;
  try {
    const client = await getClient(vaultId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tx = await (client as any).endpoint_commitment({});
    const raw = tx?.result;
    const val = raw && typeof raw === "object" && "value" in raw ? raw.value : raw;
    if (!val) return null;
    if (val instanceof Uint8Array || Buffer.isBuffer(val)) {
      return Buffer.from(val).toString("hex");
    }
    if (typeof val === "string") return val.replace(/^0x/i, "").toLowerCase();
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      endpointUrl?: string;
      vaultId?: string;
      simulateDiversion?: boolean;
    };
    const rawUrl = (body.endpointUrl ?? "").trim();
    if (!rawUrl) {
      return NextResponse.json({ error: "Provide an HTTPS endpoint URL to verify." }, { status: 400 });
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ error: "Invalid URL format." }, { status: 400 });
    }
    if (parsed.protocol !== "https:") {
      return NextResponse.json({ error: "Only HTTPS endpoints can be verified." }, { status: 400 });
    }
    if (isDisallowedHost(parsed.hostname)) {
      return NextResponse.json({ error: "Private or loopback hostnames are not allowed." }, { status: 400 });
    }

    const canonicalUrl = parsed.origin + parsed.pathname;
    const computedSha256 = createHash("sha256").update(canonicalUrl).digest("hex");

    // Proxy-safe loopback ONLY when auditing our own public Accrua host.
    const selfHost = new URL(APP_URL).hostname;
    const internalOrigin =
      parsed.hostname === selfHost && process.env.INTERNAL_APP_URL
        ? process.env.INTERNAL_APP_URL
        : parsed.origin;

    const manifestFetchUrl = `${internalOrigin}/.well-known/accrua-x402.json`;
    const endpointFetchUrl =
      `${internalOrigin}${parsed.pathname}${parsed.search}` +
      (body.simulateDiversion
        ? (parsed.search ? "&" : "?") + "simulateDiversion=1"
        : "");

    let manifest: Record<string, unknown> | null = null;
    let manifestFound = false;
    try {
      const mRes = await fetch(manifestFetchUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (mRes.ok) {
        manifest = (await mRes.json()) as Record<string, unknown>;
        manifestFound = Boolean(manifest && typeof manifest.vaultId === "string");
      }
    } catch {
      manifestFound = false;
    }

    const probe = await fetch(endpointFetchUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const prHeader = probe.headers.get("payment-required");
    let challenge: {
      x402Version?: number;
      resource?: { url?: string };
      accepts?: { payTo?: string; asset?: string; amount?: string; network?: string }[];
    } | null = null;
    if (prHeader) {
      try {
        challenge = JSON.parse(Buffer.from(prHeader, "base64").toString("utf8"));
      } catch {
        challenge = null;
      }
    }

    const targetVault =
      (body.vaultId && StrKey.isValidContract(body.vaultId.trim()) ? body.vaultId.trim() : null) ??
      (typeof manifest?.vaultId === "string" ? manifest.vaultId : null) ??
      VAULT_ID;

    const onChainCommitment = await readOnChainCommitment(targetVault);
    const firstAccept = challenge?.accepts?.[0];
    const observedPayTo = firstAccept?.payTo ?? null;
    const observedAsset = firstAccept?.asset ?? null;
    const observedAmount = firstAccept?.amount ?? null;
    const challengeUrl = challenge?.resource?.url ?? null;

    const payToOk = Boolean(observedPayTo && observedPayTo === targetVault);
    const assetOk = Boolean(
      observedAsset &&
        observedAsset === (typeof manifest?.asset === "string" ? manifest.asset : USDC_SAC_ID),
    );
    const onChainOk = Boolean(onChainCommitment && onChainCommitment.toLowerCase() === computedSha256);
    const manifestOk = Boolean(
      manifestFound &&
        manifest?.vaultId === targetVault &&
        typeof manifest?.endpointSha256 === "string" &&
        manifest.endpointSha256.toLowerCase() === computedSha256,
    );

    const checks = [
      {
        key: "http402",
        label: "HTTP 402 x402 v2 Challenge",
        passed: probe.status === 402 && Boolean(firstAccept),
        detail:
          probe.status === 402 && firstAccept
            ? `HTTP 402 returned · ${(Number(observedAmount ?? 0) / 1e7).toFixed(2)} USDC on ${firstAccept.network ?? "stellar:testnet"}`
            : `Expected HTTP 402 with payment-required header (got HTTP ${probe.status})`,
      },
      {
        key: "payto",
        label: "Vault Routing Guard (payTo === Soroban Vault)",
        passed: payToOk && assetOk,
        detail: payToOk
          ? `Verified payTo ${observedPayTo} matches Soroban Vault`
          : `BLOCKED: payTo (${observedPayTo ?? "missing"}) does not match committed vault (${targetVault})`,
      },
      {
        key: "onchain",
        label: "Soroban On-Chain endpoint_commitment()",
        passed: onChainOk,
        detail: onChainCommitment
          ? onChainOk
            ? `On-chain SHA-256 matches canonical URL (${computedSha256.slice(0, 16)}...)`
            : `On-chain commitment (${onChainCommitment.slice(0, 16)}...) differs from URL SHA-256 (${computedSha256.slice(0, 16)}...)`
          : "No endpoint_commitment() stored on this vault yet. Commit it on-chain using Commit On-Chain.",
      },
      {
        key: "manifest",
        label: "/.well-known/accrua-x402.json Manifest",
        passed: manifestOk,
        detail: manifestFound
          ? manifestOk
            ? `Signed manifest at ${parsed.origin}/.well-known/accrua-x402.json verified`
            : "Manifest found, but vaultId or endpointSha256 does not match this URL"
          : `No manifest published at ${parsed.origin}/.well-known/accrua-x402.json`,
      },
    ];

    return NextResponse.json(
      {
        endpointUrl: canonicalUrl,
        challengeUrl,
        targetVault,
        computedSha256,
        onChainCommitment,
        observedPayTo,
        observedAsset,
        observedAmount,
        passed: checks.every((c) => c.passed),
        checks,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not verify endpoint" },
      { status: 500 },
    );
  }
}
