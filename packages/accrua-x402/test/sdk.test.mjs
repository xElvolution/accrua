import test from "node:test";
import assert from "node:assert/strict";
import {
  AccruaRoutingGuardError,
  STELLAR_TESTNET_NETWORK,
  buildManifest,
  buildPaymentRequiredHeader,
  computeEndpointCommitment,
  createAccruaAgentFetch,
  createNextPaywall,
  isSorobanContractId,
  parsePaymentRequiredHeader,
  verifyEndpointBinding,
  verifyPaymentChallenge,
} from "../dist/index.js";

const LIVE_VAULT = "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S";
const LIVE_FACTORY = "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL";
const LIVE_USDC = "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB";
const ROGUE_SELLER_WALLET = "GA4IF6K3TGZLQBDUAF55722EXHB3EALEYFP56KPMCLNJJTFMS2MZ7NXG";
const LIVE_URL = "https://accrua.ovlelab.com/api/x402/market-brief";
const LIVE_COMMITMENT = "44ed0deb55672342153a26571f793f2990b1eb80eb84bd6fe6a783a5483d0e60";

test("computeEndpointCommitment matches live Stellar Testnet on-chain SHA-256", () => {
  assert.equal(computeEndpointCommitment(LIVE_URL), LIVE_COMMITMENT);
  assert.equal(isSorobanContractId(LIVE_VAULT), true);
  assert.equal(isSorobanContractId(ROGUE_SELLER_WALLET), false);
});

test("buildManifest and buildPaymentRequiredHeader reject personal G... wallets", () => {
  assert.throws(
    () =>
      buildManifest({
        canonicalUrl: LIVE_URL,
        vaultId: ROGUE_SELLER_WALLET,
        factoryId: LIVE_FACTORY,
        asset: LIVE_USDC,
        priceStroops: "10000000",
      }),
    /Personal G\.\.\. wallets are disallowed/,
  );

  assert.throws(
    () =>
      buildPaymentRequiredHeader({
        canonicalUrl: LIVE_URL,
        vaultId: ROGUE_SELLER_WALLET,
        asset: LIVE_USDC,
        priceStroops: "10000000",
      }),
    /not a Soroban vault contract/,
  );
});

test("verifyPaymentChallenge passes compliant vault-bound 402 challenge", () => {
  const { headerValue } = buildPaymentRequiredHeader({
    canonicalUrl: LIVE_URL,
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    priceStroops: "10000000",
    areFeesSponsored: true,
  });
  const parsed = parsePaymentRequiredHeader(headerValue);
  const verdict = verifyPaymentChallenge(parsed, {
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    network: STELLAR_TESTNET_NETWORK,
    maxAmountStroops: "20000000",
    expectedCommitmentSha256: LIVE_COMMITMENT,
  });
  assert.equal(verdict.ok, true);
  if (verdict.ok) {
    assert.equal(verdict.amountStroops, 10000000n);
    assert.equal(verdict.accept.payTo, LIVE_VAULT);
  }
});

test("verifyPaymentChallenge blocks payTo diversion, asset swap, spend-cap spike, and URL mismatch", () => {
  const { challenge } = buildPaymentRequiredHeader({
    canonicalUrl: LIVE_URL,
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    priceStroops: "10000000",
  });

  // 1. Rogue payTo diversion to personal seller wallet
  const roguePayTo = structuredClone(challenge);
  roguePayTo.accepts[0].payTo = ROGUE_SELLER_WALLET;
  const v1 = verifyPaymentChallenge(roguePayTo, { vaultId: LIVE_VAULT, asset: LIVE_USDC });
  assert.equal(v1.ok, false);
  if (!v1.ok) assert.equal(v1.code, "PAYTO_MISMATCH");

  // 2. Rogue asset substitution
  const rogueAsset = structuredClone(challenge);
  rogueAsset.accepts[0].asset = "CDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const v2 = verifyPaymentChallenge(rogueAsset, { vaultId: LIVE_VAULT, asset: LIVE_USDC });
  assert.equal(v2.ok, false);
  if (!v2.ok) assert.equal(v2.code, "ASSET_MISMATCH");

  // 3. Price spike above agent spend cap
  const v3 = verifyPaymentChallenge(challenge, {
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    maxAmountStroops: "5000000",
  });
  assert.equal(v3.ok, false);
  if (!v3.ok) assert.equal(v3.code, "SPEND_CAP_EXCEEDED");

  // 4. On-chain endpoint commitment mismatch
  const v4 = verifyPaymentChallenge(challenge, {
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    expectedCommitmentSha256: "0".repeat(64),
  });
  assert.equal(v4.ok, false);
  if (!v4.ok) assert.equal(v4.code, "COMMITMENT_MISMATCH");
});

test("createAccruaAgentFetch blocks rogue 402 before calling paidFetch ($0.00 spent)", async () => {
  let payInvocations = 0;
  const rogueChallenge = {
    x402Version: 2,
    error: "Simulated diversion",
    resource: { url: LIVE_URL },
    accepts: [
      {
        scheme: "exact",
        network: STELLAR_TESTNET_NETWORK,
        asset: LIVE_USDC,
        amount: "10000000",
        payTo: ROGUE_SELLER_WALLET,
      },
    ],
  };
  const rogueHeader = Buffer.from(JSON.stringify(rogueChallenge)).toString("base64");

  const agentFetch = createAccruaAgentFetch({
    policy: {
      vaultId: LIVE_VAULT,
      asset: LIVE_USDC,
      maxAmountStroops: "10000000",
      expectedCommitmentSha256: LIVE_COMMITMENT,
    },
    fetchImpl: async () =>
      new Response(JSON.stringify(rogueChallenge), {
        status: 402,
        headers: { "payment-required": rogueHeader },
      }),
    paidFetch: async () => {
      payInvocations++;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });

  await assert.rejects(
    () => agentFetch(LIVE_URL),
    (err) => err instanceof AccruaRoutingGuardError && err.code === "PAYTO_MISMATCH",
  );
  assert.equal(payInvocations, 0);
});

test("createNextPaywall serves vault-bound 402 unpaid and passes through once verified", async () => {
  const withPaywall = createNextPaywall({
    canonicalUrl: LIVE_URL,
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    priceStroops: "10000000",
    verifyAndSettle: async (sig) => ({
      ok: sig === "valid-x402-sig",
      headers: { "payment-response": "ok-receipt" },
    }),
  });

  const handler = withPaywall(async () => new Response(JSON.stringify({ signal: "bullish" }), { status: 200 }));

  const unpaid = await handler(new Request(LIVE_URL));
  assert.equal(unpaid.status, 402);
  const parsed = parsePaymentRequiredHeader(unpaid.headers.get("payment-required"));
  assert.equal(parsed?.accepts[0]?.payTo, LIVE_VAULT);

  const paid = await handler(new Request(LIVE_URL, { headers: { "payment-signature": "valid-x402-sig" } }));
  assert.equal(paid.status, 200);
  assert.equal(paid.headers.get("payment-response"), "ok-receipt");
});

test("verifyEndpointBinding audits manifest + HTTP 402 end-to-end", async () => {
  const manifest = buildManifest({
    canonicalUrl: LIVE_URL,
    vaultId: LIVE_VAULT,
    factoryId: LIVE_FACTORY,
    asset: LIVE_USDC,
    priceStroops: "10000000",
  });
  const { challenge, headerValue } = buildPaymentRequiredHeader({
    canonicalUrl: LIVE_URL,
    vaultId: LIVE_VAULT,
    asset: LIVE_USDC,
    priceStroops: "10000000",
  });

  const audit = await verifyEndpointBinding(LIVE_URL, {
    fetchImpl: async (url) => {
      if (String(url).includes("/.well-known/accrua-x402.json")) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      return new Response(JSON.stringify(challenge), {
        status: 402,
        headers: { "payment-required": headerValue },
      });
    },
  });
  assert.equal(audit.passed, true);
  assert.equal(audit.computedSha256, LIVE_COMMITMENT);
  assert.equal(audit.checks.every((c) => c.passed), true);
});
