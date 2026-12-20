"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronDown, ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { accountUrl, contractUrl, short, usdc, type NoteView } from "@/lib/types";

function fmtDate(ts: number) {
  if (!ts) return "Not set";
  return new Date(ts * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function RevenueChart({ notes }: { notes: NoteView[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  if (!notes.length) return null;

  const maxVal = Math.max(
    1,
    ...notes.map((n) => Math.max(Number(n.repayCap) / 1e7, Number(n.revenueTotal) / 1e7, Number(n.raiseTarget) / 1e7)),
  );

  return (
    <div className="soft-card p-6 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="eyebrow">Note Telemetry</span>
          <h3 className="mt-2 text-[20px] font-bold tracking-tight">Cap vs. Repaid &amp; Routed Revenue</h3>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-[var(--grey)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0f1110]" /> Repay Cap
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#10b981]" /> Repaid
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#d5f518] border border-[#0d0e0d]/20" /> Routed Rev
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {notes.map((n, i) => {
            const cap = Number(n.repayCap) / 1e7;
            const repaid = Number(n.repaid) / 1e7;
            const rev = Number(n.revenueTotal) / 1e7;
            const capH = Math.max(6, Math.round((cap / maxVal) * 120));
            const repH = Math.max(4, Math.round((repaid / maxVal) * 120));
            const revH = Math.max(4, Math.round((rev / maxVal) * 120));
            const isHov = hovered === i;

            return (
              <div
                key={n.id}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className={
                  "relative rounded-2xl border p-4 transition-all duration-200 " +
                  (isHov ? "border-[#0d0e0d] bg-[#f9faf7] shadow-md" : "border-[var(--hair)] bg-white")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="mono text-[11.5px] font-semibold text-[var(--ink)]">Note #{n.id}</span>
                  <span className="mono text-[10.5px] text-[var(--muted)]">{(n.takeRateBps / 100).toFixed(0)}%</span>
                </div>

                <div className="mt-4 flex h-[126px] items-end justify-center gap-2.5">
                  <div
                    className="w-6 rounded-t-md bg-[#0f1110] transition-all duration-300"
                    style={{ height: capH }}
                    title={"Repay Cap: $" + cap.toFixed(2)}
                  />
                  <div
                    className="w-6 rounded-t-md bg-[#10b981] transition-all duration-300"
                    style={{ height: repH }}
                    title={"Repaid: $" + repaid.toFixed(2)}
                  />
                  <div
                    className="w-6 rounded-t-md bg-[#d5f518] border border-[#0d0e0d]/15 transition-all duration-300"
                    style={{ height: revH }}
                    title={"Routed Revenue: $" + rev.toFixed(2)}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--hair)] pt-2.5">
                  <span className="mono text-[10.5px] text-[var(--grey)]">{n.status}</span>
                  <span className="mono text-[11px] font-semibold text-[#116b45]">
                    {Math.round(n.progressBps / 100)}%
                  </span>
                </div>

                <AnimatePresence>
                  {isHov && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="pointer-events-none absolute -top-2 left-1/2 z-20 w-[190px] -translate-x-1/2 -translate-y-full rounded-xl bg-[#0f1110] p-3 text-[11px] text-white shadow-xl"
                    >
                      <p className="mono font-semibold text-[#d5f518]">Note #{n.id} Breakdown</p>
                      <div className="mono mt-1.5 space-y-1 text-[#c7d1cb]">
                        <div className="flex justify-between"><span>Cap</span><span>{"$" + usdc(n.repayCap)}</span></div>
                        <div className="flex justify-between"><span>Repaid</span><span>{"$" + usdc(n.repaid)}</span></div>
                        <div className="flex justify-between"><span>Revenue</span><span>{"$" + usdc(n.revenueTotal)}</span></div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function VaultsView() {
  const { data, error } = useOverview(12000);
  const [expanded, setExpanded] = useState<number | null>(4);

  const vault = data?.vaults[0];
  const notes = vault?.notes ? [...vault.notes].sort((a, b) => b.id - a.id) : [];

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Soroban Revenue Vaults"
        title="Live vaults,"
        accent="audited on chain."
        sub="Inspect live Stellar Testnet vault balances, active revenue notes, repayment progress, payer concentration, and self-paid flags directly from Soroban RPC."
        right={
          vault && (
            <a
              href={contractUrl(vault.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hair)] bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--ink)] shadow-sm transition-colors hover:border-[#0d0e0d]"
            >
              <span className="live-dot" />
              <span className="mono">{short(vault.id, 6, 6)}</span>
              <ExternalLink size={13} />
            </a>
          )
        }
      />

      <div className="wrap mt-12 space-y-8">
        {error && (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-5 py-4 text-[14px] text-[#991b1b]">
            RPC error: {error}
          </div>
        )}

        {/* Top Dark Institutional KPI Strip */}
        <div className="grid-dark island p-6 text-white md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <span className="eyebrow on-dark">Primary Seller Vault</span>
              <p className="mt-2 text-[22px] font-bold tracking-tight md:text-[26px]">
                Accrua Market Brief API Vault
              </p>
            </div>
            {vault && (
              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                <a
                  href={accountUrl(vault.seller)}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[#c7d1cb] hover:border-[#d5f518]/50 hover:text-[#d5f518]"
                >
                  Seller {short(vault.seller, 6, 4)} <ArrowUpRight size={12} />
                </a>
                <span className="mono rounded-full bg-[#d5f518]/15 px-3.5 py-1.5 font-semibold text-[#d5f518]">
                  Ledger #{data?.ledger?.toLocaleString() ?? "..."}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {[
              { label: "Lifetime Revenue", value: vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "...", unit: "USDC" },
              { label: "Paid Calls Split", value: vault ? String(vault.stats.lifetimePayments) : "...", unit: "syncs" },
              { label: "Routed To Backers", value: vault ? "$" + usdc(vault.stats.lifetimeToBackers) : "...", unit: "USDC" },
              { label: "Routed To Seller", value: vault ? "$" + usdc(vault.stats.lifetimeToSeller) : "...", unit: "USDC" },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-[#8b9890]">{m.label}</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="tnum text-[26px] font-bold tracking-tight text-white md:text-[30px]">{m.value}</span>
                  <span className="mono text-[11px] text-[#d5f518]">{m.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Chart */}
        {notes.length > 0 && <RevenueChart notes={vault!.notes} />}

        {/* Expandable Note Cards */}
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-[24px] font-bold tracking-tight">Revenue Notes ({notes.length})</h2>
            <span className="mono text-[12px] text-[var(--muted)]">Click any note to inspect underwriting metrics</span>
          </div>

          <div className="mt-5 space-y-4">
            {!data && (
              <div className="soft-card p-8 text-[14px] text-[var(--grey)]">
                Loading live vaults from Stellar Testnet RPC...
              </div>
            )}

            {notes.map((n) => {
              const isOpen = expanded === n.id;
              const pct = Math.min(100, Math.round(n.progressBps / 100));
              const selfPaidNum = Number(n.selfPaidRevenue) / 1e7;
              const topSharePct = (n.topPayerShareBps / 100).toFixed(1);

              return (
                <div
                  key={n.id}
                  className="overflow-hidden rounded-[24px] border border-[var(--hair)] bg-white shadow-[0_10px_30px_rgba(10,18,14,0.04)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : n.id)}
                    className="grid w-full grid-cols-1 items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-[#f9faf7] md:grid-cols-12"
                  >
                    <div className="flex items-center gap-3 md:col-span-3">
                      <span className="mono flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f1110] text-[13px] font-bold text-[#d5f518]">
                        #{n.id}
                      </span>
                      <div>
                        <p className="text-[16px] font-bold text-[var(--ink)]">Note #{n.id}</p>
                        <StatusPill status={n.status} />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 md:col-span-6">
                      <div>
                        <p className="mono text-[10px] uppercase text-[var(--muted)]">Raise / Cap</p>
                        <p className="tnum mt-0.5 text-[14px] font-semibold">
                          {"$" + usdc(n.raiseTarget, 0)} / {"$" + usdc(n.repayCap, 0)}
                        </p>
                      </div>
                      <div>
                        <p className="mono text-[10px] uppercase text-[var(--muted)]">Repaid</p>
                        <p className="tnum mt-0.5 text-[14px] font-semibold text-[#116b45]">{"$" + usdc(n.repaid)}</p>
                      </div>
                      <div>
                        <p className="mono text-[10px] uppercase text-[var(--muted)]">Take Rate</p>
                        <p className="tnum mt-0.5 text-[14px] font-semibold">{(n.takeRateBps / 100).toFixed(0)}%</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 md:col-span-3 md:justify-end">
                      <div className="w-28">
                        <div className="flex justify-between text-[11px]">
                          <span className="mono text-[var(--muted)]">Progress</span>
                          <span className="mono font-semibold">{pct}%</span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#eaede7]">
                          <div className="h-full rounded-full bg-[#07382b]" style={{ width: pct + "%" }} />
                        </div>
                      </div>
                      <ChevronDown
                        size={18}
                        className={"shrink-0 text-[var(--grey)] transition-transform duration-200 " + (isOpen ? "rotate-180" : "")}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden border-t border-[var(--hair)] bg-[#f9faf7]"
                      >
                        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="rounded-2xl border border-[var(--hair)] bg-white p-4">
                            <p className="mono text-[10px] uppercase text-[var(--muted)]">Revenue Routed</p>
                            <p className="tnum mt-1 text-[20px] font-bold">{"$" + usdc(n.revenueTotal)}</p>
                            <p className="mt-1 text-[12px] text-[var(--grey)]">{n.paymentCount} paid calls</p>
                          </div>
                          <div className="rounded-2xl border border-[var(--hair)] bg-white p-4">
                            <p className="mono text-[10px] uppercase text-[var(--muted)]">Payer Diversity</p>
                            <p className="tnum mt-1 text-[20px] font-bold">{n.distinctPayers} distinct</p>
                            <p className="mt-1 text-[12px] text-[var(--grey)]">Top payer: {topSharePct}%</p>
                          </div>
                          <div className="rounded-2xl border border-[var(--hair)] bg-white p-4">
                            <p className="mono text-[10px] uppercase text-[var(--muted)]">Self-Paid Audit</p>
                            <p className="tnum mt-1 flex items-center gap-1.5 text-[20px] font-bold">
                              {selfPaidNum > 0 ? (
                                <>
                                  <ShieldAlert size={18} className="text-[#d97706]" /> {"$" + usdc(n.selfPaidRevenue)}
                                </>
                              ) : (
                                <>
                                  <ShieldCheck size={18} className="text-[#10b981]" /> $0.00
                                </>
                              )}
                            </p>
                            <p className="mt-1 text-[12px] text-[var(--grey)]">
                              {selfPaidNum > 0 ? "Seller self-payment flagged" : "100% external demand"}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[var(--hair)] bg-white p-4">
                            <p className="mono text-[10px] uppercase text-[var(--muted)]">Timeline</p>
                            <p className="mt-1 text-[13px] font-semibold">Opened: {fmtDate(n.openedAt)}</p>
                            <p className="mt-1 text-[12px] text-[var(--grey)]">
                              {n.termEndsAt ? "Term ends: " + fmtDate(n.termEndsAt) : "Backers: " + n.backerCount}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
