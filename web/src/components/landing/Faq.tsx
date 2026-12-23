"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Plus } from "lucide-react";
import { useState } from "react";
import { LogoMark } from "../Logo";

const ITEMS = [
  {
    n: "01",
    q: "How does an x402 API payment reach backers automatically?",
    a: "When a caller pays an HTTP 402 invoice, the x402 facilitator settles USDC directly into the seller's Soroban Revenue Vault contract. Calling sync() reads the balance delta and immediately splits the agreed take rate into the backer claim pool while forwarding the remainder to the seller.",
  },
  {
    n: "02",
    q: "What happens if an API seller misses their repayment term?",
    a: "If a note passes its term deadline without reaching its repayment cap, anyone can trigger mark_delinquent() on-chain. The protocol automatically steps up the backer take rate by +30% (while guaranteeing at least 20% remains with the seller so they can keep paying infrastructure costs).",
  },
  {
    n: "03",
    q: "Can sellers game metrics by paying their own API?",
    a: "No. The Soroban vault tracks distinct payer counts, top-payer concentration, direct revenue, and self-paid revenue on-chain. Any transfer originating from the seller's address is explicitly flagged as self-paid so backers can underwrite real organic demand.",
  },
  {
    n: "04",
    q: "Are backer positions locked until the note finishes?",
    a: "Backers can claim accrued USDC at any ledger without waiting for the note to close. Note shares are also transferable on-chain, allowing backers to exit or rebalance positions to another Stellar address.",
  },
  {
    n: "05",
    q: "What if a funding round does not reach its target?",
    a: "Backer deposits sit in escrow inside the vault contract until the raise target is 100% filled. If the seller cancels or the funding window expires unfilled, every backer can call refund() to recover 100% of their USDC.",
  },
  {
    n: "06",
    q: "What stops a builder from switching their x402 payTo address mid-note?",
    a: "Accrua enforces a 3-layer diversion defense: (1) Client-side x402 Routing Guard verifies the live HTTP 402 payTo matches the committed Soroban Vault and /.well-known/accrua-x402.json manifest before signing; (2) Vault v2 locks the SHA-256 endpoint commitment while a note is active and supports staged principal payouts (open_note_staged)—for example, on a $1,000 note the builder gets $250 upfront while $750 stays locked in vault escrow, unlocking $250 only after backers receive $250 in repayments (and returning all locked principal to backers on delinquency, capping unrecovered principal at $250 and making wash-trading net-zero); (3) Horizon 1-hop Sybil & self-paid telemetry flag wash-trading in real time. Staging limits exposure rather than eliminating Stage 1 risk or off-protocol diversion entirely.",
  },
  {
    n: "07",
    q: "Why build Accrua on Stellar Soroban instead of EVM or Base?",
    a: "Stellar natively fits high-frequency pay-per-call APIs: Circle USDC runs as a native Stellar Asset Contract (no ERC-20 approve/transferFrom or Permit2 friction), transactions settle with deterministic ~5s finality at sub-cent fees viable for $0.01 agent calls, and Stellar's global anchor network lets non-US API builders off-ramp directly to local currency.",
  },
];

export function Faq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-20 md:py-28">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
          <span className="eyebrow">Protocol Mechanics</span>
          <h2 className="h-display mt-4 text-[38px] sm:text-[46px] md:text-[52px]">
            Questions backers &amp; sellers ask.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--grey)]">
            Every rule below is enforced in Rust on Stellar Soroban, not in a spreadsheet or custodian policy.
          </p>
          <div className="btn-group mt-7">
            <Link href="/app/simulator" className="btn-lime">
              <span>Test live on Testnet</span>
            </Link>
            <Link href="/app/simulator" aria-label="Test live on Testnet" className="btn-round">
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>

        {/* Folder-Tab Interactive Accordion */}
        <div className="space-y-4 lg:col-span-8">
          {ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.n}
                className="overflow-hidden rounded-[22px] border border-[var(--hair)] bg-white shadow-[0_10px_30px_rgba(10,18,14,0.04)] transition-shadow hover:shadow-[0_14px_38px_rgba(10,18,14,0.07)]"
              >
                {/* Signature Dark Folder-Tab Top Rim */}
                <div className="flex h-3.5 items-end bg-[#0f1110] px-4">
                  <div className="h-2 w-28 rounded-t-md bg-white" />
                </div>

                {/* Expandable Answer Drawer (slides down from folder tab) */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-b border-[var(--hair)] bg-[#f9faf7]"
                    >
                      <div className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1110]">
                            <LogoMark size={12} />
                          </span>
                          <span className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#116b45]">
                            Accrua Protocol Spec
                          </span>
                        </div>
                        <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-2)]">{item.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Question Bar */}
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="mono text-[13px] font-semibold text-[var(--muted)]">{item.n}</span>
                    <span className="text-[17px] font-semibold tracking-tight text-[var(--ink)] md:text-[19px]">
                      {item.q}
                    </span>
                  </div>
                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className={
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200 " +
                      (isOpen ? "bg-[#d5f518] text-[#0d0e0d]" : "bg-[#0f1110] text-white")
                    }
                  >
                    <Plus size={18} />
                  </motion.span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
