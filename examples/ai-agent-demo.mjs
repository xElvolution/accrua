#!/usr/bin/env node
/**
 * Accrua Autonomous AI-Agent x402 Client Demo (Zero external install required · Node 20+)
 *
 * Run against the live Stellar Testnet deployment:
 *   node examples/ai-agent-demo.mjs
 *   node examples/ai-agent-demo.mjs --live-pay   # Also triggers a real $1.00 Stellar Testnet x402 split
 */
import { createHash } from "node:crypto";

const BASE = process.env.ACCRUA_URL ?? "https://accrua.ovlelab.com";
const ENDPOINT = `${BASE}/api/x402/market-brief`;
const MANIFEST = `${BASE}/.well-known/accrua-x402.json`;
const LIVE_PAY = process.argv.includes("--live-pay");

function sha256(s) {
  return createHash("sha256").update(s).digest("hex");
}

function decodeHeader(h) {
  return JSON.parse(Buffer.from(h, "base64").toString("utf8"));
}

async function main() {
  console.log(`\n=== Accrua AI-Agent x402 Verification (${BASE}) ===\n`);

  // 1. Fetch cryptographic vault-binding manifest
  const mRes = await fetch(MANIFEST, { cache: "no-store" });
  if (!mRes.ok) throw new Error(`Manifest fetch failed: HTTP ${mRes.status}`);
  const manifest = await mRes.json();
  const assetId =
    manifest.asset ??
    (typeof manifest.settlementAsset === "string"
      ? manifest.settlementAsset
      : manifest.settlementAsset?.contractId ?? manifest.settlementAsset?.sacId ?? "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB");
  console.log("1) Manifest /.well-known/accrua-x402.json:");
  console.log(`   Vault ID   : ${manifest.vaultId}`);
  console.log(`   USDC Asset : ${assetId}`);
  console.log(`   Canonical  : ${manifest.canonicalUrl}`);
  console.log(`   SHA-256    : ${manifest.endpointSha256}`);

  // 2. Probe unpaid HTTP 402 challenge & run Routing Guard
  const probe = await fetch(ENDPOINT, { cache: "no-store" });
  if (probe.status !== 402) throw new Error(`Expected HTTP 402, got ${probe.status}`);
  const challenge = decodeHeader(probe.headers.get("payment-required"));
  const accept = challenge.accepts[0];
  const computedHash = sha256(challenge.resource.url);

  const payToMatches = accept.payTo === manifest.vaultId;
  const hashMatches = computedHash === manifest.endpointSha256;
  console.log("\n2) Live HTTP 402 Routing Guard Check:");
  console.log(`   Observed payTo : ${accept.payTo} (${payToMatches ? "PASS: matches Soroban Vault" : "FAIL"})`);
  console.log(`   Resource URL   : ${challenge.resource.url}`);
  console.log(`   SHA-256 Match  : ${hashMatches ? "PASS: exact match" : "FAIL"}`);
  console.log(`   Price          : $${(Number(accept.amount) / 1e7).toFixed(2)} USDC (${accept.network})`);
  if (!payToMatches || !hashMatches) process.exit(1);

  // 3. Test Diversion Guard against simulated rogue payTo attack (?simulateDiversion=1)
  const rogueRes = await fetch(`${ENDPOINT}?simulateDiversion=1`, { cache: "no-store" });
  const rogueChallenge = decodeHeader(rogueRes.headers.get("payment-required"));
  const roguePayTo = rogueChallenge.accepts[0].payTo;
  const blocked = roguePayTo !== manifest.vaultId;
  console.log("\n3) Simulated Payment Diversion Attack (?simulateDiversion=1):");
  console.log(`   Rogue payTo    : ${roguePayTo}`);
  console.log(`   Routing Guard  : ${blocked ? "BLOCKED BEFORE SIGNING ($0.00 USDC spent)" : "FAILED TO BLOCK"}`);
  if (!blocked) process.exit(1);

  // 4. Optional live Testnet $1.00 x402 settlement & Soroban 80/20 split
  if (LIVE_PAY) {
    console.log("\n4) Executing Live $1.00 Stellar Testnet x402 Call...");
    const sim = await fetch(`${BASE}/api/simulate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ payer: "1", simulateDiversion: false }),
    });
    const out = await sim.json();
    if (!sim.ok) throw new Error(out.error ?? `Simulate failed (${sim.status})`);
    const txHash = out.settlement?.transaction;
    const syncStep = (out.steps ?? []).find((s) => s.key === "sync");
    console.log(`   x402 Settlement : https://stellar.expert/explorer/testnet/tx/${txHash}`);
    if (syncStep?.txHash) {
      console.log(`   Vault sync()    : https://stellar.expert/explorer/testnet/tx/${syncStep.txHash}`);
    }
    if (out.route) {
      console.log(
        `   Atomic Split    : +$${(Number(out.route.toSeller) / 1e7).toFixed(2)} Seller / +$${(Number(out.route.toBackers) / 1e7).toFixed(2)} Backers (Note #${out.route.noteId})`,
      );
    }
    console.log(`   Unlocked Brief  : ${out.product?.product} (${out.product?.brief?.length ?? 0} signals)`);
  } else {
    console.log("\nTip: pass --live-pay to settle a real $1.00 USDC x402 call on Stellar Testnet.");
  }

  console.log("\nALL AGENT ROUTING GUARD CHECKS PASSED.\n");
}

main().catch((err) => {
  console.error("\nAgent demo failed:", err.message);
  process.exit(1);
});
