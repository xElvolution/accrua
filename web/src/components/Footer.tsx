import Link from "next/link";
import { ArrowUpRight, ArrowUp } from "lucide-react";
import { LogoMark } from "./Logo";
import { contractUrl } from "@/lib/types";

const FACTORY = "CBVDJDC7TL5IR3C2ZMKSTJR25PS3DMBKDKD36W3EOK6EGN5FCMRMV4PK";
const VAULT = "CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657";
const USDC = "CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65";

export function Footer() {
  return (
    <footer className="grid-dark relative mt-10 overflow-hidden text-white">
      <div className="wrap pt-20 pb-6">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <LogoMark size={34} />
            <p className="mono mt-4 text-[11px] uppercase tracking-[0.18em] text-[#a9a3b4]">Accrua . Revenue notes for paid APIs</p>
            <p className="mono mt-2 text-[11px] uppercase tracking-[0.18em] text-[#7d7788]">Stellar testnet . Soroban . x402</p>
          </div>
          <div>
            <p className="mono text-[11px] uppercase tracking-[0.18em] text-[#7d7788]">Product</p>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#d8d3e0]">
              <li><Link href="/vaults">Live vaults</Link></li>
              <li><Link href="/simulator">x402 flow</Link></li>
              <li><Link href="/notes">Issue or fund a note</Link></li>
              <li><Link href="/activity">Activity</Link></li>
            </ul>
          </div>
          <div>
            <p className="mono text-[11px] uppercase tracking-[0.18em] text-[#7d7788]">On chain</p>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#d8d3e0]">
              <li><a className="inline-flex items-center gap-1" href={contractUrl(FACTORY)} target="_blank" rel="noreferrer">Factory <ArrowUpRight size={13} /></a></li>
              <li><a className="inline-flex items-center gap-1" href={contractUrl(VAULT)} target="_blank" rel="noreferrer">Seller vault <ArrowUpRight size={13} /></a></li>
              <li><a className="inline-flex items-center gap-1" href={contractUrl(USDC)} target="_blank" rel="noreferrer">Test USDC <ArrowUpRight size={13} /></a></li>
              <li><a className="inline-flex items-center gap-1" href="https://www.x402.org" target="_blank" rel="noreferrer">x402 <ArrowUpRight size={13} /></a></li>
            </ul>
          </div>
          <div>
            <p className="mono text-[11px] uppercase tracking-[0.18em] text-[#7d7788]">Get started</p>
            <p className="mt-4 text-[15px] text-[#d8d3e0]">Point your paid API at a vault and raise against the revenue it already earns.</p>
            <div className="btn-group mt-5">
              <Link href="/simulator" className="btn-accent">Run a paid call</Link>
              <Link href="/simulator" className="btn-round" aria-label="Run a paid call"><ArrowUpRight size={18} /></Link>
            </div>
          </div>
        </div>
        <div className="mt-14 flex items-center justify-between border-t border-white/10 pt-5 text-[12px] text-[#8d8798]">
          <span className="mono uppercase tracking-[0.16em]">Built on Stellar</span>
          <a href="#top" className="mono inline-flex items-center gap-1 uppercase tracking-[0.16em]">Back to top <ArrowUp size={12} /></a>
        </div>
        <div className="dots-word mt-6 select-none text-center text-[26vw] leading-[0.78] md:text-[23vw]" aria-hidden>
          accrua
        </div>
      </div>
    </footer>
  );
}
