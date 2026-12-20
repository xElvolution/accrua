"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Activity, ArrowLeft, FileSpreadsheet, Layers, Menu, Terminal, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useWallet } from "./WalletProvider";
import { short } from "@/lib/types";

const APP_LINKS = [
  { href: "/app/vaults", label: "Vaults", icon: Layers },
  { href: "/app/simulator", label: "Simulator", icon: Terminal },
  { href: "/app/notes", label: "Notes", icon: FileSpreadsheet },
  { href: "/app/activity", label: "Activity", icon: Activity },
];

export function AppNav() {
  const path = usePathname();
  const wallet = useWallet();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hair)] bg-white/90 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        {/* Left: Brand linking back to marketing landing */}
        <div className="flex items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5" title="Back to Accrua overview">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f1110] transition-transform duration-200 group-hover:scale-105">
              <LogoMark size={18} />
            </span>
            <span className="text-[16px] font-bold tracking-tight text-[var(--ink)]">Accrua</span>
          </Link>
          <span className="mono hidden rounded-md bg-[#eaede7] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#116b45] sm:inline-flex">
            App
          </span>
        </div>

        {/* Center: Dedicated App Navigation Tabs */}
        <nav aria-label="App navigation" className="hidden items-center gap-1 rounded-full bg-[#f4f5f2] p-1 md:flex">
          {APP_LINKS.map((l) => {
            const active = path.startsWith(l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  "relative flex h-9 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-colors " +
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
                <Icon size={14} className="relative z-10 shrink-0" />
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Network status + Freighter Connect */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/app/activity"
            className="hidden items-center gap-2 rounded-full border border-[var(--hair)] bg-[#f9faf7] px-3 py-1.5 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[#0d0e0d] lg:inline-flex"
          >
            <span className="live-dot" />
            <span className="mono">Stellar Testnet</span>
          </Link>

          <ThemeToggle variant="app" />
          <button
            type="button"
            onClick={wallet.address ? wallet.disconnect : wallet.connect}
            disabled={wallet.connecting}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0f1110] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1e2421] disabled:opacity-60"
            title={wallet.address ? "Click to disconnect Freighter" : "Connect Freighter wallet"}
          >
            <Wallet size={14} className="text-[#d5f518]" />
            <span className={wallet.address ? "mono" : ""}>
              {wallet.address ? short(wallet.address, 4, 4) : wallet.connecting ? "Connecting..." : "Connect wallet"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hair)] bg-white text-[var(--ink)] md:hidden"
            aria-label={open ? "Close app menu" : "Open app menu"}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile App Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-[var(--hair)] bg-white md:hidden"
          >
            <div className="wrap space-y-1.5 py-3">
              {APP_LINKS.map((l) => {
                const active = path.startsWith(l.href);
                const Icon = l.icon;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-[14.5px] font-semibold " +
                      (active ? "bg-[#0f1110] text-white" : "text-[var(--grey)] hover:bg-[#f4f5f2]")
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      {l.label}
                    </span>
                  </Link>
                );
              })}
              <Link
                href="/"
                className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[13px] font-medium text-[var(--muted)]"
              >
                <ArrowLeft size={14} /> Back to Landing Page
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
