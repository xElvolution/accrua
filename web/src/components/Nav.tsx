"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Layers, Menu, Radio, Wallet, X, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useWallet } from "./WalletProvider";
import { short } from "@/lib/types";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/vaults", label: "Live vaults", icon: Layers },
  { href: "/simulator", label: "x402 flow", icon: Radio },
  { href: "/notes", label: "Notes", icon: Wallet },
  { href: "/activity", label: "Activity", icon: Activity },
];

export function Nav() {
  const path = usePathname();
  const w = useWallet();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-3 pointer-events-none">
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="pointer-events-auto relative flex items-center"
        aria-label="Primary"
      >
        {/* goo layer */}
        <motion.div
          className="nav-goo absolute inset-0 flex items-center"
          animate={{ gap: scrolled ? 2 : 7 }}
          transition={{ type: "spring", stiffness: 180, damping: 20 }}
          aria-hidden
        >
          <span className="h-12 w-12 rounded-full bg-[#141218] shrink-0" />
          <span className="hidden md:block h-12 rounded-full bg-[#141218]" style={{ width: 452 }} />
          <span className="md:hidden h-12 w-12 rounded-full bg-[#141218] ml-auto" />
          <span className="hidden md:block h-12 rounded-full bg-[var(--accent)]" style={{ width: 196 }} />
        </motion.div>

        <Link href="/" className="relative z-10 flex h-12 w-12 items-center justify-center shrink-0" aria-label="Accrua home">
          <LogoMark />
        </Link>

        <div className="relative z-10 hidden md:flex h-12 items-center px-2" style={{ width: 452 }}>
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className="relative flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium transition-colors"
                style={{ color: active ? "#121014" : "#b9b4c2" }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-full bg-white"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                {Icon && active ? <Icon size={14} className="relative z-10" /> : null}
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="relative z-10 hidden md:flex h-12 items-center" style={{ width: 196 }}>
          {w.address ? (
            <button onClick={w.disconnect} className="flex h-12 flex-1 items-center justify-center gap-2 text-[14px] font-semibold text-[#121014]" title="Disconnect">
              <span className="live-dot" /> <span className="mono text-[13px]">{short(w.address, 4, 4)}</span>
            </button>
          ) : (
            <button onClick={w.connect} disabled={w.connecting} className="flex h-12 flex-1 items-center justify-center text-[14.5px] font-semibold text-[#121014]">
              {w.connecting ? "Connecting" : "Connect wallet"}
            </button>
          )}
          <Link href="/notes" className="flex h-12 w-12 items-center justify-center text-[#121014]" aria-label="Open notes">
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="relative z-10 ml-3 md:hidden flex items-center">
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-12 w-12 items-center justify-center text-white"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="absolute right-0 top-[60px] w-[min(88vw,320px)] rounded-3xl bg-[#141218] p-3 text-white shadow-2xl md:hidden"
            >
              {LINKS.map((l) => {
                const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
                return (
                  <Link key={l.href} href={l.href} className={"flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] " + (active ? "bg-white text-[#121014] font-semibold" : "text-[#cfc9d8]")}>
                    {l.label}
                    <ArrowRight size={15} />
                  </Link>
                );
              })}
              <button onClick={w.address ? w.disconnect : w.connect} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-[15px] font-semibold text-[#121014]">
                {w.address ? <span className="mono">{short(w.address)}</span> : "Connect wallet"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
