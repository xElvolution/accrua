"use client";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { ArrowDownRight, Coins, FileSignature, Split, Wallet } from "lucide-react";

const STEPS = [
  { n: "01", t: "Seller opens a note", d: "Raise target, repayment cap from 1.10x to 1.30x, take rate and term.", icon: FileSignature, x: 18, y: 14, side: "right" },
  { n: "02", t: "Backers fund it", d: "Shares are bought in USDC. When the note fills, the advance goes to the seller.", icon: Wallet, x: 80, y: 36, side: "left" },
  { n: "03", t: "Paid calls settle to the vault", d: "x402 payments, MPP channels or plain USDC land at the vault address.", icon: Coins, x: 20, y: 62, side: "right" },
  { n: "04", t: "Every payment splits", d: "The take rate goes to backers pro rata until the cap, the rest to the seller.", icon: Split, x: 74, y: 86, side: "left" },
];

const D =
  "M 500 0 C 500 70, 180 60, 180 140 C 180 240, 800 230, 800 360 C 800 490, 200 470, 200 620 C 200 760, 740 740, 740 860 C 740 950, 520 960, 500 1040";
const DM =
  "M 40 0 C 40 60, 60 80, 60 140 C 60 250, 60 300, 60 360 C 60 470, 60 520, 60 620 C 60 730, 60 770, 60 860 C 60 940, 50 970, 40 1040";

export function FlowCord() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 80%"] });
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 24 });
  const dotTop = useTransform(p, [0, 1], ["0%", "100%"]);
  void dotTop;

  return (
    <section className="relative overflow-hidden text-white" style={{ background: "linear-gradient(180deg, var(--plum-a), var(--plum-b))" }}>
      <div className="wrap pt-24 md:pt-32">
        <div className="grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
          <div>
            <span className="eyebrow on-dark">How money moves</span>
            <h2 className="h-display mt-5 text-[40px] md:text-[60px]">From paid call to<br />repaid backer, step by step.</h2>
          </div>
          <p className="max-w-md text-[16px] leading-relaxed text-[#d3c9e4] md:justify-self-end">
            The vault is the only place revenue touches. Nothing is routed off chain, and every split is a Stellar transaction anyone can check.
          </p>
        </div>
      </div>

      <div ref={ref} className="relative mx-auto mt-10 h-[1040px] w-full max-w-[1000px] md:mt-4">
        <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1000 1040" preserveAspectRatio="none" aria-hidden>
          <path d={D} stroke="rgba(201,182,245,0.16)" strokeWidth="10" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <motion.path d={D} stroke="var(--accent)" strokeWidth="10" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ pathLength: p, filter: "drop-shadow(0 0 10px rgba(201,182,245,0.65))" }} />
        </svg>
        <svg className="absolute inset-0 h-full w-full md:hidden" viewBox="0 0 100 1040" preserveAspectRatio="none" aria-hidden>
          <path d={DM} stroke="rgba(201,182,245,0.16)" strokeWidth="8" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <motion.path d={DM} stroke="var(--accent)" strokeWidth="8" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ pathLength: p, filter: "drop-shadow(0 0 8px rgba(201,182,245,0.65))" }} />
        </svg>

        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const threshold = s.y / 100 - 0.04;
          return (
            <div key={s.n}>
              {/* desktop */}
              <motion.div
                className="absolute hidden -translate-x-1/2 -translate-y-1/2 md:block"
                style={{ left: s.x + "%", top: s.y + "%" }}
                initial={{ scale: 0.4, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, margin: "-20%" }}
                transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.05 * i }}
              >
                <div className="flex h-[74px] w-[74px] items-center justify-center rounded-[22px] bg-[#f6f2fc] text-[#3a2159] shadow-[0_0_0_8px_rgba(201,182,245,0.18),0_18px_40px_rgba(0,0,0,0.35)]">
                  <Icon size={30} strokeWidth={1.6} />
                </div>
              </motion.div>
              <motion.div
                className="absolute hidden md:block"
                style={
                  s.side === "right"
                    ? { left: "calc(" + s.x + "% + 64px)", top: "calc(" + s.y + "% - 34px)" }
                    : { right: "calc(" + (100 - s.x) + "% + 64px)", top: "calc(" + s.y + "% - 34px)", textAlign: "right" }
                }
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-15%" }}
                transition={{ duration: 0.6 }}
              >
                <p className="mono text-[12px] text-[var(--accent)]">{s.n}</p>
                <p className="mt-1 text-[24px] font-semibold tracking-tight">{s.t}</p>
                <p className={"mt-1 max-w-[280px] text-[14px] text-[#cfc4e0] " + (s.side === "left" ? "ml-auto" : "")}>{s.d}</p>
              </motion.div>

              {/* mobile */}
              <div className="absolute left-[60px] right-5 -translate-y-1/2 md:hidden" style={{ top: s.y + "%" }}>
                <motion.div
                  className="flex gap-4"
                  initial={{ opacity: 0, x: 16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 0.6 }}
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-[#f6f2fc] text-[#3a2159] shadow-[0_0_0_6px_rgba(201,182,245,0.18)]">
                    <Icon size={24} strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0">
                    <p className="mono text-[11px] text-[var(--accent)]">{s.n}</p>
                    <p className="text-[19px] font-semibold leading-tight">{s.t}</p>
                    <p className="mt-1 text-[13.5px] text-[#cfc4e0]">{s.d}</p>
                  </div>
                </motion.div>
              </div>
              <span className="sr-only">{threshold}</span>
            </div>
          );
        })}

        <motion.a
          href="/simulator"
          className="absolute bottom-0 left-1/2 hidden -translate-x-1/2 translate-y-1/2 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-[14px] font-semibold text-[#121014] md:flex"
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          Watch it happen <ArrowDownRight size={16} />
        </motion.a>
      </div>
      <div className="h-24 md:h-28" />
    </section>
  );
}
