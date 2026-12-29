"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Building2, Check, Coins, Sparkles, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useWallet } from "./WalletProvider";

type Role = "builder" | "backer";
type AccessMode = "testnet" | "freighter";

export function AppOnboarding() {
  const wallet = useWallet();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [role, setRole] = useState<Role>("builder");
  const [accessMode, setAccessMode] = useState<AccessMode>("testnet");

  useEffect(() => {
    try {
      const done = localStorage.getItem("accrua_onboarding_v2");
      if (!done) setOpen(true);
    } catch {
      // ignore storage errors
    }

    const onOpen = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener("accrua:open-tour", onOpen);
    return () => window.removeEventListener("accrua:open-tour", onOpen);
  }, []);

  async function finish() {
    try {
      localStorage.setItem("accrua_onboarding_v2", "1");
      localStorage.setItem("accrua_role", role);
      localStorage.setItem("accrua_access_mode", accessMode);
    } catch {
      // ignore
    }
    if (accessMode === "freighter" && !wallet.address) {
      wallet.openModal();
    }
    setOpen(false);
  }

  function skip() {
    try {
      localStorage.setItem("accrua_onboarding_v2", "1");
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Accrua onboarding"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-[540px] overflow-hidden rounded-[28px] border border-[var(--hair)] bg-[var(--surface)] shadow-[0_32px_90px_rgba(0,0,0,0.28)]"
          >
            {/* Top Bar: Brand + Progress + Skip */}
            <div className="flex items-center justify-between border-b border-[var(--hair)] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f1110]">
                  <LogoMark size={14} />
                </span>
                <span className="text-[14px] font-bold tracking-tight text-[var(--ink)]">Accrua</span>
              </div>

              <div className="flex items-center gap-2" aria-label={"Step " + (step + 1) + " of 3"}>
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setStep(i as 0 | 1 | 2)}
                    aria-label={"Go to step " + (i + 1)}
                    className={
                      "h-1.5 rounded-full transition-all duration-300 " +
                      (step === i ? "w-7 bg-[#0f1110] dark:bg-[#d5f518]" : "w-2 bg-[var(--chip)]")
                    }
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={skip}
                className="text-[12.5px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                Skip
              </button>
            </div>

            {/* Slide Body */}
            <div className="min-h-[375px] px-6 py-7 sm:px-8">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.24 }}
                  >
                    <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--emerald-text)]">
                      Upfront Capital
                    </span>
                    <h2 className="mt-2 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                      Get paid upfront for your product&apos;s future sales.
                    </h2>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--grey)]">
                      Instead of waiting months for usage revenue to trickle in, builders raise upfront working capital from backers without giving up equity.
                    </p>

                    {/* Clean Visual Example */}
                    <div className="mt-6 rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-5">
                      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                        <div className="w-full rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-4 text-center sm:w-[44%]">
                          <p className="mono text-[10.5px] uppercase text-[var(--muted)]">Your Product</p>
                          <p className="tnum mt-1 text-[22px] font-bold text-[var(--ink)]">$1.00</p>
                          <p className="mt-0.5 text-[12px] text-[var(--grey)]">earned per API call</p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f1110] text-[#d5f518]">
                          <ArrowRight size={16} />
                        </div>

                        <div className="w-full rounded-xl border border-[#10b981]/30 bg-[#0f1110] p-4 text-center text-white sm:w-[44%]">
                          <p className="mono text-[10.5px] uppercase text-[#a6b4ac]">Upfront Capital</p>
                          <p className="tnum mt-1 text-[22px] font-bold text-[#d5f518]">$200.00</p>
                          <p className="mt-0.5 text-[12px] text-[#b8ebd0]">received today in USDC</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.24 }}
                  >
                    <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--emerald-text)]">
                      Automatic Split
                    </span>
                    <h2 className="mt-2 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                      Every sale splits automatically.
                    </h2>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--grey)]">
                      No invoices and no manual repayments. Every time a customer pays for your API, funds split instantly until backers reach their fixed cap, then 100% goes back to you.
                    </p>

                    {/* Clean Visual Split Bar */}
                    <div className="mt-6 rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-[var(--ink)]">Customer Payment</span>
                        <span className="mono font-bold text-[var(--ink)]">$1.00 USDC</span>
                      </div>

                      <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                        <div className="h-full w-[80%] bg-[#10b981]" />
                        <div className="h-full w-[20%] bg-[#0f1110]" />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
                            <span className="text-[12px] font-medium text-[var(--grey)]">Kept by You (80%)</span>
                          </div>
                          <p className="tnum mt-1.5 text-[20px] font-bold text-[var(--ink)]">$0.80</p>
                        </div>
                        <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#0f1110]" />
                            <span className="text-[12px] font-medium text-[var(--grey)]">Paid to Backers (20%)</span>
                          </div>
                          <p className="tnum mt-1.5 text-[20px] font-bold text-[var(--ink)]">$0.20</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.24 }}
                  >
                    <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--emerald-text)]">
                      Workspace Setup
                    </span>
                    <h2 className="mt-2 text-[26px] font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                      Choose your workspace role.
                    </h2>
                    <p className="mt-2 text-[14px] text-[var(--grey)]">
                      Everything runs live on Stellar Testnet. Switch roles or connect a wallet anytime.
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {[
                        {
                          id: "builder" as const,
                          icon: Building2,
                          title: "Builder",
                          desc: "Create a revenue vault and unlock upfront USDC capital.",
                        },
                        {
                          id: "backer" as const,
                          icon: Coins,
                          title: "Backer",
                          desc: "Fund active revenue notes and claim automatic payouts.",
                        },
                      ].map((r) => {
                        const Icon = r.icon;
                        const selected = role === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setRole(r.id)}
                            className={
                              "group relative flex flex-col items-start rounded-2xl border-[1.5px] p-4.5 text-left transition-all duration-200 " +
                              (selected
                                ? "border-[#10b981] bg-[#10b981]/[0.06] shadow-[0_8px_24px_rgba(16,185,129,0.09)]"
                                : "border-[var(--hair)] bg-[var(--surface)] hover:border-[var(--muted)] hover:bg-[var(--surface-soft)]")
                            }
                          >
                            <div className="flex w-full items-center justify-between">
                              <span
                                className={
                                  "flex h-9 w-9 items-center justify-center rounded-xl transition-colors duration-200 " +
                                  (selected
                                    ? "bg-[#10b981]/15 text-[#10b981]"
                                    : "bg-[var(--surface-soft)] text-[var(--grey)] group-hover:text-[var(--ink)]")
                                }
                              >
                                <Icon size={17} strokeWidth={1.9} />
                              </span>
                              <span
                                className={
                                  "flex h-5 w-5 items-center justify-center rounded-full transition-all duration-200 " +
                                  (selected
                                    ? "bg-[#10b981] text-white scale-100"
                                    : "border border-[var(--hair)] bg-transparent text-transparent")
                                }
                              >
                                <Check size={12} strokeWidth={2.6} />
                              </span>
                            </div>
                            <p className="mt-3.5 text-[15px] font-semibold tracking-tight text-[var(--ink)]">
                              {r.title}
                            </p>
                            <p className="mt-1 text-[12.5px] leading-[1.45] text-[var(--grey)]">
                              {r.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Account Connection Segmented Control */}
                    <div className="mt-5">
                      <p className="mono mb-2 px-0.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                        Stellar Testnet Account
                      </p>
                      <div className="grid grid-cols-2 rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] p-1">
                        {(
                          [
                            { id: "testnet" as const, icon: Sparkles, label: "Explore Live" },
                            { id: "freighter" as const, icon: Wallet, label: "Connect Wallet" },
                          ] as const
                        ).map((opt) => {
                          const Icon = opt.icon;
                          const active = accessMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setAccessMode(opt.id)}
                              className={
                                "relative flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors " +
                                (active ? "text-[var(--ink)]" : "text-[var(--grey)] hover:text-[var(--ink)]")
                              }
                            >
                              {active && (
                                <motion.span
                                  layoutId="onb-access-pill"
                                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                                  className="absolute inset-0 rounded-full border border-[var(--hair)] bg-[var(--surface)] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                                />
                              )}
                              <Icon
                                size={14}
                                className={"relative z-10 shrink-0 " + (active ? "text-[#10b981]" : "text-[var(--muted)]")}
                              />
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2 px-1 text-[11.5px] text-[var(--muted)]">
                        Explore live Stellar Testnet vaults right away, or connect Freighter / create an instant Testnet wallet.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between border-t border-[var(--hair)] bg-[var(--surface-soft)] px-6 py-4">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-semibold text-[var(--grey)] transition-colors hover:text-[var(--ink)]"
                >
                  <ArrowLeft size={15} /> Back
                </button>
              ) : (
                <span className="mono text-[11.5px] text-[var(--muted)]">Quick Tour</span>
              )}

              {step < 2 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0f1110] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1e2622]"
                >
                  Next <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#d5f518] px-6 text-[13.5px] font-semibold text-[#0d0e0d] transition-colors hover:bg-[#c5e800] active:scale-[0.98]"
                >
                  <span className="inline-flex items-center gap-2">
                    Enter Dashboard <ArrowRight size={15} />
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
