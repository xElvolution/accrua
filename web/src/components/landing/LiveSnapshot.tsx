"use client";
import Link from "next/link";
import { motion, useInView } from "motion/react";
import { ArrowUpRight, Layers, Terminal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOverview } from "../useOverview";
import { short, usdc } from "@/lib/types";

function ScrollCounter({
  value,
  prefix = "",
  decimals = 0,
}: {
  value: number | null;
  prefix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const prevRef = useRef(0);
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    if (value === null || !inView) return;
    const from = prevRef.current;
    const target = value;
    const t0 = performance.now();
    const dur = from === 0 ? 700 : 400;
    let raf = 0;
    function tick(now: number) {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const cur = from + (target - from) * ease;
      setDisplay(cur);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  if (value === null || display === null) {
    return (
      <span ref={ref} className="tnum text-[var(--muted)]">
        ...
      </span>
    );
  }

  return (
    <span ref={ref} className="tnum">
      {prefix}
      {display.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </span>
  );
}

export function LiveSnapshot() {
  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const activeNote = vault?.activeNote
    ? vault.notes.find((n) => n.id === vault.activeNote) ?? null
    : null;

  const progressPct = activeNote ? Math.min(100, Math.max(4, Math.round(activeNote.progressBps / 100))) : 0;
  const takePct = activeNote ? Math.round(activeNote.takeRateBps / 100) : 20;
  const sellerPct = 100 - takePct;

  const revNum = vault ? Number(vault.stats.lifetimeRevenue) / 1e7 : null;
  const callsNum = vault ? vault.stats.lifetimePayments : null;
  const backersNum = vault ? Number(vault.stats.lifetimeToBackers) / 1e7 : null;

  const stats = [
    {
      label: "Lifetime x402 Routed",
      node: <ScrollCounter value={revNum} prefix="$" decimals={2} />,
      sub: "Live USDC on Stellar Testnet",
    },
    {
      label: "Paid API Calls Split",
      node: <ScrollCounter value={callsNum} decimals={0} />,
      sub: "Deterministic vault syncs",
    },
    {
      label: "Backer Payouts",
      node: <ScrollCounter value={backersNum} prefix="$" decimals={2} />,
      sub: "Claimable pro-rata",
    },
    {
      label: "Current Ledger",
      node: (
        <span className="tnum">
          {data?.ledger ? "#" + data.ledger.toLocaleString() : "..."}
        </span>
      ),
      sub: vault ? short(vault.id, 6, 4) : "Reading Soroban RPC",
    },
  ];

  return (
    <section id="protocol" className="py-16 md:py-24">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s, idx) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 22, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3 }}
              className="surface-card rounded-2xl border border-[var(--hair)] bg-[var(--surface)] px-5 py-4 shadow-[0_6px_24px_rgba(10,18,14,0.03)] transition-colors hover:border-[#10b981]/40"
            >
              <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted)]">{s.label}</p>
              <p className="mt-2 text-[24px] font-bold tracking-tight text-[var(--ink)] md:text-[28px]">
                {s.node}
              </p>
              <p className="mt-1 text-[12px] text-[var(--grey)]">{s.sub}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mt-20 grid gap-6 lg:grid-cols-12 lg:items-end"
        >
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
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.99 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 grid gap-6 lg:grid-cols-2"
        >
          <Link
            href="/app/simulator"
            className="group flex flex-col justify-between rounded-[28px] border border-[var(--hair)] bg-[var(--surface)] p-7 shadow-[0_18px_50px_rgba(10,18,14,0.055)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#10b981]/45 md:p-8"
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
                Trigger an HTTP 402 challenge, settle 1 USDC on Stellar Testnet, and unlock live Stellar Horizon DEX market data.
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
                  {activeNote ? "ACTIVE NOTE #" + activeNote.id : "READING SOROBAN RPC"}
                </span>
                <span className="mono rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#065f46]">
                  {vault ? vault.stats.notesRepaid + " / " + vault.stats.notesOpened + " NOTES REPAID" : "SYNCING"}
                </span>
              </div>

              <div className="mt-3.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="mono font-medium text-[var(--grey)]">
                    {activeNote
                      ? usdc(activeNote.repaid) + " / " + usdc(activeNote.repayCap) + " USDC repaid"
                      : "Reading on-chain state..."}
                  </span>
                  <span className="mono font-semibold text-[var(--emerald-text)]">
                    {activeNote ? progressPct + "%" : "..."}
                  </span>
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
                  <p className="mt-0.5 text-[12.5px] font-bold text-[var(--emerald-text)]">On-Chain</p>
                </div>
              </div>
            </div>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
