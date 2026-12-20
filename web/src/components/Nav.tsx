"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useScroll, useVelocity, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Menu, Wallet, X, Home, Layers, Terminal, FileSpreadsheet, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useWallet } from "./WalletProvider";
import { short } from "@/lib/types";

const LINKS = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/vaults", label: "Vaults", icon: Layers },
  { href: "/simulator", label: "Simulator", icon: Terminal },
  { href: "/notes", label: "Notes", icon: FileSpreadsheet },
  { href: "/activity", label: "Activity", icon: Activity },
];

export function Nav() {
  const path = usePathname();
  const wallet = useWallet();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVel = useSpring(velocity, { stiffness: 180, damping: 28 });
  const neckGap = useTransform(smoothVel, [-1800, 0, 1800], [10, 4, 10]);

  useEffect(() => {
    const unsub = scrollY.on("change", (v) => setScrolled(v > 30));
    return () => unsub();
  }, [scrollY]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3.5 md:pt-5">
      {/* Desktop Living Gooey Multi-Capsule Nav */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Primary navigation"
        className="pointer-events-auto relative hidden items-center md:flex"
      >
        {/* Underlying SVG Gooey Blob Backdrop Layer */}
        <motion.div
          aria-hidden
          style={{ gap: neckGap }}
          className="nav-goo-layer pointer-events-none absolute inset-0 flex items-center"
        >
          <div className="h-[52px] w-[52px] rounded-full bg-[#0f1110]" />
          <div className="h-[52px] flex-1 rounded-full bg-[#0f1110]" />
          <div className="h-[52px] w-[112px] rounded-full bg-[#0f1110]" />
          <div className="h-[52px] w-[198px] rounded-full bg-[#0f1110]" />
        </motion.div>

        {/* Crisp Foreground Interactive Layer */}
        <motion.div
          style={{ gap: neckGap }}
          className={"relative z-10 flex items-center transition-shadow duration-300 " + (scrolled ? "drop-shadow-[0_14px_30px_rgba(0,0,0,0.22)]" : "drop-shadow-[0_8px_20px_rgba(0,0,0,0.12)]")}
        >
          {/* Capsule 1: Brand Mark */}
          <Link
            href="/"
            aria-label="Accrua Home"
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#0f1110] transition-transform duration-300 hover:scale-105"
          >
            <LogoMark size={22} />
          </Link>

          {/* Capsule 2: 5 Routes with Spring-Sliding White Active Pill */}
          <div
            className="flex h-[52px] items-center gap-0.5 rounded-full bg-[#0f1110] px-1.5"
            onMouseLeave={() => setHovered(null)}
          >
            {LINKS.map((l) => {
              const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
              const Icon = l.icon;
              const isHighlighted = hovered ? hovered === l.href : active;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onMouseEnter={() => setHovered(l.href)}
                  className={
                    "relative flex h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium transition-colors duration-200 " +
                    (isHighlighted ? "text-[#0d0e0d]" : "text-[#c3ccc6] hover:text-white")
                  }
                >
                  {isHighlighted && (
                    <motion.span
                      layoutId="accrua-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                    />
                  )}
                  <Icon size={14} className="relative z-10 shrink-0" />
                  <span className="relative z-10 whitespace-nowrap">{l.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Capsule 3: Live Network Indicator */}
          <Link
            href="/activity"
            className="flex h-[52px] w-[112px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0f1110] px-3 text-[11.5px] font-medium text-[#d4ddd7] transition-colors hover:text-[#d5f518]"
            title="Live Stellar Testnet RPC"
          >
            <span className="live-dot" />
            <span className="mono tracking-tight">Testnet</span>
          </Link>

          {/* Capsule 4: Electric Lime CTA + Circular Arrow/Wallet Badge */}
          <div className="flex h-[52px] w-[198px] shrink-0 items-center justify-center gap-1 rounded-full bg-[#0f1110] p-1.5">
            <button
              onClick={wallet.address ? wallet.disconnect : wallet.connect}
              disabled={wallet.connecting}
              className="btn-lime btn-lime-on-dark h-[40px] flex-1 px-3.5 text-[13px]"
              title={wallet.address ? "Click to disconnect Freighter" : "Connect Freighter wallet"}
            >
              <span className="truncate">
                {wallet.address ? short(wallet.address, 4, 4) : wallet.connecting ? "Connecting..." : "Connect wallet"}
              </span>
            </button>
            <button
              onClick={wallet.address ? wallet.disconnect : wallet.connect}
              disabled={wallet.connecting}
              aria-label={wallet.address ? "Disconnect wallet" : "Connect wallet"}
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#d5f518] text-[#0d0e0d] transition-transform duration-300 hover:rotate-45 hover:bg-white"
            >
              {wallet.address ? <Wallet size={15} /> : <ArrowUpRight size={16} />}
            </button>
          </div>
        </motion.div>
      </motion.nav>

      {/* Mobile Floating Capsule Nav */}
      <motion.nav
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        aria-label="Mobile navigation"
        className="pointer-events-auto relative flex w-full max-w-[440px] items-center justify-between rounded-full bg-[#0f1110] px-2 py-1.5 text-white shadow-[0_14px_34px_rgba(0,0,0,0.22)] md:hidden"
      >
        <Link href="/" className="flex items-center gap-2.5 pl-1.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a1d1b]">
            <LogoMark size={18} />
          </span>
          <span className="text-[15px] font-bold tracking-tight">Accrua</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            onClick={wallet.address ? wallet.disconnect : wallet.connect}
            className="rounded-full bg-[#d5f518] px-3.5 py-2 text-[12.5px] font-semibold text-[#0d0e0d]"
          >
            {wallet.address ? short(wallet.address, 4, 3) : "Connect"}
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-[58px] rounded-[26px] border border-white/10 bg-[#0f1110] p-2.5 text-white shadow-2xl"
            >
              {LINKS.map((l) => {
                const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
                const Icon = l.icon;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] transition-colors " +
                      (active ? "bg-white font-semibold text-[#0d0e0d]" : "text-[#c3ccc6] hover:bg-white/5 hover:text-white")
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      {l.label}
                    </span>
                    <ArrowUpRight size={15} />
                  </Link>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
