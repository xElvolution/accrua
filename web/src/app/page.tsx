import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { OpeningStage } from "@/components/landing/OpeningStage";
import { Typewriter } from "@/components/landing/Typewriter";
import { HeroStrip } from "@/components/landing/HeroStrip";
import { LiveSnapshot } from "@/components/landing/LiveSnapshot";
import { Roles } from "@/components/landing/Roles";
import { FlowCord } from "@/components/landing/FlowCord";
import { Faq } from "@/components/landing/Faq";
import { CtaIsland } from "@/components/landing/CtaIsland";

const HERO_WORDS = ["Liquidity.", "Credit.", "Yield."];

export default function Home() {
  return (
    <div id="top">
      <OpeningStage />

      <section className="pt-28 md:pt-36">
        <div className="wrap text-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--hair)] bg-white px-4 py-1.5 text-[12.5px] font-medium text-[var(--grey)] shadow-[0_4px_18px_rgba(10,18,14,0.04)]">
            <span className="live-dot" />
            <span>Stellar Soroban x402 Protocol</span>
            <span className="h-3 w-[1px] bg-[var(--hair)]" />
            <span className="mono text-[11.5px] font-semibold text-[#116b45]">USDC Live</span>
          </div>

          <h1 className="h-display mx-auto mt-7 max-w-5xl text-[46px] sm:text-[66px] md:text-[88px]">
            Turn x402 API revenue
            <br />
            into instant <Typewriter words={HERO_WORDS} className="mark" />
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-[16px] leading-relaxed text-[var(--grey)] md:text-[18.5px]">
            Accrua lets paid APIs raise upfront USDC against future HTTP 402 call revenue. Every payment settles into a Soroban vault and splits automatically on chain.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
            <div className="btn-group">
              <Link href="/simulator" className="btn-lime">
                <span>Run a live x402 call</span>
              </Link>
              <Link href="/simulator" className="btn-round" aria-label="Run a live x402 call">
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <Link href="/vaults" className="btn-ghost">
              Inspect live vaults <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <HeroStrip />
      </section>

      <LiveSnapshot />
      <Roles />
      <FlowCord />
      <Faq />
      <CtaIsland />
    </div>
  );
}
