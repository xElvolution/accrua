# Judge & Testnet Testing Guide

This guide walks you through testing **Accrua** live on **Stellar Testnet (Protocol 30)** in under 2 minutes, either **without installing a wallet** (Path A) or **with your own Freighter wallet** (Path B), plus a 10-second terminal check (Path C).

- **Live App:** [https://accrua.ovlelab.com](https://accrua.ovlelab.com)
- **Network:** Stellar Testnet (`Test SDF Network ; September 2015`)
- **Primary Seller Vault:** `CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S`
- **Open Funding Vault:** `CAT2ZPZAAJU5QEABUYTEZLVHF45TOLY4ZRT4LQJJNJOJJFCROK5MFEAO`
- **Test USDC SAC:** `CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB`

---

## Path A: No-Wallet 90-Second Walkthrough (Fastest)

No wallet extension, seed phrase, or testnet funding required. Every action below submits real transactions to Stellar Testnet and links directly to Stellar Expert.

### 1. Inspect the Live Vault & Safeguards
1. Open **[https://accrua.ovlelab.com/app/vaults](https://accrua.ovlelab.com/app/vaults)** (if the quick tour modal appears, click **Skip** or **Enter Dashboard**).
2. Check the live numbers read directly from Soroban Testnet RPC:
   - Active **Note `#3`** (`Repaying`, `$200` raise, `4` milestone stages: `$50` Stage 1 released upfront, `$150` locked in vault escrow).
   - Green **Open Funding Round Live** banner showing an open note ready for backing (`CAT2ZP... Note #1`).
   - Scroll to **Underwriting & Routing Guard**: confirms **Grade `A`**, live `HTTP 402` binding to `CB7UF7...YO3S`, and Horizon 1-hop Sybil scan results.
   - Toggle **Simulate Diversion** inside that card to watch the trust grade drop immediately to **Grade `F`**.

### 2. Run a Live `$1.00` x402 API Payment & Atomic 80/20 Split
1. Open **[https://accrua.ovlelab.com/app/simulator](https://accrua.ovlelab.com/app/simulator)**.
2. Click **Send `$1.00` API Payment**.
3. Watch all five stages confirm live:
   - Unpaid `GET /api/x402/market-brief` returns `HTTP 402` with canonical resource `https://accrua.ovlelab.com/api/x402/market-brief`.
   - **Routing Guard** verifies `payTo === CB7UF7...YO3S` before signing.
   - Stellar x402 facilitator settles `$1.00` Test USDC to the vault (fee-sponsored).
   - Soroban `sync()` atomically splits **`+$0.80` to Seller** and **`+$0.20` to Backers** on Note `#3`.
4. Click the returned transaction hash to inspect the real settlement on **Stellar Expert**, and open **[`/app/activity`](https://accrua.ovlelab.com/app/activity)** to see your transaction at the top of the live event ledger.

### 3. Watch the Routing Guard Block a Payment Diversion Attack
1. Stay on **[`/app/simulator`](https://accrua.ovlelab.com/app/simulator)** and click **Test Diversion Guard**.
2. The endpoint simulates a rogue operator switching `payTo` to a private wallet (`GA4IF6...7NXG`).
3. Confirm the red **ATTACK INTERCEPTED** card appears showing **`$0.00` USDC Spent** because signing was blocked before authorization.

### 4. Fund an Open Note & Issue a New Staged Note
1. Open **[https://accrua.ovlelab.com/app/notes](https://accrua.ovlelab.com/app/notes)**.
2. On the **Fund Note** tab, select an open note (for example, `Vault CAT2ZP... · Note #1`), enter `$5`, and click **Fund with Demo Backer** to submit a real `buy_shares` transaction on Stellar Testnet.
3. Switch to the **Issue Note** tab, adjust the raise target, repayment cap (`1.10x-1.30x`), take rate, and **Staged Payout Tranches** (`1x`, `2x`, `4x`, `6x`, `12x`) to watch Stage 1 Upfront, Escrow Locked, and Implied APR update live.
4. Click **Issue Live Note (Demo Seller)** to deploy a fresh Testnet sandbox vault via `accrua-factory` and open your staged note on-chain (existing open notes are never cancelled).

### 5. Audit Any Endpoint & Copy the 5-Line SDK
1. Open **[https://accrua.ovlelab.com/app/integrate](https://accrua.ovlelab.com/app/integrate)**.
2. Confirm the live **Cryptographic Routing Audit** passes **4/4 Verified** (HTTP 402 header, Vault `payTo` match, on-chain `endpoint_commitment()` SHA-256 match, and `/.well-known/accrua-x402.json` manifest).
3. Click **Test Rogue payTo** to see the auditor flag the `payTo` mismatch immediately.
4. Switch tabs (**Next.js Seller**, **Express Seller**, **AI Agent Guard**, **Manifest & CLI**) to inspect the drop-in `@accrua/x402` code.

---

## Path B: Sign with Your Own Freighter Wallet (Optional)

If you prefer signing every transaction with your own Stellar Testnet account:

1. Install **[Freighter](https://www.freighter.app)** and switch its network to **Testnet**.
2. Click **Connect Wallet** in the top bar of **[`/app/notes`](https://accrua.ovlelab.com/app/notes)**.
3. In the **Testnet Setup** card on `/app/notes`, click in order:
   - **Fund XLM** (calls Stellar Friendbot for gas).
   - **Add trustline** (signs a Test USDC `changeTrust` tx in Freighter).
   - **Send 50 Test USDC** (built-in Testnet faucet sends 50.00 Test USDC directly to your address).
4. You can now:
   - **Back any open note** on `/app/notes` (`buy_shares` signed by your wallet).
   - **Deploy your own Seller Vault & open a staged note** on `/app/notes` → **Issue Note** → **Deploy My Seller Vault** → **Open Note in Freighter**.
   - **Pay `$1.00` USDC directly** on `/app/simulator` using **Pay 1 USDC** in the Freighter bar.
   - **Commit your own API URL hash on-chain** on `/app/integrate` → **Commit On-Chain** (`set_endpoint_commitment`).

---

## Path C: 10-Second Developer & Terminal Verification

Verify the live deployment, run the AI-agent Routing Guard, and execute all 48 unit tests locally:

```bash
git clone https://github.com/xElvolution/accrua.git
cd accrua

# 1. Zero-install AI-agent live verification & Testnet settlement (Node 20+)
node examples/ai-agent-demo.mjs --live-pay

# 2. Verify all 41 Rust Soroban smart contract unit tests
cargo test --workspace

# 3. Verify all 7 @accrua/x402 SDK unit tests
cd packages/accrua-x402 && npm install && npm test
```

## Quick Verification Checklist

| Claim | Where to Verify | Expected Result |
|---|---|---|
| Canonical public `HTTP 402` challenge | `curl -i https://accrua.ovlelab.com/api/x402/market-brief` | `HTTP 402` with `resource.url = https://accrua.ovlelab.com/api/x402/market-brief` and `payTo = CB7UF7...YO3S` |
| Machine-readable vault manifest | [/.well-known/accrua-x402.json](https://accrua.ovlelab.com/.well-known/accrua-x402.json) | `HTTP 200` JSON with `vaultId` and `endpointSha256 = 44ed0deb...3d0e60` |
| Live `80/20` atomic split on Testnet | `/app/simulator` → **Send `$1.00` API Payment** | Two confirmed Stellar Expert hashes (settlement + `sync()`) and immediate update in `/app/activity` |
| Payment diversion blocked pre-signing | `/app/simulator` → **Test Diversion Guard** | Blocked with `$0.00` USDC spent |
| Delinquency locked-principal return + 30d workout | [TESTNET_PROOF.md](TESTNET_PROOF.md) (Scenario 4) | `75 USDC` locked escrow returned pro-rata; `settle_default` reverts `#22` during 30-day workout |
