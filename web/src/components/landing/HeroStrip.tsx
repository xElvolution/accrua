"use client";
import { motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Lock, ShieldCheck, Sparkles, Terminal, Zap } from "lucide-react";
import { useState } from "react";
import { useOverview } from "../useOverview";
import { short, usdc } from "@/lib/types";

function TiltCard({
  children,
  offsetClass,
  dark = false,
}: {
  children: React.ReactNode;
  offsetClass: string;
  dark?: boolean;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, scale: 1 });

  return (
    <motion.div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ rx: -py * 12, ry: px * 12, scale: 1.03 });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, scale: 1 })}
      animate={{ rotateX: tilt.rx, rotateY: tilt.ry, scale: tilt.scale }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      style={{ transformStyle: "preserve-3d", perspective: 900 }}
      className={
        "group relative w-[290px] shrink-0 overflow-hidden rounded-[26px] border p-5 transition-shadow duration-300 sm:w-[320px] " +
        offsetClass +
        " " +
        (dark
          ? "border-white/10 bg-[#111312] text-white shadow-[0_24px_60px_rgba(0,0,0,0.22)]"
          : "border-[#0d0e0d]/10 bg-white text-[#0d0e0d] shadow-[0_22px_55px_rgba(10,18,14,0.08)]")
      }
    >
      <div className="transition-transform duration-300 group-hover:scale-[1.015]">{children}</div>
    </motion.div>
  );
}

export function HeroStrip() {
  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const activeNote = vault?.activeNote
    ? vault.notes.find((n) => n.id === vault.activeNote) ?? vault.notes[vault.notes.length - 1]
    : vault?.notes[vault.notes.length - 1];

  const noteId = activeNote?.id ?? 4;
  const takePct = activeNote ? (activeNote.takeRateBps / 100).toFixed(0) : "20";
  const sellerPct = activeNote ? (100 - activeNote.takeRateBps / 100).toFixed(0) : "80";
  const repaidStr = activeNote ? usdc(activeNote.repaid) : "42.60";
  const capStr = activeNote ? usdc(activeNote.repayCap) : "600.00";
  const progress = activeNote ? Math.min(100, Math.round(activeNote.progressBps / 100)) : 7;
  const lifetimeRev = vault ? usdc(vault.stats.lifetimeRevenue) : "5,902.00";
  const vaultId = vault?.id ?? "CB4V...7K9M";

  const cards = [
    <TiltCard key="note-live" offsetClass="mt-4" dark>
      <div className="flex items-center justify-between">
        <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[#d5f518]/15 px-2.5 py-1 text-[10.5px] font-medium text-[#d5f518]">
          <span className="live-dot" /> NOTE #{noteId} LIVE
        </span>
        <span className="mono text-[11px] text-[#8b9890]">1.20x Cap</span>
      </div>
      <p className="mt-4 text-[12px] text-[#9aa49e]">Repaid to backers</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="tnum text-[32px] font-bold tracking-tight text-white">{"$" + repaidStr}</span>
        <span className="mono text-[12px] text-[#7e8a83]">{"/ $" + capStr}</span>
      </div>
      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#d5f518]"
          style={{ width: Math.max(12, progress) + "%" }}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.04] p-3">
        <div>
          <p className="mono text-[10px] uppercase text-[#7e8a83]">Backer share</p>
          <p className="tnum mt-0.5 text-[15px] font-semibold text-[#d5f518]">{takePct}%</p>
        </div>
        <div>
          <p className="mono text-[10px] uppercase text-[#7e8a83]">Seller keeps</p>
          <p className="tnum mt-0.5 text-[15px] font-semibold text-white">{sellerPct}%</p>
        </div>
      </div>
    </TiltCard>,

    <TiltCard key="http-402" offsetClass="mt-0">
      <div className="flex items-center justify-between">
        <span className="mono inline-flex items-center gap-1.5 rounded-lg bg-[#0f1110] px-2.5 py-1 text-[10.5px] font-semibold text-[#d5f518]">
          <Terminal size={12} /> HTTP 402
        </span>
        <span className="mono text-[11px] font-medium text-[#116b45]">200 SETTLED</span>
      </div>
      <div className="mono mt-4 space-y-1.5 rounded-2xl bg-[#f4f5f2] p-3.5 text-[11px] text-[#222523]">
        <div className="flex justify-between">
          <span className="text-[#6e746f]">endpoint</span>
          <span className="font-semibold">/api/x402/market-brief</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#6e746f]">price</span>
          <span className="font-semibold text-[#116b45]">1.00 USDC</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#6e746f]">network</span>
          <span>stellar:testnet</span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-[#e2e5de] pt-3">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0d0e0d]">
          <CheckCircle2 size={14} className="text-[#116b45]" /> Facilitator verified
        </span>
        <span className="mono text-[11px] text-[#6e746f]">~5.1s finality</span>
      </div>
    </TiltCard>,

    <TiltCard key="waterfall" offsetClass="mt-7" dark>
      <div className="flex items-center justify-between">
        <span className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#9aa49e]">Atomic Vault Split</span>
        <Zap size={14} className="text-[#d5f518]" />
      </div>
      <p className="mt-3 text-[19px] font-bold tracking-tight text-white">1.00 USDC Call Split</p>
      <div className="mt-4 space-y-3">
        <div>
          <div className="flex justify-between text-[12px]">
            <span className="text-[#b8ebd0]">Backer pool ({takePct}%)</span>
            <span className="mono font-semibold text-[#d5f518]">+0.20 USDC</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full rounded-full bg-white/10">
            <div className="h-full w-[20%] rounded-full bg-[#d5f518]" />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[12px]">
            <span className="text-[#c7d1cb]">API Seller ({sellerPct}%)</span>
            <span className="mono font-semibold text-white">+0.80 USDC</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full rounded-full bg-white/10">
            <div className="h-full w-[80%] rounded-full bg-[#10b981]" />
          </div>
        </div>
      </div>
      <p className="mono mt-4 text-[11px] text-[#7e8a83]">Enforced in Soroban sync()</p>
    </TiltCard>,

    <TiltCard key="vault-proof" offsetClass="mt-1">
      <div className="flex items-center justify-between">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#07382b] text-[#d5f518]">
          <ShieldCheck size={18} />
        </span>
        <span className="mono rounded-full bg-[#e6fa7a] px-2.5 py-1 text-[10.5px] font-semibold text-[#14432a]">
          ZERO CUSTODY
        </span>
      </div>
      <p className="mt-4 text-[18px] font-bold tracking-tight">Soroban Revenue Vault</p>
      <p className="mt-1 text-[13px] leading-snug text-[#575c58]">
        Immutable escrow and deterministic waterfall accounting on Stellar.
      </p>
      <div className="mt-4 flex items-center justify-between rounded-xl border border-[#e2e5de] bg-[#f9faf7] px-3 py-2.5">
        <span className="mono text-[11.5px] text-[#575c58]">{short(vaultId, 6, 6)}</span>
        <span className="mono text-[11px] font-semibold text-[#116b45]">{"$" + lifetimeRev}</span>
      </div>
    </TiltCard>,

    <TiltCard key="backer-claim" offsetClass="mt-6" dark>
      <div className="flex items-center justify-between">
        <span className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#9aa49e]">Backer Position</span>
        <Sparkles size={14} className="text-[#d5f518]" />
      </div>
      <p className="mt-3 text-[13px] text-[#9aa49e]">Pro-rata share accrual</p>
      <p className="tnum mt-1 text-[30px] font-bold tracking-tight text-white">
        1.20x <span className="text-[14px] font-medium text-[#d5f518]">target cap</span>
      </p>
      <div className="mt-4 grid grid-cols-3 gap-1.5 text-center">
        {[
          ["Shares", "Fungible"],
          ["Claim", "Anytime"],
          ["Asset", "USDC"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white/[0.05] px-2 py-2">
            <p className="mono text-[9.5px] uppercase text-[#7e8a83]">{k}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-white">{v}</p>
          </div>
        ))}
      </div>
    </TiltCard>,

    <TiltCard key="guardrail" offsetClass="mt-2">
      <div className="flex items-center justify-between">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4f5f2] text-[#0d0e0d]">
          <Lock size={16} />
        </span>
        <span className="mono text-[10.5px] font-semibold text-[#92400e]">RISK GUARDRAIL</span>
      </div>
      <p className="mt-4 text-[17px] font-bold tracking-tight">Delinquency Step-Up</p>
      <p className="mt-1.5 text-[13px] leading-snug text-[#575c58]">
        If term expires unpaid, backer share automatically steps up +30% while keeping at least 20% for seller ops.
      </p>
      <div className="mono mt-4 flex items-center justify-between text-[11px] font-semibold text-[#116b45]">
        <span>On-chain enforcement</span>
        <ArrowUpRight size={13} />
      </div>
    </TiltCard>,
  ];

  return (
    <div className="relative mt-14 overflow-hidden py-6 md:mt-16">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[var(--page)] to-transparent sm:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--page)] to-transparent sm:w-24" />

      <div className="marquee-track flex w-max items-start gap-5 px-4">
        {cards}
        {cards.map((card, i) => (
          <div key={"dup-" + i} aria-hidden>
            {card}
          </div>
        ))}
      </div>
    </div>
  );
}
