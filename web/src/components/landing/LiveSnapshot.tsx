"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Layers, Terminal } from "lucide-react";
import { useOverview } from "../useOverview";
import { short, usdc } from "@/lib/types";

export function LiveSnapshot() {
  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const activeNote = vault?.activeNote
    ? vault.notes.find((n) => n.id === vault.activeNote) ?? null
    : null;

  const stats = [
    {
      label: "Lifetime x402 Routed",
      value: vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "$5,902.00",
      sub: "USDC settled on Testnet",
    },
    {
      label: "Paid API Calls Split",
      value: vault ? String(vault.stats.lifetimePayments) : "14",
      sub: "Deterministic vault syncs",
    },
    {
      label: "Backer Payouts",
      value: vault ? "$" + usdc(vault.stats.lifetimeToBackers) : "$1,248.40",
      sub: "Claimable pro-rata",
    },
    {
      label: "Current Ledger",
      value: data?.ledger ? "#" + data.ledger.toLocaleString() : "Live RPC",
      sub: vault ? short(vault.id, 6, 4) : "Stellar Soroban",
    },
  ];

  return (
    <section className="py-20 md:py-28">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-[var(--hair)] bg-white px-5 py-4 shadow-[0_6px_24px_rgba(10,18,14,0.03)]"
            >
              <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted)]">{s.label}</p>
              <p className="tnum mt-2 text-[26px] font-bold tracking-tight text-[var(--ink)] md:text-[30px]">
                {s.value}
              </p>
              <p className="mt-1 text-[12px] text-[var(--grey)]">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="eyebrow">Live Infrastructure</span>
            <h2 className="h-display mt-4 text-[38px] sm:text-[48px] md:text-[58px]">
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
            href="/simulator"
            className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[30px] border border-[var(--hair)] bg-white p-7 shadow-[0_20px_60px_rgba(10,18,14,0.06)] transition-transform duration-300 hover:-translate-y-1 md:p-9"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#d5f518]/25 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
            <div className="relative z-10">
              <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[#f4f5f2] px-3 py-1 text-[11px] font-medium text-[#116b45]">
                <Terminal size={12} /> X402 GATEWAY
              </span>
              <h3 className="mt-4 text-[26px] font-bold tracking-tight md:text-[30px]">
                Run a live paid API call
              </h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-[var(--grey)]">
                Trigger an HTTP 402 challenge, settle 1 USDC on Stellar Testnet, and watch the vault split update live.
              </p>
            </div>

            <div className="relative mt-8 flex items-end justify-between gap-4">
              <div className="relative h-[138px] w-full max-w-[360px]">
                <motion.div className="absolute bottom-0 left-0 w-[86%] rounded-2xl border border-white/10 bg-[#0f1110] p-4 text-white shadow-xl transition-transform duration-500 group-hover:-rotate-2 group-hover:-translate-y-2">
                  <div className="mono flex items-center justify-between text-[10.5px] text-[#8b9890]">
                    <span>GET /api/x402/market-brief</span>
                    <span className="text-[#d5f518]">402 -&gt; 200</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[13px] font-semibold">1.00 USDC Settled</span>
                    <span className="mono rounded bg-[#10b981]/20 px-2 py-0.5 text-[10.5px] text-[#6ee7b7]">
                      0.20 / 0.80 split
                    </span>
                  </div>
                </motion.div>
                <motion.div className="absolute bottom-3 right-0 w-[56%] rounded-2xl border border-[#d5f518]/40 bg-[#171b19] p-3.5 text-white shadow-2xl transition-transform duration-500 group-hover:translate-x-2 group-hover:rotate-3 group-hover:-translate-y-3">
                  <p className="mono text-[9.5px] uppercase text-[#d5f518]">Soroban sync()</p>
                  <p className="tnum mt-1 text-[16px] font-bold">Confirmed</p>
                </motion.div>
              </div>

              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0d0e0d] text-white transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#d5f518] group-hover:text-[#0d0e0d]">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </Link>

          <Link
            href="/vaults"
            className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[30px] border border-[var(--hair)] bg-white p-7 shadow-[0_20px_60px_rgba(10,18,14,0.06)] transition-transform duration-300 hover:-translate-y-1 md:p-9"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#10b981]/20 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
            <div className="relative z-10">
              <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[#f4f5f2] px-3 py-1 text-[11px] font-medium text-[#116b45]">
                <Layers size={12} /> SOROBAN VAULTS
              </span>
              <h3 className="mt-4 text-[26px] font-bold tracking-tight md:text-[30px]">
                Inspect live revenue vaults
              </h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-[var(--grey)]">
                Audit real-time repayment progress, payer concentration, self-paid flags, and historical note settlements.
              </p>
            </div>

            <div className="relative mt-8 flex items-end justify-between gap-4">
              <div className="relative h-[138px] w-full max-w-[360px]">
                <div className="absolute bottom-0 left-0 w-[86%] rounded-2xl border border-[#e2e5de] bg-[#f9faf7] p-4 shadow-lg transition-transform duration-500 group-hover:-rotate-2 group-hover:-translate-y-2">
                  <div className="flex items-center justify-between">
                    <span className="mono text-[10.5px] font-semibold text-[#116b45]">
                      ACTIVE NOTE #{activeNote?.id ?? 4}
                    </span>
                    <span className="mono text-[10.5px] text-[#6e746f]">
                      {activeNote ? activeNote.status : "Repaying"}
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e2e5de]">
                    <div className="h-full w-[38%] rounded-full bg-[#07382b]" />
                  </div>
                  <p className="mono mt-2.5 text-[11px] text-[#575c58]">
                    {activeNote ? usdc(activeNote.repaid) + " / " + usdc(activeNote.repayCap) + " USDC repaid" : "On-chain escrow active"}
                  </p>
                </div>
                <div className="absolute bottom-3 right-0 w-[52%] rounded-2xl bg-[#07382b] p-3.5 text-white shadow-2xl transition-transform duration-500 group-hover:translate-x-2 group-hover:rotate-3 group-hover:-translate-y-3">
                  <p className="mono text-[9.5px] uppercase text-[#b8ebd0]">Notes Repaid</p>
                  <p className="tnum mt-1 text-[16px] font-bold text-[#d5f518]">
                    {vault ? vault.stats.notesRepaid + " / " + vault.stats.notesOpened : "1 / 4"}
                  </p>
                </div>
              </div>

              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0d0e0d] text-white transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#d5f518] group-hover:text-[#0d0e0d]">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
