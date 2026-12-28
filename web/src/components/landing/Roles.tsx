"use client";
import Link from "next/link";
import { motion, useMotionValue, useSpring, AnimatePresence } from "motion/react";
import { ArrowUpRight, Coins, Cpu, FileSpreadsheet, ShieldAlert, Terminal } from "lucide-react";
import { useState } from "react";

const MECHANISMS = [
  {
    key: "securitization",
    icon: FileSpreadsheet,
    title: "Revenue Securitization",
    sub: "Upfront USDC capital",
    desc: "API sellers open a fixed-cap revenue note with a custom raise target, repayment multiple, and take rate. Zero equity dilution.",
    chips: ["1.20x Cap", "20% Take Rate", "Non-Dilutive"],
    href: "/app/notes",
    preview: { tag: "NOTE TERMS", headline: "$500 -> $600 Cap", metric: "20% revenue slice", accent: "Instant advance on fill" },
  },
  {
    key: "gateway",
    icon: Terminal,
    title: "HTTP 402 Gateway",
    sub: "Machine-native monetization",
    desc: "Clients and AI agents hit your endpoint, receive a standard HTTP 402 challenge, and pay in USDC with zero invoicing friction.",
    chips: ["x402 Standard", "AI Agent Ready", "5s Finality"],
    href: "/app/simulator",
    preview: { tag: "HTTP 402", headline: "GET /market-brief", metric: "1.00 USDC exact", accent: "Facilitator settled" },
  },
  {
    key: "split",
    icon: Cpu,
    title: "Automatic Vault Split",
    sub: "Deterministic Soroban sync",
    desc: "Incoming USDC lands directly in the seller's Soroban vault. Every sync splits the take rate to backers and routes the rest to the seller.",
    chips: ["Soroban Smart Contract", "Atomic Split", "Zero Custody"],
    href: "/app/vaults",
    preview: { tag: "WATERFALL", headline: "0.20 / 0.80 USDC", metric: "Permissionless sync()", accent: "On-chain accounting" },
  },
  {
    key: "claims",
    icon: Coins,
    title: "Pro-Rata Backer Claims",
    sub: "Transferable note shares",
    desc: "Backers receive proportional shares of the revenue stream, can transfer positions on-chain, and claim accrued USDC at any ledger.",
    chips: ["Pro-Rata Yield", "Transferable Shares", "Instant Claim"],
    href: "/app/notes",
    preview: { tag: "BACKER POOL", headline: "100% Pro-Rata", metric: "Claim anytime", accent: "No lockup after accrual" },
  },
  {
    key: "delinquency",
    icon: ShieldAlert,
    title: "Delinquency Guardrails",
    sub: "Protocol-enforced protection",
    desc: "If a note passes its term unpaid, anyone can flag delinquency to step up the backer share by +30% while keeping 20% for seller operations.",
    chips: ["+30% Step-Up", "20% Seller Floor", "Wash-Trade Metrics"],
    href: "/app/activity",
    preview: { tag: "RISK ENGINE", headline: "+30% Step-Up Rule", metric: "20% seller floor", accent: "Self-paid tracking" },
  },
];

export function Roles() {
  const [active, setActive] = useState<number | null>(null);
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const sx = useSpring(mx, { stiffness: 220, damping: 24 });
  const sy = useSpring(my, { stiffness: 220, damping: 24 });

  return (
    <section
      id="protocol"
      className="relative py-20 md:py-28"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - rect.left + 26);
        my.set(e.clientY - rect.top - 58);
      }}
      onMouseLeave={() => setActive(null)}
    >
      <div className="wrap">
        <div className="max-w-3xl">
          <span className="eyebrow">Protocol Architecture</span>
          <h2 className="h-display mt-4 text-[38px] sm:text-[50px] md:text-[60px]">
            One vault. Five guarantees.
            <br />
            <span className="text-[var(--grey)]">From API call to payout.</span>
          </h2>
        </div>

        <div className="mt-14 divide-y divide-[var(--hair)] border-y border-[var(--hair)]">
          {MECHANISMS.map((m, idx) => {
            const dimmed = active !== null && active !== idx;
            const isHovered = active === idx;
            const Icon = m.icon;
            return (
              <Link
                key={m.key}
                href={m.href}
                onMouseEnter={() => setActive(idx)}
                className={
                  "group grid grid-cols-1 items-center gap-5 py-8 transition-opacity duration-200 md:grid-cols-12 md:gap-6 md:py-10 " +
                  (dimmed ? "opacity-30" : "opacity-100")
                }
              >
                <div className="flex items-start gap-4 md:col-span-5">
                  <span
                    className={
                      "mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 " +
                      (isHovered
                        ? "border-[#0d0e0d] bg-[#0d0e0d] text-[#d5f518]"
                        : "border-[var(--hair)] bg-[var(--surface)] text-[var(--emerald-text)]")
                    }
                  >
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--ink)] md:text-[32px]">
                      {m.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] text-[var(--muted)]">{m.sub}</p>
                  </div>
                </div>

                <div className="md:col-span-5">
                  <p className="text-[14.5px] leading-relaxed text-[var(--grey)]">{m.desc}</p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {m.chips.map((c) => (
                      <span
                        key={c}
                        className={
                          "chip transition-colors duration-200 " +
                          (isHovered ? "bg-[#e6fa7a] text-[#14432a]" : "")
                        }
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end md:col-span-2">
                  <span
                    className={
                      "flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-250 " +
                      (isHovered
                        ? "rotate-45 border-[#0d0e0d] bg-[#0d0e0d] text-[#d5f518]"
                        : "border-[#cfd4cc] bg-transparent text-[#0d0e0d]")
                    }
                  >
                    <ArrowUpRight size={19} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {active !== null && (
          <motion.div
            key="cursor-preview"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.18 }}
            style={{ x: sx, y: sy }}
            className="pointer-events-none absolute left-0 top-0 z-30 hidden w-[236px] rounded-[22px] border border-white/15 bg-[#0f1110]/95 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.34)] backdrop-blur-md lg:block"
          >
            <div className="flex items-center justify-between">
              <span className="mono rounded-md bg-[#d5f518] px-2 py-0.5 text-[10px] font-bold text-[#0d0e0d]">
                {MECHANISMS[active].preview.tag}
              </span>
              <span className="mono text-[10px] text-[#8b9890]">View -&gt;</span>
            </div>
            <p className="mt-3 text-[16px] font-bold tracking-tight text-white">
              {MECHANISMS[active].preview.headline}
            </p>
            <p className="mono mt-1 text-[12px] text-[#d5f518]">{MECHANISMS[active].preview.metric}</p>
            <p className="mt-2 border-t border-white/10 pt-2 text-[11.5px] text-[#9aa49e]">
              {MECHANISMS[active].preview.accent}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
