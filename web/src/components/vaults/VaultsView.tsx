"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, ChevronDown, ExternalLink, Loader2, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { accountUrl, contractUrl, short, txUrl, usdc } from "@/lib/types";

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function VaultsView() {
  const { data, error, refresh } = useOverview(12000);
  const [expandedNote, setExpandedNote] = useState<number | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payNotice, setPayNotice] = useState<{ kind: "ok" | "err"; text: string; tx?: string } | null>(null);

  const vault = data?.vaults[0];
  const notes = vault?.notes ? [...vault.notes].sort((a, b) => b.id - a.id) : [];
  const recentPayments = (data?.activity ?? [])
    .filter((a) => a.toBackers !== null || a.amount !== null)
    .slice(0, 6);

  async function sendLivePayment() {
    if (paying) return;
    setPaying(true);
    setPayNotice(null);
    try {
      const r = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payer: "1" }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Payment failed");
      const tx = j.settlement?.transaction as string | undefined;
      const toB = j.route?.toBackers ? "$" + usdc(j.route.toBackers) : "$0.20";
      const toS = j.route?.toSeller ? "$" + usdc(j.route.toSeller) : "$0.80";
      setPayNotice({
        kind: "ok",
        text: "Settled $1.00 USDC on Stellar Testnet (" + toS + " seller, " + toB + " backers).",
        tx,
      });
      await refresh();
    } catch (e) {
      setPayNotice({
        kind: "err",
        text: e instanceof Error ? e.message : "Could not complete payment",
      });
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="pb-20">
      <PageHead
        title="Overview"
        sub="Live revenue account on Stellar Testnet · Automatic 80/20 split active"
        right={
          <>
            <Link
              href="/app/notes"
              className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--surface)] px-4 text-[13.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              Fund Note
            </Link>
            <button
              type="button"
              onClick={sendLivePayment}
              disabled={paying}
              className="btn-lime h-10 px-5 text-[13.5px] disabled:opacity-70"
            >
              <span className="inline-flex items-center gap-2">
                {paying ? <Loader2 size={14} className="animate-spin" /> : <Send size={13.5} />}
                {paying ? "Settling $1.00..." : "Send $1.00 API Payment"}
              </span>
            </button>
          </>
        }
      />

      <div className="wrap mt-7 space-y-6">
        {error && (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] text-[#991b1b]">
            Connection notice: {error}
          </div>
        )}

        <AnimatePresence>
          {payNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={
                "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-[13.5px] font-medium " +
                (payNotice.kind === "ok"
                  ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                  : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]")
              }
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={16} />
                {payNotice.text}
              </span>
              {payNotice.tx && (
                <a
                  href={txUrl(payNotice.tx)}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1 text-[12px] font-semibold underline underline-offset-4"
                >
                  View on Stellar Expert ({short(payNotice.tx, 6, 4)}) <ArrowUpRight size={12} />
                </a>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4 Plain-English KPI Cards Above The Fold */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Total Revenue",
              value: vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "...",
              sub: "All customer payments received",
            },
            {
              label: "Kept by Seller",
              value: vault ? "$" + usdc(vault.stats.lifetimeToSeller) : "...",
              sub: "80% operating cashflow",
            },
            {
              label: "Paid to Backers",
              value: vault ? "$" + usdc(vault.stats.lifetimeToBackers) : "...",
              sub: "20% automatic repayments",
              highlight: true,
            },
            {
              label: "Total Sales",
              value: vault ? String(vault.stats.lifetimePayments) : "...",
              sub: "Verified live settlements",
            },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-5 shadow-[0_2px_12px_rgba(10,18,14,0.03)]"
            >
              <p className="text-[12.5px] font-medium text-[var(--grey)]">{k.label}</p>
              <p
                className={
                  "tnum mt-2 text-[26px] font-bold tracking-tight md:text-[30px] " +
                  (k.highlight ? "text-[var(--emerald-text)]" : "text-[var(--ink)]")
                }
              >
                {k.value}
              </p>
              <p className="mt-1 text-[12px] text-[var(--muted)]">{k.sub}</p>
            </div>
          ))}
        </div>

        {/* Clean 2-Column Workspace Body */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Funding Notes */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold tracking-tight text-[var(--ink)]">
                Funding Notes ({notes.length})
              </h2>
              <Link href="/app/notes" className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--emerald-text)] hover:underline">
                Manage notes <ArrowUpRight size={13} />
              </Link>
            </div>

            {!data && (
              <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-6 text-[14px] text-[var(--grey)]">
                Loading live funding notes from Stellar Testnet...
              </div>
            )}

            {notes.map((n) => {
              const pct = Math.min(100, Math.round(n.progressBps / 100));
              const takePct = Math.round(n.takeRateBps / 100);
              const isOpen = expandedNote === n.id;
              const selfPaid = Number(n.selfPaidRevenue) / 1e7;

              return (
                <div
                  key={n.id}
                  className="overflow-hidden rounded-2xl border border-[var(--hair)] bg-[var(--surface)] shadow-[0_2px_12px_rgba(10,18,14,0.03)]"
                >
                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[15.5px] font-bold text-[var(--ink)]">Note #{n.id}</span>
                        <StatusPill status={n.status} />
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href="/app/notes"
                          className="rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                        >
                          {n.status === "Funding" ? "Fund Note" : "Claim Payout"}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setExpandedNote(isOpen ? null : n.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--grey)] hover:bg-[var(--surface-soft)]"
                          aria-label="Toggle note details"
                        >
                          <ChevronDown size={15} className={"transition-transform " + (isOpen ? "rotate-180" : "")} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-[13.5px] text-[var(--grey)]">
                      Raised <strong className="text-[var(--ink)]">{"$" + usdc(n.raiseTarget, 0)}</strong> &middot; Repaying{" "}
                      <strong className="text-[var(--ink)]">{"$" + usdc(n.repayCap, 0)} cap</strong> &middot; {takePct}% of each sale goes to backers
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="tnum font-semibold text-[var(--ink)]">
                          {"$" + usdc(n.repaid)} <span className="font-normal text-[var(--muted)]">of {"$" + usdc(n.repayCap)} repaid</span>
                        </span>
                        <span className="mono font-semibold text-[var(--emerald-text)]">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                        <div
                          className="h-full rounded-full bg-[#10b981] transition-all duration-500"
                          style={{ width: Math.max(pct, n.repaid !== "0" ? 3 : 0) + "%" }}
                        />
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface-soft)]"
                      >
                        <div className="grid grid-cols-3 gap-3 p-4 text-[12.5px]">
                          <div>
                            <p className="text-[var(--muted)]">Total Sales</p>
                            <p className="tnum mt-0.5 font-semibold text-[var(--ink)]">{n.paymentCount} calls ({"$" + usdc(n.revenueTotal)})</p>
                          </div>
                          <div>
                            <p className="text-[var(--muted)]">Unique Payers</p>
                            <p className="tnum mt-0.5 font-semibold text-[var(--ink)]">{n.distinctPayers} distinct</p>
                          </div>
                          <div>
                            <p className="text-[var(--muted)]">Self-Paid Check</p>
                            <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
                              {selfPaid > 0 ? (
                                <><ShieldAlert size={13} className="text-[#d97706]" /> {"$" + usdc(n.selfPaidRevenue)}</>
                              ) : (
                                <><ShieldCheck size={13} className="text-[#10b981]" /> Clean ($0)</>
                              )}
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

          {/* Right: Recent Payments + Collapsible On-Chain Verification */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-5 shadow-[0_2px_12px_rgba(10,18,14,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold tracking-tight text-[var(--ink)]">Recent Payments</h2>
                <Link href="/app/activity" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--emerald-text)] hover:underline">
                  View all <ArrowUpRight size={13} />
                </Link>
              </div>

              <div className="mt-3 divide-y divide-[var(--hair)]">
                {recentPayments.map((a, i) => (
                  <div key={a.txHash + i} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                    <div className="min-w-0">
                      <p className="font-semibold capitalize text-[var(--ink)]">
                        {a.amount ? "$" + usdc(a.amount) + " " : ""}{a.kind.replaceAll("_", " ")}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                        {a.toBackers !== null
                          ? "+$" + usdc(a.toSeller) + " seller · +$" + usdc(a.toBackers) + " backers"
                          : fmtTime(a.at)}
                      </p>
                    </div>
                    <a
                      href={txUrl(a.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="mono inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--surface-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--emerald-text)] hover:underline"
                    >
                      {short(a.txHash, 5, 4)} <ArrowUpRight size={11} />
                    </a>
                  </div>
                ))}
                {!data && <p className="py-4 text-[13.5px] text-[var(--grey)]">Loading live payments...</p>}
                {data && recentPayments.length === 0 && (
                  <p className="py-4 text-[13.5px] text-[var(--grey)]">Click &ldquo;Send $1.00 API Payment&rdquo; above to record a live settlement.</p>
                )}
              </div>
            </div>

            {/* Collapsible On-Chain Verification Drawer (tucked cleanly out of layman's way) */}
            <div className="overflow-hidden rounded-2xl border border-[var(--hair)] bg-[var(--surface)]">
              <button
                type="button"
                onClick={() => setVerifyOpen((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink)]">
                  <ShieldCheck size={16} className="text-[#10b981]" />
                  On-Chain Verification (Stellar Testnet)
                </span>
                <ChevronDown size={16} className={"text-[var(--grey)] transition-transform " + (verifyOpen ? "rotate-180" : "")} />
              </button>

              <AnimatePresence initial={false}>
                {verifyOpen && vault && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface-soft)]"
                  >
                    <div className="space-y-2.5 p-5 text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Factory Contract</span>
                        <a href={contractUrl(data!.factory.id)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(data!.factory.id, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Revenue Vault</span>
                        <a href={contractUrl(vault.id)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(vault.id, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Seller Account</span>
                        <a href={accountUrl(vault.seller)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(vault.seller, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Current Ledger</span>
                        <span className="mono font-semibold text-[var(--ink)]">#{data!.ledger.toLocaleString()}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
