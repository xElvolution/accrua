"use client";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { PageHead } from "../PageHead";
import { useOverview } from "../useOverview";
import { short, txUrl, usdc } from "@/lib/types";

const PROOF: { group: string; rows: [string, string, string][] }[] = [
  {
    group: "Deployment",
    rows: [
      ["Deploy test USDC Stellar Asset Contract", "asset CCGDGP...V2J65", "4c1ea479b6b72dccbf09d6856007c65d852c1d40e078b6c9a222020c0deee242"],
      ["Upload vault Wasm", "sha256 matches local build", "335104ebe6a02a0f34d139ad5ac6c03fad4ce4ebc26ef1b86a17ae35bcc7441d"],
      ["Upload factory Wasm", "", "c76ab0403bd2ebd5bb24f9b8c376da7e6360922f201bd41cb61aa8cbd695bfee"],
      ["Deploy factory", "", "c0632c0b1ee2bea0db8aaf70432ef1bc3079f6d194db4cf5a7bed66351aa8554"],
      ["Seller creates vault through factory", "", "a6cf8b74bb10e7cc6dcbbd4ab9e32805a455112e105cdc3b2d595a79e3797495"],
    ],
  },
  {
    group: "Note 1: opened to fully repaid",
    rows: [
      ["Seller opens note 1", "1,000 USDC, cap 1.20x, take 20%", "aec0840e69a0829ff736d30e5436e4abbda6dbf3fba8df60c22205f062b14adf"],
      ["Backer A buys 600 USDC", "held in escrow", "605d89140383d972357012d145b1a5a0e1a09806df0e88ccb24a0e229e2a7a01"],
      ["Backer B buys 400 USDC", "note fills, advance to seller", "817de68dd8c344ad90793d590e30a757f560dedbb30da08d18d1fc2cfe83df64"],
      ["Payer 1 pays 500 USDC", "100 to backers, 400 to seller", "da15d21e74e53121507dce82329c918053f5dab296342f02de7e5ce46e0f953a"],
      ["Payer 2 sends 250 USDC to the vault", "plain transfer", "5672a990c7828c515474e4cb3bc4ad535b06d9bfab456894c13a7251fb86dd5c"],
      ["Anyone calls sync", "50 to backers, 200 to seller", "20ca49d7fc881b045e6d1704b8a8fb709a6c512eda26e0d1c482719e08c47e80"],
      ["Backer A transfers shares to backer C", "300 USDC of shares", "ba602053186eb3a0b96ce3e63edcd8c26d97a175d4d97b5e9c18d14e6461099c"],
      ["Payer 1 pays 1,000 USDC", "200 to backers, 800 to seller", "a83e8525cf10b21dabc60f9b8066e7cfd08bbe4377bab8b1511d83b5c866a9c0"],
      ["Seller pays the vault itself", "recorded as self paid", "e30ec1debfba00d6a22d8af6fa472b261aa87a95e44ab497fc017ce25ea59e20"],
      ["Payer 1 pays 4,150 USDC", "note reaches cap, repaid", "bc9c6620b84a05f11076c1e031d65e8ed18d3e48ed7dfbf0a8dd7f6b5643429e"],
      ["Backers claim", "1,200 USDC total", "382ad445296538168711b8e910e9aab27f873732a88bf3fbcbc8d9514759fd26"],
    ],
  },
  {
    group: "Note 2: cancelled and refunded",
    rows: [
      ["Seller opens note 2", "raise 500 USDC", "286b10bab74420d93f2dea2324b2cb71c841d361964d0c483e2f57889557b541"],
      ["Backer C buys 200 USDC", "held in escrow", "d748f0c4836b6fc5324d912b163c0e912d20cd7dde9fcbbe851cb5b73727ea0f"],
      ["Seller cancels note 2", "", "d5bc65dfded7285aebf299f1d7781a626e34520ecb9cc86267205a7ba4ae5284"],
      ["Backer C refunds", "200 USDC returned", "829479d20b01053e2b27a9cfc809b2b302601412e63808034921e1607a69d624"],
    ],
  },
  {
    group: "Note 3: delinquent, then defaulted",
    rows: [
      ["Seller opens note 3", "60 second term", "33752aee8e3052ee1a64f1e44d309799aaff4c14156cd4b616ba21902f1c11cf"],
      ["Backer A buys 100 USDC", "note fills", "d76222c557869f9db9714c21f4d0c7f8f312ad32c974afcdca680c774a6f221d"],
      ["Flagged delinquent after term", "", "397bdf60714d079f783204c6133dd2bbbf4a4c72220fdcc07bd0732cb9afc28a"],
      ["Payment while delinquent", "stepped up take rate", "35555b26f0d996ec79ee060f757cf79f664133c5cc3947731f51cd3fa1c1b7f5"],
      ["Seller settles default", "vault freed", "228350d2d034840e6190c9ccb48d0bbb7da7eef99f62fbd7bd7a25d286c2ef45"],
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
        title="Every event,"
        accent="with its hash."
        sub="Live Soroban contract events streamed from Stellar Testnet RPC, plus verified transaction hashes from full lifecycle contract runs."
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
