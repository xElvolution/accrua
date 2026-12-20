# Accrua on Stellar testnet

Network: Stellar testnet (Protocol 30), run on Sun Dec 20 2026, 1:40 PM to 1:46 PM PT.
Every hash below was re-checked against Horizon testnet and returned successful.

## Deployed contracts

| Item | Value |
|---|---|
| Accrua factory | [CBVDJDC7TL5IR3C2ZMKSTJR25PS3DMBKDKD36W3EOK6EGN5FCMRMV4PK](https://stellar.expert/explorer/testnet/contract/CBVDJDC7TL5IR3C2ZMKSTJR25PS3DMBKDKD36W3EOK6EGN5FCMRMV4PK) |
| Seller revenue vault (created by the factory) | [CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657](https://stellar.expert/explorer/testnet/contract/CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657) |
| Settlement asset: test USDC Stellar Asset Contract | [CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65](https://stellar.expert/explorer/testnet/contract/CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65) |
| USDC issuer | GDT7BO3T67KLDWRJWPGP67D6YSN6FISRWKH6HLGW6AUNE4QQDFYIL42M |
| Vault Wasm hash | 584c463e3007ab592f90e10bfa575b21a7cfe0d80f038c2777046126c11d45f3 |
| Factory Wasm hash | 3852406b1f97ffb02a8a4656ef5db2d119da19d9bdcfcbe1b5534d453cac6b44 |

The vault Wasm fetched back from testnet has the same sha256 as the local `stellar contract build` output.

## Accounts

| Role | Address |
|---|---|
| Deployer | GAGHJSRO7F3DCY3YIGGNQVCCGO7CKFQBXIJQSWLTXYT5KYQVECRSFAC5 |
| Factory admin | GDTIUVFDRVBPXOO2O4673REWPXPUZFVHTAPOROSVZKGE5CP3V2SWKVRO |
| Seller | GA4OFUYOAJ4HPRI7OZHP4TLUHNJBPZ4M2VTUWGZMAK6Z3THZBSEQM3AK |
| Backer A | GA32JUQQQMUPCVGBCBE5D5X4BKEO3VMCGEMW5GE4CF23THUA7D2PTJBG |
| Backer B | GBBXNUNQNMPTGYDHLLZNEJGE5LNKMJBDYMAJLV6HR64PQ5LINA4RYUKK |
| Backer C | GBDTJKL3EYKWUZ4LLVU6AAZWP47G5PSC72HGHSE6P6FW3YQ442UOXUEH |
| Payer 1 | GA6EDP7AMVGCLOLCP2KXTV4PPZPYLYJZG6B6OAPQYKFZG5CAJVIEAL2B |
| Payer 2 | GB6TTXSBZCT2D4UCQBFYXRTDA4JY45BEVA47ZJURQJMMW3MJSNJPSGLI |

Secret keys are not in this repo. They are kept outside it on the build machine.

## Deployment

| Step | Transaction |
|---|---|
| Deploy test USDC Stellar Asset Contract | [4c1ea479b6b72dccbf09d6856007c65d852c1d40e078b6c9a222020c0deee242](https://stellar.expert/explorer/testnet/tx/4c1ea479b6b72dccbf09d6856007c65d852c1d40e078b6c9a222020c0deee242) |
| Upload vault Wasm | [335104ebe6a02a0f34d139ad5ac6c03fad4ce4ebc26ef1b86a17ae35bcc7441d](https://stellar.expert/explorer/testnet/tx/335104ebe6a02a0f34d139ad5ac6c03fad4ce4ebc26ef1b86a17ae35bcc7441d) |
| Upload factory Wasm | [c76ab0403bd2ebd5bb24f9b8c376da7e6360922f201bd41cb61aa8cbd695bfee](https://stellar.expert/explorer/testnet/tx/c76ab0403bd2ebd5bb24f9b8c376da7e6360922f201bd41cb61aa8cbd695bfee) |
| Deploy factory (admin, vault Wasm hash) | [c0632c0b1ee2bea0db8aaf70432ef1bc3079f6d194db4cf5a7bed66351aa8554](https://stellar.expert/explorer/testnet/tx/c0632c0b1ee2bea0db8aaf70432ef1bc3079f6d194db4cf5a7bed66351aa8554) |
| Seller creates vault through factory | [a6cf8b74bb10e7cc6dcbbd4ab9e32805a455112e105cdc3b2d595a79e3797495](https://stellar.expert/explorer/testnet/tx/a6cf8b74bb10e7cc6dcbbd4ab9e32805a455112e105cdc3b2d595a79e3797495) |

## Scenario 1: note 1 runs from open to fully repaid

Terms: raise 1,000 USDC, repayment cap 1.20x (1,200 USDC), take rate 20%, funding window 7 days, term 30 days.

| Step | Result | Transaction |
|---|---|---|
| Seller opens note 1 | note id 1, cap 1,200 USDC | [aec0840e69a0829ff736d30e5436e4abbda6dbf3fba8df60c22205f062b14adf](https://stellar.expert/explorer/testnet/tx/aec0840e69a0829ff736d30e5436e4abbda6dbf3fba8df60c22205f062b14adf) |
| Backer A buys 600 USDC | held in escrow | [605d89140383d972357012d145b1a5a0e1a09806df0e88ccb24a0e229e2a7a01](https://stellar.expert/explorer/testnet/tx/605d89140383d972357012d145b1a5a0e1a09806df0e88ccb24a0e229e2a7a01) |
| Backer B buys 400 USDC | note fills, 1,000 USDC advance sent to seller | [817de68dd8c344ad90793d590e30a757f560dedbb30da08d18d1fc2cfe83df64](https://stellar.expert/explorer/testnet/tx/817de68dd8c344ad90793d590e30a757f560dedbb30da08d18d1fc2cfe83df64) |
| Payer 1 pays 500 USDC with `pay` | 100 to backers, 400 to seller | [da15d21e74e53121507dce82329c918053f5dab296342f02de7e5ce46e0f953a](https://stellar.expert/explorer/testnet/tx/da15d21e74e53121507dce82329c918053f5dab296342f02de7e5ce46e0f953a) |
| Payer 2 sends 250 USDC straight to the vault address | lands as a plain SAC transfer | [5672a990c7828c515474e4cb3bc4ad535b06d9bfab456894c13a7251fb86dd5c](https://stellar.expert/explorer/testnet/tx/5672a990c7828c515474e4cb3bc4ad535b06d9bfab456894c13a7251fb86dd5c) |
| Anyone calls `sync` | 50 to backers, 200 to seller | [20ca49d7fc881b045e6d1704b8a8fb709a6c512eda26e0d1c482719e08c47e80](https://stellar.expert/explorer/testnet/tx/20ca49d7fc881b045e6d1704b8a8fb709a6c512eda26e0d1c482719e08c47e80) |
| Backer A transfers 300 USDC of shares to backer C | future repayment follows the shares | [ba602053186eb3a0b96ce3e63edcd8c26d97a175d4d97b5e9c18d14e6461099c](https://stellar.expert/explorer/testnet/tx/ba602053186eb3a0b96ce3e63edcd8c26d97a175d4d97b5e9c18d14e6461099c) |
| Payer 1 pays 1,000 USDC | 200 to backers, 800 to seller | [a83e8525cf10b21dabc60f9b8066e7cfd08bbe4377bab8b1511d83b5c866a9c0](https://stellar.expert/explorer/testnet/tx/a83e8525cf10b21dabc60f9b8066e7cfd08bbe4377bab8b1511d83b5c866a9c0) |
| Seller pays the vault 100 USDC itself | recorded as self paid revenue | [e30ec1debfba00d6a22d8af6fa472b261aa87a95e44ab497fc017ce25ea59e20](https://stellar.expert/explorer/testnet/tx/e30ec1debfba00d6a22d8af6fa472b261aa87a95e44ab497fc017ce25ea59e20) |
| Backer A claims | 156 USDC | [1a9fbc770fd10ce02d50f44e7e9161485ba8cc7c5b424939ae8972a7a9d50cb3](https://stellar.expert/explorer/testnet/tx/1a9fbc770fd10ce02d50f44e7e9161485ba8cc7c5b424939ae8972a7a9d50cb3) |
| Payer 1 pays 4,150 USDC | 830 to backers, note reaches the 1,200 cap and closes as repaid | [bc9c6620b84a05f11076c1e031d65e8ed18d3e48ed7dfbf0a8dd7f6b5643429e](https://stellar.expert/explorer/testnet/tx/bc9c6620b84a05f11076c1e031d65e8ed18d3e48ed7dfbf0a8dd7f6b5643429e) |
| Payer 2 pays 50 USDC after close | all 50 goes to the seller | [0d123826db1fcd76c1ce5d9fb308e3a992ac7427dba6c6564638ed95e9d1dbed](https://stellar.expert/explorer/testnet/tx/0d123826db1fcd76c1ce5d9fb308e3a992ac7427dba6c6564638ed95e9d1dbed) |
| Backer B claims | 480 USDC | [382ad445296538168711b8e910e9aab27f873732a88bf3fbcbc8d9514759fd26](https://stellar.expert/explorer/testnet/tx/382ad445296538168711b8e910e9aab27f873732a88bf3fbcbc8d9514759fd26) |
| Backer C claims | 315 USDC | [10ada492fe13dcd72f96fa6bffc050aad77ac14d91baf986450901c4155ee06f](https://stellar.expert/explorer/testnet/tx/10ada492fe13dcd72f96fa6bffc050aad77ac14d91baf986450901c4155ee06f) |
| Backer A claims the rest | 249 USDC | [ce6142a59d804768d6bf61d358c201f5995f686bb7acf76a3423a2277c978237](https://stellar.expert/explorer/testnet/tx/ce6142a59d804768d6bf61d358c201f5995f686bb7acf76a3423a2277c978237) |

Backers received 405 (A) + 480 (B) + 315 (C) = 1,200 USDC, exactly the cap on 1,000 USDC raised. Vault balance ended at 0.

## Scenario 2: note 2 cancelled while funding

| Step | Result | Transaction |
|---|---|---|
| Seller opens note 2 (raise 500 USDC, cap 1.10x, take 25%) | note id 2 | [286b10bab74420d93f2dea2324b2cb71c841d361964d0c483e2f57889557b541](https://stellar.expert/explorer/testnet/tx/286b10bab74420d93f2dea2324b2cb71c841d361964d0c483e2f57889557b541) |
| Backer C buys 200 USDC | held in escrow | [d748f0c4836b6fc5324d912b163c0e912d20cd7dde9fcbbe851cb5b73727ea0f](https://stellar.expert/explorer/testnet/tx/d748f0c4836b6fc5324d912b163c0e912d20cd7dde9fcbbe851cb5b73727ea0f) |
| Seller cancels note 2 | status cancelled | [d5bc65dfded7285aebf299f1d7781a626e34520ecb9cc86267205a7ba4ae5284](https://stellar.expert/explorer/testnet/tx/d5bc65dfded7285aebf299f1d7781a626e34520ecb9cc86267205a7ba4ae5284) |
| Backer C refunds | 200 USDC returned | [829479d20b01053e2b27a9cfc809b2b302601412e63808034921e1607a69d624](https://stellar.expert/explorer/testnet/tx/829479d20b01053e2b27a9cfc809b2b302601412e63808034921e1607a69d624) |

## Scenario 3: note 3 misses its term and is flagged delinquent

Terms: raise 100 USDC, cap 1.30x, take rate 20%, term 60 seconds so the term end could be reached on testnet.

| Step | Result | Transaction |
|---|---|---|
| Seller opens note 3 | note id 3 | [33752aee8e3052ee1a64f1e44d309799aaff4c14156cd4b616ba21902f1c11cf](https://stellar.expert/explorer/testnet/tx/33752aee8e3052ee1a64f1e44d309799aaff4c14156cd4b616ba21902f1c11cf) |
| Backer A buys 100 USDC | note fills, advance to seller | [d76222c557869f9db9714c21f4d0c7f8f312ad32c974afcdca680c774a6f221d](https://stellar.expert/explorer/testnet/tx/d76222c557869f9db9714c21f4d0c7f8f312ad32c974afcdca680c774a6f221d) |
| Payer 2 pays 50 USDC | 10 to backers, 40 to seller | [07f0cfd539e8d41e19a4725c8f0ff4a9750f4e26082771128553b3af8f4afeb4](https://stellar.expert/explorer/testnet/tx/07f0cfd539e8d41e19a4725c8f0ff4a9750f4e26082771128553b3af8f4afeb4) |
| Payer 1 pays 40 USDC before the term ended | 8 to backers at the normal 20% | [0282f7d5b702f65ee37ef33dc9d706da9b44ba43541631325130673d4b93f0fc](https://stellar.expert/explorer/testnet/tx/0282f7d5b702f65ee37ef33dc9d706da9b44ba43541631325130673d4b93f0fc) |
| Backer A claims | 18 USDC | [a25cd902353cd22242a21a545d985ec988df92fbd8879369c2a98af339d1b580](https://stellar.expert/explorer/testnet/tx/a25cd902353cd22242a21a545d985ec988df92fbd8879369c2a98af339d1b580) |
| Anyone flags note 3 delinquent after the term | status delinquent | [397bdf60714d079f783204c6133dd2bbbf4a4c72220fdcc07bd0732cb9afc28a](https://stellar.expert/explorer/testnet/tx/397bdf60714d079f783204c6133dd2bbbf4a4c72220fdcc07bd0732cb9afc28a) |
| Payer 1 pays 40 USDC while delinquent | 20 to backers at the stepped up 50%, 20 to seller | [35555b26f0d996ec79ee060f757cf79f664133c5cc3947731f51cd3fa1c1b7f5](https://stellar.expert/explorer/testnet/tx/35555b26f0d996ec79ee060f757cf79f664133c5cc3947731f51cd3fa1c1b7f5) |
| Backer A claims | 20 USDC | [6b8eaf55d06b180e25d9c260fa86ce04b677f47f856cbd2634b10ceb0b2b569e](https://stellar.expert/explorer/testnet/tx/6b8eaf55d06b180e25d9c260fa86ce04b677f47f856cbd2634b10ceb0b2b569e) |
| Seller settles note 3 as defaulted | status defaulted, vault free for a new note | [228350d2d034840e6190c9ccb48d0bbb7da7eef99f62fbd7bd7a25d286c2ef45](https://stellar.expert/explorer/testnet/tx/228350d2d034840e6190c9ccb48d0bbb7da7eef99f62fbd7bd7a25d286c2ef45) |

## Final on-chain state

- Notes opened 3, repaid 1, defaulted 1, cancelled 1.
- Lifetime revenue routed through the vault: 6,180 USDC across 9 payments.
- Lifetime to backers: 1,238 USDC. Lifetime to seller: 4,942 USDC.
- Vault balance: 0.

Raw run log with return values: `deployments/testnet_runs.log`.
