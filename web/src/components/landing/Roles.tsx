"use client";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const ROWS = [
  {
    n: "01", t: "API sellers", s: "Raise without debt collectors",
    d: "Sell a slice of future paid calls today. Repayment only happens when customers pay, so a slow month never triggers a fixed bill.",
    chips: ["No collateral", "No fixed schedule", "Keeps the API"], href: "/notes",
    preview: ["Advance on fill", "2,000 USDC", "Take rate 20%", "Cap 1.20x"],
  },
  {
    n: "02", t: "Backers", s: "Yield from real usage",
    d: "Buy shares of a note and get repaid from every paid call, pro rata, until the cap. Shares can be transferred to another backer.",
    chips: ["Pro rata", "Transferable shares", "Claim any time"], href: "/notes",
    preview: ["Share of note", "60%", "Claimable", "live balance"],
  },
  {
    n: "03", t: "Agents and payers", s: "Pay per request with x402",
    d: "Nothing changes for the caller. The endpoint answers 402, the agent pays USDC on Stellar, and the response comes back unlocked.",
    chips: ["HTTP 402", "USDC", "Sponsored fees"], href: "/simulator",
    preview: ["Price per call", "1 USDC", "Network", "stellar:testnet"],
  },
  {
    n: "04", t: "Underwriters", s: "Check the revenue before backing",
    d: "Each note publishes payer count, payer concentration, direct revenue and self paid revenue, so wash payments are visible.",
    chips: ["Payer count", "Concentration", "Self paid flag"], href: "/vaults",
    preview: ["Distinct payers", "on chain", "Top payer share", "on chain"],
  },
];

export function Roles() {
  const [hover, setHover] = useState<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 220, damping: 26 });
  const sy = useSpring(my, { stiffness: 220, damping: 26 });

  return (
    <section
      className="relative py-24 md:py-36"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      onMouseLeave={() => setHover(null)}
    >
      <div className="wrap">
        <div className="grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <span className="eyebrow">Who it is for</span>
            <h2 className="h-display mt-5 text-[40px] md:text-[58px]">One vault.<br />Four sides of the same payment.</h2>
          </div>
          <p className="max-w-md text-[16px] text-[var(--grey)] md:justify-self-end">
            Accrua sits between a paid API and its future revenue. Each side sees the same on chain record.
          </p>
        </div>

        <div className="mt-14 border-t border-[var(--hair)]">
          {ROWS.map((r, i) => {
            const dim = hover !== null && hover !== i;
            return (
              <Link
                key={r.n}
                href={r.href}
                onMouseEnter={() => setHover(i)}
                className="group grid grid-cols-[28px_1fr_44px] items-center gap-4 border-b border-[var(--hair)] py-7 transition-opacity duration-200 md:grid-cols-[40px_1.1fr_1.3fr_56px] md:gap-8 md:py-9"
                style={{ opacity: dim ? 0.35 : 1 }}
              >
                <span className="mono text-[12px] text-[var(--muted)]">{r.n}</span>
                <div>
                  <p className="text-[30px] font-medium leading-none tracking-tight md:text-[44px]">{r.t}</p>
                  <p className="mt-2 text-[13px] text-[var(--muted)]">{r.s}</p>
                </div>
                <div className="col-start-2 md:col-start-3">
                  <p className="text-[15px] leading-relaxed text-[var(--grey)]">{r.d}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{r.chips.map((c) => <span key={c} className="chip">{c}</span>)}</div>
                </div>
                <span className="col-start-3 row-start-1 flex h-11 w-11 items-center justify-center rounded-full border border-[#cfcad6] transition-colors group-hover:border-[#121014] group-hover:bg-[#121014] group-hover:text-white md:col-start-4 md:h-12 md:w-12">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {hover !== null && (
          <motion.div
            className="pointer-events-none absolute left-0 top-0 z-20 hidden md:block"
            style={{ x: sx, y: sy }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.18 }}
          >
            <div className="relative -translate-x-1/2 -translate-y-[120%]">
              <div className="w-[230px] rounded-2xl bg-[#141218] p-4 text-white shadow-2xl">
                <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#a79fba]">{ROWS[hover].t}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                  {ROWS[hover].preview.map((p, k) => (
                    <div key={k} className={k % 2 ? "text-right font-semibold text-[var(--accent)]" : "text-[#cfc8dc]"}>{p}</div>
                  ))}
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-white/10"><div className="h-full w-2/5 rounded-full bg-[var(--accent)]" /></div>
              </div>
              <span className="absolute -bottom-9 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent)] px-3 py-1 text-[12px] font-semibold text-[#121014]">View</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
