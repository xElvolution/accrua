"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { useOverview } from "../useOverview";
import { contractUrl, short, usdc } from "@/lib/types";
import { Reveal } from "./Reveal";

export function LiveSnapshot() {
  const { data } = useOverview(15000);
  const v = data?.vaults[0];
  const active = v?.activeNote ? v.notes.find((n) => n.id === v.activeNote) ?? null : null;
  const stats = [
    ["Revenue routed", v ? usdc(v.stats.lifetimeRevenue, 0) : "...", "USDC"],
    ["Paid calls", v ? String(v.stats.lifetimePayments) : "...", "routed"],
    ["Paid to backers", v ? usdc(v.stats.lifetimeToBackers, 0) : "...", "USDC"],
    ["Notes repaid", v ? v.stats.notesRepaid + " / " + v.stats.notesOpened : "...", "opened"],
  ];
  return (
    <section className="py-20 md:py-28">
      <div className="wrap">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">Live from testnet</span>
              <h2 className="h-display mt-5 text-[38px] md:text-[54px]">Real products,<br />real on chain revenue.</h2>
            </div>
            <Link href="/vaults" className="btn-ghost">Open live vaults <ArrowUpRight size={15} /></Link>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {stats.map(([k, val, unit], i) => (
            <Reveal key={k} delay={i * 0.07}>
              <div className="soft-card h-full p-5 md:p-7">
                <p className="text-[13px] text-[var(--grey)]">{k}</p>
                <p className="mt-3 text-[32px] font-semibold leading-none tracking-tight md:text-[44px]">{val}</p>
                <p className="mono mt-2 text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">{unit}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Reveal>
            <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="soft-card relative h-full overflow-hidden p-6 md:p-8">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[var(--accent)] opacity-40 blur-3xl" />
              <div className="relative flex items-center justify-between">
                <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Active note</p>
                <span className="chip">{active ? active.status : "none"}</span>
              </div>
              {active ? (
                <div className="relative mt-5">
                  <p className="text-[26px] font-semibold tracking-tight">Note #{active.id} on vault {short(active.vault, 4, 4)}</p>
                  <div className="mt-6 flex items-baseline justify-between">
                    <p className="text-[15px] text-[var(--grey)]">Repaid {usdc(active.repaid)} of {usdc(active.repayCap)} USDC</p>
                    <p className="text-[15px] font-semibold">{(active.progressBps / 100).toFixed(1)}%</p>
                  </div>
                  <div className="progress mt-2"><span style={{ width: Math.max(1.5, active.progressBps / 100) + "%" }} /></div>
                  <div className="mt-5 grid grid-cols-3 gap-3 text-[13px]">
                    <div><p className="text-[var(--muted)]">Raised</p><p className="font-semibold">{usdc(active.raised, 0)} USDC</p></div>
                    <div><p className="text-[var(--muted)]">Take rate</p><p className="font-semibold">{active.takeRateBps / 100}%</p></div>
                    <div><p className="text-[var(--muted)]">Backers</p><p className="font-semibold">{active.backerCount}</p></div>
                  </div>
                </div>
              ) : (
                <p className="relative mt-6 text-[var(--grey)]">No note is in repayment right now.</p>
              )}
            </motion.div>
          </Reveal>
          <Reveal delay={0.08}>
            <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="grid-dark island relative h-full overflow-hidden p-6 text-white md:p-8">
              <div className="flex items-center justify-between">
                <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#a79fba]">Latest vault events</p>
                <span className="flex items-center gap-2 text-[12px] text-[#cfc8dc]"><span className="live-dot" /> ledger {data?.ledger ?? "..."}</span>
              </div>
              <ul className="mt-5 divide-y divide-white/10">
                {(data?.activity ?? []).slice(0, 4).map((a) => (
                  <li key={a.txHash + a.kind} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                    <span className="flex items-center gap-3">
                      <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                      <span className="capitalize">{a.kind.replaceAll("_", " ")}</span>
                      {a.noteId ? <span className="text-[#9d96aa]">note #{a.noteId}</span> : null}
                    </span>
                    <a href={"https://stellar.expert/explorer/testnet/tx/" + a.txHash} target="_blank" rel="noreferrer" className="mono text-[12px] text-[var(--accent)]">{short(a.txHash, 6, 4)}</a>
                  </li>
                ))}
                {!data && <li className="py-3 text-[14px] text-[#9d96aa]">Reading Stellar testnet...</li>}
              </ul>
              {v && (
                <a href={contractUrl(v.id)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-[13px] text-[#cfc8dc]">
                  Vault {short(v.id, 6, 6)} <ArrowUpRight size={13} />
                </a>
              )}
            </motion.div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
