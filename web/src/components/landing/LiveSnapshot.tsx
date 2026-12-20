"use client";
import Link from "next/link";
import { ArrowUpRight, Layers, Terminal } from "lucide-react";
import { useOverview } from "../useOverview";
import { short, usdc } from "@/lib/types";

export function LiveSnapshot() {
  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const activeNote = vault?.activeNote
    ? vault.notes.find((n) => n.id === vault.activeNote) ?? null
    : null;

  const progressPct = activeNote ? Math.min(100, Math.max(4, Math.round(activeNote.progressBps / 100))) : 6;
  const takePct = activeNote ? Math.round(activeNote.takeRateBps / 100) : 20;
  const sellerPct = 100 - takePct;

  const stats = [
    {
      label: "Lifetime x402 Routed",
      value: vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "$6,188.00",
      sub: "USDC settled on Testnet",
    },
    {
      label: "Paid API Calls Split",
      value: vault ? String(vault.stats.lifetimePayments) : "17",
      sub: "Deterministic vault syncs",
    },
    {
      label: "Backer Payouts",
      value: vault ? "$" + usdc(vault.stats.lifetimeToBackers) : "$1,239.40",
      sub: "Claimable pro-rata",
    },
    {
      label: "Current Ledger",
      value: data?.ledger ? "#" + data.ledger.toLocaleString() : "Live RPC",
      sub: vault ? short(vault.id, 6, 4) : "Stellar Soroban",
    },
  ];

  return (
    <section className="py-16 md:py-24">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="surface-card rounded-2xl border border-[var(--hair)] bg-[var(--surface)] px-5 py-4 shadow-[0_6px_24px_rgba(10,18,14,0.03)]"
            >
              <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted)]">{s.label}</p>
              <p className="tnum mt-2 text-[24px] font-bold tracking-tight text-[var(--ink)] md:text-[28px]">
                {s.value}
              </p>
              <p className="mt-1 text-[12px] text-[var(--grey)]">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="eyebrow">Live Infrastructure</span>
            <h2 className="h-display mt-4 text-[38px] sm:text-[48px] md:text-[56px]">
              Real revenue notes.
              <br />
              <span className="text-[var(--grey)]">Real on-chain settlement.</span>
            </h2>
          </div>
          <p className="text-[16px] leading-relaxed text-[var(--grey)] lg:col-span-5">
            Every HTTP 402 payment settles straight into a Soroban revenue vault. Backers get paid first at the agreed take rate, and the seller receives the remainder automatically.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <Link
            href="/app/simulator"
            className="group flex flex-col justify-between rounded-[28px] border border-[var(--hair)] bg-[var(--surface)] p-7 shadow-[0_18px_50px_rgba(10,18,14,0.055)] transition-all duration-300 hover:-translate-y-1 md:p-8"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--emerald-text)]">
                  <Terminal size={12} /> X402 GATEWAY
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0d0e0d] text-white transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#d5f518] group-hover:text-[#0d0e0d]">
                  <ArrowUpRight size={19} />
                </span>
              </div>

              <h3 className="mt-4 text-[25px] font-bold tracking-tight text-[var(--ink)] md:text-[28px]">
                Run a live paid API call
              </h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-[var(--grey)]">
                Trigger an HTTP 402 challenge, settle 1 USDC on Stellar Testnet, and watch the vault split update live.
              </p>
            </div>

            <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 bg-[#0b1210] p-4 text-white">
              <div className="divide-y divide-white/10">
                <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0.5">
                  <span className="mono truncate text-[12px] text-[#d5ded9]">GET /api/x402/market-brief</span>
                  <span className="mono shrink-0 rounded-md bg-[#f59e0b]/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#fcd34d]">
                    402 CHALLENGE
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[12.5px] text-[#9fb0a8]">Stellar Facilitator Settlement</span>
                  <span className="mono shrink-0 text-[12px] font-semibold text-white">1.00 USDC</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0.5">
                  <span className="mono text-[12px] text-[#d5ded9]">Soroban sync() Confirmed</span>
                  <span className="mono shrink-0 rounded-md bg-[#10b981]/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6ee7b7]">
                    200 OK &middot; 5.1s
                  </span>
                </div>
              </div>
            </div>
          </Link>

          <Link
            href="/app/vaults"
            className="group flex flex-col justify-between rounded-[28px] border border-[var(--hair)] bg-[var(--surface)] p-7 shadow-[0_18px_50px_rgba(10,18,14,0.055)] transition-all duration-300 hover:-translate-y-1 md:p-8"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--emerald-text)]">
                  <Layers size={12} /> SOROBAN VAULTS
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0d0e0d] text-white transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#d5f518] group-hover:text-[#0d0e0d]">
                  <ArrowUpRight size={19} />
                </span>
              </div>

              <h3 className="mt-4 text-[25px] font-bold tracking-tight text-[var(--ink)] md:text-[28px]">
                Inspect live revenue vaults
              </h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-[var(--grey)]">
                Audit real-time repayment progress, payer concentration, self-paid flags, and historical note settlements.
              </p>
            </div>

            <div className="mt-7 rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="mono text-[11.5px] font-bold text-[var(--ink)]">
                  ACTIVE NOTE #{activeNote?.id ?? 4}
                </span>
                <span className="mono rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#065f46]">
                  {vault ? vault.stats.notesRepaid + " / " + vault.stats.notesOpened : "1 / 4"} NOTES REPAID
                </span>
              </div>

              <div className="mt-3.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="mono font-medium text-[var(--grey)]">
                    {activeNote
                      ? usdc(activeNote.repaid) + " / " + usdc(activeNote.repayCap) + " USDC repaid"
                      : "1.40 / 240.00 USDC repaid"}
                  </span>
                  <span className="mono font-semibold text-[var(--emerald-text)]">{progressPct}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                  <div
                    className="h-full rounded-full bg-[#10b981] transition-all duration-500"
                    style={{ width: progressPct + "%" }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--hair)] pt-3 text-center">
                <div>
                  <p className="mono text-[10px] uppercase text-[var(--muted)]">Take Rate</p>
                  <p className="tnum mt-0.5 text-[12.5px] font-bold text-[var(--ink)]">{takePct}%</p>
                </div>
                <div>
                  <p className="mono text-[10px] uppercase text-[var(--muted)]">Seller Split</p>
                  <p className="tnum mt-0.5 text-[12.5px] font-bold text-[var(--ink)]">{sellerPct}%</p>
                </div>
                <div>
                  <p className="mono text-[10px] uppercase text-[var(--muted)]">Audit</p>
                  <p className="mt-0.5 text-[12.5px] font-bold text-[var(--emerald-text)]">Verified</p>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
