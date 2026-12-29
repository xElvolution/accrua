"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Code2, Compass, CreditCard, FileText, LayoutDashboard, ListOrdered, Menu, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useWallet } from "./WalletProvider";
import { short } from "@/lib/types";

const APP_LINKS = [
  { href: "/app/vaults", label: "Overview", icon: LayoutDashboard },
  { href: "/app/simulator", label: "Pay API", icon: CreditCard },
  { href: "/app/notes", label: "Funding Notes", icon: FileText },
  { href: "/app/activity", label: "Transactions", icon: ListOrdered },
  { href: "/app/integrate", label: "SDK", icon: Code2 },
];

export function AppNav() {
  const path = usePathname();
  const wallet = useWallet();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  function openTour() {
    window.dispatchEvent(new CustomEvent("accrua:open-tour"));
  }

  return (
    <header className="sticky top-0 z-40 overflow-x-clip border-b border-[var(--hair)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5" title="Back to Accrua overview">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f1110] transition-transform duration-200 group-hover:scale-105">
              <LogoMark size={16} />
            </span>
            <span className="text-[15.5px] font-bold tracking-tight text-[var(--ink)]">Accrua</span>
          </Link>
          <span className="mono hidden items-center gap-1.5 rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--grey)] lg:inline-flex">
            <span className="live-dot" /> Testnet Live
          </span>
        </div>

        <nav aria-label="Workspace navigation" className="hidden items-center gap-1 rounded-full bg-[var(--surface-soft)] p-1 md:flex">
          {APP_LINKS.map((l) => {
            const active = path.startsWith(l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  "relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors " +
                  (active ? "text-white" : "text-[var(--grey)] hover:text-[var(--ink)]")
                }
              >
                {active && (
                  <motion.span
                    layoutId="app-shell-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#0f1110]"
                  />
                )}
                <Icon size={13.5} className="relative z-10 shrink-0" />
                <span className="relative z-10 whitespace-nowrap">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openTour}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[var(--hair)] bg-[var(--surface)] px-3 text-[12.5px] font-medium text-[var(--grey)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] sm:inline-flex"
            title="Replay 3-step guide"
          >
            <Compass size={13.5} /> Tour
          </button>

          <ThemeToggle variant="app" />

          <button
            type="button"
            onClick={wallet.openModal}
            className="relative inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0f1110] px-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e2421] sm:px-3.5 sm:text-[12.5px]"
            title={wallet.address ? "Manage connected Stellar wallet" : "Connect Stellar wallet"}
          >
            <Wallet size={13.5} className="shrink-0 text-[#d5f518]" />
            <span className={wallet.address ? "mono" : "whitespace-nowrap"}>
              {wallet.address ? short(wallet.address, 4, 4) : wallet.connecting ? "Setting up..." : "Connect"}
            </span>
            {!wallet.address && !wallet.connecting && <span className="hidden sm:inline">Wallet</span>}
            {wallet.networkWarning && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#f59e0b]"
                title={wallet.networkWarning}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--surface)] text-[var(--ink)] md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface)] md:hidden"
          >
            <div className="wrap space-y-1 py-3">
              {APP_LINKS.map((l) => {
                const active = path.startsWith(l.href);
                const Icon = l.icon;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={
                      "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[14px] font-medium " +
                      (active ? "bg-[#0f1110] text-white" : "text-[var(--grey)] hover:bg-[var(--surface-soft)]")
                    }
                  >
                    <Icon size={15} />
                    {l.label}
                  </Link>
                );
              })}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openTour();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[var(--grey)]"
                >
                  <Compass size={14} /> Replay Tour
                </button>
                <Link href="/" className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[var(--muted)]">
                  <ArrowLeft size={14} /> Landing Page
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
