"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Typewriter } from "./Typewriter";

const WORDS = ["PAID CALL.", "NOTE.", "SPLIT."];

export function CtaIsland() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.94, 1, 0.97]);
  return (
    <section ref={ref} className="px-3 pb-6 md:px-6">
      <motion.div style={{ scale }} className="grid-dark island mx-auto max-w-[1380px] px-6 py-24 text-center text-white md:py-32">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[12px] text-[#cfc8dc]">
          <span className="live-dot" /> Live on Stellar testnet
        </span>
        <h2 className="h-display mx-auto mt-8 max-w-4xl text-[40px] uppercase leading-[1.02] tracking-[-0.03em] md:text-[84px]">
          Every <Typewriter words={WORDS} className="mark-dark whitespace-nowrap" />
        </h2>
        <p className="mx-auto mt-6 max-w-lg text-[16px] text-[#bdb6c9]">
          Send a real paid request and watch the vault split it between backers and the seller.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-5">
          <div className="btn-group">
            <Link href="/simulator" className="btn-accent">Run a paid call</Link>
            <Link href="/simulator" className="btn-round" aria-label="Run a paid call"><ArrowUpRight size={18} /></Link>
          </div>
          <Link href="/vaults" className="btn-ghost !text-white">See live vaults <ArrowUpRight size={15} /></Link>
        </div>
      </motion.div>
    </section>
  );
}
