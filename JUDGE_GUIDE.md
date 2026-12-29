# Judge & Testnet Testing Guide

This guide walks you through testing **Accrua** live on **Stellar Testnet (Protocol 30)** in under 2 minutes, using either the **1-Click Self-Custody Browser Testnet Wallet** (Path A, no browser extension required), your own **Freighter Wallet** (Path B), or a **10-second terminal check** (Path C).

- **Live App:** [https://accrua.ovlelab.com](https://accrua.ovlelab.com)
- **Network:** Stellar Testnet (`Test SDF Network ; September 2015`)
- **Accrua v2 Factory:** `CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL`
- **Primary Seller Vault:** `CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S`
- **Open Funding Vault:** `CAT2ZPZAAJU5QEABUYTEZLVHF45TOLY4ZRT4LQJJNJOJJFCROK5MFEAO`
- **Test USDC SAC:** `CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB`

---

## Path A: 90-Second Real-User Walkthrough (No Extension Required)

Every action below creates real Stellar Testnet transactions signed by your own freshly generated Testnet wallet and links straight to Stellar Expert.

### 1. Create & Auto-Fund Your Own Stellar Testnet Wallet (1 Click)
1. Open **[https://accrua.ovlelab.com/app/vaults](https://accrua.ovlelab.com/app/vaults)** (if the quick tour modal appears, click **Skip** or **Enter Dashboard**).
2. Click **Connect Wallet** in the top navigation bar.
3. Inside the **Connect Stellar Wallet** modal, click **Create & Fund Testnet Wallet**.
4. In ~8 seconds, Accrua generates a real Ed25519 Stellar keypair locally in your browser, funds `10,000` Testnet XLM via Stellar Friendbot, activates the Test USDC trustline on-chain, and mints `50.00` Test USDC from `/api/faucet`.
5. Click **Explorer** inside the modal to verify your new `G...` address live on Stellar Expert, then click **Done**.

### 2. Inspect Live Vaults, Multi-Vault Switcher & Safeguards
1. At the top of **[`/app/vaults`](https://accrua.ovlelab.com/app/vaults)**, browse the **Factory Vaults** switcher bar (`Primary x402`, open funding vaults, and your live `$50.00 USDC` wallet balance pill).
2. On `Primary x402`, inspect active **Note `#3`** (`Repaying`, `$200` raise, `4` staged escrow tranches: `$50` Stage 1 released upfront, `$150` locked in vault escrow).
3. Scroll to **Underwriting & Routing Guard**: confirms **Grade `A`**, live `HTTP 402` binding to `CB7UF7...YO3S`, and Horizon 1-hop Sybil scan results.
4. Click **Simulate Diversion** inside that card to watch the trust score immediately drop to **Grade `F`**, then click **Restore Normal**.

### 3. Pay `$1.00` USDC from Your Wallet & Unlock Live Stellar SDEX Data
1. Open **[https://accrua.ovlelab.com/app/simulator](https://accrua.ovlelab.com/app/simulator)**.
2. In the top bar (**Pay `$1.00` from Your Wallet**), click **Pay `$1.00` USDC**.
3. Your Browser Testnet Wallet verifies the `HTTP 402` `payTo` destination (`Routing Guard`), signs an x402 USDC authorization, settles `$1.00` USDC to the Soroban vault (fee-sponsored by the facilitator), and executes `vault.sync()` to split **`+$0.80` to Seller** and **`+$0.20` to Backers**.
4. Confirm the **Unlocked HTTP 200 · Live Stellar DEX Feed** card appears showing live Stellar Horizon Mainnet `XLM/USDC` Bid, Ask, Spread (bps), and live Mainnet + Testnet ledger numbers.
5. Click **Test Diversion Guard** right below to simulate a rogue `payTo` switch (`GA4IF6...7NXG`) and verify the red **ATTACK INTERCEPTED** card blocks signing with **`$0.00` USDC Spent**.

### 4. Back an Open Note & Deploy Your Own Soroban Seller Vault
1. Open **[https://accrua.ovlelab.com/app/notes](https://accrua.ovlelab.com/app/notes)**.
2. On the **Fund Note** tab, select an open note (for example `Vault CAT2...FEAO · Note #1`), set amount to `5`, and click **Buy Note Shares**. Confirm your `buy_shares` transaction hash and updated USDC balance (`$44.00`).
3. Switch to the **Issue Note** tab and click **Deploy My Seller Vault** to deploy your own non-custodial Soroban Revenue Vault via `accrua-factory`.
4. Return to **[`/app/vaults`](https://accrua.ovlelab.com/app/vaults)** and confirm **My Vault** now appears in the **Factory Vaults** switcher bar.

### 5. Audit Any Endpoint & Verify Live Transactions
1. Open **[https://accrua.ovlelab.com/app/integrate](https://accrua.ovlelab.com/app/integrate)** to inspect the live **4/4 Verified Cryptographic Routing Audit**, click **Test Rogue payTo** to see mismatch detection, click **Use My Vault** to generate `@accrua/x402` code bound to your newly deployed vault, or click **Commit On-Chain** to save your endpoint SHA-256 hash on Soroban.
2. Open **[https://accrua.ovlelab.com/app/activity](https://accrua.ovlelab.com/app/activity)** to see every transaction you just signed at the top of the live Soroban event ledger with direct Stellar Expert links.

---

## Path B: Sign with Your Own Freighter Wallet

If you prefer signing with the Freighter browser extension:

1. Install **[Freighter](https://www.freighter.app)** and switch its network to **Testnet** (Accrua automatically warns you inside the Wallet Modal if Freighter is still set to Mainnet).
2. Click **Connect Wallet** in the top navigation bar and choose **Connect Freighter**.
3. Use the 1-click **Testnet Wallet Setup** buttons right inside the Wallet Modal (`Fund XLM (Friendbot)` -> `Add USDC Trustline` -> `Get 50 Test USDC`).
4. Every action in Path A (Pay `$1.00` live x402 API, Buy Note Shares, Deploy My Seller Vault, Open Staged Note, and Commit On-Chain) signs directly in Freighter.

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
| Live Stellar Horizon SDEX feed + `80/20` split | `/app/simulator` -> **Pay `$1.00` USDC** | Two Stellar Expert hashes (x402 settlement + `sync()`) + live `XLM/USDC` bid/ask/spread & Mainnet ledger |
| Payment diversion blocked pre-signing | `/app/simulator` -> **Test Diversion Guard** | Blocked with `$0.00` USDC spent |
| Delinquency locked-principal return + 30d workout | [TESTNET_PROOF.md](TESTNET_PROOF.md) (Scenario 4) | `75 USDC` locked escrow returned pro-rata; `settle_default` reverts `#22` during 30-day workout |
