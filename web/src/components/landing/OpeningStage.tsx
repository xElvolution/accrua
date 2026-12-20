"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { LogoMark } from "../Logo";

const COLUMNS = [0, 1, 2, 3, 4];

export function OpeningStage() {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<"mark" | "wipe" | "done">("mark");

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const params = new URLSearchParams(window.location.search);
    const forceIntro = params.get("intro") === "1";
    const seen = sessionStorage.getItem("accrua_intro_seen");

    function startSequence() {
      setVisible(true);
      setPhase("mark");
      const t1 = window.setTimeout(() => setPhase("wipe"), 720);
      const t2 = window.setTimeout(() => {
        setPhase("done");
        setVisible(false);
        sessionStorage.setItem("accrua_intro_seen", "1");
      }, 1850);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    let cleanup: (() => void) | undefined;
    if (forceIntro || !seen) {
      cleanup = startSequence();
    }

    const onReplay = () => {
      if (cleanup) cleanup();
      cleanup = startSequence();
    };
    window.addEventListener("accrua:replay-intro", onReplay);
    return () => {
      window.removeEventListener("accrua:replay-intro", onReplay);
      if (cleanup) cleanup();
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="accrua-opening"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] overflow-hidden"
          aria-label="Accrua opening sequence"
        >
          {/* 5 Architectural Wipe Shutter Columns */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
            {COLUMNS.map((col) => (
              <motion.div
                key={col}
                initial={{ scaleY: 1 }}
                animate={phase === "wipe" ? { scaleY: 0 } : { scaleY: 1 }}
                transition={{
                  duration: 0.68,
                  delay: phase === "wipe" ? col * 0.065 : 0,
                  ease: [0.76, 0, 0.24, 1],
                }}
                style={{ transformOrigin: "top center" }}
                className="h-full w-full bg-[#0b0c0b]"
              />
            ))}
          </div>

          {/* Morphing Center Mark -> Top Nav Capsule */}
          <motion.div
            initial={{ y: 0, scale: 1, opacity: 1 }}
            animate={
              phase === "wipe"
                ? { y: "-43vh", scale: 0.52, opacity: 0 }
                : { y: 0, scale: 1, opacity: 1 }
            }
            transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3.5 rounded-full border border-white/10 bg-[#141715] px-6 py-3.5 shadow-[0_0_70px_rgba(213,245,24,0.16)]"
            >
              <LogoMark size={30} />
              <span className="text-[22px] font-bold tracking-[-0.03em] text-white">
                Accrua
              </span>
              <span className="mono rounded-full bg-[#d5f518]/15 px-2.5 py-0.5 text-[10.5px] font-medium text-[#d5f518]">
                x402
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={phase === "wipe" ? { opacity: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.18 }}
              className="mt-5 flex items-center gap-3"
            >
              <span className="h-[1px] w-10 bg-white/20" />
              <span className="mono text-[11px] uppercase tracking-[0.22em] text-[#8b9890]">
                Stellar Soroban Liquidity Engine
              </span>
              <span className="h-[1px] w-10 bg-white/20" />
            </motion.div>
          </motion.div>

          {/* Skip Button */}
          <button
            onClick={() => {
              sessionStorage.setItem("accrua_intro_seen", "1");
              setVisible(false);
            }}
            className="mono fixed bottom-6 right-6 z-20 rounded-full border border-white/15 bg-black/50 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[#a6b4ac] backdrop-blur hover:border-[#d5f518]/50 hover:text-[#d5f518]"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
