import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MotionConfig } from "motion/react";
import { LandingNav } from "@/components/LandingNav";
import { Footer } from "@/components/Footer";
import { OpeningStage } from "@/components/landing/OpeningStage";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { HeroEntrance, HeroParallaxStage } from "@/components/landing/HeroMotion";
import { Typewriter } from "@/components/landing/Typewriter";
import { HeroStrip } from "@/components/landing/HeroStrip";
import { LiveSnapshot } from "@/components/landing/LiveSnapshot";
import { ScrollSplitFlow } from "@/components/landing/ScrollSplitFlow";
import { Roles } from "@/components/landing/Roles";
import { FlowCord } from "@/components/landing/FlowCord";
import { Faq } from "@/components/landing/Faq";
import { CtaIsland } from "@/components/landing/CtaIsland";

const HERO_WORDS = ["Liquidity.", "Credit.", "Yield."];

export default function Home() {
  return (
    <MotionConfig reducedMotion="user">
      <div id="top">
        <ScrollProgress />
        <OpeningStage />
        <LandingNav />

        <main>
          <section className="pt-32 md:pt-40">
            <div className="wrap text-center">
              <HeroEntrance delay={0.04}>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--hair)] bg-[var(--surface)] px-4 py-1.5 text-[12.5px] font-medium text-[var(--grey)] shadow-[0_4px_18px_rgba(10,18,14,0.04)]">
                  <span className="live-dot" />
                  <span>Stellar Soroban x402 Protocol</span>
                  <span className="h-3 w-[1px] bg-[var(--hair)]" />
                  <span className="mono text-[11.5px] font-semibold text-[var(--emerald-text)]">USDC Live</span>
                </div>
              </HeroEntrance>

              <HeroEntrance delay={0.12}>
                <h1 className="h-display mx-auto mt-7 max-w-5xl text-[46px] sm:text-[66px] md:text-[86px]">
                  Turn x402 API revenue
                  <br />
                  into instant <Typewriter words={HERO_WORDS} className="mark" />
                </h1>
              </HeroEntrance>

              <HeroEntrance delay={0.2}>
                <p className="mx-auto mt-7 max-w-2xl text-[16px] leading-relaxed text-[var(--grey)] md:text-[18.5px]">
                  Accrua lets paid APIs raise upfront USDC against future HTTP 402 call revenue. Every payment settles into a Soroban vault and splits automatically on chain.
                </p>
              </HeroEntrance>

              <HeroEntrance delay={0.28}>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
                  <div className="btn-group">
                    <Link href="/app/vaults" className="btn-lime">
                      <span>Open App</span>
                    </Link>
                    <Link href="/app/vaults" className="btn-round" aria-label="Open Accrua App">
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                  <Link href="/app/simulator" className="btn-ghost">
                    Try x402 Simulator <ArrowUpRight size={15} />
                  </Link>
                </div>
              </HeroEntrance>
            </div>

            <HeroParallaxStage>
              <HeroStrip />
            </HeroParallaxStage>
          </section>

          <LiveSnapshot />
          <ScrollSplitFlow />
          <Roles />
          <FlowCord />
          <Faq />
          <CtaIsland />
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}
