# Accrua v2 — Mentor Review & Hackathon Upgrade Brief

**Project:** Accrua — On-Chain Revenue-Based Credit Vaults for x402 Paid APIs on Stellar Soroban  
**Target Domain:** `https://accrua.ovlelab.com`  
**Repository:** `https://github.com/xElvolution/accrua`  
**Stellar Testnet Deployment (Protocol 30 — v2 Hardened):**
- Factory: `CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL`
- Seller Vault (Primary): `CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S`
- Delinquency Proof Vault: `CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK`
- Test USDC SAC: `CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB`

---

## 1. The Core Vulnerability We Identified & Fixed

In any uncollateralized on-chain revenue-based financing (RBF) protocol, the #1 question sophisticated DeFi/credit judges ask is:

> **"What stops an API builder from raising $1,000 USDC upfront and then changing their server's x402 `payTo` address to a private wallet 5 minutes later—or faking revenue using fresh Sybil wallets?"**

Because `mark_delinquent()` (+30% take-rate step-up) only works if payments *keep entering the vault*, we implemented a **3-layer defense** across the Soroban smart contracts, the x402 HTTP client/server gateway, and the live underwriting dashboard:

### Layer 1: Cryptographic x402 Routing Guard & Machine-Readable Manifest
- **Well-Known Binding Manifest:** Added `web/src/app/.well-known/accrua-x402.json/route.ts` publishing the canonical endpoint, SHA-256 origin hash, Soroban Vault ID, Factory ID, USDC SAC contract, and safeguard parameters.
- **On-Chain Endpoint Commitment Lock:** Added `set_endpoint_commitment(origin_hash: BytesN<32>)` and `endpoint_commitment()` in `contracts/vault/src/lib.rs`, which **locks against changes while any note is active** (`Error::EndpointLockedWhileActive = 21`).
- **Pre-Payment Client Interception:** Updated `web/src/app/api/simulate/route.ts` and the Freighter client flow in `web/src/components/simulator/SimulatorView.tsx` so clients inspect the `HTTP 402 payment-required` header and **block signing before $0.01 leaves the wallet** if `payTo !== VAULT_ID` or `asset !== USDC_SAC_ID`.
- **Interactive Attack Demo for Judges:** Added `?simulateDiversion=1` in `web/src/app/api/x402/market-brief/route.ts` and a one-click **Test Diversion Guard** button in `/app/simulator` (plus a **Simulate Diversion** toggle in `/app/vaults`) so judges and mentors can watch a live simulated rogue `payTo` attack get intercepted in real time.

### Layer 2: Staged Principal Payouts (`open_note_staged` in `contracts/vault`)
- Replaced the upfront builder bond with **milestone-based staged payouts** (`open_note_staged(..., stage_count: u32)`, `1..=12`, while keeping the original 5-arg `open_note(...)` backwards-compatible as `stage_count = 1`).
- **How it works (e.g., `$1,000` note, `4` stages):** On fill, the builder receives Stage 1 (`$250`) upfront and the remaining `$750` stays locked strictly inside `accounted_balance` escrow so `sync()` can never miscount it as API revenue.
- **Milestone Unlocking:** Each subsequent `$250` tranche unlocks automatically only after backers have received another `$250` in repayments (`StageReleased` event).
- **Delinquency Principal Return:** If the note goes delinquent, permissionless `mark_delinquent()` immediately returns all remaining locked principal pro-rata into the backer `O(1)` claim pool (`LockedPrincipalReturned` event).
- **Economic Properties:** Backers never have more than `$250` (1 stage) of principal unrecovered, and faking sales to unlock the next stage yields `$0` net gain (the builder must send backers `$250` just to release `$250`).
- **Honest Remaining Weaknesses:**
  1. *First stage:* A malicious builder can still take the first `$250` and disappear (loss is bounded to 1 tranche rather than 100%).
  2. *Diversion:* A builder can still move customers to another endpoint; staging limits the loss while Layer 1 detects it.
  3. *Less upfront cash:* Each new `$250` stage requires `$1,250` in API sales at a `20%` take rate, so honest builders unlock capital progressively as traction proves out.
- Added 5 comprehensive Rust unit tests in `contracts/vault/src/test.rs`:
  1. `staged_note_unlocks_tranches_as_backers_are_repaid`
  2. `staged_note_delinquency_returns_locked_principal_to_backers`
  3. `staged_note_wash_trading_yields_zero_net_gain`
  4. `endpoint_commitment_locks_while_note_active_and_rejects_invalid_stages`
  5. `share_transfer_blocked_during_funding_prevents_refund_double_dip` (plus 30-day `DELINQUENT_WORKOUT_SECS` enforcement verified in `seller_settles_default_on_delinquent_note`)

### Layer 3: Horizon 1-Hop Sybil Scan & Transparent Vault Trust Score
- Built `web/src/lib/safeguards.ts` and `web/src/app/api/safeguards/route.ts`.
- Queries Stellar Horizon (`GET /accounts/{payer}/operations?order=asc&limit=5`) for identified payers to check whether any "distinct" payer wallet was freshly created/funded by the seller's own wallet (catching 1-hop Sybil wash-trading beyond the contract's `payer == seller` check).
- Computes a live **Vault Trust Score (0–100, Grade A–F)** displayed in the `/app/vaults` **Underwriting & Routing Guard** panel across 5 auditable signals:
  1. `x402 payTo Routing Binding` (35 pts — caps overall grade to `F` if diverted)
  2. `On-Chain Self-Paid Filter` (20 pts)
  3. `Horizon 1-Hop Sybil Scan` (20 pts)
  4. `Payer Diversity & Telemetry` (15 pts)
  5. `On-Chain Repayment History` (10 pts)

---

## 2. High-Leverage Hackathon Fixes Completed

1. **Fixed Live Contract Revert Bug in `/app/notes` (`NotesView.tsx`):**
   - The Repayment Cap slider previously allowed `1.05x–2.00x`, which caused an on-chain `Error::InvalidCap` revert outside the contract's `1.10x–1.30x` (`11_000–13_000 bps`) range. Fixed to `1.10x–1.30x`.
   - Added live **Implied Annualized Yield (APR)** to the Note Projection Box based on cap multiple and selected note duration (`30–90d`).
2. **HTTPS Production Domain Config (`https://accrua.ovlelab.com`):**
   - Added `deploy/Caddyfile` and `deploy/setup-https.sh` for automatic Let's Encrypt TLS on the VPS (`104.237.13.206`), replacing raw `http://104.237.13.206:4110`.
   - Added `INTERNAL_APP_URL` loopback support in `/api/simulate` and `/api/safeguards` to prevent reverse-proxy hairpin NAT failures.
   - Updated `layout.tsx` OpenGraph metadata and `config.ts` canonical URL to `https://accrua.ovlelab.com`.
3. **Security Credibility & Ecosystem Positioning Polish:**
   - Updated *"Audited Soroban contracts"* → **"Audit-ready Soroban contracts"** (`FlowCord.tsx` + v2 Investor Overview) so it aligns honestly with the Phase 2 external audit roadmap.
   - Fixed stale fallback Factory ID in `FlowCord.tsx` & `Footer.tsx` and added verified Explorer links + `/.well-known/accrua-x402.json` to the Footer.
   - Added **Threat Model (`payTo` diversion)** and **Why Stellar Soroban (vs. EVM/Base)** directly into the landing FAQ (`Faq.tsx`), `README.md`, and the updated v2 Overview (`docs/accrua-overview-v2.html`).
   - Updated outdated `README.md` status text.

---

## 3. Recommended 2-Minute Demo Script for Judges & Mentors

1. **Hook (15s):** Open `https://accrua.ovlelab.com`. *"Pay-per-call AI & data APIs earn $0.01–$1.00 per request over HTTP 402, yet financing still runs on equity dilution or Plaid/ACH sweeps. Accrua moves the repayment waterfall directly into the Stellar USDC payment rail."*
2. **Live Atomic Split (45s):** Open `/app/simulator` → click **Send $1.00 API Payment**. Watch the 5-stage pipeline: `GET /api/x402/market-brief` → `HTTP 402` → **Routing Guard Verified** → Stellar USDC settlement → `Soroban sync()` splitting **$0.80 Seller / $0.20 Backers** with a live Stellar Expert tx hash.
3. **The "Aha!" Security Moment (30s):** Right next to it, click **Test Diversion Guard**. Show how a simulated rogue API trying to switch `payTo` to a private wallet is **blocked before signing ($0.00 USDC spent)**, and explain Layer 2 (**Staged Principal Payouts** in `contracts/vault` — $250 upfront on a $1,000 note, next $250 unlocks only after $250 repaid, locked principal returns to backers on delinquency, wash-trading is net-zero).
4. **Underwriting & Credibility (30s):** Switch to `/app/vaults` → expand **Underwriting & Routing Guard** (live `Grade A / B+`, 1-hop Horizon Sybil scan, `/.well-known/accrua-x402.json` manifest) and show `/app/notes` with `1.10x–1.30x` cap + live implied APR.
