"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { accountUrl, contractUrl, short, txUrl, usdc, type NoteView, type VaultView } from "@/lib/types";

function fmtDate(ts: number) {
  if (!ts) return "not set";
  return new Date(ts * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Metric({ label, value, unit, dark }: { label: string; value: string; unit?: string; dark?: boolean }) {
  return (
    <div>
      <p className={"text-[12.5px] " + (dark ? "text-[#a79fba]" : "text-[var(--muted)]")}>{label}</p>
      <p className="mt-1 text-[22px] font-semibold leading-none tracking-tight md:text-[26px]">
        {value} {unit ? <span className={"text-[12px] font-normal " + (dark ? "text-[#a79fba]" : "text-[var(--muted)]")}>{unit}</span> : null}
      </p>
    </div>
  );
}

function ActiveNote({ note }: { note: NoteView }) {
  const pct = note.progressBps / 100;
  const delinquent = note.status === "Delinquent";
  return (
    <div className="grid-dark island relative overflow-hidden p-6 text-white md:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6d4fd1] opacity-30 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#a79fba]">Active note</p>
          <h2 className="mt-3 text-[34px] font-semibold tracking-tight md:text-[46px]">Note #{note.id}</h2>
        </div>
        <StatusPill status={note.status} dark />
      </div>

      <div className="relative mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-[#a79fba]">Repaid to backers</p>
            <p className="mt-1 text-[40px] font-semibold leading-none tracking-tight md:text-[56px]">
              {usdc(note.repaid)} <span className="text-[16px] font-normal text-[#a79fba]">/ {usdc(note.repayCap)} USDC</span>
            </p>
          </div>
          <p className="text-[28px] font-semibold text-[var(--accent)] md:text-[36px]">{pct.toFixed(2)}%</p>
        </div>
        <div className="relative mt-5 h-4 overflow-hidden rounded-full bg-white/10">
          <motion.span
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#8d6fe6,#d8c9fb)]"
            initial={{ width: 0 }}
            animate={{ width: Math.max(1.2, pct) + "%" }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
          <span className="absolute inset-y-0 w-px bg-white/40" style={{ left: (note.capBps ? (10000 / note.capBps) * 100 : 0) + "%" }} title="Principal" />
        </div>
        <div className="mt-2 flex justify-between text-[12px] text-[#a79fba]">
          <span>0</span>
          <span>principal {usdc(note.raiseTarget, 0)}</span>
          <span>cap {usdc(note.repayCap, 0)}</span>
        </div>
      </div>

      <div className="relative mt-9 grid grid-cols-2 gap-6 border-t border-white/10 pt-7 md:grid-cols-4">
        <Metric dark label="Funded principal" value={usdc(note.raised, 0)} unit="USDC" />
        <Metric dark label="Repayment cap" value={(note.capBps / 10000).toFixed(2) + "x"} unit={usdc(note.repayCap, 0) + " USDC"} />
        <Metric dark label="Revenue share" value={note.takeRateBps / 100 + "%"} unit="to backers" />
        <Metric dark label="Backers" value={String(note.backerCount)} />
        <Metric dark label="Revenue through note" value={usdc(note.revenueTotal)} unit="USDC" />
        <Metric dark label="Payments routed" value={String(note.paymentCount)} />
        <Metric dark label="Distinct payers" value={String(note.distinctPayers)} />
        <Metric dark label="Top payer share" value={(note.topPayerShareBps / 100).toFixed(1) + "%"} />
      </div>

      <div className="relative mt-8 flex flex-wrap items-center gap-2">
        <span className={"chip " + (delinquent ? "!bg-[#fbeedb] !text-[#9a5b12]" : "!bg-white/10 !text-[#e6e1ef]")}>
          {delinquent ? "Delinquent: term ended below cap" : "On schedule"}
        </span>
        <span className="chip !bg-white/10 !text-[#e6e1ef]">Term ends {fmtDate(note.termEndsAt)}</span>
        <span className="chip !bg-white/10 !text-[#e6e1ef]">Self paid {usdc(note.selfPaidRevenue)} USDC</span>
        <span className="chip !bg-white/10 !text-[#e6e1ef]">Direct {usdc(note.directRevenue)} USDC</span>
      </div>
    </div>
  );
}

function NoteRow({ note }: { note: NoteView }) {
  const [open, setOpen] = useState(false);
  const pct = note.status === "Funding" ? (Number(note.raised) / Math.max(1, Number(note.raiseTarget))) * 100 : note.progressBps / 100;
  return (
    <div className="border-b border-[var(--hair)]">
      <button onClick={() => setOpen((v) => !v)} className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 py-5 text-left md:grid-cols-[48px_1.2fr_1fr_1fr_120px_32px] md:gap-6" aria-expanded={open}>
        <span className="mono text-[12px] text-[var(--muted)]">0{note.id}</span>
        <span className="text-[22px] font-medium tracking-tight md:text-[28px]">Note #{note.id}</span>
        <span className="hidden text-[14px] text-[var(--grey)] md:block">Raised {usdc(note.raised, 0)} USDC</span>
        <span className="hidden text-[14px] text-[var(--grey)] md:block">Repaid {usdc(note.repaid)} / {usdc(note.repayCap, 0)}</span>
        <StatusPill status={note.status} />
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="hidden md:block"><ChevronDown size={18} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="mb-6 grid gap-5 rounded-[22px] bg-white p-5 shadow-[0_10px_30px_rgba(30,18,50,0.05)] md:grid-cols-4 md:p-6">
              <div className="md:col-span-4">
                <div className="flex justify-between text-[13px] text-[var(--grey)]"><span>{note.status === "Funding" ? "Funding progress" : "Repayment progress"}</span><span>{pct.toFixed(1)}%</span></div>
                <div className="progress mt-2"><span style={{ width: Math.max(1, pct) + "%" }} /></div>
              </div>
              <Metric label="Raise target" value={usdc(note.raiseTarget, 0)} unit="USDC" />
              <Metric label="Cap" value={(note.capBps / 10000).toFixed(2) + "x"} />
              <Metric label="Take rate" value={note.takeRateBps / 100 + "%"} />
              <Metric label="Backers" value={String(note.backerCount)} />
              <Metric label="Payments" value={String(note.paymentCount)} />
              <Metric label="Distinct payers" value={String(note.distinctPayers)} />
              <Metric label="Opened" value={fmtDate(note.openedAt)} />
              <Metric label="Term" value={note.termSecs >= 86400 ? Math.round(note.termSecs / 86400) + " days" : note.termSecs + " s"} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VaultBlock({ vault, index }: { vault: VaultView; index: number }) {
  const active = vault.activeNote ? vault.notes.find((n) => n.id === vault.activeNote) ?? null : null;
  return (
    <div className="mt-10">
      <div className="soft-card flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#141218] text-[var(--accent)] mono text-[13px]">V{index + 1}</span>
          <div>
            <p className="text-[18px] font-semibold tracking-tight">Seller vault</p>
            <a href={contractUrl(vault.id)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 text-[12.5px] text-[var(--grey)]">{short(vault.id, 8, 8)} <ExternalLink size={12} /></a>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 text-[13px]">
          <div><p className="text-[var(--muted)]">Seller</p><a className="mono" href={accountUrl(vault.seller)} target="_blank" rel="noreferrer">{short(vault.seller, 6, 6)}</a></div>
          <div><p className="text-[var(--muted)]">Notes</p><p className="font-semibold">{vault.noteCount}</p></div>
          <div><p className="text-[var(--muted)]">Unrouted balance</p><p className="font-semibold">{usdc(vault.vaultBalance)} USDC</p></div>
          <div><p className="text-[var(--muted)]">Lifetime to seller</p><p className="font-semibold">{usdc(vault.stats.lifetimeToSeller, 0)} USDC</p></div>
        </div>
      </div>

      <div className="mt-4">
        {active ? (
          <ActiveNote note={active} />
        ) : (
          <div className="grid-dark island p-8 text-white">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#a79fba]">Active note</p>
            <p className="mt-3 text-[24px] font-semibold">No note is funding or repaying right now.</p>
            <a href="/notes" className="btn-accent mt-5">Open a note <ArrowUpRight size={16} /></a>
          </div>
        )}
      </div>

      <div className="mt-14">
        <div className="flex items-end justify-between">
          <h3 className="text-[28px] font-semibold tracking-tight md:text-[36px]">All notes</h3>
          <span className="mono text-[12px] text-[var(--muted)]">{vault.notes.length} total</span>
        </div>
        <div className="mt-5 border-t border-[var(--hair)]">
          {vault.notes.map((n) => <NoteRow key={n.id} note={n} />)}
        </div>
      </div>
    </div>
  );
}

export function VaultsView() {
  const { data, error } = useOverview(10000);
  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Live vaults"
        title="Every note,"
        accent="read on chain."
        sub="State is read straight from the Accrua factory and seller vault on Stellar testnet, and refreshes every few seconds."
        right={
          <p className="mt-3 flex items-center gap-2 text-[13px] text-[var(--grey)]">
            <span className="live-dot" /> {data ? "Ledger " + data.ledger : "Connecting to Stellar RPC"}
          </p>
        }
      />
      <div className="wrap">
        {error && !data && <p className="mt-10 rounded-2xl bg-[#f9e2e2] p-4 text-[#a3302f]">Could not read testnet: {error}</p>}
        {!data && !error && (
          <div className="mt-10 grid gap-4">
            <div className="h-24 animate-pulse rounded-[28px] bg-white/70" />
            <div className="h-80 animate-pulse rounded-[32px] bg-[#1b1822]/90" />
          </div>
        )}
        {data?.vaults.map((v, i) => <VaultBlock key={v.id} vault={v} index={i} />)}
      </div>
    </div>
  );
}
