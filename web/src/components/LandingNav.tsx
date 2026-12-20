"use client";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useVelocity, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "#protocol", label: "Protocol" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [active, setActive] = useState<string>("#protocol");
  const [scrolled, setScrolled] = useState(false);

  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVel = useSpring(velocity, { stiffness: 180, damping: 28 });
  const neckGap = useTransform(smoothVel, [-1800, 0, 1800], [10, 4, 10]);

  useEffect(() => {
    const unsub = scrollY.on("change", (v) => setScrolled(v > 30));
    return () => unsub();
  }, [scrollY]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3.5 md:pt-5">
      {/* Desktop Living Gooey Marketing Capsule Nav */}
      <motion.nav
        initial={{ y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Landing navigation"
        className="pointer-events-auto relative hidden items-center md:flex"
      >
        {/* SVG Gooey Backdrop Layer */}
        <motion.div
          aria-hidden
          style={{ gap: neckGap }}
          className="nav-goo-layer pointer-events-none absolute inset-0 flex items-center"
        >
          <div className="h-[52px] w-[52px] rounded-full bg-[#0f1110]" />
          <div className="h-[52px] flex-1 rounded-full bg-[#0f1110]" />
          <div className="h-[52px] w-[224px] rounded-full bg-[#0f1110]" />
        </motion.div>

        {/* Crisp Foreground Layer */}
        <motion.div
          style={{ gap: neckGap }}
          className={
            "relative z-10 flex items-center transition-shadow duration-300 " +
            (scrolled ? "drop-shadow-[0_14px_30px_rgba(0,0,0,0.22)]" : "drop-shadow-[0_8px_20px_rgba(0,0,0,0.12)]")
          }
        >
          {/* Capsule 1: Brand Mark */}
          <a
            href="#top"
            aria-label="Accrua top"
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#0f1110] transition-transform duration-300 hover:scale-105"
          >
            <LogoMark size={22} />
          </a>

          {/* Capsule 2: Marketing Links Only */}
          <div
            className="flex h-[52px] items-center gap-0.5 rounded-full bg-[#0f1110] px-1.5"
            onMouseLeave={() => setHovered(null)}
          >
            {LINKS.map((l) => {
              const isHighlighted = hovered ? hovered === l.href : active === l.href;
              return (
                <a
                  key={l.href}
                  href={l.href}
                  onMouseEnter={() => setHovered(l.href)}
                  onClick={() => setActive(l.href)}
                  className={
                    "relative flex h-[40px] items-center rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200 " +
                    (isHighlighted ? "text-[#0d0e0d]" : "text-[#c3ccc6] hover:text-white")
                  }
                >
                  {isHighlighted && (
                    <motion.span
                      layoutId="landing-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{l.label}</span>
                </a>
              );
            })}
          </div>

          {/* Capsule 3: Single Primary Open App CTA */}
          <div className="flex h-[52px] w-[224px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0f1110] p-1.5">
            <ThemeToggle variant="dark" />
            <Link
              href="/app/vaults"
              className="btn-lime btn-lime-on-dark h-[40px] flex-1 px-4 text-[13.5px]"
            >
              <span>Open App</span>
            </Link>
            <Link
              href="/app/vaults"
              aria-label="Open Accrua App"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#d5f518] text-[#0d0e0d] transition-transform duration-300 hover:rotate-45 hover:bg-white"
            >
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </motion.div>
      </motion.nav>

      {/* Mobile Floating Marketing Capsule */}
      <motion.nav
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        aria-label="Mobile landing navigation"
        className="pointer-events-auto relative flex w-full max-w-[440px] items-center justify-between rounded-full bg-[#0f1110] px-2 py-1.5 text-white shadow-[0_14px_34px_rgba(0,0,0,0.22)] md:hidden"
      >
        <a href="#top" className="flex items-center gap-2.5 pl-1.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a1d1b]">
            <LogoMark size={18} />
          </span>
          <span className="text-[15px] font-bold tracking-tight">Accrua</span>
        </a>

        <div className="flex items-center gap-1.5">
          <ThemeToggle variant="dark" />
          <Link
            href="/app/vaults"
            className="inline-flex items-center gap-1 rounded-full bg-[#d5f518] px-3.5 py-2 text-[12.5px] font-semibold text-[#0d0e0d]"
          >
            Open App <ArrowUpRight size={13} />
          </Link>
          <button
            type="button"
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
              transition={{ duration: 0.22 }}
              className="absolute inset-x-0 top-[58px] rounded-[24px] border border-white/10 bg-[#0f1110] p-2.5 text-white shadow-2xl"
            >
              {LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => {
                    setActive(l.href);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] text-[#c3ccc6] transition-colors hover:bg-white/5 hover:text-white"
                >
                  <span>{l.label}</span>
                  <ArrowUpRight size={15} />
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
