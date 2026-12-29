# Contributing to Accrua

Thank you for your interest in contributing to Accrua. This repository contains three workspaces:

- `contracts/` : Stellar Soroban Rust smart contracts (`accrua-factory` and `accrua-vault`).
- `packages/accrua-x402/` : Zero-dependency TypeScript SDK for Seller paywalls and AI-Agent Routing Guards.
- `web/` : Next.js 16 web application and self-hosted Stellar x402 facilitator.

## Prerequisites

- Rust stable toolchain with `wasm32-unknown-unknown` target (`rustup target add wasm32-unknown-unknown`)
- Stellar CLI (`stellar-cli`) for compiling Soroban Wasm artifacts
- Node.js `>= 20` and npm

## Running Tests Locally

Run every test suite before opening a pull request:

```bash
# 1. Soroban smart contract unit tests (41 tests)
cargo test --workspace
cargo build --workspace --release --target wasm32-unknown-unknown

# 2. @accrua/x402 SDK unit tests (7 tests)
cd packages/accrua-x402
npm install
npm test

# 3. Web app typecheck and production build
cd ../../web
npm ci
npx tsc --noEmit
npm run build
```

## Core Invariants to Preserve

1. **Soroban Vault Accounting (`contracts/vault`):**
   - Never break `accounted_balance` escrow isolation; funding deposits, locked staged principal, and unclaimed backer yield must never be counted as incoming API revenue during `sync()`.
   - Keep `overflow-checks = true` and checked arithmetic on all token and share math.
   - Preserve `require_auth` on every seller, backer, and payer mutation; keep `sync`, `expire_note`, `mark_delinquent`, and read methods permissionless.
   - Preserve `NoteStatus::Repaying | NoteStatus::Delinquent` guards on `transfer_shares` and the 30-day `DELINQUENT_WORKOUT_SECS` guard on `settle_default`.
2. **x402 SDK Safety (`packages/accrua-x402`):**
   - Seller paywalls and manifest builders must reject personal `G...` addresses and accept only 56-character Soroban contract IDs (`C...`).
   - Client/agent wrappers must verify `payTo`, `asset`, `network`, spend ceilings, and endpoint SHA-256 commitments before signing.
3. **Secrets & Hygiene:**
   - Never commit `.env` files, Stellar secret keys (`S...`), or private infrastructure credentials.

## Pull Request Workflow

1. Fork the repository and branch from `main` (for example, `feat/your-change` or `fix/your-bug`).
2. Keep changes focused and add unit tests covering new behavior or bug fixes.
3. Open a pull request describing what changed, why, and how it was verified.
