import { createHash } from "node:crypto";

export const STELLAR_TESTNET_NETWORK = "stellar:testnet";
export const STELLAR_MAINNET_NETWORK = "stellar:pubnet";

export interface X402AcceptOption {
  scheme: string;
  network: string;
  asset: string;
  amount: string;
  payTo: string;
  maxTimeoutSeconds?: number;
  extra?: Record<string, unknown>;
}

export interface X402Challenge {
  x402Version: number;
  error?: string;
  resource?: {
    url?: string;
    description?: string;
    mimeType?: string;
    serviceName?: string;
  };
  accepts: X402AcceptOption[];
}

export interface AccruaManifest {
  protocol: "accrua-x402-v2";
  network: string;
  origin: string;
  endpoint: string;
  canonicalUrl: string;
  endpointSha256: string;
  factoryId: string;
  vaultId: string;
  asset: string;
  priceStroops: string;
  verification: {
    onChainMethod: "endpoint_commitment";
    rule: "Clients and facilitators MUST verify that HTTP 402 payTo === vaultId and sha256(canonicalUrl) === on-chain endpoint_commitment before signing USDC.";
  };
}

export interface AccruaManifestOptions {
  canonicalUrl: string;
  vaultId: string;
  factoryId: string;
  asset: string;
  priceStroops: string;
  network?: string;
}

export interface AccruaChallengeOptions {
  canonicalUrl: string;
  vaultId: string;
  asset: string;
  priceStroops: string;
  description?: string;
  serviceName?: string;
  mimeType?: string;
  network?: string;
  maxTimeoutSeconds?: number;
  areFeesSponsored?: boolean;
}

export interface RoutingGuardPolicy {
  vaultId: string;
  asset?: string;
  network?: string;
  /** Optional spend ceiling in stroops (1 USDC = 10_000_000 stroops). */
  maxAmountStroops?: string | bigint;
  /** Optional 64-hex SHA-256 read from the Soroban vault's `endpoint_commitment()`. */
  expectedCommitmentSha256?: string;
}

export type RoutingGuardErrorCode =
  | "INVALID_CHALLENGE"
  | "PAYTO_MISMATCH"
  | "ASSET_MISMATCH"
  | "NETWORK_MISMATCH"
  | "SPEND_CAP_EXCEEDED"
  | "COMMITMENT_MISMATCH";

export type RoutingGuardVerdict =
  | {
      ok: true;
      accept: X402AcceptOption;
      resourceUrl: string | null;
      amountStroops: bigint;
    }
  | {
      ok: false;
      code: RoutingGuardErrorCode;
      reason: string;
      observedPayTo: string | null;
      observedAsset: string | null;
      observedAmount: string | null;
    };

export class AccruaRoutingGuardError extends Error {
  readonly code: RoutingGuardErrorCode;
  readonly observedPayTo: string | null;
  readonly expectedVaultId: string;

  constructor(verdict: Extract<RoutingGuardVerdict, { ok: false }>, expectedVaultId: string) {
    super(verdict.reason);
    this.name = "AccruaRoutingGuardError";
    this.code = verdict.code;
    this.observedPayTo = verdict.observedPayTo;
    this.expectedVaultId = expectedVaultId;
  }
}

/**
 * Validate that a Stellar contract address is a Soroban Contract ID (`C...`, 56 chars)
 * rather than a personal Ed25519 wallet (`G...`).
 */
export function isSorobanContractId(id: string): boolean {
  return /^C[A-Z2-7]{55}$/.test(id.trim());
}

/**
 * Compute the exact 32-byte SHA-256 hex digest committed on-chain via
 * `accrua-vault::set_endpoint_commitment(origin_hash)`.
 */
export function computeEndpointCommitment(canonicalUrl: string): string {
  return createHash("sha256").update(canonicalUrl.trim()).digest("hex");
}

/**
 * Build the `/.well-known/accrua-x402.json` cryptographic vault-binding manifest.
 * Refuses personal `G...` addresses so revenue can only target a Soroban Vault.
 */
export function buildManifest(opts: AccruaManifestOptions): AccruaManifest {
  if (!isSorobanContractId(opts.vaultId)) {
    throw new Error(
      `Invalid Accrua vaultId "${opts.vaultId}": must be a 56-char Soroban contract ID starting with "C". Personal G... wallets are disallowed.`,
    );
  }
  const parsed = new URL(opts.canonicalUrl);
  const canonicalUrl = parsed.origin + parsed.pathname;
  return {
    protocol: "accrua-x402-v2",
    network: opts.network ?? STELLAR_TESTNET_NETWORK,
    origin: parsed.origin,
    endpoint: parsed.pathname,
    canonicalUrl,
    endpointSha256: computeEndpointCommitment(canonicalUrl),
    factoryId: opts.factoryId,
    vaultId: opts.vaultId,
    asset: opts.asset,
    priceStroops: String(opts.priceStroops),
    verification: {
      onChainMethod: "endpoint_commitment",
      rule: "Clients and facilitators MUST verify that HTTP 402 payTo === vaultId and sha256(canonicalUrl) === on-chain endpoint_commitment before signing USDC.",
    },
  };
}

/**
 * Construct an x402 v2 `HTTP 402 Payment Required` challenge header and JSON body
 * pinned to a Soroban Revenue Vault contract.
 */
export function buildPaymentRequiredHeader(opts: AccruaChallengeOptions): {
  challenge: X402Challenge;
  headerValue: string;
} {
  if (!isSorobanContractId(opts.vaultId)) {
    throw new Error(
      `Refusing to build x402 challenge: payTo "${opts.vaultId}" is not a Soroban vault contract (C...).`,
    );
  }
  const amountBig = BigInt(opts.priceStroops);
  if (amountBig <= 0n) {
    throw new Error("priceStroops must be a positive integer string");
  }
  const challenge: X402Challenge = {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: opts.canonicalUrl,
      description: opts.description ?? "Accrua metered x402 endpoint",
      mimeType: opts.mimeType ?? "application/json",
      ...(opts.serviceName ? { serviceName: opts.serviceName } : {}),
    },
    accepts: [
      {
        scheme: "exact",
        network: opts.network ?? STELLAR_TESTNET_NETWORK,
        asset: opts.asset,
        amount: amountBig.toString(),
        payTo: opts.vaultId,
        maxTimeoutSeconds: opts.maxTimeoutSeconds ?? 120,
        ...(opts.areFeesSponsored !== undefined
          ? { extra: { areFeesSponsored: opts.areFeesSponsored } }
          : {}),
      },
    ],
  };
  const headerValue = Buffer.from(JSON.stringify(challenge), "utf8").toString("base64");
  return { challenge, headerValue };
}

/**
 * Decode a base64 `payment-required` HTTP header into a structured X402Challenge.
 */
export function parsePaymentRequiredHeader(headerValue: string | null): X402Challenge | null {
  if (!headerValue) return null;
  try {
    const raw = JSON.parse(Buffer.from(headerValue, "base64").toString("utf8")) as Partial<X402Challenge>;
    if (!raw || !Array.isArray(raw.accepts) || raw.accepts.length === 0) return null;
    return {
      x402Version: Number(raw.x402Version ?? 2),
      error: raw.error,
      resource: raw.resource,
      accepts: raw.accepts,
    };
  } catch {
    return null;
  }
}

/**
 * Layer 1 Client & AI-Agent Cryptographic Routing Guard.
 * Call BEFORE authorizing or signing a single stroop of USDC.
 */
export function verifyPaymentChallenge(
  challenge: X402Challenge | null,
  policy: RoutingGuardPolicy,
): RoutingGuardVerdict {
  const first = challenge?.accepts?.[0];
  if (!challenge || !first || typeof first.payTo !== "string" || typeof first.amount !== "string") {
    return {
      ok: false,
      code: "INVALID_CHALLENGE",
      reason: "Missing or malformed x402 payment-required challenge header.",
      observedPayTo: null,
      observedAsset: null,
      observedAmount: null,
    };
  }

  if (first.payTo !== policy.vaultId) {
    return {
      ok: false,
      code: "PAYTO_MISMATCH",
      reason: `Payment diversion blocked: challenge payTo (${first.payTo}) does not match committed Soroban Vault (${policy.vaultId}).`,
      observedPayTo: first.payTo,
      observedAsset: first.asset ?? null,
      observedAmount: first.amount,
    };
  }

  if (policy.asset && first.asset !== policy.asset) {
    return {
      ok: false,
      code: "ASSET_MISMATCH",
      reason: `Unexpected settlement asset (${first.asset}); expected ${policy.asset}.`,
      observedPayTo: first.payTo,
      observedAsset: first.asset ?? null,
      observedAmount: first.amount,
    };
  }

  if (policy.network && first.network !== policy.network) {
    return {
      ok: false,
      code: "NETWORK_MISMATCH",
      reason: `Unexpected x402 network (${first.network}); expected ${policy.network}.`,
      observedPayTo: first.payTo,
      observedAsset: first.asset ?? null,
      observedAmount: first.amount,
    };
  }

  let amountStroops: bigint;
  try {
    amountStroops = BigInt(first.amount);
    if (amountStroops <= 0n) throw new Error("non-positive");
  } catch {
    return {
      ok: false,
      code: "INVALID_CHALLENGE",
      reason: `Invalid payment amount "${first.amount}" in x402 challenge.`,
      observedPayTo: first.payTo,
      observedAsset: first.asset ?? null,
      observedAmount: first.amount,
    };
  }

  if (policy.maxAmountStroops !== undefined) {
    const cap = BigInt(policy.maxAmountStroops);
    if (amountStroops > cap) {
      return {
        ok: false,
        code: "SPEND_CAP_EXCEEDED",
        reason: `Price (${amountStroops.toString()} stroops) exceeds agent spend cap (${cap.toString()} stroops).`,
        observedPayTo: first.payTo,
        observedAsset: first.asset ?? null,
        observedAmount: first.amount,
      };
    }
  }

  const resourceUrl = typeof challenge.resource?.url === "string" ? challenge.resource.url : null;
  if (policy.expectedCommitmentSha256) {
    const expectedHash = policy.expectedCommitmentSha256.replace(/^0x/i, "").toLowerCase();
    const observedHash = resourceUrl ? computeEndpointCommitment(resourceUrl) : null;
    if (!observedHash || observedHash !== expectedHash) {
      return {
        ok: false,
        code: "COMMITMENT_MISMATCH",
        reason: `Resource URL commitment mismatch: expected ${expectedHash}, observed ${observedHash ?? "none"}.`,
        observedPayTo: first.payTo,
        observedAsset: first.asset ?? null,
        observedAmount: first.amount,
      };
    }
  }

  return {
    ok: true,
    accept: first,
    resourceUrl,
    amountStroops,
  };
}

export interface AccruaAgentFetchOptions {
  policy: RoutingGuardPolicy;
  /** Underlying fetch implementation (defaults to global fetch). */
  fetchImpl?: typeof fetch;
  /**
   * Payment executor called ONLY after Routing Guard passes.
   * Typically `wrapFetchWithPayment(fetch, x402Client)` from `@x402/fetch`.
   */
  paidFetch: typeof fetch;
  onGuardPassed?: (verdict: Extract<RoutingGuardVerdict, { ok: true }>) => void;
  onGuardBlocked?: (verdict: Extract<RoutingGuardVerdict, { ok: false }>) => void;
}

/**
 * Drop-in `fetch()` wrapper for AI agents and API clients.
 * Probes unpaid HTTP 402 first, enforces the Accrua Routing Guard (vault `payTo`,
 * asset, spend cap, and optional on-chain SHA-256 commitment), and ONLY delegates
 * signing/settlement to `paidFetch` when every check passes.
 */
export function createAccruaAgentFetch(options: AccruaAgentFetchOptions): typeof fetch {
  const baseFetch = options.fetchImpl ?? globalThis.fetch;

  return async function accruaFetch(input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) {
    const probe = await baseFetch(input, { ...init, cache: "no-store" });
    if (probe.status !== 402) {
      return probe;
    }

    const challenge = parsePaymentRequiredHeader(probe.headers.get("payment-required"));
    const verdict = verifyPaymentChallenge(challenge, options.policy);
    if (!verdict.ok) {
      options.onGuardBlocked?.(verdict);
      throw new AccruaRoutingGuardError(verdict, options.policy.vaultId);
    }

    options.onGuardPassed?.(verdict);
    return options.paidFetch(input, init);
  };
}

export interface EndpointAuditResult {
  endpointUrl: string;
  manifestUrl: string;
  passed: boolean;
  httpStatus: number;
  manifestFound: boolean;
  manifest: AccruaManifest | null;
  challenge: X402Challenge | null;
  computedSha256: string;
  checks: {
    key: string;
    label: string;
    passed: boolean;
    detail: string;
  }[];
}

/**
 * Live end-to-end auditor: probes an endpoint's `/.well-known/accrua-x402.json`
 * manifest and unpaid `HTTP 402` challenge and verifies routing integrity.
 */
export async function verifyEndpointBinding(
  endpointUrl: string,
  opts?: {
    expectedVaultId?: string;
    expectedAsset?: string;
    fetchImpl?: typeof fetch;
  },
): Promise<EndpointAuditResult> {
  const f = opts?.fetchImpl ?? globalThis.fetch;
  const parsed = new URL(endpointUrl);
  const canonicalUrl = parsed.origin + parsed.pathname;
  const manifestUrl = `${parsed.origin}/.well-known/accrua-x402.json`;
  const computedSha256 = computeEndpointCommitment(canonicalUrl);

  let manifest: AccruaManifest | null = null;
  let manifestFound = false;
  try {
    const mRes = await f(manifestUrl, { cache: "no-store" });
    if (mRes.ok) {
      manifest = (await mRes.json()) as AccruaManifest;
      manifestFound = Boolean(manifest && manifest.vaultId);
    }
  } catch {
    manifestFound = false;
  }

  const probe = await f(endpointUrl, { cache: "no-store" });
  const challenge = parsePaymentRequiredHeader(probe.headers.get("payment-required"));
  const targetVault = opts?.expectedVaultId || manifest?.vaultId || "";

  const verdict = targetVault
    ? verifyPaymentChallenge(challenge, {
        vaultId: targetVault,
        asset: opts?.expectedAsset || manifest?.asset,
        expectedCommitmentSha256: manifest?.endpointSha256,
      })
    : null;

  const checks = [
    {
      key: "http402",
      label: "Endpoint answers HTTP 402 with x402 v2 header",
      passed: probe.status === 402 && Boolean(challenge),
      detail:
        probe.status === 402 && challenge
          ? `HTTP 402 returned with ${challenge.accepts.length} payment option(s)`
          : `Observed HTTP ${probe.status} (${challenge ? "valid header" : "missing payment-required header"})`,
    },
    {
      key: "manifest",
      label: "Vault binding manifest published at /.well-known/accrua-x402.json",
      passed: manifestFound && isSorobanContractId(manifest?.vaultId ?? ""),
      detail: manifestFound
        ? `Bound to Soroban Vault ${manifest!.vaultId}`
        : `No valid manifest found at ${manifestUrl}`,
    },
    {
      key: "payto",
      label: "HTTP 402 payTo matches committed Soroban Vault",
      passed: Boolean(verdict?.ok),
      detail: verdict
        ? verdict.ok
          ? `payTo verified: ${verdict.accept.payTo} (${verdict.amountStroops.toString()} stroops)`
          : verdict.reason
        : "Cannot verify payTo without expected vault ID or manifest.",
    },
    {
      key: "sha256",
      label: "Canonical URL SHA-256 matches manifest commitment",
      passed: Boolean(manifest?.endpointSha256 && manifest.endpointSha256.toLowerCase() === computedSha256),
      detail: manifest?.endpointSha256
        ? manifest.endpointSha256.toLowerCase() === computedSha256
          ? `Exact match: ${computedSha256.slice(0, 16)}...`
          : `Mismatch: manifest has ${manifest.endpointSha256.slice(0, 16)}..., URL hashes to ${computedSha256.slice(0, 16)}...`
        : `Computed commitment: ${computedSha256}`,
    },
  ];

  return {
    endpointUrl,
    manifestUrl,
    passed: checks.every((c) => c.passed),
    httpStatus: probe.status,
    manifestFound,
    manifest,
    challenge,
    computedSha256,
    checks,
  };
}

export interface NextPaywallConfig extends AccruaChallengeOptions {
  /**
   * Optional verifier callback for incoming `payment-signature` / `x-payment` headers.
   * When omitted, any request without a payment header receives the vault-bound HTTP 402 challenge.
   */
  verifyAndSettle?: (paymentHeader: string, challenge: X402Challenge) => Promise<{
    ok: boolean;
    headers?: Record<string, string>;
    error?: string;
  }>;
}

/**
 * 5-line drop-in Next.js App Router paywall wrapper bound to an Accrua Soroban Vault.
 */
export function createNextPaywall(config: NextPaywallConfig) {
  const { challenge, headerValue } = buildPaymentRequiredHeader(config);

  return function withAccruaPaywall(
    handler: (req: Request) => Promise<Response> | Response,
  ) {
    return async function wrappedHandler(req: Request): Promise<Response> {
      const paymentHeader =
        req.headers.get("payment-signature") ?? req.headers.get("x-payment");

      if (!paymentHeader) {
        return new Response(JSON.stringify(challenge), {
          status: 402,
          headers: {
            "content-type": "application/json",
            "payment-required": headerValue,
            "cache-control": "no-store",
          },
        });
      }

      if (config.verifyAndSettle) {
        const settled = await config.verifyAndSettle(paymentHeader, challenge);
        if (!settled.ok) {
          return new Response(
            JSON.stringify({ error: settled.error ?? "x402 payment verification failed" }),
            {
              status: 402,
              headers: {
                "content-type": "application/json",
                "payment-required": headerValue,
                "cache-control": "no-store",
              },
            },
          );
        }
        const upstream = await handler(req);
        if (settled.headers) {
          const merged = new Headers(upstream.headers);
          for (const [k, v] of Object.entries(settled.headers)) merged.set(k, v);
          return new Response(upstream.body, { status: upstream.status, headers: merged });
        }
        return upstream;
      }

      return handler(req);
    };
  };
}

/**
 * Minimal Express-compatible middleware bound to an Accrua Soroban Vault.
 */
export function createExpressPaywall(config: NextPaywallConfig) {
  const { challenge, headerValue } = buildPaymentRequiredHeader(config);

  return async function accruaExpressMiddleware(
    req: { headers: Record<string, string | string[] | undefined> },
    res: {
      status: (code: number) => { set: (h: Record<string, string>) => { json: (b: unknown) => void } };
      set?: (k: string, v: string) => void;
    },
    next: (err?: unknown) => void,
  ) {
    const raw = req.headers["payment-signature"] ?? req.headers["x-payment"];
    const paymentHeader = Array.isArray(raw) ? raw[0] : raw;

    if (!paymentHeader) {
      res
        .status(402)
        .set({
          "payment-required": headerValue,
          "cache-control": "no-store",
        })
        .json(challenge);
      return;
    }

    if (config.verifyAndSettle) {
      try {
        const settled = await config.verifyAndSettle(paymentHeader, challenge);
        if (!settled.ok) {
          res
            .status(402)
            .set({ "payment-required": headerValue, "cache-control": "no-store" })
            .json({ error: settled.error ?? "x402 payment verification failed" });
          return;
        }
        if (settled.headers && res.set) {
          for (const [k, v] of Object.entries(settled.headers)) res.set(k, v);
        }
      } catch (e) {
        next(e);
        return;
      }
    }

    next();
  };
}
