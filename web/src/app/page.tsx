import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Typewriter } from "@/components/landing/Typewriter";
import { HeroStrip } from "@/components/landing/HeroStrip";
import { LiveSnapshot } from "@/components/landing/LiveSnapshot";
import { Roles } from "@/components/landing/Roles";
import { FlowCord } from "@/components/landing/FlowCord";
import { Faq } from "@/components/landing/Faq";
import { CtaIsland } from "@/components/landing/CtaIsland";

const HERO_WORDS = ["future revenue.", "paid calls.", "x402 income."];

export default function Home() {
  return (
    <div id="top">
      <section className="pt-32 md:pt-40">
        <div className="wrap text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hair)] bg-white/70 px-4 py-1.5 text-[12.5px] text-[var(--grey)]">
            <span className="live-dot" /> Revenue notes settled on Stellar
          </div>
          <h1 className="h-display mx-auto mt-7 max-w-5xl text-[46px] sm:text-[64px] md:text-[92px]">
            Sell a slice of your
            <br />
            API&apos;s <Typewriter words={HERO_WORDS} className="mark" />
          </h1>
          <p className="mx-auto mt-7 max-w-xl text-[16px] leading-relaxed text-[var(--grey)] md:text-[18px]">
            Accrua lets an API seller raise USDC today against future x402 revenue. The vault repays backers from every paid call, on chain.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <div className="btn-group">
              <Link href="/simulator" className="btn-accent">Run a paid call</Link>
              <Link href="/simulator" className="btn-round" aria-label="Run a paid call"><ArrowUpRight size={18} /></Link>
            </div>
            <Link href="/vaults" className="btn-ghost">See live vaults <ArrowUpRight size={15} /></Link>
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
