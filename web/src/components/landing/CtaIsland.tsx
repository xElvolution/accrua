"use client";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useRef, useState } from "react";
import { Typewriter } from "./Typewriter";

const PERSPECTIVES = [
  {
    id: "sellers",
    label: "API Sellers",
    quote:
      "Raise upfront USDC against your paid x402 endpoints without giving up equity, signing personal guarantees, or chasing monthly invoices.",
    meta: "INSTANT ADVANCE ON FILL · 80% OPERATING CASHFLOW RETAINED",
    href: "/app/notes",
    cta: "Issue a revenue note",
  },
  {
    id: "backers",
    label: "Liquidity Backers",
    quote:
      "Underwrite real on-chain API cashflow with verifiable payer diversity, deterministic waterfall splits, and instant pro-rata USDC claims.",
    meta: "FIXED 1.20X REPAYMENT CAP · +30% DELINQUENCY PROTECTION",
    href: "/app/vaults",
    cta: "Explore live vaults",
  },
  {
    id: "agents",
    label: "x402 AI Agents",
    quote:
      "Pay per request using standard HTTP 402 headers on Stellar. Sub-cent fees, 5-second finality, and zero API key provisioning.",
    meta: "STANDARD HTTP 402 · STELLAR USDC SETTLEMENT",
    href: "/app/simulator",
    cta: "Run a live paid call",
  },
];

export function CtaIsland() {
  const [selected, setSelected] = useState(0);
  const bandRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ["start end", "end start"],
  });

  const leftShift = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const rightShift = useTransform(scrollYProgress, [0, 1], ["6%", "-6%"]);

  const current = PERSPECTIVES[selected];

  return (
    <div className="space-y-20 md:space-y-28">
      {/* Dark Rounded Institutional Proof Island */}
      <section className="wrap">
        <div className="island relative overflow-hidden bg-[#0f1110] px-6 py-16 text-center text-white md:px-14 md:py-24">
          <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-[480px] -translate-x-1/2 rounded-full bg-[#d5f518]/10 blur-[100px]" />

          <span className="eyebrow on-dark">Built For Every Side Of The Market</span>

          <div className="mx-auto mt-8 min-h-[130px] max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-[22px] font-medium leading-[1.35] tracking-[-0.02em] text-white sm:text-[28px] md:text-[34px]">
                  &ldquo;{current.quote}&rdquo;
                </p>
                <p className="mono mt-6 text-[11px] uppercase tracking-[0.16em] text-[#8b9890]">
                  {current.meta}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Interactive Role Switcher Pills */}
          <div className="mt-9 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5">
            {PERSPECTIVES.map((p, idx) => {
              const active = idx === selected;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelected(idx)}
                  className={
                    "relative rounded-full px-5 py-2 text-[13.5px] font-semibold transition-colors " +
                    (active ? "text-[#0d0e0d]" : "text-[#a6b4ac] hover:text-white")
                  }
                >
                  {active && (
                    <motion.span
                      layoutId="perspective-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white"
                    />
                  )}
                  <span className="relative z-10">{p.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-7">
            <Link
              href={current.href}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#d5f518] transition-opacity hover:opacity-80"
            >
              {current.cta} <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* Opposite-Scrolling Giant Kinetic Wordmark Band */}
      <section ref={bandRef} className="overflow-hidden py-4 select-none" aria-hidden>
        <motion.div
          style={{ x: leftShift }}
          className="whitespace-nowrap text-[52px] font-extrabold uppercase tracking-[-0.04em] text-[#0d0e0d]/10 sm:text-[76px] md:text-[104px]"
        >
          INSTANT LIQUIDITY &middot; X402 REVENUE &middot; SOROBAN VAULTS &middot; INSTANT LIQUIDITY
        </motion.div>
        <div className="my-2 flex justify-center">
          <svg width="240" height="16" viewBox="0 0 240 16" fill="none">
            <path
              d="M2 8 C 32 1, 52 15, 82 8 C 112 1, 132 15, 162 8 C 192 1, 212 15, 238 8"
              stroke="#c5e800"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <motion.div
          style={{ x: rightShift }}
          className="whitespace-nowrap text-[52px] font-extrabold uppercase tracking-[-0.04em] text-[#0d0e0d]/10 sm:text-[76px] md:text-[104px]"
        >
          ATOMIC SPLITS &middot; STELLAR USDC &middot; ZERO CUSTODY &middot; ATOMIC SPLITS
        </motion.div>
      </section>

      {/* Dark Grid-Lined Final CTA Island */}
      <section className="wrap">
        <div className="grid-dark island relative overflow-hidden px-6 py-20 text-center text-white md:px-14 md:py-28">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d5f518]/12 blur-[110px]" />

          <div className="relative z-10">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[12px] font-semibold text-[#0d0e0d] shadow-md">
              <span className="live-dot" /> Live on Stellar Testnet
            </div>

            <h2 className="mt-7 text-[44px] font-extrabold uppercase leading-[0.95] tracking-[-0.04em] sm:text-[62px] md:text-[82px]">
              READY TO SETTLE?
              <br />
              LET&apos;S{" "}
              <Typewriter
                words={["ROUTE.", "FUND.", "CLAIM."]}
                className="text-[#d5f518]"
                caretClassName="caret-lime"
              />
            </h2>

            <p className="mx-auto mt-6 max-w-lg text-[15.5px] leading-relaxed text-[#a6b4ac] md:text-[17px]">
              Send a live HTTP 402 request or connect your Stellar wallet (Freighter or 1-click Browser Testnet Wallet) to deploy vaults and fund notes directly on Soroban.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
              <div className="btn-group btn-group-dark">
                <Link href="/app/simulator" className="btn-lime btn-lime-on-dark">
                  <span>Run paid API call</span>
                </Link>
                <Link href="/app/simulator" aria-label="Run paid API call" className="btn-round">
                  <ArrowUpRight size={18} />
                </Link>
              </div>

              <Link
                href="/app/notes"
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-white transition-colors hover:text-[#d5f518]"
              >
                Open or fund a note <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
