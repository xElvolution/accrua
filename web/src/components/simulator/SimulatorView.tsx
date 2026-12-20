"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check, Loader2, Play, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { useWallet } from "../WalletProvider";
import { accountUrl, short, txUrl, usdc, type NoteView } from "@/lib/types";

interface Step { key: string; label: string; status: number | null; txHash: string | null; detail: string; at: number }
interface Route { noteId: number; amount: string; toBackers: string; toSeller: string }
interface SimResult {
  payer: string;
  required: { accepts?: { amount: string; payTo: string; asset: string; network: string }[] } | null;
  settlement: { success: boolean; transaction?: string; payer?: string } | null;
  product: { product: string; brief: { pair: string; signal: string }[] } | null;
  route: Route | null;
  steps: Step[];
  before: { note: NoteView | null };
  after: { note: NoteView | null };
  error?: string;
}

type Phase = "idle" | "request" | "paying" | "routing" | "done" | "error";

const STAGES = [
  { key: "request", n: "01", t: "Request", d: "GET /api/x402/market-brief with no payment" },
  { key: "402", n: "02", t: "HTTP 402", d: "Server answers Payment Required with price and vault" },
  { key: "paying", n: "03", t: "Stellar payment", d: "Payer signs USDC authorization, facilitator settles to the vault" },
  { key: "routing", n: "04", t: "Vault split", d: "sync routes the take rate to backers, the rest to the seller" },
];

function stageState(stage: string, phase: Phase, result: SimResult | null) {
  const order = ["idle", "request", "paying", "routing", "done"];
  const idx = order.indexOf(phase);
  const sIdx = { request: 1, "402": 1, paying: 2, routing: 3 }[stage] ?? 0;
  if (phase === "done" && result) return "done";
  if (idx > sIdx) return "done";
  if (idx === sIdx) return stage === "402" && phase === "request" ? "active" : "active";
  return "todo";
}

export function SimulatorView() {
  const { data, refresh } = useOverview(15000);
  const wallet = useWallet();
  const vault = data?.vaults[0];
  const liveNote = vault?.activeNote ? vault.notes.find((n) => n.id === vault.activeNote) ?? null : null;

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payer, setPayer] = useState<"1" | "2">("1");
  const [runs, setRuns] = useState<{ tx: string; route: Route | null; payer: string }[]>([]);
  const [walletMsg, setWalletMsg] = useState<string | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  async function run() {
    setError(null);
    setResult(null);
    setPhase("request");
    timers.current.push(setTimeout(() => setPhase((p) => (p === "request" ? "paying" : p)), 1200));
    try {
      const r = await fetch("/api/simulate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ payer }) });
      const j = (await r.json()) as SimResult;
      timers.current.forEach(clearTimeout);
      if (!r.ok) throw new Error(j.error ?? "Paid call failed");
      setPhase("routing");
      setResult(j);
      await new Promise((res) => setTimeout(res, 900));
      setPhase("done");
      if (j.settlement?.transaction) setRuns((prev) => [{ tx: j.settlement!.transaction!, route: j.route, payer: j.payer }, ...prev].slice(0, 6));
      refresh();
    } catch (e) {
      timers.current.forEach(clearTimeout);
      setPhase("error");
      setError(e instanceof Error ? e.message : "Paid call failed");
    }
  }

  async function payWithWallet() {
    setWalletMsg(null);
    if (!wallet.address) {
      const a = await wallet.connect();
      if (!a) {
        setWalletMsg(wallet.installed === false ? "Freighter is not installed. Install it from freighter.app, or use the test payer." : "Connect Freighter to pay with your own wallet.");
        return;
      }
    }
    setWalletBusy(true);
    try {
      const f = await import("@stellar/freighter-api");
      const { x402Client } = await import("@x402/core/client");
      const { wrapFetchWithPayment } = await import("@x402/fetch");
      const { ExactStellarScheme } = await import("@x402/stellar/exact/client");
      const address = wallet.address ?? (await f.getAddress()).address;
      const signer = {
        address,
        signAuthEntry: async (entryXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
          const r = await f.signAuthEntry(entryXdr, { networkPassphrase: opts?.networkPassphrase, address });
          if (r.error || !r.signedAuthEntry) throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
          return { signedAuthEntry: r.signedAuthEntry, signerAddress: r.signerAddress };
        },
        signTransaction: async (txXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
          const r = await f.signTransaction(txXdr, { networkPassphrase: opts?.networkPassphrase, address });
          if (r.error) throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
          return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress };
        },
      };
      const client = new x402Client().register("stellar:*", new ExactStellarScheme(signer));
      client.setSpendControls({ allowedAssets: [{ network: "stellar:testnet", asset: "CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65" }] });
      const paidFetch = wrapFetchWithPayment(fetch, client);
      setWalletMsg("Waiting for your signature in Freighter...");
      const res = await paidFetch("/api/x402/market-brief");
      if (!res.ok) {
        const t = await res.text();
        throw new Error("Payment was not accepted (" + res.status + "). " + t.slice(0, 140));
      }
      const hdr = res.headers.get("payment-response");
      const settle = hdr ? JSON.parse(atob(hdr)) : null;
      setWalletMsg("Settled. Routing the payment through the vault...");
      const s = await fetch("/api/tx/build", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ source: address, target: "vault", method: "sync" }) });
      const sb = await s.json();
      let syncHash: string | null = null;
      if (s.ok) {
        const signed = await wallet.sign(sb.xdr);
        const sub = await fetch("/api/tx/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ xdr: signed }) });
        const sj = await sub.json();
        if (sub.ok) syncHash = sj.hash;
      }
      setWalletMsg("Paid and routed. Settlement " + short(settle?.transaction ?? "", 8, 6) + (syncHash ? ", split " + short(syncHash, 8, 6) : ""));
      refresh();
    } catch (e) {
      const m = e instanceof Error ? e.message : "Wallet payment failed";
      setWalletMsg(/trustline|balance/i.test(m) ? m + " Your wallet needs test USDC first; see Notes for funding steps." : m);
    } finally {
      setWalletBusy(false);
    }
  }

  const shownNote = phase === "done" && result?.after.note ? result.after.note : liveNote;
  const beforeNote = result?.before.note ?? null;
  const accept = result?.required?.accepts?.[0];
  const busy = phase === "request" || phase === "paying" || phase === "routing";

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="x402 revenue flow"
        title="One paid call,"
        accent="split on chain."
        sub="Send a real x402 request to the Accrua market brief endpoint. Follow the 402 challenge, the Stellar USDC settlement into the vault, and the automatic split."
      />

      <div className="wrap mt-12 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        {/* control + stages */}
        <div className="grid-dark island p-5 text-white md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 rounded-full bg-white/5 p-1">
              {(["1", "2"] as const).map((p) => (
                <button key={p} onClick={() => setPayer(p)} className={"relative rounded-full px-4 py-2 text-[13px] font-medium " + (payer === p ? "text-[#121014]" : "text-[#bdb6c9]")}>
                  {payer === p && <motion.span layoutId="payer-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <span className="relative">Test payer {p}</span>
                </button>
              ))}
            </div>
            <div className="btn-group">
              <button onClick={run} disabled={busy} className="btn-accent disabled:opacity-70">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} />}
                {busy ? "Running paid call" : "Send paid call"}
              </button>
              <button onClick={run} disabled={busy} className="btn-round" aria-label="Send paid call"><ArrowRight size={18} /></button>
            </div>
          </div>

          <ol className="relative mt-8 space-y-3">
            {STAGES.map((s, i) => {
              const st = stageState(s.key, phase, result);
              const step = result?.steps.find((x) => x.key === (s.key === "request" ? "402" : s.key === "paying" ? "paid" : s.key === "routing" ? "sync" : "402"));
              return (
                <motion.li
                  key={s.key}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * i }}
                  className={"relative flex gap-4 rounded-[20px] border p-4 transition-colors md:p-5 " + (st === "active" ? "border-[var(--accent)]/70 bg-white/[0.06]" : "border-white/10 bg-white/[0.02]")}
                >
                  <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold " + (st === "done" ? "bg-[var(--accent)] text-[#121014]" : st === "active" ? "bg-white text-[#121014]" : "bg-white/10 text-[#bdb6c9]")}>
                    {st === "done" ? <Check size={17} /> : st === "active" ? <Loader2 size={16} className="animate-spin" /> : s.n}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[18px] font-semibold tracking-tight">{s.t}</p>
                      {s.key === "402" && (phase !== "idle" && phase !== "request") && <span className="mono rounded-md bg-[#f9d4d4]/15 px-2 py-0.5 text-[12px] text-[#f3b7b7]">402 Payment Required</span>}
                      {s.key === "paying" && result?.steps[1] && <span className="mono rounded-md bg-white/10 px-2 py-0.5 text-[12px] text-[var(--accent)]">{result.steps[1].status} OK</span>}
                    </div>
                    <p className="mt-1 text-[13.5px] text-[#b3acc0]">{s.d}</p>
                    {s.key === "402" && accept && phase === "done" && (
                      <div className="mono mt-3 grid gap-1 rounded-xl bg-black/30 p-3 text-[12px] text-[#d6d0e0] sm:grid-cols-2">
                        <span>price {usdc(accept.amount)} USDC</span>
                        <span>network {accept.network}</span>
                        <span>asset {short(accept.asset, 6, 5)}</span>
                        <span>payTo {short(accept.payTo, 6, 5)}</span>
                      </div>
                    )}
                    {s.key === "paying" && result?.settlement?.transaction && phase === "done" && (
                      <a href={txUrl(result.settlement.transaction)} target="_blank" rel="noreferrer" className="mono mt-3 inline-flex items-center gap-1 text-[12.5px] text-[var(--accent)]">
                        settlement {short(result.settlement.transaction, 10, 8)} <ArrowUpRight size={12} />
                      </a>
                    )}
                    {s.key === "routing" && result?.steps[2]?.txHash && phase === "done" && (
                      <a href={txUrl(result.steps[2].txHash)} target="_blank" rel="noreferrer" className="mono mt-3 inline-flex items-center gap-1 text-[12.5px] text-[var(--accent)]">
                        split tx {short(result.steps[2].txHash, 10, 8)} <ArrowUpRight size={12} />
                      </a>
                    )}
                    {step && phase === "done" && s.key !== "request" ? <span className="sr-only">{step.detail}</span> : null}
                  </div>
                </motion.li>
              );
            })}
          </ol>

          {error && <p className="mt-4 rounded-2xl bg-[#f9e2e2]/10 p-4 text-[14px] text-[#f3b7b7]">{error}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5">
            <button onClick={payWithWallet} disabled={walletBusy} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-[14px] font-medium text-white hover:bg-white/10">
              <Wallet size={15} /> {walletBusy ? "Paying with Freighter" : "Pay 1 USDC with my Freighter"}
            </button>
            {walletMsg && <p className="text-[13px] text-[#cfc8dc]">{walletMsg}</p>}
          </div>
        </div>

        {/* split + meter */}
        <div className="flex flex-col gap-4">
          <div className="soft-card p-6 md:p-7">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Split of this payment</p>
            <AnimatePresence mode="wait">
              {phase === "done" && result?.route ? (
                <motion.div key="split" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5">
                  <div className="flex h-5 overflow-hidden rounded-full bg-[#ece8f2]">
                    <motion.span className="bg-[#6d4fd1]" initial={{ width: 0 }} animate={{ width: (Number(result.route.toBackers) / Math.max(1, Number(result.route.amount))) * 100 + "%" }} transition={{ duration: 0.9 }} />
                    <motion.span className="bg-[var(--accent)]" initial={{ width: 0 }} animate={{ width: (Number(result.route.toSeller) / Math.max(1, Number(result.route.amount))) * 100 + "%" }} transition={{ duration: 0.9, delay: 0.15 }} />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#f1edf8] p-4">
                      <p className="flex items-center gap-2 text-[12.5px] text-[var(--grey)]"><span className="h-2.5 w-2.5 rounded-full bg-[#6d4fd1]" /> To backers</p>
                      <p className="mt-2 text-[28px] font-semibold leading-none">{usdc(result.route.toBackers)} <span className="text-[12px] font-normal">USDC</span></p>
                    </div>
                    <div className="rounded-2xl bg-[#f6f3fb] p-4">
                      <p className="flex items-center gap-2 text-[12.5px] text-[var(--grey)]"><span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-1 ring-[#b9a2f0]" /> To seller</p>
                      <p className="mt-2 text-[28px] font-semibold leading-none">{usdc(result.route.toSeller)} <span className="text-[12px] font-normal">USDC</span></p>
                    </div>
                  </div>
                  <p className="mt-4 text-[13px] text-[var(--grey)]">
                    {Number(result.route.toBackers) > 0
                      ? "Routed to note #" + result.route.noteId + " from " + usdc(result.route.amount) + " USDC paid by "
                      : "No note was in repayment, so the full payment went to the seller. Paid by "}
                    <a className="mono" href={accountUrl(result.payer)} target="_blank" rel="noreferrer">{short(result.payer)}</a>
                  </p>
                </motion.div>
              ) : (
                <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-5 text-[15px] text-[var(--grey)]">
                  {busy ? "Waiting for the vault to route this payment..." : "Run a paid call to see how it is divided."}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="soft-card p-6 md:p-7">
            <div className="flex items-center justify-between">
              <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Repayment meter</p>
              {shownNote && <StatusPill status={shownNote.status} />}
            </div>
            {shownNote ? (
              <>
                <p className="mt-4 text-[22px] font-semibold tracking-tight">Note #{shownNote.id}</p>
                <div className="mt-4 flex items-end justify-between">
                  <p className="text-[32px] font-semibold leading-none tracking-tight">
                    <motion.span key={shownNote.repaid} initial={{ opacity: 0.3, y: 6 }} animate={{ opacity: 1, y: 0 }}>{usdc(shownNote.repaid)}</motion.span>
                    <span className="text-[14px] font-normal text-[var(--muted)]"> / {usdc(shownNote.repayCap)} USDC</span>
                  </p>
                  <p className="text-[18px] font-semibold text-[#6d4fd1]">{(shownNote.progressBps / 100).toFixed(2)}%</p>
                </div>
                <div className="progress mt-3"><span style={{ width: Math.max(1.2, shownNote.progressBps / 100) + "%" }} /></div>
                {phase === "done" && beforeNote && (
                  <p className="mt-3 text-[13px] text-[var(--grey)]">Before this call: {usdc(beforeNote.repaid)} USDC repaid. Take rate {shownNote.takeRateBps / 100}%.</p>
                )}
                <div className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
                  <div><p className="text-[var(--muted)]">Payments</p><p className="font-semibold">{shownNote.paymentCount}</p></div>
                  <div><p className="text-[var(--muted)]">Payers</p><p className="font-semibold">{shownNote.distinctPayers}</p></div>
                  <div><p className="text-[var(--muted)]">Backers</p><p className="font-semibold">{shownNote.backerCount}</p></div>
                </div>
              </>
            ) : (
              <p className="mt-4 text-[15px] text-[var(--grey)]">{data ? "No note is in repayment. Payments go fully to the seller." : "Reading vault..."}</p>
            )}
          </div>

          {phase === "done" && result?.product && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[28px] bg-[#efe9fa] p-6">
              <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#6d4fd1]">Unlocked response</p>
              <p className="mt-2 text-[18px] font-semibold">{result.product.product}</p>
              <ul className="mt-3 space-y-1.5 text-[13.5px] text-[#4d4658]">
                {result.product.brief.map((b) => <li key={b.pair}><span className="font-medium">{b.pair}:</span> {b.signal}</li>)}
              </ul>
            </motion.div>
          )}
        </div>
      </div>

      {runs.length > 0 && (
        <div className="wrap mt-10">
          <h3 className="text-[24px] font-semibold tracking-tight">Paid calls this session</h3>
          <div className="mt-4 overflow-hidden rounded-[22px] border border-[var(--hair)] bg-white">
            {runs.map((r) => (
              <div key={r.tx} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--hair)] px-5 py-3.5 text-[14px] last:border-0 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
                <a href={txUrl(r.tx)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 text-[#6d4fd1]">{short(r.tx, 10, 8)} <ArrowUpRight size={12} /></a>
                <span className="hidden text-[var(--grey)] md:block">payer {short(r.payer)}</span>
                <span className="hidden md:block">backers {usdc(r.route?.toBackers ?? "0")}</span>
                <span className="text-right md:text-left">seller {usdc(r.route?.toSeller ?? "0")} USDC</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
