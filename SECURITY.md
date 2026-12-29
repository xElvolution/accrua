# Security Policy

## Audit Status & Scope

Accrua smart contracts (`contracts/factory` and `contracts/vault`) are currently **audit-ready and deployed on Stellar Testnet only**. Do not deploy Accrua to Stellar Mainnet with real user funds until an independent Soroban security audit has been completed.

### In Scope
- `contracts/vault`: escrow accounting (`accounted_balance`), staged principal release (`open_note_staged`), O(1) share/claim math, delinquency step-up and 30-day workout lock, and on-chain `endpoint_commitment` locking.
- `contracts/factory`: deterministic vault deployment and admin Wasm upgrade authorization.
- `packages/accrua-x402`: seller paywall `C...` contract validation and AI-agent pre-signing Routing Guard (`verifyPaymentChallenge`, `createAccruaAgentFetch`).
- `web/src/app/api/`: SSRF protections in `/api/verify-endpoint`, transaction builder parameter validation in `/api/tx/build`, and x402 verification/settlement handling.

### Known Economic Threat-Model Boundaries (Out of Scope for Bug Reports)
As documented in [`README.md`](README.md), Accrua reduces rather than eliminates two inherent credit risks in uncollateralized revenue-based financing:
1. **First-tranche default:** A malicious builder can withdraw Stage 1 principal on a newly funded note and cease operating (staged payouts cap unrecovered principal to 1 stage rather than 100%).
2. **Off-rail customer migration:** A builder can attempt to migrate customers to an unrelated domain or payment rail outside x402 (Layer 1 Routing Guard blocks diverted `payTo` headers on committed endpoints, while staging bounds loss).

## Supported Versions

| Version | Supported |
|---|---|
| `v2.x` (`main`) | Yes (Stellar Testnet) |
| `v1.x` | No |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report potential issues privately through either channel:
- **GitHub Security Advisories:** Use the "Report a vulnerability" button in the repository's **Security** tab.
- **Email:** Send details (affected file/contract, reproduction steps, impact, and suggested fix if known) to **elvolution@ovlelab.com**.

We aim to acknowledge reports within 48 hours and provide a remediation timeline within 5 business days.
