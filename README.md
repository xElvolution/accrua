# Accrua

[![Tests: 48/48 Passing](https://img.shields.io/badge/Tests-41%20Rust%20%2B%207%20SDK%20Passing-10b981.svg?style=flat-square&labelColor=0f1110)](TESTNET_PROOF.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-d5f518.svg?style=flat-square&labelColor=0f1110)](LICENSE)
[![Release v2.2.0](https://img.shields.io/badge/Release-v2.2.0-10b981.svg?style=flat-square&labelColor=0f1110)](https://github.com/xElvolution/accrua/releases/tag/v2.2.0)
[![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet%20Protocol%2030-07382b.svg?style=flat-square&labelColor=0f1110)](https://accrua.ovlelab.com)

**On-chain revenue-based credit vaults on Stellar Soroban for x402 paid APIs and AI agents.**

Pay-per-call AI and data APIs raise non-dilutive USDC working capital against future `HTTP 402` (`x402`) revenue. Every customer or AI-agent API payment routes through a non-custodial Soroban Revenue Vault and splits atomically (`80%` builder / `20%` backers) until a fixed repayment cap (`1.10x-1.30x`) is reached, protected by **milestone-staged principal tranches**, an **on-chain SHA-256 endpoint lock**, and a **drop-in `@accrua/x402` AI-agent Routing Guard**.

- **Judge & Testnet Testing Guide (90 Seconds):** [JUDGE_GUIDE.md](JUDGE_GUIDE.md)
- **Live Web App (HTTPS):** [https://accrua.ovlelab.com](https://accrua.ovlelab.com)
- **Live Vault Overview & Multi-Vault Switcher:** [https://accrua.ovlelab.com/app/vaults](https://accrua.ovlelab.com/app/vaults)
- **Live x402 Pay API (Horizon SDEX Feed + Diversion Guard):** [https://accrua.ovlelab.com/app/simulator](https://accrua.ovlelab.com/app/simulator)
- **Live Funding & Issue Note Desk (Open Notes):** [https://accrua.ovlelab.com/app/notes](https://accrua.ovlelab.com/app/notes)
- **Live "Connect Your API" SDK Studio:** [https://accrua.ovlelab.com/app/integrate](https://accrua.ovlelab.com/app/integrate)
- **Drop-In TypeScript SDK:** [`packages/accrua-x402`](packages/accrua-x402) · **Zero-Install AI Agent Demo:** [`examples/ai-agent-demo.mjs`](examples/ai-agent-demo.mjs)
- **x402 Vault Binding Manifest:** [https://accrua.ovlelab.com/.well-known/accrua-x402.json](https://accrua.ovlelab.com/.well-known/accrua-x402.json)
- **34+ Transaction Testnet Proof Log:** [TESTNET_PROOF.md](TESTNET_PROOF.md) · **Technical Deck (v2):** [Accrua-Overview-v2.pdf](docs/Accrua-Overview-v2.pdf)
- **Project Governance:** [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [MIT License](LICENSE)

---

## Live Product Preview (`https://accrua.ovlelab.com`)

| Landing & Live Settlement Engine | Multi-Option Stellar Wallet Modal (Freighter + 1-Click Testnet Wallet) |
|---|---|
| ![Accrua Landing Page](docs/screenshots/landing-hero.png) | ![Connect Stellar Wallet Modal](docs/screenshots/wallet-modal.png) |

| Pay Live x402 API (Live Stellar Horizon SDEX `XLM/USDC` Feed) | Funding Notes Desk (Self-Custody Wallet + 4-Stage Open Rounds) |
|---|---|
| ![Pay Live x402 API](docs/screenshots/pay-live-api.png) | ![Funding Notes Desk](docs/screenshots/funding-notes.png) |

---

## 5-Line Integration (`@accrua/x402` SDK + AI-Agent Guard)

Any API builder can bind an existing Next.js or Express endpoint to an Accrua Soroban Vault in 5 lines, and any AI agent can verify `payTo === vaultId` plus on-chain `endpoint_commitment()` before signing a single stroop of USDC:

```ts
// Seller API (refuses personal G... wallets at startup)
import { createNextPaywall } from "@accrua/x402";

export const GET = createNextPaywall({
  canonicalUrl: "https://your-api.com/api/x402/inference",
  vaultId: "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S",
  asset: "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB",
  priceStroops: "10000000", // $1.00 USDC
})(async () => Response.json({ signal: "live inference output" }));
```

Run the live standalone AI-agent verification & settlement demo in 5 seconds (Node 20+, zero install):

```bash
node examples/ai-agent-demo.mjs --live-pay
```

---

## Live Accrua v2 Stellar Testnet Registry (Protocol 30 · Start Ledger `6418272`)

Every contract, Wasm hash, and end-to-end scenario below is live on Stellar Testnet and re-verified on Horizon (`41/41` Rust unit tests passing before deploy).

| Component | Contract / Hash | Verification / Explorer |
|---|---|---|
| **Accrua v2 Factory** | `CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL` | [View Contract](https://stellar.expert/explorer/testnet/contract/CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL) · Wasm `c2450964...37b2` (4,325 B) |
| **Primary Seller Vault (v2)** | `CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S` | [View Contract](https://stellar.expert/explorer/testnet/contract/CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S) · Wasm `5bc7443a...ddb6` (37,778 B) · Active x402 Repaying Note `#3` |
| **Open Funding Vault (v2)** | `CAT2ZPZAAJU5QEABUYTEZLVHF45TOLY4ZRT4LQJJNJOJJFCROK5MFEAO` | [View Contract](https://stellar.expert/explorer/testnet/contract/CAT2ZPZAAJU5QEABUYTEZLVHF45TOLY4ZRT4LQJJNJOJJFCROK5MFEAO) · Active Funding Note `#1` (`$26 / $200`, 4 staged tranches) |
| **Sandbox Seller Vault (v2)** | `CA54SOJI43UQHVG3HU2PV2R3VMURMSGASBZQX4E5T3DABEXSNALTJXC2` | [View Contract](https://stellar.expert/explorer/testnet/contract/CA54SOJI43UQHVG3HU2PV2R3VMURMSGASBZQX4E5T3DABEXSNALTJXC2) · Active Funding Note `#1` (`$0 / $150`, 4 staged tranches) |
| **Delinquency Proof Vault (v2)** | `CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK` | [View Contract](https://stellar.expert/explorer/testnet/contract/CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK) · Proves locked-principal return + 30d workout |
| **Settlement Asset (Test USDC SAC)** | `CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB` | [View Contract](https://stellar.expert/explorer/testnet/contract/CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB) · Issuer `GCWT6JKS...QBB4L` |
| **On-Chain Endpoint Commitment** | `44ed0deb55672342153a26571f793f2990b1eb80eb84bd6fe6a783a5483d0e60` | [Commit Tx](https://stellar.expert/explorer/testnet/tx/0298f57ac59200ae556ed9a10e27a22aeec8a42cef8ea22ad88008c30dcde75a) · `https://accrua.ovlelab.com/api/x402/market-brief` |
| **Live x402 \$1.00 Settlement Tx** | `8d15ceae44858fbff1a6dc0f8b4b125a23f8de913a3adbb2f5acd7e4dd505e61` | [View Tx](https://stellar.expert/explorer/testnet/tx/8d15ceae44858fbff1a6dc0f8b4b125a23f8de913a3adbb2f5acd7e4dd505e61) · Fee-sponsored via self-hosted Stellar x402 facilitator |
| **Live Soroban `sync()` 80/20 Split Tx** | `e1d0729fe3e657ab9d8f293371bc38a6620355d9174dd5d4cc384ac88e9c7e4f` | [View Tx](https://stellar.expert/explorer/testnet/tx/e1d0729fe3e657ab9d8f293371bc38a6620355d9174dd5d4cc384ac88e9c7e4f) · `+$0.80` Seller / `+$0.20` Backers on active Note `#3` |

See **[TESTNET_PROOF.md](TESTNET_PROOF.md)** for the full table of all **34 Horizon-verified transactions** across:
- **Scenario 1 (4-Stage Repaid Note `#1`):** `1,000 USDC` raised across 4 × `250 USDC` tranches → automatic stage unlocks (`StageReleased`) → exact `1,200 USDC` claimed (`465 + 480 + 255`), vault balance `0`.
- **Scenario 2 (Cancelled Note `#2`):** `200 USDC` contributed → seller cancels → full `200 USDC` refunded.
- **Scenario 3 (Live Showcase Note `#3`):** Active 4-stage `200 USDC` note (`$50` released upfront, `$150` locked in vault escrow, `2` verified distinct payers) powering `https://accrua.ovlelab.com`.
- **Scenario 4 (Delinquency & 30-Day Workout Lock on Vault 1):** Term expires → `mark_delinquent` automatically returns all `75 USDC` of locked principal pro-rata to Backer A (`LockedPrincipalReturned`), blocks instant default wipe (`Error(Contract, #22)` `WorkoutNotEnded`), steps up ongoing take rate to `50%`, and recovers `95 USDC` out of `100 USDC` principal.

---

## How Accrua Works

1. **Deploy Non-Custodial Vault:** A seller deploys a dedicated `accrua-vault` via `accrua-factory` and commits the SHA-256 hash of their canonical x402 API endpoint on-chain (`set_endpoint_commitment`).
2. **Issue & Fund a Staged Note (`open_note_staged`):** The seller configures raise target, fixed repayment cap (`1.10x-1.30x`), take rate (`5%-60%`), funding window, term, and milestone stages (`1-12`). When backers fill the note, **Stage 1** releases upfront while remaining stages stay locked in `accounted_balance` escrow.
3. **Verify, Settle & Split Every Paid API Call:** Before signing any `HTTP 402` challenge, the **Accrua Routing Guard** checks `payTo === VAULT_ID` and `asset === USDC_SAC_ID`. Settled USDC splits atomically (`80%` seller / `20%` backers), and each repayment milestone automatically unlocks the next principal stage (`StageReleased`).
4. **O(1) Pro-Rata Claims & Auto-Close:** Backers claim accrued USDC at any ledger via an `O(1)` cumulative per-share index. Note shares are transferable on-chain during repayment. Once `repaid == repay_cap`, the note closes and `100%` of future API revenue flows straight to the seller.

---

## Threat Model & 3-Layer Diversion Defense

The hardest problem in uncollateralized revenue-based financing is **payment diversion** (raising upfront capital and redirecting API `payTo` revenue to a private wallet) and **Sybil wash-trading**. Accrua addresses both across three layers:

### Layer 1: Cryptographic Client Routing Guard & On-Chain Commitment Lock
- Every vault publishes a machine-readable binding at [`/.well-known/accrua-x402.json`](https://accrua.ovlelab.com/.well-known/accrua-x402.json) and stores the endpoint SHA-256 on-chain via `set_endpoint_commitment(origin_hash)`.
- While any note is active, changing the commitment reverts on-chain (`Error::EndpointLockedWhileActive = 21`).
- Clients verify `HTTP 402 payTo === VAULT_ID` before signing. Trigger **Test Diversion Guard** in `/app/simulator` (or **Simulate Diversion** in `/app/vaults`) to watch a simulated rogue `payTo` attack get intercepted with **`$0.00` spent** and trust score drop to **`Grade F`**.

### Layer 2: Staged Principal Payouts (`open_note_staged`, 1-12 Tranches)
- Rather than requiring cash-constrained builders to lock upfront collateral, principal splits into milestone tranches (for example, `4` stages on a `$1,000` note = `$250` per stage).
- On fill, the builder receives Stage 1 (`$250`) upfront; `$750` remains locked inside `accounted_balance` escrow so `sync()` can never miscount locked principal as API revenue.
- Each subsequent `$250` tranche unlocks automatically only after backers receive another `$250` in repayments, bounding unrecovered principal exposure to **1 stage** and making wash-trading net-zero (the seller must pay backers `$250` just to unlock `$250`).
- On delinquency, permissionless `mark_delinquent()` immediately returns all remaining locked principal pro-rata into the backer `O(1)` claim pool (`LockedPrincipalReturned`), steps up the take rate by `+30%` (preserving a `20%` seller operating floor), and locks `settle_default()` for a mandatory **30-day workout window** (`Error::WorkoutNotEnded = 22`).
- **Honest remaining trade-offs:**
  1. *First stage:* A malicious builder can still take Stage 1 (`$250`) and disappear (loss is bounded to 1 tranche rather than 100%).
  2. *Off-platform diversion:* A builder can still migrate customers to a different domain/endpoint; staging bounds backer loss while Layer 1 detects and blocks diverted `payTo` headers.
  3. *Progressive liquidity:* Each subsequent `$250` stage requires `$1,250` in API sales at a `20%` take rate, so honest builders unlock working capital progressively as revenue proves out.

### Layer 3: On-Chain Telemetry + Horizon 1-Hop Sybil Underwriting (`/api/safeguards`)
- On-chain storage tracks `distinct_payers`, `top_payer_share_bps`, `direct_revenue`, and `self_paid_revenue` (`payer == seller`).
- [`/api/safeguards`](https://accrua.ovlelab.com/api/safeguards) combines live HTTP 402 routing verification with a **Stellar Horizon 1-hop account creation scan** (`GET /accounts/{payer}/operations?order=asc`) to detect fresh payer wallets created/funded by the seller, publishing a real-time **Vault Trust Score (`0-100`, Grade `A-F`)**.

---

## Smart Contracts & Security Invariants (`contracts/`)

| Contract | Path | Exported Functions | Unit Tests |
|---|---|---|---|
| `accrua-factory` | `contracts/factory` | `8` (`create_vault`, `set_vault_wasm`, `vault_of`, `vault_at`, `vault_count`, `vault_wasm`, `admin`) | `4 / 4` passing |
| `accrua-vault` | `contracts/vault` | `29` (`open_note`, `open_note_staged`, `buy_shares`, `pay`, `sync`, `claim`, `refund`, `transfer_shares`, `mark_delinquent`, `settle_default`, `set_endpoint_commitment`, `transparency`, …) | `37 / 37` passing |

**Core Invariants Verified (Unit Tests + Live Testnet):**
- `require_auth` on every seller, backer, and payer mutation; `sync`, `expire_note`, `mark_delinquent`, and views are permissionless.
- Strict escrow accounting (`accounted_balance`) isolates funding escrow, locked staged principal, and unclaimed backer yield from incoming API revenue.
- `transfer_shares` is restricted strictly to `NoteStatus::Repaying | NoteStatus::Delinquent` (eliminating Funding-phase share-transfer + `refund()` double-dip exploits via `Error::NoteNotRepaying = 8`).
- `settle_default` enforces `DELINQUENT_WORKOUT_SECS = 30 days` (`Error::WorkoutNotEnded = 22`) so sellers cannot immediately close a delinquent note to dodge stepped-up collection.
- Checked arithmetic throughout with `overflow-checks = true` enabled in release Wasm builds.

---

## Web App & Self-Hosted Stellar x402 Facilitator (`web/`)

Built with Next.js 16, React 19, Tailwind CSS 4, `@stellar/stellar-sdk`, `@x402/core`, `@x402/fetch`, `@x402/stellar`, Freighter wallet integration, and a self-custody Browser Testnet Wallet signer.

- **`/`**: Instant-load landing page with live Soroban RPC figures, real on-chain `$1.00` x402 payment hero engine, `vault.sync()` settlement walkthrough, and protocol FAQ.
- **Multi-Option Stellar Wallet Modal (`WalletModal.tsx`)**: Supports **Freighter Extension** (with live Mainnet-vs-Testnet network checks), **1-Click Instant Stellar Testnet Wallet** (local Ed25519 keypair + automatic Friendbot XLM + Test USDC trustline + 50 Test USDC faucet drip), and **Import Testnet Secret Key (`S...`)** so any desktop or mobile visitor can sign real Soroban and x402 transactions immediately.
- **`/app/vaults`**: Builder/Backer Overview dashboard with a **Factory Vault Switcher** (`Primary x402`, open funding vaults, and `My Vault` with 1-click `+ Deploy My Vault`), live 80/20 revenue split chart, **Staged Escrow Progress bars**, **Underwriting & Routing Guard (Grade `A-F`)**, and one-click live `$1.00` Testnet payment trigger.
- **`/app/simulator`**: Live x402 Pay API terminal backed by **real Stellar Horizon Mainnet SDEX `XLM/USDC` orderbook and ledger data** (`GET /api/x402/market-brief`), direct connected-wallet x402 signing (Freighter or Browser Wallet), **5-stage pipeline**, and **Test Diversion Guard** attack simulator.
- **`/app/notes`**: Seller/Backer desk with **`1x-12x` Staged Payout Tranche selector** (`open_note_staged`), protocol-enforced `1.10x-1.30x` cap slider, live Stage 1 / Escrow / Implied APR projections, 1-click personal Factory vault deployment, share funding, claims, and escrow refunds.
- **`/app/activity`**: Live Soroban event ledger (backwards-paginated across all vaults so fresh Testnet settlements appear instantly) plus verified v2 Testnet proof hashes.
- **`/app/integrate`**: Interactive **"Connect Your API"** SDK studio with live 4-point cryptographic endpoint and on-chain `endpoint_commitment()` auditor (`/api/verify-endpoint`), **Use My Vault** toggle, 1-click on-chain commitment transaction, and copy-paste Next.js / Express / AI-Agent SDK generators.
- **`web/src/lib/x402-server.ts`**: Runs an in-process self-hosted Stellar x402 facilitator (`@x402/core/facilitator` + `@x402/stellar/exact/facilitator`) sponsoring fees with a Soroban-safe fee ceiling (`maxTransactionFeeStroops: 5_000_000`), avoiding the `50,000`-stroop rejection ceiling on public reference facilitators (while still supporting an explicit `X402_FACILITATOR_URL` override).

---

## Why Stellar Soroban

- **Native Circle USDC SAC:** Eliminates ERC-20 `approve`/`transferFrom` friction and Permit2 overhead for agentic micro-payments.
- **Deterministic ~5s Finality & Sub-Cent Fees:** Economically viable for `$0.01-$1.00` HTTP 402 API calls where legacy ACH/card rails fail.
- **Global Anchor Off-Ramps:** Non-US API and data builders can off-ramp USDC revenue to local fiat via Stellar anchors.

---

## Quick Demo Guide (60 Seconds)

1. Open **[https://accrua.ovlelab.com/app/vaults](https://accrua.ovlelab.com/app/vaults)** and click **Connect Wallet** in the top bar. Choose **Freighter** (on Testnet) or click **Create & Fund Testnet Wallet** to generate and auto-fund a real self-custody Testnet wallet (`10,000 XLM` + `50 Test USDC`) in ~8 seconds with no extension needed.
2. Inspect the **Factory Vaults** switcher bar, active Note `#3` (`Stage 1/4 · $150 locked`), and the **Underwriting & Routing Guard** card, then toggle **Simulate Diversion** to see the trust grade drop immediately to **Grade `F`**.
3. Open **[`/app/simulator`](https://accrua.ovlelab.com/app/simulator)** and click **Pay $1.00 USDC** from your connected wallet (or **Send $1.00 API Payment**) to execute a real Stellar Testnet x402 USDC payment + atomic `80/20` vault split and unlock the **Live Stellar DEX Feed** (`XLM/USDC` bid/ask/spread + live Mainnet ledger).
4. Click **Test Diversion Guard** in `/app/simulator` to watch a rogue `payTo` challenge get blocked before signing (`$0.00` spent).
5. Visit **[`/app/notes`](https://accrua.ovlelab.com/app/notes)** → **Fund Note** to back live open Note `#1` with your wallet, or switch to **Issue Note** → **Deploy My Seller Vault** to deploy your own Soroban Revenue Vault via the Factory and see **My Vault** appear in `/app/vaults`.
6. Visit **[`/app/integrate`](https://accrua.ovlelab.com/app/integrate)** to run the live 4-point cryptographic audit on any HTTPS x402 API, commit your endpoint SHA-256 on-chain, and copy the 5-line `@accrua/x402` Seller Middleware & AI-Agent Client code.

---

## Build, Test & Run Locally

### 1. Smart Contracts (Rust + Stellar CLI)
```bash
stellar contract build
cargo test --workspace
```

### 2. `@accrua/x402` SDK
```bash
cd packages/accrua-x402
npm install
npm test
```

### 3. Web App (Next.js 16 Standalone)
```bash
cd web
npm ci
npm run build
cp -r .next/static .next/standalone/.next/static
PORT=4110 HOSTNAME=127.0.0.1 \
  NEXT_PUBLIC_APP_URL=https://accrua.ovlelab.com \
  INTERNAL_APP_URL=http://127.0.0.1:4110 \
  node .next/standalone/server.js
```

### Environment Variables (Server-Only Secrets)
No secret keys are committed to this repository. For live demo simulation and self-hosted x402 fee sponsoring on Stellar Testnet, configure these in your server `.env`:
- `ACCRUA_DEPLOYER_SECRET`: Funded Testnet account used for permissionless `sync()` and x402 facilitator fee sponsoring.
- `ACCRUA_PAYER_1_SECRET` / `ACCRUA_PAYER_2_SECRET`: Funded Testnet USDC demo payer accounts for `/app/simulator`.
- Optional overrides: `NEXT_PUBLIC_FACTORY_ID`, `NEXT_PUBLIC_VAULT_ID`, `NEXT_PUBLIC_USDC_SAC_ID`, `EVENT_START_LEDGER`, `X402_FACILITATOR_URL`.

### Production HTTPS
For standalone VPS deployments without an existing reverse proxy, see [`deploy/setup-https.sh`](deploy/setup-https.sh) and [`deploy/Caddyfile`](deploy/Caddyfile). On multi-app hosts running Nginx + Certbot (like `accrua.ovlelab.com`), reverse-proxy port `443` directly to `127.0.0.1:4110` and set `INTERNAL_APP_URL=http://127.0.0.1:4110`.

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, test commands, and contract invariants.
- **Security:** See [SECURITY.md](SECURITY.md) for vulnerability disclosure and protocol threat-model scope.
- **License:** Released under the [MIT License](LICENSE).
