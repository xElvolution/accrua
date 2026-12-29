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
    key: "request",
    phase: "Request",
    title: "HTTP 402 Request",
    desc: "A developer or AI agent calls your paid API endpoint. The gateway replies HTTP 402 with the exact USDC price and your Soroban vault address.",
    icon: Terminal,
    align: "left" as const,
  },
  {
    key: "settle",
    phase: "Settlement",
    title: "Facilitator Settlement",
    desc: "The payer signs a Stellar USDC authorization. The x402 facilitator verifies and settles the payment directly to the vault in ~5 seconds.",
    icon: Cpu,
    align: "right" as const,
  },
  {
    key: "split",
    phase: "Routing",
    title: "Vault Split",
    desc: "A permissionless sync() call reads the vault balance delta and atomically splits the agreed take rate (e.g. 20%) to backers and 80% to the seller.",
    icon: Layers,
    align: "left" as const,
  },
  {
    key: "claim",
    phase: "Yield",
    title: "Backer Claim",
    desc: "Backers accrue pro-rata USDC on every ledger. Shares are transferable on-chain and claimable anytime up to the fixed repayment cap.",
    icon: Coins,
    align: "right" as const,
  },
  {
    key: "payout",
    phase: "Cashflow",
    title: "Seller Payout",
    desc: "The seller keeps operating cashflow on every call. Once the note reaches its cap, 100% of future x402 revenue flows straight to the seller.",
    icon: Wallet,
    align: "left" as const,
  },
];

const STACK = ["Stellar", "Soroban", "x402", "USDC SAC", "Freighter", "Next.js"];

export function FlowCord() {
  const emeraldRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress, scrollY } = useScroll({
    target: emeraldRef,
    offset: ["start 85%", "end 72%"],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 110, damping: 24 });
  const pathLength = useTransform(smoothProgress, [0, 1], [0.06, 1]);

  const [hoverAngle, setHoverAngle] = useState(0);
  const scrollVel = useVelocity(scrollY);
  const scrollSwing = useTransform(scrollVel, [-2400, 0, 2400], [10, 0, -10]);
  const smoothScrollSwing = useSpring(scrollSwing, { stiffness: 120, damping: 14, mass: 0.9 });
  const smoothHoverSwing = useSpring(hoverAngle, { stiffness: 160, damping: 12, mass: 0.8 });

  const { data } = useOverview(15000);
  const vault = data?.vaults[0];
  const factoryId = data?.factory?.id ?? "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL";
  const vaultId = vault?.id ?? "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S";

  return (
    <div id="how-it-works" className="relative">
      <section ref={emeraldRef} className="emerald-stage relative overflow-hidden pt-20 pb-0 text-white md:pt-32">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#d5f518]/10 blur-[120px]" />

        <div className="wrap relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow on-dark">Settlement Lifecycle</span>
            <h2 className="h-display mt-4 text-[36px] sm:text-[50px] md:text-[62px]">
              How every paid API call splits on Stellar,{" "}
              <span className="text-[#d5f518]">step by step.</span>
            </h2>
          </div>

          <div className="relative mx-auto mt-14 max-w-4xl pb-20 md:mt-16 md:pb-28">
            {/* Desktop S-curve glowing cord */}
            <svg
              viewBox="0 0 800 1200"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden
              className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
            >
              <defs>
                <filter id="cord-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d="M 400 0 C 400 75, 200 70, 200 155 C 200 250, 600 255, 600 370 C 600 485, 200 490, 200 605 C 200 720, 600 725, 600 840 C 600 955, 200 955, 200 1055 C 200 1135, 400 1130, 400 1200"
                stroke="rgba(213, 245, 24, 0.16)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <motion.path
                d="M 400 0 C 400 75, 200 70, 200 155 C 200 250, 600 255, 600 370 C 600 485, 200 490, 200 605 C 200 720, 600 725, 600 840 C 600 955, 200 955, 200 1055 C 200 1135, 400 1130, 400 1200"
                stroke="#d5f518"
                strokeWidth="6"
                strokeLinecap="round"
                filter="url(#cord-glow)"
                style={{ pathLength }}
              />
            </svg>

            {/* Mobile continuous glowing cord weaving gently down the center spine to the lanyard seam */}
            <svg
              viewBox="0 0 120 1200"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-1/2 h-full w-24 -translate-x-1/2 md:hidden"
            >
              <defs>
                <filter id="cord-glow-mobile" x="-50%" y="-10%" width="200%" height="120%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d="M 60 0 C 60 95, 40 160, 60 250 C 80 340, 80 420, 60 510 C 40 600, 40 680, 60 770 C 80 860, 80 940, 60 1030 C 48 1100, 60 1150, 60 1200"
                stroke="rgba(213, 245, 24, 0.2)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <motion.path
                d="M 60 0 C 60 95, 40 160, 60 250 C 80 340, 80 420, 60 510 C 40 600, 40 680, 60 770 C 80 860, 80 940, 60 1030 C 48 1100, 60 1150, 60 1200"
                stroke="#d5f518"
                strokeWidth="5"
                strokeLinecap="round"
                filter="url(#cord-glow-mobile)"
                style={{ pathLength }}
              />
            </svg>

            <div className="relative z-10 space-y-10 md:space-y-16">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isRight = s.align === "right";
                return (
                  <motion.div
                    key={s.key}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.42, delay: idx * 0.03 }}
                    className={"flex flex-col items-center gap-4 md:flex-row md:items-center " + (isRight ? "md:justify-end" : "md:justify-start")}
                  >
                    <div
                      className={
                        "flex w-full max-w-md items-start gap-4 rounded-[24px] border border-white/10 bg-[#04221a]/92 p-5 backdrop-blur-md shadow-[0_18px_45px_rgba(0,0,0,0.28)] sm:gap-5 sm:rounded-[26px] sm:p-6 " +
                        (isRight ? "md:flex-row-reverse md:text-right" : "")
                      }
                    >
                      <motion.div
                        initial={{ scale: 0.65, rotate: -10 }}
                        whileInView={{ scale: 1, rotate: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ type: "spring", stiffness: 320, damping: 18 }}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#d5f518] text-[#07382b] shadow-[0_0_28px_rgba(213,245,24,0.35)] sm:h-14 sm:w-14"
                      >
                        <Icon size={22} strokeWidth={2.2} />
                      </motion.div>
                      <div className="min-w-0">
                        <span className="mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d5f518]">
                          {s.phase}
                        </span>
                        <h3 className="mt-1 text-[19px] font-bold tracking-tight text-white sm:text-[21px]">{s.title}</h3>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#b8ebd0]/85 sm:mt-2 sm:text-[14px]">{s.desc}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="security" className="relative overflow-hidden pb-24 pt-0 md:pb-32">
        {/* Desktop cord handoff curving from center emerald seam into right-column lanyard */}
        <div className="wrap relative">
          <svg
            viewBox="0 0 1200 110"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden
            className="pointer-events-none hidden h-[110px] w-full lg:block"
          >
            <defs>
              <filter id="cord-handoff-glow" x="-10%" y="-40%" width="120%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M 600 0 C 600 58, 760 72, 955 72 C 1015 72, 1020 84, 1020 110"
              stroke="#c5e800"
              strokeWidth="5.5"
              strokeLinecap="round"
              filter="url(#cord-handoff-glow)"
            />
          </svg>
        </div>

        {/* Mobile & tablet cord handoff continuing straight from emerald center directly into the lanyard ring */}
        <div className="flex justify-center lg:hidden" aria-hidden>
          <svg viewBox="0 0 80 72" fill="none" className="h-[68px] w-[80px] overflow-visible">
            <defs>
              <filter id="cord-handoff-mobile" x="-60%" y="-20%" width="220%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M 40 0 C 40 24, 34 44, 40 72"
              stroke="#c5e800"
              strokeWidth="5"
              strokeLinecap="round"
              filter="url(#cord-handoff-mobile)"
            />
          </svg>
        </div>

        <div className="wrap grid items-start gap-12 pt-0 lg:grid-cols-12">
          <div className="order-last lg:order-first lg:col-span-7 lg:pt-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3.5 py-1.5 text-[12px] font-semibold text-[#065f46]">
              <span className="live-dot" /> Verified on Stellar Testnet
            </span>
            <h2 className="h-display mt-5 text-[36px] sm:text-[48px] md:text-[56px]">
              Audit-ready Soroban contracts,{" "}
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
                className="group flex items-center justify-between rounded-2xl border border-[var(--hair)] bg-[var(--surface)] px-4 py-3.5 transition-colors hover:border-[var(--ink)]"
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
                className="group flex items-center justify-between rounded-2xl border border-[var(--hair)] bg-[var(--surface)] px-4 py-3.5 transition-colors hover:border-[var(--ink)]"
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
                    className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2 text-[13px] font-semibold text-[var(--ink)] shadow-[0_4px_14px_rgba(10,18,14,0.04)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="order-first -mt-1 flex flex-col items-center lg:order-last lg:col-span-5 lg:mt-0 lg:items-center">
            <div
              className="relative flex flex-col items-center"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const offset = (e.clientX - rect.left) / rect.width - 0.5;
                setHoverAngle(offset * 20);
              }}
              onMouseLeave={() => setHoverAngle(0)}
            >
              <div className="h-5 w-5 rounded-full border-[3px] border-[#8b918c] bg-[var(--page)] shadow-sm" />

              <motion.div
                style={{
                  transformOrigin: "top center",
                  rotate: hoverAngle !== 0 ? smoothHoverSwing : smoothScrollSwing,
                }}
                className="flex flex-col items-center"
              >
                <div className="flex h-16 w-9 flex-col items-center justify-center rounded-b-lg bg-[#0f1110] shadow-md">
                  <LogoMark size={16} />
                </div>
                <div className="h-4 w-3 rounded-b bg-[#b9c0ba]" />

                <div className="relative -mt-1 w-[300px] max-w-[calc(100vw-36px)] overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-br from-[#0f1110] via-[#131d18] to-[#07382b] p-6 text-white shadow-[0_30px_70px_rgba(7,56,43,0.32)] sm:w-[325px]">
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
                    {vault ? "$" + usdc(vault.stats.lifetimeRevenue) : "Syncing..."}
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
                    href="/app/vaults"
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
