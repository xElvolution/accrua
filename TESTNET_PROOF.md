# Accrua v2 on Stellar Testnet

Network: Stellar Testnet (Protocol 30), deployed and verified starting at ledger `6418272` on Dec 24, 2026.
All 34 live transactions across both vaults were submitted to Stellar Testnet and confirmed on Horizon.

## Deployed Contracts (v2 Hardened)

| Item | Value |
|---|---|
| Accrua v2 Factory | [CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL](https://stellar.expert/explorer/testnet/contract/CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL) |
| Primary Seller Revenue Vault (index 0) | [CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S](https://stellar.expert/explorer/testnet/contract/CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S) |
| Secondary Delinquency-Test Vault (index 1) | [CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK](https://stellar.expert/explorer/testnet/contract/CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK) |
| Settlement Asset: Test USDC SAC | [CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB](https://stellar.expert/explorer/testnet/contract/CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB) |
| USDC Issuer | `GCWT6JKSSXDPRGROZR3DF6KKVU2QZY6JSMTXHWJTJQBPP4EP4WJQBB4L` |
| Vault Wasm SHA-256 (37,778 B optimized) | `5bc7443a3550e00df5d17544d1256b2473bf9d1275c53ce082c9abbfa093ddb6` |
| Factory Wasm SHA-256 (4,325 B optimized) | `c24509645acabbf4c53dba6fb992a96872b2f344127b3d8cb48348b068ed37b2` |
| On-Chain Endpoint Commitment SHA-256 | `44ed0deb55672342153a26571f793f2990b1eb80eb84bd6fe6a783a5483d0e60` (`https://accrua.ovlelab.com/api/x402/market-brief`) |

Unit test verification before deployment: `stellar contract build && cargo test --workspace` passed **41/41 tests** (4 factory + 37 vault, 0 failed).

## Accounts

| Role | Address |
|---|---|
| USDC Issuer | `GCWT6JKSSXDPRGROZR3DF6KKVU2QZY6JSMTXHWJTJQBPP4EP4WJQBB4L` |
| Deployer / Factory Admin | `GCTFGNARZH7QRZMJMUYGO6JNYZJY3XTSFQEK2FJHHSMPYTG5SID25AVV` |
| Primary Seller | `GA4IF6K3TGZLQBDUAF55722EXHB3EALEYFP56KPMCLNJJTFMS2MZ7NXG` |
| Secondary Seller (Delinquency Proof) | `GCCERROWTTMTSFRAA5D32JYNZVGZ6YIWMXHVUXIKZZMGLDBEKT7WCNAX` |
| Backer A | `GB3KBKWRCXKI3R5I5IGMFBCJTHBAUX3H5HNCBDYFCYHLAACIQ3ASMYEY` |
| Backer B | `GAFBQKJ726DJ3VIBPBONON7S522GPSJP5ODIK7LXX64A55KOWILOVLZM` |
| Backer C | `GBUPM3O5P7FSH2BRPDJVG7WLISD3E3VH6PRK325RRH3KYTAWA57AMED5` |
| Payer 1 | `GBJBYEIQG6L34IFNKMZ2ESWTT573RLEAPETKHAW4Z72LK4IMR2IAOZSB` |
| Payer 2 | `GBVN474O53N6ZGKJNAASKCXE3R4PVE5DPBVJSVHZZPVGK57FGQWHOAOR` |

Secret keys are never committed to this repository.

## Deployment & On-Chain Endpoint Binding

| Step | Transaction |
|---|---|
| Deploy Test USDC Stellar Asset Contract | [f6eb051cbae4bb06681a4d5488486e3a3b0ca167f23e526062f1e1c488d4bbb6](https://stellar.expert/explorer/testnet/tx/f6eb051cbae4bb06681a4d5488486e3a3b0ca167f23e526062f1e1c488d4bbb6) |
| Upload Accrua v2 Vault Wasm | [9d2cb987b746fac474bf5fe686792d68eb5d0c1a4b6e32730c2f384bb18b3fb3](https://stellar.expert/explorer/testnet/tx/9d2cb987b746fac474bf5fe686792d68eb5d0c1a4b6e32730c2f384bb18b3fb3) |
| Upload Accrua v2 Factory Wasm | [85fd3435a8d4686666f2c5100eea9e75161c560412493cf430ed5b365da2dbaf](https://stellar.expert/explorer/testnet/tx/85fd3435a8d4686666f2c5100eea9e75161c560412493cf430ed5b365da2dbaf) |
| Deploy Factory (`admin`, `vault_wasm_hash`) | [7ec68c5c1c2fc8270ecf3094677a81419a254085eae7129bbb95230b041dcc00](https://stellar.expert/explorer/testnet/tx/7ec68c5c1c2fc8270ecf3094677a81419a254085eae7129bbb95230b041dcc00) |
| Primary Seller creates Vault 0 through Factory | [50cc6ae0118bd609768376c31453777bd1c538a8746614ce990fd779e9a55356](https://stellar.expert/explorer/testnet/tx/50cc6ae0118bd609768376c31453777bd1c538a8746614ce990fd779e9a55356) |
| Secondary Seller creates Vault 1 through Factory | [6a89d14d0c147d727e576cec30f0f89e2d3a37029f590d7322cebdd748a9e74e](https://stellar.expert/explorer/testnet/tx/6a89d14d0c147d727e576cec30f0f89e2d3a37029f590d7322cebdd748a9e74e) |
| Seller commits canonical x402 API SHA-256 on Vault 0 | [0298f57ac59200ae556ed9a10e27a22aeec8a42cef8ea22ad88008c30dcde75a](https://stellar.expert/explorer/testnet/tx/0298f57ac59200ae556ed9a10e27a22aeec8a42cef8ea22ad88008c30dcde75a) |

## Live On-Chain Security Guard Checks (Reverted as Expected)

| Safeguard Tested on Live Testnet | Result |
|---|---|
| `set_endpoint_commitment` while Note 1 is active | Rejected with `Error(Contract, #21)` (`EndpointLockedWhileActive`) |
| `transfer_shares` while Note 1 is still `Funding` | Rejected with `Error(Contract, #8)` (`NoteNotRepaying` — blocks refund double-dip) |
| `settle_default` immediately after `mark_delinquent` | Rejected with `Error(Contract, #22)` (`WorkoutNotEnded` — enforces 30-day workout) |

## Scenario 1: 4-Stage Payout Note (1,000 USDC -> 1,200 USDC Repaid)

Terms: raise `1,000 USDC`, repayment cap `1.20x` (`1,200 USDC`), take rate `20%`, `4` milestone stages (`250 USDC` per stage), funding window `7d`, term `30d`.

| Step | On-Chain Result | Transaction |
|---|---|---|
| Seller opens 4-stage Note 1 (`open_note_staged`) | Note 1 opened (`4 x 250 USDC` stages) | [df6a9c7b8e00c9f4761941a9cebd9314e5f4190358d321a3ab0112010bcc7a97](https://stellar.expert/explorer/testnet/tx/df6a9c7b8e00c9f4761941a9cebd9314e5f4190358d321a3ab0112010bcc7a97) |
| Backer A buys `600 USDC` | Held in vault escrow | [8441f5b409f6a868cb1837565b43b0978d5137ff00d63560d36c10b518137cf6](https://stellar.expert/explorer/testnet/tx/8441f5b409f6a868cb1837565b43b0978d5137ff00d63560d36c10b518137cf6) |
| Backer B buys `400 USDC` (fills Note 1) | **Stage 1 (`250 USDC`) released to seller; `750 USDC` locked in vault escrow** | [80e264adb8fefc4d924e512879e8b3dbb6dcc9b0d80a9216425a3bf734860f43](https://stellar.expert/explorer/testnet/tx/80e264adb8fefc4d924e512879e8b3dbb6dcc9b0d80a9216425a3bf734860f43) |
| Payer 1 calls `pay(1,250 USDC)` | `250` to backers, `1,000` to seller + **Stage 2 (`250 USDC`) unlocked automatically** | [27a8e11fbff398ceaa48275111795b52edeab1d9af9831f3261160b0ce457a48](https://stellar.expert/explorer/testnet/tx/27a8e11fbff398ceaa48275111795b52edeab1d9af9831f3261160b0ce457a48) |
| Payer 2 sends `500 USDC` direct SAC `transfer` to Vault | Direct x402-style inflow to vault | [f0d161b05f489bde8fefd61aa250d5d268f80aa8b27a63bbddd870899fdc5db6](https://stellar.expert/explorer/testnet/tx/f0d161b05f489bde8fefd61aa250d5d268f80aa8b27a63bbddd870899fdc5db6) |
| Permissionless `sync()` routes direct transfer | `100` to backers, `400` to seller (`repaid = 350`) | [2924aab8de459ae2398ac7ede47936754ec665db0574e572fd7493fb7470150a](https://stellar.expert/explorer/testnet/tx/2924aab8de459ae2398ac7ede47936754ec665db0574e572fd7493fb7470150a) |
| Backer A transfers `300 USDC` shares to Backer C (`Repaying`) | Future repayments follow shares | [ae97f12280e886d963b816691de0867d56e655206dfc22f4378d82a216763c83](https://stellar.expert/explorer/testnet/tx/ae97f12280e886d963b816691de0867d56e655206dfc22f4378d82a216763c83) |
| Payer 1 calls `pay(1,000 USDC)` | `200` to backers (`repaid = 550`) + **Stage 3 (`250 USDC`) unlocked automatically** | [ae2a343ba7752a7348eb99b95eeefe5ef7fbbf37f5308718314ba9b323482967](https://stellar.expert/explorer/testnet/tx/ae2a343ba7752a7348eb99b95eeefe5ef7fbbf37f5308718314ba9b323482967) |
| Payer 2 calls `pay(3,250 USDC)` | `650` to backers (hits `1,200` cap) + **Stage 4 (`250 USDC`) unlocked; Note 1 `Repaid`** | [91ebf82c6e9913d230b9ac79f96e1514976788606b062b899ed708e55bf9f159](https://stellar.expert/explorer/testnet/tx/91ebf82c6e9913d230b9ac79f96e1514976788606b062b899ed708e55bf9f159) |
| Backer A claims Note 1 | `465.00 USDC` | [b882ecea86b421aff8606e6ca48455711352c73062a8cf1584dd38da47693ad5](https://stellar.expert/explorer/testnet/tx/b882ecea86b421aff8606e6ca48455711352c73062a8cf1584dd38da47693ad5) |
| Backer B claims Note 1 | `480.00 USDC` | [a7467613ffaeffdeaa4177ce7210086c96bc710902078cad219c82818bbfb643](https://stellar.expert/explorer/testnet/tx/a7467613ffaeffdeaa4177ce7210086c96bc710902078cad219c82818bbfb643) |
| Backer C claims Note 1 | `255.00 USDC` | [05e5dbd5f33a563a1a8935ccf27295eb41e8b2a0a722f6b0ffe6b9f10b42cbff](https://stellar.expert/explorer/testnet/tx/05e5dbd5f33a563a1a8935ccf27295eb41e8b2a0a722f6b0ffe6b9f10b42cbff) |

Total claimed: `465 + 480 + 255 = 1,200.00 USDC` (exact cap). Vault balance returned to `0`.

## Scenario 2: Cancelled Note & Refund (Note 2)

| Step | On-Chain Result | Transaction |
|---|---|---|
| Seller opens 2-stage Note 2 (`500 USDC`, `1.10x`, `25%`) | Note id 2 | [56607bbb840f14a2516e22cbc39a4ba460ae3fafafeb406ce1769f5b4ded2ac1](https://stellar.expert/explorer/testnet/tx/56607bbb840f14a2516e22cbc39a4ba460ae3fafafeb406ce1769f5b4ded2ac1) |
| Backer C buys `200 USDC` | Held in escrow | [4b8c530397a3c609e26e4c03f4922d96ee55d117200c45f074502f43f29fcf2c](https://stellar.expert/explorer/testnet/tx/4b8c530397a3c609e26e4c03f4922d96ee55d117200c45f074502f43f29fcf2c) |
| Seller cancels Note 2 | Status `Cancelled` | [7326d32c70fe15750a5383c54c1c764905246928790e64efbfdc7c7b81998112](https://stellar.expert/explorer/testnet/tx/7326d32c70fe15750a5383c54c1c764905246928790e64efbfdc7c7b81998112) |
| Backer C claims refund | `200.00 USDC` returned | [e523764ef0c3770556423a560f56079c693b1370742419958dd3b042a35f9bf0](https://stellar.expert/explorer/testnet/tx/e523764ef0c3770556423a560f56079c693b1370742419958dd3b042a35f9bf0) |

## Scenario 3: Live Active 4-Stage Showcase Note (Note 3 on `accrua.ovlelab.com`)

Terms: raise `200 USDC`, cap `1.20x` (`240 USDC`), take rate `20%`, `60d` term, `4` stages (`50 USDC` each).

| Step | On-Chain Result | Transaction |
|---|---|---|
| Seller opens 4-stage Note 3 | Note id 3 (`4 x 50 USDC` stages) | [be80ef091568e15ec2aca6003c62414527089cac0c13f724d751eedb2f8bd7ea](https://stellar.expert/explorer/testnet/tx/be80ef091568e15ec2aca6003c62414527089cac0c13f724d751eedb2f8bd7ea) |
| Backer A buys `120 USDC` | Held in escrow | [c72f2b6720eb53d80c82e19b5b4d3826fb6876a18bb3e510998a98fa27bc0af4](https://stellar.expert/explorer/testnet/tx/c72f2b6720eb53d80c82e19b5b4d3826fb6876a18bb3e510998a98fa27bc0af4) |
| Backer B buys `80 USDC` (fills Note 3) | Stage 1 (`50 USDC`) released; `150 USDC` locked in vault escrow | [07ee47de1494886aeaa09431d26c71e35806bfa6ca1239f1928f6eb84e6722f1](https://stellar.expert/explorer/testnet/tx/07ee47de1494886aeaa09431d26c71e35806bfa6ca1239f1928f6eb84e6722f1) |
| Payer 1 calls `pay(5 USDC)` | `1.00 USDC` to backers, `4.00 USDC` to seller | [af969878be358357ac979e9d53ecbeba4dcb15bfb71a7ade5918d4f8f07b2247](https://stellar.expert/explorer/testnet/tx/af969878be358357ac979e9d53ecbeba4dcb15bfb71a7ade5918d4f8f07b2247) |
| Payer 2 calls `pay(5 USDC)` | `1.00 USDC` to backers, `4.00 USDC` to seller | [1a5ef8fd2786e792fac9643cb1f39985cb69e57dba502a4ab6dcbfee63576313](https://stellar.expert/explorer/testnet/tx/1a5ef8fd2786e792fac9643cb1f39985cb69e57dba502a4ab6dcbfee63576313) |

## Scenario 4 (Vault 1): Staged Delinquency, Locked Principal Return & 30-Day Workout Lock

Terms on Secondary Vault (`CDI3CDPPMPMTEGT4FYAKHFDHAKZNYYJ3K75D3RYUO2AIOZTHQQO3BERK`): raise `100 USDC`, cap `1.20x`, take rate `20%`, `45s` term, `4` stages (`25 USDC` each).

| Step | On-Chain Result | Transaction |
|---|---|---|
| Seller 2 opens 4-stage Note 1 (`45s` term) | Note id 1 (`4 x 25 USDC` stages) | [d4a3dd70f42ff7dff028eceb0fc3cbedc3fe9110bdd40053b3e77f0f7f035aca](https://stellar.expert/explorer/testnet/tx/d4a3dd70f42ff7dff028eceb0fc3cbedc3fe9110bdd40053b3e77f0f7f035aca) |
| Backer A buys `100 USDC` (fills Note 1) | Stage 1 (`25 USDC`) released; **`75 USDC` locked in escrow** | [46404359d73ccefe1798f0196a1f511d4b54edd1edc9f044b411dc0e2a907c1c](https://stellar.expert/explorer/testnet/tx/46404359d73ccefe1798f0196a1f511d4b54edd1edc9f044b411dc0e2a907c1c) |
| Payer 1 calls `pay(50 USDC)` before term ends | `10` to backers, `40` to seller2 (Stage 2 stays locked) | [197ced3bde16cc273aff075804c728028b4025778c4394a9455ce8406867a479](https://stellar.expert/explorer/testnet/tx/197ced3bde16cc273aff075804c728028b4025778c4394a9455ce8406867a479) |
| Permissionless `mark_delinquent(1)` after `45s` term | **`LockedPrincipalReturned`: `75.00 USDC` returned pro-rata to Backer A** (`repaid = 85.00`); `settle_default` locked for 30 days (`#22`) | [576c6a9d9f640c2d0ac29dbb4275e8356f0e139ccf3a15c808c168f0993be727](https://stellar.expert/explorer/testnet/tx/576c6a9d9f640c2d0ac29dbb4275e8356f0e139ccf3a15c808c168f0993be727) |
| Payer 2 calls `pay(20 USDC)` while `Delinquent` | `10.00 USDC` (`50%` stepped-up rate) to backers, `10.00 USDC` to seller2 | [3f9b94507a17fc078263ae49afb2c4cd479c664a8509dd030f9543846af68564](https://stellar.expert/explorer/testnet/tx/3f9b94507a17fc078263ae49afb2c4cd479c664a8509dd030f9543846af68564) |
| Backer A claims Note 1 | **`95.00 USDC` recovered** (`10` pre-term + `75` locked principal + `10` workout); Vault 1 balance `0` | [05997f15613b2b6b071aa8fa86caebb7a9929f74defe419d512d106fae5dc36f](https://stellar.expert/explorer/testnet/tx/05997f15613b2b6b071aa8fa86caebb7a9929f74defe419d512d106fae5dc36f) |

## Final Primary Vault On-Chain State

- Notes opened: `3` (`1` repaid, `1` cancelled, `1` active 4-stage `Repaying` showcase note, `0` defaulted).
- Lifetime revenue routed through Vault 0: `6,010.00 USDC` across `6` payments (`1,202.00 USDC` to backers, `4,808.00 USDC` to seller).
- Active Note 3 holds `152.00 USDC` (`150.00 USDC` locked principal stages 2–4 + `2.00 USDC` unclaimed backer yield).
