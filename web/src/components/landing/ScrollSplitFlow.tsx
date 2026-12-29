"use client";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { ArrowDown, Building2, CheckCircle2, Coins, Cpu, Zap } from "lucide-react";
import { useRef, useState } from "react";

const STEPS = [
  {
    num: 1,
    tag: "HTTP 402 PAYMENT",
    title: "API / x402 Payment Arrives",
    amount: "$100.00 USDC",
    desc: "A developer or AI agent pays for your paid API endpoint using an HTTP 402 Stellar USDC payment header.",
    icon: Zap,
    sellerAmt: "$0.00",
    backerAmt: "$0.00",
    vaultState: "Incoming 100.00 USDC",
    progress: 25,
    code: "GET /api/x402/market-brief -> 402 Payment Required (payTo: CB7UF7...YO3S)",
  },
  {
    num: 2,
    tag: "SOROBAN SMART CONTRACT",
    title: "Soroban Vault Executes Atomic Split",
    amount: "vault.sync()",
    desc: "The deterministic Soroban contract measures the exact USDC balance delta and splits the agreed 80/20 take rate in one ledger.",
    icon: Cpu,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Splitting 80% / 20% atomically",
    progress: 55,
    code: "vault.sync() // delta = usdc.balance(vault) - accounted_balance",
  },
  {
    num: 3,
    tag: "OPERATING CASHFLOW",
    title: "Builder Keeps 80% Instantly",
    amount: "+$80.00 USDC",
    desc: "Your operating wallet receives 80% of every dollar immediately with zero manual invoicing or bank settlement delays.",
    icon: Building2,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Seller credited +$80.00 USDC",
    progress: 80,
    code: "usdc.transfer(vault, seller, to_seller) // 5.1s Stellar finality",
  },
  {
    num: 4,
    tag: "AUTOMATIC REPAYMENT",
    title: "Backers Accrue 20% On-Chain",
    amount: "+$20.00 USDC",
    desc: "Backers earn pro-rata repayments automatically until the fixed cap is reached, then 100% of future revenue returns to you.",
    icon: Coins,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Backers accrued +$20.00 USDC",
    progress: 100,
    code: "accrued_per_share += (to_backers * 1e12) / total_shares // O(1) claim",
  },
] as const;

export function ScrollSplitFlow() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(STEPS.length - 1, Math.max(0, Math.floor(latest * STEPS.length)));
    setActiveIdx(idx);
  });

  const active = STEPS[activeIdx];
  const ActiveIcon = active.icon;

  return (
    <section id="split-flow" ref={containerRef} className="overflow-x-clip py-20 md:py-28">
      <div className="wrap">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <span className="eyebrow">Scroll Choreography</span>
          <h2 className="h-display mt-4 text-[36px] sm:text-[48px] md:text-[56px]">
            One payment in.
            <br />
            <span className="text-[var(--grey)]">Atomic 80/20 split out.</span>
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-[var(--grey)]">
            Scroll through the live settlement path to see how every paid API call repays backers automatically without slowing down your cashflow.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Scroll-driven rail */}
          <div className="relative min-w-0 pl-5 sm:pl-6 lg:col-span-6">
            <div className="absolute bottom-4 left-2 top-4 w-[2px] rounded-full bg-[var(--hair)]" />
            <motion.div
              style={{ scaleY: smoothProgress }}
              className="absolute bottom-4 left-2 top-4 w-[2px] origin-top rounded-full bg-gradient-to-b from-[#10b981] to-[#d5f518]"
            />

            <div className="space-y-4">
              {STEPS.map((s, idx) => {
                const isActive = idx === activeIdx;
                const isDone = idx < activeIdx;
                const Icon = s.icon;
                return (
                  <motion.button
                    key={s.num}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className={
                      "group relative block w-full min-w-0 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 sm:p-5 " +
                      (isActive
                        ? "border-[#10b981]/50 bg-[var(--surface)] shadow-[0_14px_38px_rgba(16,185,129,0.10)]"
                        : "border-[var(--hair)] bg-[var(--surface)]/70 hover:border-[var(--muted)] hover:bg-[var(--surface)]")
                    }
                  >
                    <span
                      className={
                        "absolute -left-[18px] top-6 h-3 w-3 rounded-full border-2 transition-colors duration-300 sm:-left-[22px] " +
                        (isActive
                          ? "border-[#10b981] bg-[#d5f518]"
                          : isDone
                            ? "border-[#10b981] bg-[#10b981]"
                            : "border-[var(--hair)] bg-[var(--page)]")
                      }
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors " +
                            (isActive
                              ? "bg-[#10b981]/15 text-[#10b981]"
                              : "bg-[var(--surface-soft)] text-[var(--grey)]")
                          }
                        >
                          <Icon size={15} />
                        </span>
                        <span className="mono truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--emerald-text)] sm:text-[11px] sm:tracking-[0.14em]">
                          {s.tag}
                        </span>
                      </div>
                      <span
                        className={
                          "mono shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:text-[11.5px] " +
                          (isActive
                            ? "bg-[#0f1110] text-[#d5f518]"
                            : "bg-[var(--surface-soft)] text-[var(--ink)]")
                        }
                      >
                        {s.amount}
                      </span>
                    </div>

                    <h3 className="mt-3 break-words text-[17px] font-bold tracking-tight text-[var(--ink)] sm:text-[18px]">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--grey)]">
                      {s.desc}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Right: Sticky live split visualization */}
          <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[24px] border border-[#10b981]/25 bg-[#0f1110] p-4 text-white shadow-[0_24px_70px_rgba(7,56,43,0.22)] sm:rounded-[28px] sm:p-6 md:p-7">
              <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#10b981]/15 blur-[80px]" />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-4">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#10b981]/20 text-[#d5f518]">
                    <ActiveIcon size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="mono truncate text-[10px] uppercase tracking-[0.13em] text-[#6ee7b7] sm:text-[10.5px]">
                      {active.tag}
                    </p>
                    <p className="truncate text-[14.5px] font-bold text-white sm:text-[15px]">{active.title}</p>
                  </div>
                </div>
                <span className="mono inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10.5px] text-[#d5f518] sm:px-3 sm:text-[11px]">
                  <span className="live-dot" /> Live Split
                </span>
              </div>

              {/* Animated Visual Pipeline */}
              <div className="relative z-10 mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
                {/* Incoming Payment Node */}
                <motion.div
                  animate={{
                    borderColor: activeIdx === 0 ? "rgba(213,245,24,0.6)" : "rgba(255,255,255,0.1)",
                  }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border bg-white/[0.04] px-3.5 py-3 sm:px-4 sm:py-3.5"
                >
                  <div className="min-w-0">
                    <p className="mono text-[10px] uppercase tracking-[0.1em] text-[#9aa49e] sm:text-[10.5px]">
                      Incoming API Settlement
                    </p>
                    <p className="mt-0.5 truncate text-[13.5px] font-semibold text-white sm:text-[14px]">x402 Customer Payment</p>
                  </div>
                  <span className="tnum shrink-0 text-[19px] font-bold text-white sm:text-[22px]">$100.00</span>
                </motion.div>

                <div className="flex justify-center">
                  <motion.div
                    animate={{ y: [0, 3, 0] }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#10b981]/35 bg-[#10b981]/15 text-[#6ee7b7]"
                  >
                    <ArrowDown size={14} />
                  </motion.div>
                </div>

                {/* Soroban Vault Node */}
                <motion.div
                  animate={{
                    borderColor: activeIdx === 1 ? "rgba(16,185,129,0.75)" : "rgba(255,255,255,0.12)",
                  }}
                  transition={{ duration: 0.3 }}
                  className="rounded-2xl border bg-[#121a16] px-3.5 py-3 sm:px-4 sm:py-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="mono text-[11px] font-semibold text-[#6ee7b7]">
                      vault.sync() · CB7UF7...YO3S
                    </span>
                    <span className="mono text-[10.5px] text-[#9aa49e] sm:text-[11px]">{active.vaultState}</span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      animate={{ width: active.progress + "%" }}
                      transition={{ type: "spring", stiffness: 200, damping: 26 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#d5f518]"
                    />
                  </div>
                </motion.div>

                {/* Split Output Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <motion.div
                    animate={{
                      borderColor: activeIdx >= 2 ? "rgba(16,185,129,0.65)" : "rgba(255,255,255,0.1)",
                    }}
                    transition={{ duration: 0.3 }}
                    className="min-w-0 rounded-2xl border bg-white/[0.04] p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="mono truncate text-[10px] uppercase tracking-[0.1em] text-[#9aa49e] sm:text-[10.5px]">
                        Builder (80%)
                      </span>
                      {activeIdx >= 2 && <CheckCircle2 size={13} className="shrink-0 text-[#10b981]" />}
                    </div>
                    <p className="tnum mt-2 text-[20px] font-bold text-white sm:text-[24px]">+{active.sellerAmt}</p>
                    <p className="mt-1 text-[11px] text-[#8b9890] sm:text-[11.5px]">Instant operating USDC</p>
                  </motion.div>

                  <motion.div
                    animate={{
                      borderColor: activeIdx >= 3 ? "rgba(213,245,24,0.65)" : "rgba(255,255,255,0.1)",
                    }}
                    transition={{ duration: 0.3 }}
                    className="min-w-0 rounded-2xl border bg-white/[0.04] p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="mono truncate text-[10px] uppercase tracking-[0.1em] text-[#9aa49e] sm:text-[10.5px]">
                        Backers (20%)
                      </span>
                      {activeIdx >= 3 && <CheckCircle2 size={13} className="shrink-0 text-[#d5f518]" />}
                    </div>
                    <p className="tnum mt-2 text-[20px] font-bold text-[#d5f518] sm:text-[24px]">+{active.backerAmt}</p>
                    <p className="mt-1 text-[11px] text-[#8b9890] sm:text-[11.5px]">Claimable until cap</p>
                  </motion.div>
                </div>

                {/* Live Soroban Call Trace */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.num}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="mono break-all rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 text-[11px] text-[#a7f3d0] sm:truncate sm:px-3.5 sm:text-[11.5px]"
                  >
                    $ {active.code}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
