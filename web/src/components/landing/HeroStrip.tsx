"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useOverview } from "../useOverview";
import { short, usdc } from "@/lib/types";

function Card({ children, h, tint, tilt }: { children: React.ReactNode; h: number; tint: string; tilt: number }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-[22px] border border-white/70 shadow-[0_24px_50px_rgba(40,22,70,0.12)]"
      style={{ width: 196, height: h, background: tint, transform: "rotate(" + tilt + "deg)", marginTop: (300 - h) / 2 }}
    >
      {children}
    </div>
  );
}

export function HeroStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], [40, -60]);
  const { data } = useOverview(20000);
  const vault = data?.vaults[0];
  const active = vault?.activeNote ? vault.notes.find((n) => n.id === vault.activeNote) : null;
  const feature = active ?? vault?.notes[0];

  const cards = [
    <Card key="a" h={250} tint="#1a1622" tilt={-2}>
      <div className="p-4 text-white">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#a79fba]">Paid API</p>
        <p className="mt-3 text-[26px] font-semibold leading-none">HTTP 402</p>
        <p className="mt-2 text-[12px] text-[#bdb6c9]">Payment required: 1 USDC</p>
        <div className="mt-5 space-y-2">
          <div className="h-2 w-4/5 rounded bg-white/10" />
          <div className="h-2 w-3/5 rounded bg-white/10" />
          <div className="mt-4 inline-flex rounded-full bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[#121014]">Pay and unlock</div>
        </div>
      </div>
    </Card>,
    <Card key="b" h={290} tint="#ffffff" tilt={1.5}>
      <div className="p-4">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#8a8496]">Revenue note</p>
        <p className="mt-2 text-[20px] font-semibold">Note #{feature?.id ?? 4}</p>
        <p className="text-[12px] text-[#6b6575]">{feature?.status ?? "Repaying"}</p>
        <div className="mt-4 rounded-2xl bg-[#f1edf8] p-3">
          <p className="text-[11px] text-[#6b6575]">Repaid</p>
          <p className="text-[22px] font-semibold">{feature ? usdc(feature.repaid) : "0.00"} <span className="text-[12px] font-normal text-[#6b6575]">USDC</span></p>
          <div className="progress mt-2 !h-2"><span style={{ width: Math.max(3, (feature?.progressBps ?? 0) / 100) + "%" }} /></div>
          <p className="mt-1 text-[11px] text-[#6b6575]">of {feature ? usdc(feature.repayCap) : "0"} cap</p>
        </div>
        <div className="mt-3 flex gap-1.5">
          <span className="chip">cap {feature ? (feature.capBps / 10000).toFixed(2) : "1.20"}x</span>
          <span className="chip">take {feature ? feature.takeRateBps / 100 : 20}%</span>
        </div>
      </div>
    </Card>,
    <Card key="c" h={230} tint="linear-gradient(160deg,#3a2159,#24123a)" tilt={-1}>
      <div className="p-4 text-white">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#c9b6f5]">Split at settlement</p>
        <div className="mt-6 flex items-end gap-2">
          <div className="w-1/3 rounded-t-lg bg-[var(--accent)]" style={{ height: 54 }} />
          <div className="w-2/3 rounded-t-lg bg-white/25" style={{ height: 110 }} />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[#d8d1e6]"><span>Backers</span><span>Seller</span></div>
      </div>
    </Card>,
    <Card key="d" h={275} tint="#ffffff" tilt={2}>
      <div className="p-4">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#8a8496]">Vault</p>
        <p className="mono mt-2 text-[13px]">{short(vault?.id ?? "CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657", 6, 5)}</p>
        <div className="mt-4 space-y-2.5">
          {[
            ["Revenue routed", vault ? usdc(vault.stats.lifetimeRevenue, 0) : "..."],
            ["Paid calls", vault ? String(vault.stats.lifetimePayments) : "..."],
            ["To backers", vault ? usdc(vault.stats.lifetimeToBackers, 0) : "..."],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between rounded-xl bg-[#f5f2f9] px-3 py-2 text-[12px]">
              <span className="text-[#6b6575]">{k}</span><span className="font-semibold">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>,
    <Card key="e" h={240} tint="#efe9fa" tilt={-2}>
      <div className="p-4">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#6d4fd1]">Backers</p>
        <div className="mt-4 flex -space-x-3">
          {["#6d4fd1", "#c9b6f5", "#2b2140"].map((c) => (
            <span key={c} className="h-11 w-11 rounded-full border-2 border-white" style={{ background: c }} />
          ))}
        </div>
        <p className="mt-4 text-[30px] font-semibold leading-none">pro rata</p>
        <p className="mt-2 text-[12px] text-[#5d5963]">Each backer is repaid by share until the cap.</p>
      </div>
    </Card>,
    <Card key="f" h={285} tint="#141218" tilt={1}>
      <div className="p-4 text-white">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#a79fba]">x402 settlement</p>
        <div className="mt-4 space-y-2 mono text-[11px] text-[#cfc8dc]">
          <p>scheme exact</p>
          <p>stellar:testnet</p>
          <p>asset USDC</p>
          <p>payTo vault</p>
        </div>
        <div className="mt-5 rounded-xl border border-white/10 p-3">
          <p className="text-[11px] text-[#a79fba]">Status</p>
          <p className="mt-1 flex items-center gap-2 text-[14px]"><span className="live-dot" /> settled</p>
        </div>
      </div>
    </Card>,
    <Card key="g" h={235} tint="#ffffff" tilt={-1.5}>
      <div className="p-4">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-[#8a8496]">Advance</p>
        <p className="mt-3 text-[34px] font-semibold leading-none">{feature ? usdc(feature.raiseTarget, 0) : "2,000"}</p>
        <p className="text-[12px] text-[#6b6575]">USDC to the seller on fill</p>
        <div className="mt-5 h-px bg-[#e6e2ec]" />
        <p className="mt-3 text-[12px] text-[#6b6575]">Repayment comes only from future paid calls.</p>
      </div>
    </Card>,
  ];

  return (
    <div ref={ref} className="relative mt-10 w-full overflow-hidden py-4" style={{ maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)" }}>
      <motion.div style={{ x }}>
        <div className="marquee-track flex w-max items-center gap-4 px-4">
          {[...cards, ...cards].map((c, i) => (
            <div key={i} className="flex h-[310px] items-center">{c}</div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
