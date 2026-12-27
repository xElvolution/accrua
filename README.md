# Accrua

**Sell a slice of your API's future revenue today.** On-chain revenue-based credit vaults on Stellar Soroban — every customer HTTP 402 (`x402`) USDC payment splits atomically between the API builder and note backers until the fixed repayment cap is reached.

- **Live App (HTTPS):** [https://accrua.ovlelab.com](https://accrua.ovlelab.com)
- **x402 Vault Manifest:** [https://accrua.ovlelab.com/.well-known/accrua-x402.json](https://accrua.ovlelab.com/.well-known/accrua-x402.json)
- **Live Safeguards API:** [https://accrua.ovlelab.com/api/safeguards](https://accrua.ovlelab.com/api/safeguards)
- **Verified Testnet Proof:** [TESTNET_PROOF.md](TESTNET_PROOF.md)
- **Mentor & Judge Security Brief:** [MENTOR_REVIEW_BRIEF.md](MENTOR_REVIEW_BRIEF.md)

---

## How it works

1. **Deploy Vault:** A seller creates a dedicated `accrua-vault` via `accrua-factory` and commits their canonical x402 API endpoint hash on-chain (`set_endpoint_commitment`).
2. **Open & Fill Note:** The seller opens a fixed-cap revenue note (`1.10x`–`1.30x` cap, take rate, funding window, term, plus milestone-based staged payouts via `open_note_staged`). Backers buy shares in USDC; when filled, Stage 1 transfers to the seller while remaining tranches stay locked in vault escrow.
3. **Verify, Split & Unlock Stages:** Before paying an `HTTP 402` challenge, the Accrua Routing Guard verifies `payTo` matches the committed Soroban Vault and `/.well-known/accrua-x402.json`. Settled USDC splits atomically (default `80%` seller / `20%` backers), and each repayment milestone automatically unlocks the next principal stage.
4. **Claim Anytime & Auto-Close:** Backers claim pro-rata USDC at any ledger via an `O(1)` cumulative per-share index. Note shares are transferable on-chain. The instant the cap is reached, the note closes and `100%` of future revenue flows to the seller.

---

## Threat Model & 3-Layer Diversion Defense

The primary attack vector in uncollateralized revenue-based financing is **payment diversion** (a seller raising upfront USDC and changing their API's `payTo` address mid-note) and **Sybil wash-trading** (faking organic demand across fresh wallets). Accrua mitigates both across three layers:

1. **Cryptographic Client Routing Guard (Pre-Payment Interception):**
   - Every vault publishes a machine-readable binding at `/.well-known/accrua-x402.json` and commits its SHA-256 endpoint hash on-chain (locked while any note is active via `Error::EndpointLockedWhileActive`).
   - Clients and agents verify `HTTP 402 payTo === VAULT_ID` before signing. If a rogue API attempts diversion, payment is blocked with `$0.00` spent. Judges can trigger this live in `/app/simulator` using **Test Diversion Guard**.
2. **Staged Principal Payouts (`open_note_staged` in `contracts/vault`):**
   - Instead of requiring cash-constrained builders to post upfront collateral, notes can split principal into `1..=12` milestone stages (e.g., `4` stages on a `$1,000` note).
   - On fill, the builder receives Stage 1 (`$250`) upfront and the remaining `$750` stays locked strictly inside `accounted_balance` escrow (never miscounted as revenue by `sync()`).
   - Each further `$250` unlocks automatically only after backers have received another `$250` in repayments—so backers never have more than `$250` of principal unrecovered, and faking sales to unlock the next stage is net-zero (the builder must send backers `$250` just to release `$250`).
   - Term expires unpaid / diverted → permissionless `mark_delinquent` returns all remaining locked principal pro-rata directly into the backer `O(1)` claim pool AND steps up the ongoing take rate by `+30%` (with a `20%` seller operational floor).
   - **Honest limitations:** (a) *First stage:* a malicious builder can still take the initial `$250` and disappear; (b) *Diversion:* they can still move customers to a separate endpoint (staging bounds the loss while Layer 1 detects it); (c) *Less upfront cash:* each additional `$250` stage requires `$1,250` in sales at a `20%` take rate, so honest builders unlock capital progressively.
3. **On-Chain + Horizon 1-Hop Sybil Underwriting (`/api/safeguards`):**
   - On-chain storage tracks `distinct_payers`, `top_payer_share_bps`, `direct_revenue`, and `self_paid_revenue` (`payer == seller`).
   - `/api/safeguards` pairs on-chain metrics with a live **Horizon 1-hop account creation scan** (`GET /accounts/{payer}/operations?order=asc`) to detect fresh payer wallets funded directly by the seller, computing a transparent `0–100` Vault Trust Score (`Grade A–F`).

---

## Why Stellar Soroban

- **Native Circle USDC SAC:** No ERC-20 `approve`/`transferFrom` two-step UX friction or Permit2 complexity for micro-payments.
- **Deterministic ~5s Finality & Sub-Cent Fees:** Economically viable for `$0.01–$1.00` AI agent HTTP 402 calls that break legacy ACH/Stripe merchant cash advance rails.
- **Global Anchor Off-Ramps:** Non-US API and data builders can settle USDC into local fiat through Stellar's anchor network.

---

## Contracts (`contracts/`)

| Contract | Path | Purpose |
|---|---|---|
| `accrua-factory` | `contracts/factory` | Deploys one vault per seller from a stored vault Wasm hash and keeps a registry of vaults |
| `accrua-vault` | `contracts/vault` | Revenue notes, share escrow, staged principal payouts, atomic settlement split, `O(1)` claims, endpoint commitment lock, refunds, delinquency, payer transparency |

Security invariants:
- `require_auth` on every seller, backer, and payer mutation; `sync`, `expire_note`, `mark_delinquent`, and reads remain permissionless.
- Escrow isolation (`accounted_balance`) separates backer deposits, locked principal stages, and unclaimed yield from incoming revenue.
- `transfer_shares` is restricted to `Repaying | Delinquent` notes (eliminating Funding-phase share-transfer / refund double-dip exploits).
- `settle_default` enforces a mandatory 30-day delinquent workout window (`DELINQUENT_WORKOUT_SECS` / `Error::WorkoutNotEnded = 22`) so sellers cannot immediately close a note to bypass the `+30%` stepped-up take rate.
- Checked arithmetic throughout with `overflow-checks = true` preserved in release Wasm builds.

---

## Live Stellar Testnet Deployment (Protocol 30)

See [TESTNET_PROOF.md](TESTNET_PROOF.md) for all 34 verified Horizon transaction hashes across Scenarios 1 (4-stage repaid), 2 (cancelled/refunded), 3 (live showcase active note), and 4 (delinquency locked-principal return + 30-day workout lock).

- **Factory (v2):** `CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL`
- **Seller Vault (v2):** `CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S`
- **Test USDC SAC:** `CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB`

---

## Web App & x402 Gateway (`web/`)

Built with Next.js 16, React 19, Tailwind CSS 4, `@x402/core`, `@x402/stellar`, and Freighter signing.

- `/` — Marketing landing page with live Stellar Testnet figures, interactive split walkthrough, and protocol FAQ
- `/app/vaults` — Builder/Backer Overview dashboard, live 80/20 split chart, **Underwriting & Routing Guard (Trust Grade A–F)**, and On-Chain Verification
- `/app/simulator` — Live x402 Pay API terminal with **5-stage pipeline**, **Test Diversion Guard** attack simulator, one-click Testnet Demo Payers, and Freighter direct signing
- `/app/notes` — Issue notes (with protocol-enforced `1.10x–1.30x` cap slider + live **Implied APR**), fund notes, claim USDC, and refund escrow
- `/app/activity` — Live contract event ledger plus verified Testnet proof runs
- `/.well-known/accrua-x402.json` — Machine-readable vault routing commitment manifest
- `/api/safeguards` — Live HTTP 402 routing verification + Horizon 1-hop Sybil scan + Trust Score JSON

---

## Build, Test & Deploy

### Smart Contracts
```bash
stellar contract build
cargo test --workspace
```

### Web App (Local)
```bash
cd web
npm ci
npm run build
cp -r .next/static .next/standalone/.next/static
PORT=4110 HOSTNAME=127.0.0.1 NEXT_PUBLIC_APP_URL=https://accrua.ovlelab.com INTERNAL_APP_URL=http://127.0.0.1:4110 node .next/standalone/server.js
```

### HTTPS Production Setup (`https://accrua.ovlelab.com`)
Run the included Caddy TLS setup script on your VPS (after pointing DNS `A` record `accrua.ovlelab.com -> 104.237.13.206`):
```bash
chmod +x deploy/setup-https.sh
./deploy/setup-https.sh
```
No secrets are stored in this repository. Server-only demo payer keys (`ACCRUA_PAYER_1_SECRET`, `ACCRUA_PAYER_2_SECRET`, `ACCRUA_DEPLOYER_SECRET`) remain in the server environment only.
