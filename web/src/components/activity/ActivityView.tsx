"use client";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { PageHead } from "../PageHead";
import { useOverview } from "../useOverview";
import { short, txUrl, usdc } from "@/lib/types";

const PROOF: { group: string; rows: [string, string, string][] }[] = [
  {
    group: "v2 Deployment & Endpoint Commitment",
    rows: [
      ["Deploy Test USDC SAC", "asset CD2VOG...7JZYB", "f6eb051cbae4bb06681a4d5488486e3a3b0ca167f23e526062f1e1c488d4bbb6"],
      ["Upload Accrua v2 Vault Wasm", "37,778 B optimized · sha256 verified", "9d2cb987b746fac474bf5fe686792d68eb5d0c1a4b6e32730c2f384bb18b3fb3"],
      ["Upload Accrua v2 Factory Wasm", "4,325 B optimized", "85fd3435a8d4686666f2c5100eea9e75161c560412493cf430ed5b365da2dbaf"],
      ["Deploy Accrua v2 Factory", "CBEZU3...QZRL", "7ec68c5c1c2fc8270ecf3094677a81419a254085eae7129bbb95230b041dcc00"],
      ["Create Primary Seller Vault 0", "CB7UF7...YO3S", "50cc6ae0118bd609768376c31453777bd1c538a8746614ce990fd779e9a55356"],
      ["Commit canonical x402 API SHA-256", "https://accrua.ovlelab.com/api/x402/market-brief", "0298f57ac59200ae556ed9a10e27a22aeec8a42cef8ea22ad88008c30dcde75a"],
    ],
  },
  {
    group: "Scenario 1: 4-Stage Note #1 (1,000 -> 1,200 USDC)",
    rows: [
      ["Seller opens 4-stage Note #1", "4 × 250 USDC tranches, 1.20x cap, 20% take", "df6a9c7b8e00c9f4761941a9cebd9314e5f4190358d321a3ab0112010bcc7a97"],
      ["Backer A (600) + Backer B (400) fill Note #1", "Stage 1 (250) released; 750 locked in escrow", "80e264adb8fefc4d924e512879e8b3dbb6dcc9b0d80a9216425a3bf734860f43"],
      ["Payer 1 calls pay(1,250 USDC)", "250 to backers + Stage 2 (250) auto-unlocked", "27a8e11fbff398ceaa48275111795b52edeab1d9af9831f3261160b0ce457a48"],
      ["Direct SAC transfer (500) + permissionless sync()", "100 to backers, 400 to seller", "2924aab8de459ae2398ac7ede47936754ec665db0574e572fd7493fb7470150a"],
      ["Backer A transfers 300 USDC shares to Backer C", "Secondary transfer during Repaying", "ae97f12280e886d963b816691de0867d56e655206dfc22f4378d82a216763c83"],
      ["Payer 1 pay(1,000) + Payer 2 pay(3,250)", "Stages 3 & 4 unlocked · hits 1,200 cap", "91ebf82c6e9913d230b9ac79f96e1514976788606b062b899ed708e55bf9f159"],
      ["Backers A, B, C claim exact cap", "465 + 480 + 255 = 1,200.00 USDC (vault 0)", "05e5dbd5f33a563a1a8935ccf27295eb41e8b2a0a722f6b0ffe6b9f10b42cbff"],
    ],
  },
  {
    group: "Scenario 2 & 3: Cancelled Refund + Live Note #3",
    rows: [
      ["Seller opens 2-stage Note #2", "500 USDC target, 1.10x cap", "56607bbb840f14a2516e22cbc39a4ba460ae3fafafeb406ce1769f5b4ded2ac1"],
      ["Seller cancels Note #2 -> Backer C refunds", "Full 200.00 USDC returned", "e523764ef0c3770556423a560f56079c693b1370742419958dd3b042a35f9bf0"],
      ["Live 4-stage Note #3 filled ($200)", "$50 Stage 1 released, $150 locked in escrow", "07ee47de1494886aeaa09431d26c71e35806bfa6ca1239f1928f6eb84e6722f1"],
      ["Live x402 $1.00 USDC Settlement", "Fee-sponsored Stellar x402 facilitator", "7f92f7e20148978620ac44271a8f24ca07170f23d4395afc522dcef012915f67"],
      ["Live Soroban sync() 80/20 Split", "+$0.80 Seller / +$0.20 Backers on Note #3", "43f9c003cafc2b6c22dc908b5617a8a49451d10e96f94ce67774eeba7c0822d6"],
    ],
  },
  {
    group: "Scenario 4 (Vault 1): Staged Delinquency & 30d Workout",
    rows: [
      ["4-stage 100 USDC note filled", "$25 Stage 1 released; $75 locked in escrow", "46404359d73ccefe1798f0196a1f511d4b54edd1edc9f044b411dc0e2a907c1c"],
      ["Payer 1 pays 50 USDC pre-term", "$10 to backers, $40 to seller", "197ced3bde16cc273aff075804c728028b4025778c4394a9455ce8406867a479"],
      ["mark_delinquent(1) auto-returns locked principal", "$75 locked escrow returned pro-rata; 30d workout active", "576c6a9d9f640c2d0ac29dbb4275e8356f0e139ccf3a15c808c168f0993be727"],
      ["Payment while Delinquent (50% step-up)", "$10 to backers, $10 to seller", "3f9b94507a17fc078263ae49afb2c4cd479c664a8509dd030f9543846af68564"],
      ["Backer A recovers 95.00 / 100.00 USDC", "Vault 1 balance 0 · 95% capital recovery", "05997f15613b2b6b071aa8fa86caebb7a9929f74defe419d512d106fae5dc36f"],
    ],
  },
];

function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

export function ActivityView() {
  const { data } = useOverview(10000);
  const [filter, setFilter] = useState<string>("all");
  const kinds = Array.from(new Set((data?.activity ?? []).map((a) => a.kind)));
  const rows = (data?.activity ?? []).filter((a) => filter === "all" || a.kind === filter);

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="On-Chain Event Ledger"
        title="Transactions"
        
        sub="Live Stellar Testnet settlements, funding deposits, and payout claims with direct Stellar Expert links."
      />

      <div className="wrap mt-12">
        <div className="flex flex-wrap gap-2 pb-2">
          {["all", ...kinds].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={
                "relative shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold capitalize transition-colors " +
                (filter === k ? "text-white" : "border border-[var(--hair)] bg-white text-[var(--grey)] hover:text-[var(--ink)]")
              }
            >
              {filter === k && (
                <motion.span
                  layoutId="act-filter"
                  className="absolute inset-0 rounded-full bg-[#0f1110]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative z-10">{k.replaceAll("_", " ")}</span>
            </button>
          ))}
        </div>

        <div className="soft-card mt-5 overflow-hidden">
          <div className="hidden grid-cols-[1.2fr_0.9fr_0.7fr_1fr_1.1fr_1fr] gap-3 border-b border-[var(--hair)] bg-[#f9faf7] px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)] md:grid">
            <span>Event</span>
            <span>Time</span>
            <span>Note</span>
            <span>Amount</span>
            <span>Backers / Seller</span>
            <span>Tx Hash</span>
          </div>

          <div className="divide-y divide-[var(--hair)]">
            {rows.map((a, i) => (
              <motion.div
                key={a.txHash + a.kind + i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 gap-2 px-6 py-4 text-[14px] hover:bg-[#f9faf7] md:grid-cols-[1.2fr_0.9fr_0.7fr_1fr_1.1fr_1fr] md:items-center md:gap-3"
              >
                <span className="inline-flex items-center gap-2 font-semibold capitalize text-[var(--ink)]">
                  <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                  {a.kind.replaceAll("_", " ")}
                </span>
                <span className="mono text-[12px] text-[var(--grey)]">{when(a.at)}</span>
                <span className="mono text-[12.5px] font-medium">{a.noteId !== null ? "#" + a.noteId : "Vault"}</span>
                <span className="tnum font-semibold">{a.amount ? "$" + usdc(a.amount) : ""}</span>
                <span className="tnum text-[13px] text-[var(--grey)]">
                  {a.toBackers !== null ? "$" + usdc(a.toBackers) + " / $" + usdc(a.toSeller) : ""}
                </span>
                <a
                  href={txUrl(a.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#116b45] hover:underline"
                >
                  {short(a.txHash, 8, 6)} <ArrowUpRight size={12} />
                </a>
              </motion.div>
            ))}
            {!data && <p className="px-6 py-8 text-[14px] text-[var(--grey)]">Reading live events from Stellar Testnet RPC...</p>}
            {data && rows.length === 0 && <p className="px-6 py-8 text-[14px] text-[var(--grey)]">No events match this filter.</p>}
          </div>
        </div>

        <div className="mt-16">
          <span className="eyebrow">Recorded Testnet Runs</span>
          <h2 className="h-display mt-4 text-[34px] md:text-[46px]">Proof from contract runs.</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {PROOF.map((g) => (
              <div key={g.group} className="soft-card min-w-0 p-6">
                <p className="text-[18px] font-bold tracking-tight text-[var(--ink)]">{g.group}</p>
                <ul className="mt-3 divide-y divide-[var(--hair)]">
                  {g.rows.map(([label, detail, hash]) => (
                    <li key={hash + label} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-[var(--ink)]">{label}</span>
                        {detail && <span className="block text-[12px] text-[var(--muted)]">{detail}</span>}
                      </span>
                      <a
                        href={txUrl(hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="mono inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#116b45] hover:underline"
                      >
                        {short(hash, 6, 4)} <ArrowUpRight size={11} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
