"use client";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHead } from "../PageHead";
import { useOverview } from "../useOverview";
import { buildAndSend, useWallet } from "../WalletProvider";
import { CANONICAL_API_URL, FACTORY_ID, USDC_SAC_ID, VAULT_ID } from "@/lib/config";
import { contractUrl, short, txUrl } from "@/lib/types";

interface AuditCheck {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

interface AuditResponse {
  endpointUrl: string;
  challengeUrl: string | null;
  targetVault: string;
  computedSha256: string;
  onChainCommitment: string | null;
  observedPayTo: string | null;
  observedAsset: string | null;
  observedAmount: string | null;
  passed: boolean;
  checks: AuditCheck[];
  error?: string;
}

type CodeTab = "nextjs" | "express" | "agent" | "manifest";

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input.trim());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function IntegrateView() {
  const wallet = useWallet();
  const { data, refresh } = useOverview(20000);
  const vaults = useMemo(() => data?.vaults ?? [], [data]);
  const myVault = useMemo(
    () => (wallet.address ? vaults.find((v) => v.seller === wallet.address) ?? null : null),
    [wallet.address, vaults],
  );

  const [apiUrl, setApiUrl] = useState(CANONICAL_API_URL);
  const [vaultId, setVaultId] = useState(VAULT_ID);
  const [priceUsdc, setPriceUsdc] = useState("1.00");
  const [hash, setHash] = useState("44ed0deb55672342153a26571f793f2990b1eb80eb84bd6fe6a783a5483d0e60");
  const [tab, setTab] = useState<CodeTab>("nextjs");
  const [copied, setCopied] = useState(false);

  const [auditBusy, setAuditBusy] = useState(false);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [auditErr, setAuditErr] = useState<string | null>(null);

  const [commitBusy, setCommitBusy] = useState(false);
  const [commitMsg, setCommitMsg] = useState<{ kind: "ok" | "err"; text: string; hash?: string } | null>(null);

  // Keep default vaultId aligned with the Primary x402 vault so the initial live
  // audit matches the displayed input; users with their own vault can click "Use My Vault".

  useEffect(() => {
    let alive = true;
    const normalized = (() => {
      try {
        const u = new URL(apiUrl.trim());
        return u.origin + u.pathname;
      } catch {
        return apiUrl.trim();
      }
    })();
    if (normalized && typeof crypto !== "undefined" && crypto.subtle) {
      sha256Hex(normalized).then((h) => {
        if (alive) setHash(h);
      });
    }
    return () => {
      alive = false;
    };
  }, [apiUrl]);

  const priceStroops = useMemo(() => {
    const n = Number(priceUsdc);
    if (!isFinite(n) || n <= 0) return "10000000";
    return BigInt(Math.round(n * 1e7)).toString();
  }, [priceUsdc]);

  const canonical = useMemo(() => {
    try {
      const u = new URL(apiUrl.trim());
      return u.origin + u.pathname;
    } catch {
      return apiUrl.trim() || CANONICAL_API_URL;
    }
  }, [apiUrl]);

  async function runAudit(simulateDiversion = false) {
    setAuditBusy(true);
    setAuditErr(null);
    try {
      const r = await fetch("/api/verify-endpoint", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          endpointUrl: apiUrl.trim(),
          vaultId: vaultId.trim(),
          simulateDiversion,
        }),
      });
      const j = (await r.json()) as AuditResponse;
      if (!r.ok) throw new Error(j.error ?? "Audit failed");
      setAudit(j);
    } catch (e) {
      setAuditErr(e instanceof Error ? e.message : "Could not verify endpoint");
    } finally {
      setAuditBusy(false);
    }
  }

  // Run initial live self-audit once on mount so judges see live verification immediately
  useEffect(() => {
    runAudit(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function commitOnChain() {
    setCommitMsg(null);
    const addr = wallet.address;
    if (!addr) {
      wallet.openModal();
      return;
    }
    setCommitBusy(true);
    try {
      const res = await buildAndSend(wallet.sign, {
        source: addr,
        target: "vault",
        vault: vaultId.trim(),
        method: "set_endpoint_commitment",
        args: { origin_hash: hash },
      });
      setCommitMsg({
        kind: "ok",
        text: "On-chain endpoint commitment saved to your Soroban Vault.",
        hash: res.hash,
      });
      await refresh();
      await runAudit(false);
    } catch (e) {
      setCommitMsg({
        kind: "err",
        text: e instanceof Error ? e.message : "Could not commit endpoint hash",
      });
    } finally {
      setCommitBusy(false);
    }
  }

  const codeSnippets: Record<CodeTab, string> = {
    nextjs: `// app/api/x402/your-endpoint/route.ts
import { createNextPaywall } from "@accrua/x402";

const withPaywall = createNextPaywall({
  canonicalUrl: "${canonical}",
  vaultId: "${vaultId}",
  asset: "${USDC_SAC_ID}",
  priceStroops: "${priceStroops}", // $${Number(priceUsdc || 1).toFixed(2)} USDC
  areFeesSponsored: true,
});

export const GET = withPaywall(async () => {
  return Response.json({ ok: true, data: "Paid API response" });
});`,

    express: `// server.ts
import express from "express";
import { createExpressPaywall, buildManifest } from "@accrua/x402";

const app = express();

app.get("/.well-known/accrua-x402.json", (_req, res) => {
  res.json(buildManifest({
    canonicalUrl: "${canonical}",
    vaultId: "${vaultId}",
    factoryId: "${FACTORY_ID}",
    asset: "${USDC_SAC_ID}",
    priceStroops: "${priceStroops}",
  }));
});

app.get("/api/x402/data", createExpressPaywall({
  canonicalUrl: "${canonical}",
  vaultId: "${vaultId}",
  asset: "${USDC_SAC_ID}",
  priceStroops: "${priceStroops}",
}), (_req, res) => res.json({ signal: "verified x402 payload" }));`,

    agent: `// AI Agent Client (MCP / LangChain / Node 20+)
import { createAccruaAgentFetch } from "@accrua/x402";
import { wrapFetchWithPayment } from "@x402/fetch";

const agentFetch = createAccruaAgentFetch({
  policy: {
    vaultId: "${vaultId}",
    asset: "${USDC_SAC_ID}",
    maxAmountStroops: "${priceStroops}", // spend ceiling guard
    expectedCommitmentSha256: "${hash}",
  },
  paidFetch: wrapFetchWithPayment(fetch, x402Client),
});

// Refuses to sign USDC if payTo != vaultId or price exceeds cap ($0.00 spent)
const res = await agentFetch("${canonical}");
console.log(await res.json());`,

    manifest: `// Publish at /.well-known/accrua-x402.json
${JSON.stringify(
  {
    protocol: "accrua-x402-v2",
    network: "stellar:testnet",
    canonicalUrl: canonical,
    endpointSha256: hash,
    factoryId: FACTORY_ID,
    vaultId,
    asset: USDC_SAC_ID,
    priceStroops,
  },
  null,
  2,
)}

# Verify live from any terminal (Node 20+, zero install):
node examples/ai-agent-demo.mjs`,
  };

  function copyCode() {
    navigator.clipboard?.writeText(codeSnippets[tab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Developer SDK · @accrua/x402"
        title="Connect Your API"
        sub="Bind any HTTP 402 API to a Stellar Soroban Revenue Vault in 5 lines of TypeScript, commit its SHA-256 on-chain, and audit routing integrity live."
      />

      <div className="wrap mt-8 grid gap-6 sm:mt-12 lg:grid-cols-12">
        {/* Left: Interactive Configurator + On-Chain Commitment + Live Auditor */}
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div className="soft-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">Configure Endpoint &amp; Vault</span>
              <a
                href={contractUrl(vaultId)}
                target="_blank"
                rel="noreferrer"
                className="mono inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#116b45] hover:underline"
              >
                {short(vaultId, 6, 4)} <ExternalLink size={11} />
              </a>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mono block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  Canonical HTTPS Endpoint URL
                </label>
                <input
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://your-api.com/api/x402/inference"
                  className="mono mt-1.5 w-full rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2.5 text-[13px] text-[var(--ink)] outline-none focus:border-[#0f1110]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="mono block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                      Soroban Vault Contract ID (C...)
                    </label>
                    {myVault && vaultId !== myVault.id && (
                      <button
                        type="button"
                        onClick={() => setVaultId(myVault.id)}
                        className="mono text-[11px] font-semibold text-[#116b45] hover:underline"
                      >
                        Use My Vault ({short(myVault.id, 4, 4)})
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={vaultId}
                    onChange={(e) => setVaultId(e.target.value.trim())}
                    className="mono mt-1.5 w-full rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2.5 text-[12px] text-[var(--ink)] outline-none focus:border-[#0f1110]"
                  />
                </div>
                <div>
                  <label className="mono block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Price (USDC)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={priceUsdc}
                    onChange={(e) => setPriceUsdc(e.target.value)}
                    className="mono mt-1.5 w-full rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2.5 text-[13px] text-[var(--ink)] outline-none focus:border-[#0f1110]"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-3.5">
                <p className="mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  Computed SHA-256 Endpoint Commitment (BytesN&lt;32&gt;)
                </p>
                <p className="mono mt-1 break-all text-[12px] font-semibold text-[#116b45]">{hash}</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => runAudit(false)}
                  disabled={auditBusy}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0f1110] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1e2421] disabled:opacity-60"
                >
                  {auditBusy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} className="text-[#d5f518]" />}
                  Verify Live Endpoint
                </button>
                <button
                  type="button"
                  onClick={() => runAudit(true)}
                  disabled={auditBusy}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-4 text-[12.5px] font-semibold text-[#b45309] transition-colors hover:bg-[#f59e0b]/20 disabled:opacity-60 dark:text-[#fcd34d]"
                >
                  <ShieldAlert size={14} /> Test Rogue payTo
                </button>
                <button
                  type="button"
                  onClick={commitOnChain}
                  disabled={commitBusy}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--hair)] bg-[var(--surface)] px-4 text-[12.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[#0f1110] disabled:opacity-60"
                >
                  {commitBusy ? <Loader2 size={14} className="animate-spin" /> : <Lock size={13.5} />}
                  {wallet.address ? "Commit On-Chain" : "Connect to Commit"}
                </button>
              </div>

              {commitMsg && (
                <div
                  className={
                    "rounded-2xl border px-4 py-3 text-[13px] " +
                    (commitMsg.kind === "ok"
                      ? "border-[#10b981]/40 bg-[#10b981]/10 text-[#065f46] dark:text-[#6ee7b7]"
                      : "border-[#ef4444]/40 bg-[#ef4444]/10 text-[#991b1b] dark:text-[#fca5a5]")
                  }
                >
                  <p>{commitMsg.text}</p>
                  {commitMsg.hash && (
                    <a
                      href={txUrl(commitMsg.hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="mono mt-1 inline-flex items-center gap-1 text-[12px] font-semibold underline"
                    >
                      View Commit Tx ({short(commitMsg.hash, 8, 6)}) <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Live 4-Point Cryptographic Audit Report */}
          <div className="soft-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">Live Cryptographic Routing Audit</span>
              {audit && (
                <span
                  className={
                    "mono inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase " +
                    (audit.passed
                      ? "bg-[#10b981]/15 text-[#065f46] dark:text-[#6ee7b7]"
                      : "bg-[#ef4444]/15 text-[#991b1b] dark:text-[#fca5a5]")
                  }
                >
                  {audit.passed ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                  {audit.passed ? "4/4 Verified" : "Diversion / Mismatch Detected"}
                </span>
              )}
            </div>

            {auditErr && (
              <p className="mt-3 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-3.5 py-2.5 text-[13px] text-[#b91c1c]">
                {auditErr}
              </p>
            )}

            <AnimatePresence mode="wait">
              {audit ? (
                <motion.ul
                  key={audit.endpointUrl + String(audit.passed) + (audit.observedPayTo ?? "")}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 space-y-2.5"
                >
                  {audit.checks.map((c) => (
                    <li
                      key={c.key}
                      className={
                        "flex items-start gap-3 rounded-2xl border p-3.5 " +
                        (c.passed
                          ? "border-[#10b981]/30 bg-[#10b981]/[0.06]"
                          : "border-[#ef4444]/40 bg-[#ef4444]/[0.08]")
                      }
                    >
                      <span
                        className={
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full " +
                          (c.passed ? "bg-[#10b981] text-[#04221a]" : "bg-[#ef4444] text-white")
                        }
                      >
                        {c.passed ? <Check size={13} /> : <ShieldAlert size={13} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold text-[var(--ink)]">{c.label}</p>
                        <p className="mono mt-0.5 break-all text-[11.5px] text-[var(--grey)]">{c.detail}</p>
                      </div>
                    </li>
                  ))}
                </motion.ul>
              ) : (
                <p className="mt-4 text-[13.5px] text-[var(--grey)]">Running live Stellar Soroban &amp; x402 verification...</p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Copy-Paste SDK Code Studio */}
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div className="overflow-hidden rounded-[24px] border border-[var(--hair)] bg-[#0f1110] text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Code2 size={15} className="text-[#d5f518]" />
                {(
                  [
                    ["nextjs", "Next.js Seller"],
                    ["express", "Express Seller"],
                    ["agent", "AI Agent Guard"],
                    ["manifest", "Manifest & CLI"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={
                      "mono rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors " +
                      (tab === k ? "bg-[#d5f518] text-[#0d0e0d]" : "text-[#9aa49e] hover:text-white")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="mono inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#c7d1cb] hover:bg-white/20"
              >
                {copied ? <Check size={12} className="text-[#d5f518]" /> : <Copy size={12} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <pre className="mono overflow-x-auto p-4 text-[12px] leading-relaxed text-[#b8ebd0] sm:p-5">
              {codeSnippets[tab]}
            </pre>
          </div>

          <div className="soft-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-[#116b45]" />
              <h3 className="text-[16px] font-bold text-[var(--ink)]">Run the Standalone AI Agent Demo</h3>
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--grey)]">
              Any developer or judge can verify Accrua&apos;s live x402 manifest, Routing Guard diversion block, and real Stellar Testnet 80/20 settlement straight from a terminal with zero npm install:
            </p>
            <pre className="mono mt-3 overflow-x-auto rounded-2xl bg-[#0f1110] p-4 text-[12px] leading-relaxed text-[#d5f518]">
{`git clone https://github.com/xElvolution/accrua.git
node accrua/examples/ai-agent-demo.mjs --live-pay`}
            </pre>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-[12.5px] text-[var(--grey)]">
              <span className="inline-flex items-center gap-1.5">
                <Wallet size={13} className="text-[#116b45]" /> Rejects personal <code>G...</code> wallets at config time
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-[#116b45]" /> Enforces per-call USDC spend ceiling
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
