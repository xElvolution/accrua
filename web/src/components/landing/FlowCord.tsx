"use client";
import Link from "next/link";
import { motion, useScroll, useTransform, useSpring, useVelocity } from "motion/react";
import { ArrowUpRight, CheckCircle2, Coins, Cpu, Layers, ShieldCheck, Terminal, Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { useOverview } from "../useOverview";
import { LogoMark } from "../Logo";
import { contractUrl, short, usdc } from "@/lib/types";

const STEPS = [
  {
    n: "01",
    title: "HTTP 402 Request",
    desc: "A developer or AI agent calls your paid API endpoint. The gateway replies HTTP 402 with the exact USDC price and your Soroban vault address.",
    icon: Terminal,
    align: "left" as const,
  },
  {
    n: "02",
    title: "Facilitator Settlement",
    desc: "The payer signs a Stellar USDC authorization. The x402 facilitator verifies and settles the payment directly to the vault in ~5 seconds.",
    icon: Cpu,
    align: "right" as const,
  },
  {
    n: "03",
    title: "Vault Split",
    desc: "A permissionless sync() call reads the vault balance delta and atomically splits the agreed take rate (e.g. 20%) to backers and 80% to the seller.",
    icon: Layers,
    align: "left" as const,
  },
  {
    n: "04",
    title: "Backer Claim",
    desc: "Backers accrue pro-rata USDC on every ledger. Shares are transferable on-chain and claimable anytime up to the fixed repayment cap.",
    icon: Coins,
    align: "right" as const,
  },
  {
    n: "05",
    title: "Seller Payout",
    desc: "The seller keeps operating cashflow on every call. Once the note reaches its cap, 100% of future x402 revenue flows straight to the seller.",
    icon: Wallet,
    align: "left" as const,
  },
];

const STACK = ["Stellar", "Soroban", "x402", "USDC SAC", "Freighter", "Next.js"];

export function FlowCord() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress, scrollY } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 70%"],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const pathLength = useTransform(smoothProgress, [0, 1], [0.04, 1]);

  // Pendulum physics for the hanging Vault Credential Pass
  const [hoverAngle, setHoverAngle] = useState(0);
  const scrollVel = useVelocity(scrollY);
  const scrollSwing = useTransform(scrollVel, [-2400, 0, 2400], [11, 0, -11]);
  const smoothScrollSwing = useSpring(scrollSwing, { stiffness: 120, damping: 14, mass: 0.9 });
  const smoothHoverSwing = useSpring(hoverAngle, { stiffness: 160, damping: 12, mass: 0.8 });

  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const factoryId = data?.factory?.id ?? "CC7B...FACTORY";
  const vaultId = vault?.id ?? "CB4V...VAULT";

  return (
    <div ref={sectionRef} className="relative">
      {/* Deep Emerald Scroll-Driven Glowing Cord Band */}
      <section className="emerald-stage relative overflow-hidden py-24 text-white md:py-32">
        {/* Subtle ambient emerald light */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#d5f518]/10 blur-[120px]" />

        <div className="wrap relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow on-dark">Settlement Lifecycle</span>
            <h2 className="h-display mt-4 text-[38px] sm:text-[50px] md:text-[62px]">
              How every paid API call splits on Stellar,{" "}
              <span className="text-[#d5f518]">step by step.</span>
            </h2>
          </div>

          <div className="relative mx-auto mt-16 max-w-4xl">
            {/* Scroll-synced glowing lime cord SVG (desktop) */}
            <svg
              viewBox="0 0 800 1060"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden
              className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
            >
              <defs>
                <filter id="cord-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Faint guide track */}
              <path
                d="M 400 10 C 400 85, 190 95, 190 190 C 190 290, 610 280, 610 390 C 610 500, 190 485, 190 595 C 190 705, 610 695, 610 805 C 610 910, 290 900, 390 980 C 430 1012, 415 1040, 415 1060"
                stroke="rgba(213, 245, 24, 0.14)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* Animated glowing lime cord */}
              <motion.path
                d="M 400 10 C 400 85, 190 95, 190 190 C 190 290, 610 280, 610 390 C 610 500, 190 485, 190 595 C 190 705, 610 695, 610 805 C 610 910, 290 900, 390 980 C 430 1012, 415 1040, 415 1060"
                stroke="#d5f518"
                strokeWidth="6"
                strokeLinecap="round"
                filter="url(#cord-glow)"
                style={{ pathLength }}
              />
            </svg>

            {/* 5 Milestone Nodes */}
            <div className="relative z-10 space-y-12 md:space-y-16">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isRight = s.align === "right";
                return (
                  <motion.div
                    key={s.n}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.45, delay: idx * 0.04 }}
                    className={"flex flex-col gap-4 md:flex-row md:items-center " + (isRight ? "md:justify-end" : "md:justify-start")}
                  >
                    <div
                      className={
                        "flex max-w-md items-start gap-5 rounded-[26px] border border-white/10 bg-[#04221a]/85 p-6 backdrop-blur-md shadow-[0_18px_45px_rgba(0,0,0,0.28)] " +
                        (isRight ? "md:flex-row-reverse md:text-right" : "")
                      }
                    >
                      <motion.div
                        initial={{ scale: 0.65, rotate: -10 }}
                        whileInView={{ scale: 1, rotate: 0 }}
                        viewport={{ once: true, margin: "-60px" }}
                        transition={{ type: "spring", stiffness: 320, damping: 18 }}
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#d5f518] text-[#07382b] shadow-[0_0_32px_rgba(213,245,24,0.35)]"
                      >
                        <Icon size={24} strokeWidth={2.2} />
                      </motion.div>
                      <div>
                        <span className="mono text-[11px] font-semibold tracking-[0.16em] text-[#d5f518]">
                          STEP {s.n}
                        </span>
                        <h3 className="mt-1 text-[21px] font-bold tracking-tight text-white">{s.title}</h3>
                        <p className="mt-2 text-[14px] leading-relaxed text-[#b8ebd0]/85">{s.desc}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Cord Continuity -> Interactive Physics Lanyard Vault Credential Pass */}
      <section className="relative overflow-hidden pb-24 pt-12 md:pb-32 md:pt-16">
        {/* Continuing lime cord curving across top to lanyard hook */}
        <svg
          viewBox="0 0 1200 130"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden
          className="pointer-events-none mx-auto hidden h-[110px] w-full max-w-[1260px] md:block"
        >
          <path
            d="M 600 0 C 600 55, 760 85, 920 85 C 1020 85, 1120 75, 1200 55"
            stroke="#c5e800"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>

        <div className="wrap grid items-center gap-12 lg:grid-cols-12">
          {/* Left Institutional Verification Copy */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3.5 py-1.5 text-[12px] font-semibold text-[#065f46]">
              <span className="live-dot" /> Verified on Stellar Testnet
            </span>
            <h2 className="h-display mt-5 text-[38px] sm:text-[48px] md:text-[56px]">
              Audited Soroban contracts,{" "}
              <span className="mark">zero custody.</span>
            </h2>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[var(--grey)]">
              Accrua never holds seller funds or backer deposits in an off-chain wallet. Every note, share transfer, USDC payment split, and delinquency rule executes deterministically on Stellar Soroban.
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <a
                href={contractUrl(factoryId)}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[var(--hair)] bg-white px-4 py-3.5 transition-colors hover:border-[#0d0e0d]"
              >
                <div>
                  <p className="mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Factory Contract</p>
                  <p className="mono mt-0.5 text-[13px] font-semibold text-[var(--ink)]">{short(factoryId, 8, 6)}</p>
                </div>
                <ArrowUpRight size={16} className="text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ink)]" />
              </a>
              <a
                href={contractUrl(vaultId)}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-[var(--hair)] bg-white px-4 py-3.5 transition-colors hover:border-[#0d0e0d]"
              >
                <div>
                  <p className="mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Seller Vault</p>
                  <p className="mono mt-0.5 text-[13px] font-semibold text-[var(--ink)]">{short(vaultId, 8, 6)}</p>
                </div>
                <ArrowUpRight size={16} className="text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ink)]" />
              </a>
            </div>

            <div className="mt-8">
              <p className="mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--muted)]">Protocol Stack</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STACK.map((item) => (
                  <span
                    key={item}
                    className="rounded-xl border border-[var(--hair)] bg-white px-3.5 py-2 text-[13px] font-semibold text-[var(--ink)] shadow-[0_4px_14px_rgba(10,18,14,0.04)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Interactive Physics Lanyard Vault Pass */}
          <div className="flex flex-col items-center lg:col-span-5 lg:items-end">
            <div
              className="relative flex flex-col items-center pt-2"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const offset = (e.clientX - rect.left) / rect.width - 0.5;
                setHoverAngle(offset * 22);
              }}
              onMouseLeave={() => setHoverAngle(0)}
            >
              {/* Metal clip ring */}
              <div className="h-5 w-5 rounded-full border-[3px] border-[#8b918c] bg-[#f4f5f2] shadow-sm" />

              {/* Swinging Lanyard + Credential Card */}
              <motion.div
                style={{
                  transformOrigin: "top center",
                  rotate: hoverAngle !== 0 ? smoothHoverSwing : smoothScrollSwing,
                }}
                className="flex flex-col items-center"
              >
                {/* Black woven lanyard strap */}
                <div className="flex h-16 w-9 flex-col items-center justify-center rounded-b-lg bg-[#0f1110] shadow-md">
                  <LogoMark size={16} />
                </div>
                <div className="h-4 w-3 rounded-b bg-[#b9c0ba]" />

                {/* Hanging Vault Credential Pass */}
                <div className="relative -mt-1 w-[300px] overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-br from-[#0f1110] via-[#131d18] to-[#07382b] p-6 text-white shadow-[0_30px_70px_rgba(7,56,43,0.32)] sm:w-[325px]">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#d5f518]/20 blur-2xl" />
                  <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-white/20" />

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <LogoMark size={20} />
                      <span className="text-[15px] font-bold tracking-tight">Accrua Pass</span>
                    </span>
                    <span className="mono rounded-full bg-[#d5f518] px-2.5 py-0.5 text-[10px] font-bold text-[#0d0e0d]">
                      VERIFIED
                    </span>
                  </div>

                  <p className="mono mt-6 text-[10.5px] uppercase tracking-[0.14em] text-[#9fb5aa]">
                    Live Testnet Proof
                  </p>
                  <p className="tnum mt-1 text-[30px] font-bold tracking-tight text-white">
                    {vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "$5,902.00"}
                  </p>
                  <p className="text-[12.5px] text-[#b8ebd0]">USDC routed through Soroban vault</p>

                  <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#9fb5aa]">Split invariant</span>
                      <span className="mono inline-flex items-center gap-1 text-[#d5f518]">
                        <CheckCircle2 size={13} /> 20% / 80%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#9fb5aa]">Custody model</span>
                      <span className="mono inline-flex items-center gap-1 text-white">
                        <ShieldCheck size={13} className="text-[#10b981]" /> Non-custodial
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/vaults"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 py-2.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#d5f518] hover:text-[#0d0e0d]"
                  >
                    Inspect live vault <ArrowUpRight size={14} />
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
