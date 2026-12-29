"use client";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { LogoMark } from "./Logo";
import { contractUrl } from "@/lib/types";

const FACTORY_ID = "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL";
const VAULT_ID = "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S";
const USDC_SAC_ID = "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB";

function DotMatrixWordmark() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef<{ x: number; y: number; active: boolean }>({ x: -999, y: -999, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let dots: { x: number; y: number; phase: number }[] = [];
    let width = 0;
    let height = 0;

    function buildDots() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(120, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rasterize crisp lowercase "accrua" offscreen
      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d")!;
      octx.clearRect(0, 0, width, height);
      const fontSize = Math.min(height * 0.96, width * 0.255);
      octx.font = `800 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillStyle = "#ffffff";
      octx.fillText("accrua", width / 2, height * 0.54);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width < 640 ? 6 : 8;
      const next: { x: number; y: number; phase: number }[] = [];

      for (let y = Math.floor(step / 2); y < height; y += step) {
        for (let x = Math.floor(step / 2); x < width; x += step) {
          const alpha = img[(y * width + x) * 4 + 3];
          if (alpha > 110) {
            next.push({ x, y, phase: (x * 0.015 + y * 0.025) % (Math.PI * 2) });
          }
        }
      }
      dots = next;
    }

    buildDots();
    const ro = new ResizeObserver(buildDots);
    ro.observe(canvas);

    function render(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const time = t * 0.0018;
      const px = pointer.current.x;
      const py = pointer.current.y;
      const active = pointer.current.active;
      const radius = width < 640 ? 110 : 190;
      const baseR = width < 640 ? 1.85 : 2.35;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const shimmer = 0.72 + 0.28 * Math.sin(time + d.phase);
        let r = baseR;
        let fill = `rgba(235, 240, 236, ${(0.65 * shimmer).toFixed(2)})`;

        if (active) {
          const dx = d.x - px;
          const dy = d.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist < radius) {
            const k = 1 - dist / radius;
            const ease = k * k;
            r = baseR + ease * 1.9;
            // Blend from emerald glow to electric lime at center
            const red = Math.round(16 + (213 - 16) * ease);
            const green = Math.round(185 + (245 - 185) * ease);
            const blue = Math.round(129 + (24 - 129) * ease);
            fill = `rgba(${red}, ${green}, ${blue}, ${(0.85 + 0.15 * ease).toFixed(2)})`;
          }
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      raf = requestAnimationFrame(render);
    }

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      className="relative mt-10 h-[130px] w-full select-none overflow-hidden sm:h-[180px] md:h-[230px]"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      }}
      onMouseLeave={() => {
        pointer.current.active = false;
      }}
    >
      <canvas ref={canvasRef} className="h-full w-full" aria-label="Accrua dot matrix wordmark" />
    </div>
  );
}

export function Footer() {
  function replayIntro() {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem("accrua_intro_seen");
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.dispatchEvent(new CustomEvent("accrua:replay-intro"));
  }

  return (
    <footer className="relative mt-24 bg-[#0b0c0b] pt-16 text-white md:pt-24">
      <div className="wrap">
        <div className="grid gap-12 border-b border-white/10 pb-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <LogoMark size={20} />
              </span>
              <span className="text-[19px] font-bold tracking-tight">Accrua</span>
            </div>
            <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed text-[#9aa49e]">
              Institutional revenue-based financing for x402 paid APIs. Built natively on Stellar Soroban smart contracts with instant USDC waterfall splits.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="mono inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#c7d1cb]">
                <span className="live-dot" /> Stellar Testnet Live
              </span>
              <button
                onClick={replayIntro}
                className="mono inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-[#9aa49e] transition-colors hover:border-[#d5f518]/50 hover:text-[#d5f518]"
              >
                <RotateCcw size={11} /> Replay intro
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#758079]">Protocol</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#c7d1cb]">
              <li><Link href="/" className="transition-colors hover:text-[#d5f518]">Overview</Link></li>
              <li><Link href="/app/vaults" className="transition-colors hover:text-[#d5f518]">Live Vaults</Link></li>
              <li><Link href="/app/simulator" className="transition-colors hover:text-[#d5f518]">x402 Simulator</Link></li>
              <li><Link href="/app/notes" className="transition-colors hover:text-[#d5f518]">Issue &amp; Fund</Link></li>
              <li><Link href="/app/activity" className="transition-colors hover:text-[#d5f518]">Event Ledger</Link></li>
              <li><Link href="/app/integrate" className="transition-colors hover:text-[#d5f518]">SDK Studio</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#758079]">Verification</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#c7d1cb]">
              <li>
                <a
                  href={contractUrl(FACTORY_ID)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  Factory Contract <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a
                  href={contractUrl(VAULT_ID)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  Seller Revenue Vault <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a
                  href="/.well-known/accrua-x402.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  x402 Manifest <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a
                  href={contractUrl(USDC_SAC_ID)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  Test USDC SAC <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a
                  href="https://stellar.expert/explorer/testnet"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  Stellar Expert <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a
                  href="https://www.freighter.app"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#d5f518]"
                >
                  Freighter Wallet <ArrowUpRight size={13} />
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#758079]">Start Settling</p>
            <p className="mt-4 text-[14px] leading-relaxed text-[#9aa49e]">
              Trigger a live HTTP 402 paid call and watch the Soroban vault split USDC in real time.
            </p>
            <div className="btn-group btn-group-dark mt-5">
              <Link href="/app/simulator" className="btn-lime btn-lime-on-dark h-[42px] px-5 text-[13.5px]">
                <span>Run x402 call</span>
              </Link>
              <Link href="/app/simulator" aria-label="Run x402 call" className="btn-round h-[42px] w-[42px]">
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#758079]">
          <span className="mono uppercase tracking-[0.12em]">
            &copy; {new Date().getFullYear()} Accrua Protocol &middot; Stellar Soroban x402
          </span>
          <a
            href="#top"
            className="mono inline-flex items-center gap-1.5 uppercase tracking-[0.12em] text-[#a6b4ac] transition-colors hover:text-[#d5f518]"
          >
            Back to top <ArrowUp size={13} />
          </a>
        </div>
      </div>

      {/* Interactive Cursor-Spotlight Dot-Matrix Wordmark */}
      <DotMatrixWordmark />
    </footer>
  );
}
