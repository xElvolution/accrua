"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check, Copy, Loader2, Play, ShieldAlert, ShieldCheck, Terminal, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { useWallet } from "../WalletProvider";
import { short, txUrl, usdc, type NoteView } from "@/lib/types";

interface Step { key: string; label: string; status: number | null; txHash: string | null; detail: string; at: number }
interface Route { noteId: number; amount: string; toBackers: string; toSeller: string }
interface SimResult {
  blocked?: boolean;
  guardReason?: string;
  expectedVault?: string;
  observedPayTo?: string | null;
  payer: string;
  required: { accepts?: { amount: string; payTo: string; asset: string; network: string }[] } | null;
  settlement: { success: boolean; transaction?: string; payer?: string } | null;
  product: { product: string; brief: { pair: string; signal: string }[] } | null;
  route: Route | null;
  steps: Step[];
  before: { note: NoteView | null };
  after: { note: NoteView | null };
  error?: string;
}

type Phase = "idle" | "request" | "paying" | "routing" | "done" | "blocked" | "error";

const STAGES = [
  { key: "request", n: "01", t: "Request", d: "GET /api/x402/market-brief without payment header" },
  { key: "402", n: "02", t: "HTTP 402", d: "Gateway replies Payment Required with USDC price and payTo" },
  { key: "guard", n: "03", t: "Routing Guard", d: "Client verifies payTo matches committed Soroban Vault before signing" },
  { key: "paying", n: "04", t: "Stellar USDC", d: "Payer authorizes USDC, facilitator settles on Testnet" },
  { key: "routing", n: "05", t: "Vault Split", d: "Soroban sync() splits take rate to backers and rest to seller" },
];

function stageState(stage: string, phase: Phase, result: SimResult | null) {
  if (phase === "blocked") {
    if (stage === "request" || stage === "402") return "done";
    if (stage === "guard") return "blocked";
    return "todo";
  }
  const order = ["idle", "request", "paying", "routing", "done"];
  const idx = order.indexOf(phase);
  const sIdx = { request: 1, "402": 1, guard: 2, paying: 2, routing: 3 }[stage] ?? 0;
  if (phase === "done" && result) return "done";
  if (idx > sIdx) return "done";
  if (idx === sIdx) return "active";
  return "todo";
}

export function SimulatorView() {
  const { data, refresh } = useOverview(15000);
  const wallet = useWallet();
  const vault = data?.vaults[0];
  const liveNote = vault?.activeNote ? vault.notes.find((n) => n.id === vault.activeNote) ?? null : null;

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payer, setPayer] = useState<"1" | "2">("1");
  const [runs, setRuns] = useState<{ tx: string; route: Route | null; payer: string }[]>([]);
  const [walletMsg, setWalletMsg] = useState<string | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"challenge" | "settlement" | "payload">("challenge");
  const [copied, setCopied] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  async function run(simulateDiversion = false) {
    setError(null);
    setResult(null);
    setPhase("request");
    timers.current.push(setTimeout(() => setPhase((p) => (p === "request" ? "paying" : p)), 1100));
    try {
      const r = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payer, simulateDiversion }),
      });
      const j = (await r.json()) as SimResult;
      timers.current.forEach(clearTimeout);
      if (!r.ok) throw new Error(j.error ?? "Paid call failed");
      if (j.blocked) {
        setResult(j);
        setPhase("blocked");
        setInspectorTab("challenge");
        return;
      }
      setPhase("routing");
      setResult(j);
      await new Promise((res) => setTimeout(res, 750));
      setPhase("done");
      if (j.settlement?.transaction) {
        setRuns((prev) => [{ tx: j.settlement!.transaction!, route: j.route, payer: j.payer }, ...prev].slice(0, 6));
      }
      refresh();
    } catch (e) {
      timers.current.forEach(clearTimeout);
      setPhase("error");
      setError(e instanceof Error ? e.message : "Paid call failed");
    }
  }

  async function payWithWallet() {
    setWalletMsg(null);
    if (!wallet.address) {
      const a = await wallet.connect();
      if (!a) {
        setWalletMsg(
          wallet.installed === false
            ? "Freighter is not installed. Install it from freighter.app, or use the test payer."
            : "Connect Freighter to pay with your own wallet.",
        );
        return;
      }
    }
    setWalletBusy(true);
    try {
      const f = await import("@stellar/freighter-api");
      const { x402Client } = await import("@x402/core/client");
      const { wrapFetchWithPayment } = await import("@x402/fetch");
      const { ExactStellarScheme } = await import("@x402/stellar/exact/client");
      const address = wallet.address ?? (await f.getAddress()).address;
      const signer = {
        address,
        signAuthEntry: async (entryXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
          const r = await f.signAuthEntry(entryXdr, { networkPassphrase: opts?.networkPassphrase, address });
          if (r.error || !r.signedAuthEntry) throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
          return { signedAuthEntry: r.signedAuthEntry, signerAddress: r.signerAddress };
        },
        signTransaction: async (txXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
          const r = await f.signTransaction(txXdr, { networkPassphrase: opts?.networkPassphrase, address });
          if (r.error) throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
          return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress };
        },
      };
      const client = new x402Client().register("stellar:*", new ExactStellarScheme(signer));
      client.setSpendControls({
        allowedAssets: [{ network: "stellar:testnet", asset: "CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65" }],
      });
      const paidFetch = wrapFetchWithPayment(fetch, client);
      setWalletMsg("Routing Guard: verifying x402 payTo matches committed Soroban Vault...");
      const guardProbe = await fetch("/api/x402/market-brief", { cache: "no-store" });
      const prHeader = guardProbe.headers.get("payment-required");
      if (prHeader && vault?.id) {
        const parsed = JSON.parse(atob(prHeader)) as { accepts?: { payTo?: string }[] };
        const observedPayTo = parsed.accepts?.[0]?.payTo;
        if (observedPayTo && observedPayTo !== vault.id) {
          throw new Error(
            "Routing Guard blocked signing: payTo (" +
              short(observedPayTo, 6, 4) +
              ") does not match committed Soroban Vault (" +
              short(vault.id, 6, 4) +
              ").",
          );
        }
      }
      setWalletMsg("Routing Guard passed. Waiting for your signature in Freighter...");
      const res = await paidFetch("/api/x402/market-brief");
      if (!res.ok) {
        const t = await res.text();
        throw new Error("Payment was not accepted (" + res.status + "). " + t.slice(0, 140));
      }
      const hdr = res.headers.get("payment-response");
      const settle = hdr ? JSON.parse(atob(hdr)) : null;
      setWalletMsg("Settled. Routing the payment through the vault...");
      const s = await fetch("/api/tx/build", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: address, target: "vault", method: "sync" }),
      });
      const sb = await s.json();
      let syncHash: string | null = null;
      if (s.ok) {
        const signed = await wallet.sign(sb.xdr);
        const sub = await fetch("/api/tx/submit", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ xdr: signed }),
        });
        const sj = await sub.json();
        if (sub.ok) syncHash = sj.hash;
      }
      setWalletMsg(
        "Paid and routed. Settlement " +
          short(settle?.transaction ?? "", 8, 6) +
          (syncHash ? ", split " + short(syncHash, 8, 6) : ""),
      );
      refresh();
    } catch (e) {
      const m = e instanceof Error ? e.message : "Wallet payment failed";
      setWalletMsg(/trustline|balance/i.test(m) ? m + " Your wallet needs test USDC first; see Notes for funding steps." : m);
    } finally {
      setWalletBusy(false);
    }
  }

  const shownNote = phase === "done" && result?.after.note ? result.after.note : liveNote;
  const beforeNote = result?.before.note ?? null;
  const busy = phase === "request" || phase === "paying" || phase === "routing";

  const inspectorPayload =
    inspectorTab === "challenge"
      ? JSON.stringify(
          result?.required ?? {
            status: 402,
            accepts: [
              {
                scheme: "exact",
                network: "stellar:testnet",
                asset: "CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65",
                amount: "10000000",
                payTo: vault?.id ?? "SOROBAN_VAULT_ADDRESS",
              },
            ],
          },
          null,
          2,
        )
      : inspectorTab === "settlement"
      ? JSON.stringify(
          result?.settlement ?? {
            info: "Run a paid call to inspect the live Stellar Testnet settlement hash and vault sync receipt.",
          },
          null,
          2,
        )
      : JSON.stringify(
          result?.product ?? {
            product: "Accrua Market Brief (x402 gated)",
            info: "Unlocked automatically on HTTP 200 after USDC settles to the vault.",
          },
          null,
          2,
        );

  function copyInspector() {
    navigator.clipboard?.writeText(inspectorPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="x402 Revenue Terminal"
        title="Pay API"
        
        sub="Send a live $1.00 USDC payment to the metered Market Brief API and watch Stellar settle the 80/20 split in real time."
      />

      <div className="wrap mt-12 grid gap-6 lg:grid-cols-12">
        {/* Left: Dark Execution Terminal */}
        <div className="grid-dark island p-6 text-white md:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 p-1">
              {(["1", "2"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPayer(p)}
                  className={
                    "relative rounded-full px-4 py-2 text-[13px] font-semibold transition-colors " +
                    (payer === p ? "text-[#0d0e0d]" : "text-[#a6b4ac] hover:text-white")
                  }
                >
                  {payer === p && (
                    <motion.span
                      layoutId="payer-pill"
                      className="absolute inset-0 rounded-full bg-white"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">Testnet Account {p}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => run(true)}
                disabled={busy}
                className="inline-flex h-[46px] items-center gap-1.5 rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-4 text-[12.5px] font-semibold text-[#fcd34d] transition-colors hover:border-[#f59e0b] hover:bg-[#f59e0b]/20 disabled:opacity-50"
              >
                <ShieldAlert size={14} /> Test Diversion Guard
              </button>
              <div className="btn-group btn-group-dark">
                <button onClick={() => run(false)} disabled={busy} className="btn-lime btn-lime-on-dark disabled:opacity-70">
                  <span className="inline-flex items-center gap-2">
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={14} />}
                    {busy ? "Settling on Stellar..." : "Send $1.00 API Payment"}
                  </span>
                </button>
                <button onClick={() => run(false)} disabled={busy} className="btn-round" aria-label="Send paid call">
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Stage Pipeline */}
          <div className="mt-8 space-y-3">
            {STAGES.map((s) => {
              const st = stageState(s.key, phase, result);
              return (
                <div
                  key={s.key}
                  className={
                    "flex items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition-all duration-300 " +
                    (st === "done"
                      ? "border-[#10b981]/40 bg-[#10b981]/10"
                      : st === "blocked"
                        ? "border-[#ef4444]/60 bg-[#ef4444]/15"
                        : st === "active"
                          ? "border-[#d5f518] bg-[#d5f518]/10"
                          : "border-white/10 bg-white/[0.02]")
                  }
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={
                        "mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold " +
                        (st === "done"
                          ? "bg-[#10b981] text-[#04221a]"
                          : st === "blocked"
                            ? "bg-[#ef4444] text-white"
                            : st === "active"
                              ? "bg-[#d5f518] text-[#0d0e0d]"
                              : "bg-white/10 text-[#8b9890]")
                      }
                    >
                      {st === "done" ? <Check size={14} /> : st === "blocked" ? <ShieldAlert size={14} /> : s.n}
                    </span>
                    <div>
                      <p className="text-[14.5px] font-semibold text-white">{s.t}</p>
                      <p className="text-[12.5px] text-[#9aa49e]">{s.d}</p>
                    </div>
                  </div>
                  <span
                    className={
                      "mono shrink-0 text-[11px] uppercase tracking-[0.1em] " +
                      (st === "blocked" ? "font-bold text-[#fca5a5]" : "text-[#a6b4ac]")
                    }
                  >
                    {st === "done"
                      ? "Confirmed"
                      : st === "blocked"
                        ? "Blocked!"
                        : st === "active"
                          ? "Running..."
                          : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-3 text-[13.5px] text-[#fca5a5]">
              {error}
            </div>
          )}

          {/* Routing Guard Security Intercept Card */}
          <AnimatePresence>
            {phase === "blocked" && result?.blocked && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl border border-[#ef4444]/50 bg-[#1f1012] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="mono inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#fca5a5]">
                    <ShieldAlert size={14} className="text-[#ef4444]" />
                    Routing Guard Blocked Payment &middot; $0.00 USDC Spent
                  </span>
                  <span className="mono rounded-full bg-[#ef4444]/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#fca5a5]">
                    ATTACK INTERCEPTED
                  </span>
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#fecaca]">
                  {result.guardReason}
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#10b981]/30 bg-[#10b981]/10 p-3">
                    <p className="mono inline-flex items-center gap-1 text-[10px] uppercase text-[#6ee7b7]">
                      <ShieldCheck size={12} /> Committed Soroban Vault
                    </p>
                    <p className="mono mt-1 text-[12px] font-bold text-white">
                      {short(result.expectedVault ?? "", 10, 8)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/15 p-3">
                    <p className="mono inline-flex items-center gap-1 text-[10px] uppercase text-[#fca5a5]">
                      <ShieldAlert size={12} /> Rogue 402 payTo Detected
                    </p>
                    <p className="mono mt-1 text-[12px] font-bold text-[#fecaca]">
                      {short(result.observedPayTo ?? "", 10, 8)}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live Split Receipt */}
          <AnimatePresence>
            {result?.route && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl border border-[#d5f518]/35 bg-[#151a17] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d5f518]">
                    Atomic Split Receipt · Note #{result.route.noteId}
                  </span>
                  {result.settlement?.transaction && (
                    <a
                      href={txUrl(result.settlement.transaction)}
                      target="_blank"
                      rel="noreferrer"
                      className="mono inline-flex items-center gap-1 text-[12px] text-[#b8ebd0] hover:text-[#d5f518]"
                    >
                      {short(result.settlement.transaction, 8, 6)} <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-white/5 p-3">
                    <p className="mono text-[10px] uppercase text-[#8b9890]">Total Paid</p>
                    <p className="tnum mt-1 text-[18px] font-bold text-white">{"$" + usdc(result.route.amount)}</p>
                  </div>
                  <div className="rounded-xl bg-[#d5f518]/10 p-3">
                    <p className="mono text-[10px] uppercase text-[#d5f518]">To Backers</p>
                    <p className="tnum mt-1 text-[18px] font-bold text-[#d5f518]">{"+$" + usdc(result.route.toBackers)}</p>
                  </div>
                  <div className="rounded-xl bg-[#10b981]/10 p-3">
                    <p className="mono text-[10px] uppercase text-[#6ee7b7]">To Seller</p>
                    <p className="tnum mt-1 text-[18px] font-bold text-[#6ee7b7]">{"+$" + usdc(result.route.toSeller)}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Freighter Direct Wallet Payment Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#d5f518]">
                <Wallet size={18} />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-white">Pay with your own Freighter wallet</p>
                <p className="text-[12px] text-[#9aa49e]">Signs a live x402 USDC authorization on Stellar Testnet</p>
              </div>
            </div>
            <button
              type="button"
              onClick={payWithWallet}
              disabled={walletBusy}
              className="rounded-full border border-white/20 bg-white px-4 py-2 text-[13px] font-semibold text-[#0d0e0d] transition-colors hover:bg-[#d5f518] disabled:opacity-60"
            >
              {walletBusy ? "Signing..." : wallet.address ? "Pay 1 USDC" : "Connect Freighter"}
            </button>
            {walletMsg && <p className="w-full text-[12.5px] text-[#d5f518]">{walletMsg}</p>}
          </div>
        </div>

        {/* Right: Live Vault Impact + Copyable JSON Inspector */}
        <div className="space-y-6 lg:col-span-5">
          {/* Active Note Impact Card */}
          <div className="soft-card p-6">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Live Vault State</span>
              {shownNote && <StatusPill status={shownNote.status} />}
            </div>

            {shownNote ? (
              <>
                <div className="mt-4 flex items-baseline justify-between">
                  <h3 className="text-[22px] font-bold tracking-tight">Note #{shownNote.id}</h3>
                  <span className="mono text-[12px] font-semibold text-[#116b45]">
                    {(shownNote.takeRateBps / 100).toFixed(0)}% take rate
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#f4f5f2] p-3.5">
                    <p className="mono text-[10px] uppercase text-[var(--muted)]">Repaid</p>
                    <p className="tnum mt-1 text-[20px] font-bold text-[#116b45]">{"$" + usdc(shownNote.repaid)}</p>
                    {beforeNote && beforeNote.repaid !== shownNote.repaid && (
                      <p className="mono text-[11px] text-[var(--grey)]">was {"$" + usdc(beforeNote.repaid)}</p>
                    )}
                  </div>
                  <div className="rounded-2xl bg-[#f4f5f2] p-3.5">
                    <p className="mono text-[10px] uppercase text-[var(--muted)]">Repay Cap</p>
                    <p className="tnum mt-1 text-[20px] font-bold">{"$" + usdc(shownNote.repayCap)}</p>
                    <p className="mono text-[11px] text-[var(--grey)]">{shownNote.paymentCount} calls</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[var(--grey)]">Cap progress</span>
                    <span className="mono font-semibold">{Math.round(shownNote.progressBps / 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#eaede7]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#07382b] to-[#10b981] transition-all duration-500"
                      style={{ width: Math.min(100, Math.max(4, Math.round(shownNote.progressBps / 100))) + "%" }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-4 text-[14px] text-[var(--grey)]">Reading active note from Stellar RPC...</p>
            )}
          </div>

          {/* Copyable x402 JSON Payload Inspector */}
          <div className="overflow-hidden rounded-[24px] border border-[var(--hair)] bg-[#0f1110] text-white shadow-lg">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <Terminal size={14} className="text-[#d5f518]" />
                {(["challenge", "settlement", "payload"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setInspectorTab(t)}
                    className={
                      "mono rounded-lg px-2.5 py-1 text-[11px] uppercase transition-colors " +
                      (inspectorTab === t ? "bg-[#d5f518] font-bold text-[#0d0e0d]" : "text-[#8b9890] hover:text-white")
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={copyInspector}
                className="mono inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-[#c7d1cb] hover:bg-white/20"
              >
                {copied ? <Check size={12} className="text-[#d5f518]" /> : <Copy size={12} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mono max-h-[250px] overflow-auto p-4 text-[11.5px] leading-relaxed text-[#b8ebd0]">
              {inspectorPayload}
            </pre>
          </div>

          {/* Recent Session Runs */}
          {runs.length > 0 && (
            <div className="soft-card p-5">
              <p className="mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">Session Settlements</p>
              <ul className="mt-3 divide-y divide-[var(--hair)]">
                {runs.map((r) => (
                  <li key={r.tx} className="flex items-center justify-between py-2.5 text-[13px]">
                    <span className="font-medium">
                      {r.route ? "+$" + usdc(r.route.toBackers) + " backers / +$" + usdc(r.route.toSeller) + " seller" : "Settled"}
                    </span>
                    <a
                      href={txUrl(r.tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="mono inline-flex items-center gap-1 text-[12px] font-semibold text-[#116b45]"
                    >
                      {short(r.tx, 6, 4)} <ArrowUpRight size={12} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
