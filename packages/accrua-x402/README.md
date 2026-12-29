# `@accrua/x402`

Zero-dependency TypeScript SDK for binding metered `HTTP 402` (`x402`) APIs to **Accrua Soroban Revenue Vaults** on Stellar — with built-in **AI-Agent Cryptographic Routing Guard**.

## 1. Seller Paywall (5 Lines — Next.js App Router)

Every unpaid call answers `HTTP 402` pinned strictly to your Soroban Vault (`C...`). Personal `G...` wallets are rejected at startup.

```ts
import { createNextPaywall } from "@accrua/x402";

const withPaywall = createNextPaywall({
  canonicalUrl: "https://your-api.com/api/x402/inference",
  vaultId: "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S",
  asset: "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB",
  priceStroops: "10000000", // $1.00 USDC (7 decimals)
});

export const GET = withPaywall(async () => {
  return Response.json({ signal: "live inference output" });
});
```

## 2. Publish Your Vault Binding Manifest

```ts
import { buildManifest } from "@accrua/x402";

export function GET() {
  return Response.json(
    buildManifest({
      canonicalUrl: "https://your-api.com/api/x402/inference",
      vaultId: "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S",
      factoryId: "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL",
      asset: "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB",
      priceStroops: "10000000",
    }),
  );
}
```

## 3. AI Agent Client with Cryptographic Routing Guard

Autonomous AI agents verify `payTo === vaultId`, `asset`, max spend cap, and the on-chain SHA-256 `endpoint_commitment()` **before signing a single stroop of USDC**.

```ts
import { createAccruaAgentFetch } from "@accrua/x402";

const agentFetch = createAccruaAgentFetch({
  policy: {
    vaultId: "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S",
    asset: "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB",
    maxAmountStroops: "10000000",
    expectedCommitmentSha256: "44ed0deb55672342153a26571f793f2990b1eb80eb84bd6fe6a783a5483d0e60",
  },
  paidFetch: x402WrappedFetch,
});

const res = await agentFetch("https://accrua.ovlelab.com/api/x402/market-brief");
```

## Run Unit Tests

```bash
cd packages/accrua-x402
npm install
npm test
```
