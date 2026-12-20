"use client";
import { motion } from "motion/react";

export function PageHead({ eyebrow, title, accent, sub, right }: { eyebrow: string; title: string; accent?: string; sub: string; right?: React.ReactNode }) {
  return (
    <div className="wrap pt-32 md:pt-40">
      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-end">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="h-display mt-5 text-[42px] md:text-[68px]">
            {title} {accent ? <span className="mark">{accent}</span> : null}
          </h1>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12 }} className="md:justify-self-end">
          <p className="max-w-md text-[16px] leading-relaxed text-[var(--grey)]">{sub}</p>
          {right}
        </motion.div>
      </div>
    </div>
  );
}
