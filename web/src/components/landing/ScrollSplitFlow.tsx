"use client";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { ArrowDown, Building2, CheckCircle2, Coins, Cpu, Zap } from "lucide-react";
import { useRef, useState } from "react";

const STEPS = [
  {
    num: "01",
    tag: "HTTP 402 PAYMENT",
    title: "API / x402 Payment Arrives",
    amount: "$100.00 USDC",
    desc: "A developer or AI agent pays for your paid API endpoint using an HTTP 402 Stellar USDC payment header.",
    icon: Zap,
    sellerAmt: "$0.00",
    backerAmt: "$0.00",
    vaultState: "Incoming 100.00 USDC",
    progress: 25,
    code: "HTTP/1.1 402 Payment Required -> X-PAYMENT: 100.00 USDC",
  },
  {
    num: "02",
    tag: "SOROBAN SMART CONTRACT",
    title: "Soroban Vault Executes Atomic Split",
    amount: "RevenueVault.settle()",
    desc: "The deterministic Soroban contract verifies the USDC transfer and computes the exact 80/20 split in one ledger.",
    icon: Cpu,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Splitting 80% / 20% atomically",
    progress: 55,
    code: "RevenueVault::settle(note_id: 4, usdc: 100_0000000)",
  },
  {
    num: "03",
    tag: "OPERATING CASHFLOW",
    title: "Builder Keeps 80% Instantly",
    amount: "+$80.00 USDC",
    desc: "Your operating wallet receives 80% of every dollar immediately with zero manual invoicing or bank settlement delays.",
    icon: Building2,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Seller credited +$80.00 USDC",
    progress: 80,
    code: "transfer(vault -> seller_wallet, +80.00 USDC) // 5.1s",
  },
  {
    num: "04",
    tag: "AUTOMATIC REPAYMENT",
    title: "Backers Accrue 20% On-Chain",
    amount: "+$20.00 USDC",
    desc: "Backers earn pro-rata repayments automatically until the fixed cap is reached, then 100% of future revenue returns to you.",
    icon: Coins,
    sellerAmt: "$80.00",
    backerAmt: "$20.00",
    vaultState: "Backers accrued +$20.00 USDC",
    progress: 100,
    code: "accrue_pro_rata(note_id: 4, +20.00 USDC) // claimable",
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
    <section id="how-it-works" ref={containerRef} className="py-20 md:py-28">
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
          {/* Left: Scroll-driven 4-step rail */}
          <div className="relative pl-6 lg:col-span-6">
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
                      "group relative block w-full rounded-2xl border p-5 text-left transition-all duration-300 " +
                      (isActive
                        ? "border-[#10b981]/50 bg-[var(--surface)] shadow-[0_14px_38px_rgba(16,185,129,0.10)]"
                        : "border-[var(--hair)] bg-[var(--surface)]/70 hover:border-[var(--muted)] hover:bg-[var(--surface)]")
                    }
                  >
                    <span
                      className={
                        "absolute -left-[22px] top-6 h-3 w-3 rounded-full border-2 transition-colors duration-300 " +
                        (isActive
                          ? "border-[#10b981] bg-[#d5f518]"
                          : isDone
                            ? "border-[#10b981] bg-[#10b981]"
                            : "border-[var(--hair)] bg-[var(--page)]")
                      }
                    />

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={
                            "flex h-8 w-8 items-center justify-center rounded-xl transition-colors " +
                            (isActive
                              ? "bg-[#10b981]/15 text-[#10b981]"
                              : "bg-[var(--surface-soft)] text-[var(--grey)]")
                          }
                        >
                          <Icon size={15} />
                        </span>
                        <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--emerald-text)]">
                          {s.num} &middot; {s.tag}
                        </span>
                      </div>
                      <span
                        className={
                          "mono rounded-full px-2.5 py-1 text-[11.5px] font-semibold " +
                          (isActive
                            ? "bg-[#0f1110] text-[#d5f518]"
                            : "bg-[var(--surface-soft)] text-[var(--ink)]")
                        }
                      >
                        {s.amount}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[18px] font-bold tracking-tight text-[var(--ink)]">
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
          <div className="lg:sticky lg:top-28 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[28px] border border-[#10b981]/25 bg-[#0f1110] p-6 text-white shadow-[0_24px_70px_rgba(7,56,43,0.22)] md:p-7">
              <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#10b981]/15 blur-[80px]" />

              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10b981]/20 text-[#d5f518]">
                    <ActiveIcon size={17} />
                  </span>
                  <div>
                    <p className="mono text-[10.5px] uppercase tracking-[0.15em] text-[#6ee7b7]">
                      Step {active.num} of 04
                    </p>
                    <p className="text-[15px] font-bold text-white">{active.title}</p>
                  </div>
                </div>
                <span className="mono inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-[#d5f518]">
                  <span className="live-dot" /> Live Split
                </span>
              </div>

              {/* Animated Visual Pipeline */}
              <div className="relative z-10 mt-6 space-y-4">
                {/* Incoming Payment Node */}
                <motion.div
                  animate={{
                    borderColor: activeIdx === 0 ? "rgba(213,245,24,0.6)" : "rgba(255,255,255,0.1)",
                    scale: activeIdx === 0 ? 1.015 : 1,
                  }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center justify-between rounded-2xl border bg-white/[0.04] px-4 py-3.5"
                >
                  <div>
                    <p className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#9aa49e]">
                      Incoming API Settlement
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold text-white">x402 Customer Payment</p>
                  </div>
                  <span className="tnum text-[22px] font-bold text-white">$100.00</span>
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
                    scale: activeIdx === 1 ? 1.015 : 1,
                  }}
                  transition={{ duration: 0.3 }}
                  className="rounded-2xl border bg-[#121a16] px-4 py-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono text-[11px] font-semibold text-[#6ee7b7]">
                      RevenueVault.settle()
                    </span>
                    <span className="mono text-[11px] text-[#9aa49e]">{active.vaultState}</span>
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
                <div className="grid grid-cols-2 gap-3">
                  <motion.div
                    animate={{
                      borderColor: activeIdx >= 2 ? "rgba(16,185,129,0.65)" : "rgba(255,255,255,0.1)",
                      scale: activeIdx === 2 ? 1.02 : 1,
                    }}
                    transition={{ duration: 0.3 }}
                    className="rounded-2xl border bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#9aa49e]">
                        Builder (80%)
                      </span>
                      {activeIdx >= 2 && <CheckCircle2 size={14} className="text-[#10b981]" />}
                    </div>
                    <p className="tnum mt-2 text-[24px] font-bold text-white">+{active.sellerAmt}</p>
                    <p className="mt-1 text-[11.5px] text-[#8b9890]">Instant operating USDC</p>
                  </motion.div>

                  <motion.div
                    animate={{
                      borderColor: activeIdx >= 3 ? "rgba(213,245,24,0.65)" : "rgba(255,255,255,0.1)",
                      scale: activeIdx === 3 ? 1.02 : 1,
                    }}
                    transition={{ duration: 0.3 }}
                    className="rounded-2xl border bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#9aa49e]">
                        Backers (20%)
                      </span>
                      {activeIdx >= 3 && <CheckCircle2 size={14} className="text-[#d5f518]" />}
                    </div>
                    <p className="tnum mt-2 text-[24px] font-bold text-[#d5f518]">+{active.backerAmt}</p>
                    <p className="mt-1 text-[11.5px] text-[#8b9890]">Claimable until cap</p>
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
                    className="mono truncate rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-[11.5px] text-[#a7f3d0]"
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
