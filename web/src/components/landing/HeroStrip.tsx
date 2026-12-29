"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Cpu, Layers, Loader2, Play, ShieldCheck, Terminal } from "lucide-react";
import { useState } from "react";
import { useOverview } from "../useOverview";
import { contractUrl, short, txUrl } from "@/lib/types";

type ShowcaseTab = "split" | "note" | "proof";

export function HeroStrip() {
  const { data, refresh } = useOverview(15000);
  const vault = data?.vaults[0];
  const activeNote = vault?.activeNote
    ? vault.notes.find((n) => n.id === vault.activeNote) ?? vault.notes[vault.notes.length - 1]
    : vault?.notes[vault.notes.length - 1];

  const [tab, setTab] = useState<ShowcaseTab>("split");
  const [simState, setSimState] = useState<"idle" | "challenging" | "settled" | "error">("idle");
  const [lastTx, setLastTx] = useState<string | null>(null);
  const [callErr, setCallErr] = useState<string | null>(null);

  const noteId = activeNote?.id ?? null;
  const takePct = activeNote ? Math.round(activeNote.takeRateBps / 100) : 20;
  const sellerPct = 100 - takePct;
  const liveRepaid = activeNote ? Number(activeNote.repaid) / 1e7 : null;
  const capVal = activeNote ? Number(activeNote.repayCap) / 1e7 : null;
  const principalVal = activeNote ? Number(activeNote.raiseTarget) / 1e7 : null;
  const liveProgress =
    liveRepaid !== null && capVal !== null && capVal > 0
      ? Math.min(100, Math.max(2, (liveRepaid / capVal) * 100))
      : 0;

  const factoryId = data?.factory?.id ?? "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL";
  const vaultId = vault?.id ?? "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S";

  async function fireLiveCall() {
    if (simState === "challenging") return;
    setSimState("challenging");
    setCallErr(null);
    try {
      const r = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payer: "1" }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Paid call failed");
      setLastTx(j.settlement?.transaction ?? null);
      setSimState("settled");
      await refresh();
    } catch (e) {
      setCallErr(e instanceof Error ? e.message : "Could not settle live call");
      setSimState("error");
    }
  }

  return (
    <div className="wrap mt-12 md:mt-14">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-[#10b981]/25 bg-[#0f1110] text-white shadow-[0_28px_80px_rgba(7,56,43,0.22)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[540px] -translate-x-1/2 rounded-full bg-[#10b981]/15 blur-[90px]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            </div>
            <span className="mono text-[11.5px] text-[#9aa49e]">
              accrua.stellar / live-settlement-engine
            </span>
          </div>

          <span className="mono inline-flex items-center gap-2 rounded-full border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-1 text-[11px] font-medium text-[#6ee7b7]">
            <span className="live-dot" /> Soroban Testnet Live &middot; 5.1s Finality
          </span>
        </div>

        <div className="relative z-10 p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
              {[
                { id: "split" as const, label: "Live x402 Split", icon: Terminal },
                { id: "note" as const, label: noteId ? "Note #" + noteId + " Telemetry" : "Live Note Telemetry", icon: Layers },
                { id: "proof" as const, label: "Soroban Vault Proof", icon: ShieldCheck },
              ].map((t) => {
                const active = tab === t.id;
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={
                      "relative inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold transition-colors " +
                      (active ? "text-[#0d0e0d]" : "text-[#a6b4ac] hover:text-white")
                    }
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-stage-tab"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white"
                      />
                    )}
                    <Icon size={13} className="relative z-10" />
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <Link
              href="/app/simulator"
              className="mono inline-flex items-center gap-1.5 text-[12px] font-medium text-[#d5f518] transition-opacity hover:opacity-80"
            >
              Open Pay API <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="mt-6 min-h-[250px]">
            <AnimatePresence mode="wait">
              {tab === "split" && (
                <motion.div
                  key="tab-split"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="grid gap-5 lg:grid-cols-12"
                >
                  <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="mono text-[11px] uppercase tracking-[0.14em] text-[#8b9890]">
                          HTTP 402 Paid Request
                        </span>
                        <span
                          className={
                            "mono rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold " +
                            (simState === "challenging"
                              ? "bg-[#f59e0b]/20 text-[#fcd34d]"
                              : simState === "settled"
                                ? "bg-[#10b981]/20 text-[#6ee7b7]"
                                : simState === "error"
                                  ? "bg-[#ef4444]/20 text-[#fca5a5]"
                                  : "bg-white/10 text-[#c7d1cb]")
                          }
                        >
                          {simState === "challenging"
                            ? "402 -> SETTLING ON STELLAR..."
                            : simState === "settled"
                              ? "200 OK · ON-CHAIN CONFIRMED"
                              : simState === "error"
                                ? "RETRY"
                                : "LIVE ENDPOINT"}
                        </span>
                      </div>

                      <div className="mono mt-4 space-y-2 rounded-xl border border-white/10 bg-[#090b0a] p-3.5 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#7e8a83]">endpoint</span>
                          <span className="truncate text-white">GET /api/x402/market-brief</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#7e8a83]">settlement</span>
                          <span className="font-semibold text-[#d5f518]">1.00 USDC</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#7e8a83]">destination</span>
                          <span className="text-[#b8ebd0]">{short(vaultId, 6, 6)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={fireLiveCall}
                        disabled={simState === "challenging"}
                        className="btn-lime btn-lime-on-dark h-[42px] px-5 text-[13px] disabled:opacity-70"
                      >
                        <span className="inline-flex items-center gap-2">
                          {simState === "challenging" ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                          {simState === "challenging" ? "Settling on Stellar..." : "Send Live $1.00 x402 Call"}
                        </span>
                      </button>
                      {lastTx ? (
                        <a
                          href={txUrl(lastTx)}
                          target="_blank"
                          rel="noreferrer"
                          className="mono inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6ee7b7] hover:underline"
                        >
                          Tx {short(lastTx, 6, 4)} <ArrowUpRight size={12} />
                        </a>
                      ) : (
                        <span className="mono text-[11.5px] text-[#8b9890]">
                          {callErr ? callErr : "Real Stellar Testnet tx"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="mono text-[11px] uppercase tracking-[0.14em] text-[#8b9890]">
                          Atomic Soroban Waterfall
                        </span>
                        <span className="mono text-[11px] text-[#d5f518]">
                          {noteId ? "Note #" + noteId : "Reading RPC..."}
                        </span>
                      </div>

                      <div className="mt-5 space-y-4">
                        <div>
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-medium text-white">API Seller Operating Share ({sellerPct}%)</span>
                            <span className="mono font-semibold text-[#6ee7b7]">
                              {"+$" + (sellerPct / 100).toFixed(2) + " USDC"}
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              animate={{ width: sellerPct + "%" }}
                              transition={{ duration: 0.4 }}
                              className="h-full rounded-full bg-[#10b981]"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-medium text-white">Backer Repayment Pool ({takePct}%)</span>
                            <span className="mono font-semibold text-[#d5f518]">
                              {"+$" + (takePct / 100).toFixed(2) + " USDC"}
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              animate={{ width: takePct + "%" }}
                              transition={{ duration: 0.4 }}
                              className="h-full rounded-full bg-[#d5f518]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[12px]">
                      <span className="text-[#9aa49e]">
                        {noteId ? "Note #" + noteId + " on-chain repaid" : "On-chain repaid"}
                      </span>
                      <span className="mono font-semibold text-white">
                        {liveRepaid !== null && capVal !== null
                          ? "$" + liveRepaid.toFixed(2) + " / $" + capVal.toFixed(2) + " USDC"
                          : "Reading RPC..."}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {tab === "note" && (
                <motion.div
                  key="tab-note"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="mono text-[11px] uppercase tracking-[0.14em] text-[#d5f518]">
                        {noteId ? "Receivable Note #" + noteId : "Reading Stellar RPC"}
                      </span>
                      <h3 className="mt-1 text-[22px] font-bold tracking-tight text-white">
                        {principalVal !== null && capVal !== null
                          ? "$" + principalVal.toFixed(0) + " USDC Principal -> $" + capVal.toFixed(0) + " USDC Cap (" + ((activeNote?.capBps ?? 12000) / 10000).toFixed(2) + "x)"
                          : "Loading active note from Soroban..."}
                      </h3>
                    </div>
                    <span className="mono rounded-full bg-[#10b981]/15 px-3 py-1 text-[11px] font-semibold text-[#6ee7b7]">
                      {activeNote?.status ?? "Syncing"}
                    </span>
                  </div>

                  <div className="mt-5">
                    <div className="flex justify-between text-[12.5px]">
                      <span className="text-[#9aa49e]">Repayment progress</span>
                      <span className="mono font-semibold text-white">
                        {liveRepaid !== null && capVal !== null
                          ? "$" + liveRepaid.toFixed(2) + " / $" + capVal.toFixed(2) + " USDC (" + liveProgress.toFixed(1) + "%)"
                          : "..."}
                      </span>
                    </div>
                    <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#d5f518] transition-all duration-500"
                        style={{ width: liveProgress + "%" }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["Principal Raised", principalVal !== null ? "$" + principalVal.toFixed(2) : "..."],
                      ["Fixed Backer Yield", principalVal !== null && capVal !== null ? "+$" + (capVal - principalVal).toFixed(2) : "..."],
                      ["Backer Take Rate", takePct + "% / call"],
                      ["Seller Retention", sellerPct + "% / call"],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-xl border border-white/10 bg-[#090b0a] p-3.5">
                        <p className="mono text-[10px] uppercase text-[#7e8a83]">{k}</p>
                        <p className="tnum mt-1 text-[16px] font-bold text-white">{v}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {tab === "proof" && (
                <motion.div
                  key="tab-proof"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="grid gap-4 lg:grid-cols-12"
                >
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-7">
                    <span className="mono text-[11px] uppercase tracking-[0.14em] text-[#8b9890]">
                      Verified Stellar Testnet Contracts
                    </span>
                    <div className="space-y-2.5">
                      <a
                        href={contractUrl(factoryId)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 transition-colors hover:border-[#d5f518]/50"
                      >
                        <div>
                          <p className="mono text-[10px] uppercase text-[#7e8a83]">Factory Contract</p>
                          <p className="mono mt-0.5 text-[13px] font-semibold text-white">{short(factoryId, 10, 8)}</p>
                        </div>
                        <ArrowUpRight size={15} className="text-[#d5f518]" />
                      </a>
                      <a
                        href={contractUrl(vaultId)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 transition-colors hover:border-[#d5f518]/50"
                      >
                        <div>
                          <p className="mono text-[10px] uppercase text-[#7e8a83]">Seller Revenue Vault</p>
                          <p className="mono mt-0.5 text-[13px] font-semibold text-white">{short(vaultId, 10, 8)}</p>
                        </div>
                        <ArrowUpRight size={15} className="text-[#d5f518]" />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-5">
                    <div>
                      <span className="mono text-[11px] uppercase tracking-[0.14em] text-[#d5f518]">
                        sync() Execution Trace
                      </span>
                      <ul className="mono mt-3 space-y-2 text-[12px] text-[#c7d1cb]">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={13} className="text-[#10b981]" /> delta = balance - accounted
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={13} className="text-[#10b981]" /> backer_cut = delta * take_bps
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={13} className="text-[#10b981]" /> seller_cut = delta - backer_cut
                        </li>
                      </ul>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="mono inline-flex items-center gap-1.5 text-[11px] text-[#8b9890]">
                        <Cpu size={12} /> Ledger Height
                      </span>
                      <span className="mono text-[12px] font-semibold text-[#6ee7b7]">
                        #{data?.ledger ? data.ledger.toLocaleString() : "Syncing..."}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
