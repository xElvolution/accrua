# Accrua

Sell a slice of your API's future revenue today. The contract pays your backers back from every paid call.

Accrua is revenue based funding for API and data sellers that get paid per call over x402, MPP or plain stablecoin transfers on Stellar. The seller points its payments at its Accrua vault. Backers fund an advance against a revenue note, and from then on every payment that reaches the vault is split at settlement: a take rate goes to note holders pro rata until the repayment cap is reached, and the rest goes to the seller.

Status: contracts are built, tested and live on Stellar testnet. The web app, x402 seller middleware and buyer agent are the next phase and are not in this repo yet.

## How it works

1. A seller creates a vault through the factory and sets the vault address as its payment address.
2. The seller opens a note: raise target, repayment cap (1.10x to 1.30x), take rate, funding window and term.
3. Backers buy note shares with the settlement asset. When the note fills, the advance goes to the seller in the same transaction.
4. Payments arrive through `pay` (identified payer) or as plain transfers to the vault address followed by `sync`. The vault keeps the take rate for backers and forwards the rest to the seller immediately.
5. Backers claim their repayment at any time. The note closes when the cap is reached.
6. If the funding window closes before the note fills, anyone can expire it and backers refund. The seller can also cancel while funding.
7. If the term ends before the cap is reached, anyone can flag the note delinquent. While delinquent the take rate steps up by 30 percentage points, capped so the seller always keeps at least 20% of each payment. The seller can later settle it as defaulted.
8. Each note exposes transparency data: revenue, payment count, distinct payers, largest payer share, direct revenue with unknown payer, and revenue the seller paid itself.

## Contracts

| Contract | Path | Purpose |
|---|---|---|
| `accrua-factory` | `contracts/factory` | Deploys one vault per seller from a stored vault Wasm hash and keeps a registry of vaults |
| `accrua-vault` | `contracts/vault` | Revenue notes, share escrow, settlement split, repayment accounting, refunds, delinquency, transparency |

Vault modules: `lib.rs` (entry points and routing), `types.rs`, `storage.rs` (instance and persistent storage with TTL bumps), `events.rs`, `errors.rs`, `test.rs`.

Security properties:
- `require_auth` on every seller, backer and payer action. `sync`, `expire_note`, `mark_delinquent` and reads are permissionless.
- The vault tracks what it owes backers (`accounted_balance`). Anything above that is new revenue, so funding escrow can never be routed as revenue.
- Repayment uses a cumulative per share index, so claims are O(1) and rounding dust is carried forward, never overpaid.
- All arithmetic is checked, and release builds keep overflow checks on.

## Testnet

See [TESTNET_PROOF.md](TESTNET_PROOF.md) for contract IDs and transaction hashes.

- Factory: `CBVDJDC7TL5IR3C2ZMKSTJR25PS3DMBKDKD36W3EOK6EGN5FCMRMV4PK`
- Seller vault: `CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657`
- Test USDC SAC: `CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65`

## How to run

Requirements: Rust stable with the `wasm32v1-none` target, and Stellar CLI 30 or newer.

```bash
# tests
cargo test --workspace

# build Wasm
stellar contract build
```

Deploy to testnet:

```bash
stellar keys generate --fund deployer --network testnet
stellar contract upload --wasm target/wasm32v1-none/release/accrua_vault.wasm --source-account deployer --network testnet
stellar contract upload --wasm target/wasm32v1-none/release/accrua_factory.wasm --source-account deployer --network testnet
stellar contract deploy --wasm-hash <FACTORY_WASM_HASH> --source-account deployer --network testnet -- --admin <ADMIN_ADDRESS> --vault_wasm_hash <VAULT_WASM_HASH>
stellar contract invoke --id <FACTORY_ID> --source-account seller --network testnet -- create_vault --seller <SELLER_ADDRESS> --asset <SAC_ADDRESS>
```

No secrets are stored in this repo.
