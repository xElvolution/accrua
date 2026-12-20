"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Layers, Terminal, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";

export function AppOnboarding() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem("accrua_app_onboarded")) {
        setOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function dismiss() {
    try {
      localStorage.setItem("accrua_app_onboarded", "1");
    } catch {
      // ignore
    }
    setOpen(false);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Accrua App"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-[var(--hair)] bg-white p-6 shadow-2xl md:p-8"
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close welcome dialog"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f5f2] text-[var(--grey)] transition-colors hover:bg-[#0f1110] hover:text-white"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f1110]">
                <LogoMark size={20} />
              </span>
              <div>
                <span className="mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#116b45]">
                  Stellar Testnet Workspace
                </span>
                <h2 className="text-[20px] font-bold tracking-tight text-[var(--ink)]">
                  Welcome to Accrua
                </h2>
              </div>
            </div>

            <p className="mt-4 text-[14.5px] leading-relaxed text-[var(--grey)]">
              Everything here runs live against Soroban smart contracts on Stellar Testnet. Choose how you want to explore:
            </p>

            <div className="mt-5 space-y-2.5">
              {[
                {
                  icon: Layers,
                  title: "01. Inspect Live Vaults",
                  desc: "Audit real-time repayment progress, payer concentration, and self-paid flags.",
                },
                {
                  icon: Terminal,
                  title: "02. Run a Live x402 Paid Call",
                  desc: "Fire a 1.00 USDC request in the Simulator and watch Soroban split 20% / 80%.",
                },
                {
                  icon: Wallet,
                  title: "03. Connect Freighter (Optional)",
                  desc: "Sign directly on Testnet to open notes, buy shares, or claim accrued USDC.",
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-3.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f1110] text-[#d5f518]">
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--ink)]">{step.title}</p>
                      <p className="mt-0.5 text-[12.5px] text-[var(--grey)]">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/app/simulator"
                onClick={dismiss}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#116b45] hover:underline"
              >
                Jump to x402 Simulator <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                onClick={dismiss}
                className="btn-lime h-[42px] px-5 text-[13.5px]"
              >
                <span>Enter Dashboard</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
