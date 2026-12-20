"use client";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { LogoMark } from "../Logo";

const QA = [
  { q: "What exactly does a seller sell?", a: "A note on future revenue of a paid API. The seller sets how much to raise, a repayment cap between 1.10x and 1.30x, and the share of each payment that goes to backers." },
  { q: "How does an x402 payment reach backers?", a: "The paid endpoint asks for payment with payTo set to the seller vault. The facilitator settles USDC straight to the vault, and a sync call routes it: the take rate to backers, the rest to the seller." },
  { q: "What if the API earns less than expected?", a: "There is no fixed schedule, so repayment simply slows. If the term ends below the cap, anyone can flag the note delinquent and the take rate steps up. If it is still unpaid, the seller can settle it as defaulted." },
  { q: "Can a seller fake revenue to look safer?", a: "The vault records payer count, top payer concentration, direct payments and revenue the seller paid itself, so backers can see if payments come from one source." },
  { q: "Which wallets and assets work?", a: "Freighter signs note, funding and claim transactions. Settlement is in USDC on Stellar, and the x402 facilitator sponsors network fees for payers." },
];

export function Faq() {
  const [open, setOpen] = useState<number>(0);
  return (
    <section className="py-24 md:py-32">
      <div className="wrap grid gap-12 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          <span className="eyebrow">FAQ</span>
          <h2 className="h-display mt-5 text-[40px] md:text-[56px]">Questions<br />builders ask.</h2>
          <p className="mt-5 max-w-xs text-[15px] text-[var(--grey)]">Everything here is enforced by the vault contract on Stellar testnet.</p>
        </div>
        <div className="space-y-4">
          {QA.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="relative pt-3">
                <div className="absolute left-0 top-0 h-10 w-[46%] rounded-t-[18px] bg-[#141218]" aria-hidden />
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="relative overflow-hidden rounded-t-[20px] rounded-br-[20px] bg-[#141218] text-white"
                    >
                      <motion.div initial={{ y: 24 }} animate={{ y: 0 }} exit={{ y: 16 }} transition={{ duration: 0.35 }} className="px-6 pb-6 pt-5">
                        <div className="flex items-center gap-2 text-[13px] text-[#cfc8dc]"><LogoMark size={16} /> Accrua</div>
                        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#ece8f2]">{item.a}</p>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <button
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className={"relative flex w-full items-center gap-5 rounded-[20px] bg-white px-6 py-5 text-left shadow-[0_10px_30px_rgba(30,18,50,0.06),inset_0_1px_0_#fff] " + (isOpen ? "-mt-0 rounded-t-[6px]" : "")}
                >
                  <span className="mono text-[12px] text-[var(--muted)]">0{i + 1}</span>
                  <span className="flex-1 text-[18px] font-medium tracking-tight md:text-[21px]">{item.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-full " + (isOpen ? "bg-[var(--accent)] text-[#121014]" : "bg-[#141218] text-white")}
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
