"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { buildAndSend, useWallet } from "../WalletProvider";
import { accountUrl, short, txUrl, usdc, type NoteView } from "@/lib/types";

interface AccountInfo { exists: boolean; xlm: string; usdc: string; trustline: boolean }
interface Done { label: string; hash: string }

function toStroops(v: string) {
  const n = Number(v);
  if (!isFinite(n) || n <= 0) return null;
  return BigInt(Math.round(n * 1e7)).toString();
}

export function NotesView() {
  const wallet = useWallet();
  const { data, refresh } = useOverview(12000);
  const vault = data?.vaults[0];
  const isSeller = Boolean(wallet.address && vault && wallet.address === vault.seller);
  const active = vault?.activeNote ? vault.notes.find((n) => n.id === vault.activeNote) ?? null : null;
  const funding = active && active.status === "Funding" ? active : null;

  const [acct, setAcct] = useState<AccountInfo | null>(null);
  const [tab, setTab] = useState<"issue" | "fund">("fund");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [done, setDone] = useState<Done[]>([]);

  // issue form
  const [raise, setRaise] = useState("500");
  const [cap, setCap] = useState(120);
  const [take, setTake] = useState(20);
  const [window_, setWindow] = useState(7);
  const [term, setTerm] = useState(30);
  // fund form
  const [amount, setAmount] = useState("");

  const loadAccount = useCallback(async () => {
    if (!wallet.address) {
      setAcct(null);
      return;
    }
    try {
      const r = await fetch("/api/account?address=" + wallet.address, { cache: "no-store" });
      setAcct(await r.json());
    } catch {
      setAcct(null);
    }
  }, [wallet.address]);
  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    if (wallet.address && vault) setTab(wallet.address === vault.seller ? "issue" : "fund");
  }, [wallet.address, vault]);

  const remaining = funding ? Number(funding.raiseTarget) - Number(funding.raised) : 0;

  async function act(label: string, fn: () => Promise<{ hash: string }>) {
    setBusy(label);
    setMsg(null);
    try {
      const r = await fn();
      setDone((d) => [{ label, hash: r.hash }, ...d]);
      setMsg({ kind: "ok", text: label + " confirmed on Stellar testnet." });
      await Promise.all([refresh(), loadAccount()]);
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Transaction failed" });
    } finally {
      setBusy(null);
    }
  }

  async function ensureWallet() {
    if (wallet.address) return wallet.address;
    return wallet.connect();
  }

  async function issue() {
    const source = await ensureWallet();
    if (!source) return;
    const stroops = toStroops(raise);
    if (!stroops) return setMsg({ kind: "err", text: "Enter a raise target above zero." });
    act("Open note", () =>
      buildAndSend(wallet.sign, {
        source,
        target: "vault",
        method: "open_note",
        args: {
          raise_target: stroops,
          cap_bps: cap * 100,
          take_rate_bps: take * 100,
          funding_window_secs: String(window_ * 86400),
          term_secs: String(term * 86400),
        },
      }),
    );
  }

  async function fund(note: NoteView) {
    const source = await ensureWallet();
    if (!source) return;
    const stroops = toStroops(amount);
    if (!stroops) return setMsg({ kind: "err", text: "Enter an amount above zero." });
    act("Buy shares", () =>
      buildAndSend(wallet.sign, { source, target: "vault", method: "buy_shares", args: { backer: source, note_id: note.id, amount: stroops } }),
    );
  }

  async function simple(label: string, method: string, args: Record<string, unknown> = {}, target: "vault" | "factory" | "usdc" = "vault") {
    const source = await ensureWallet();
    if (!source) return;
    act(label, () => buildAndSend(wallet.sign, { source, target, method, args }));
  }

  async function friendbot() {
    if (!wallet.address) return;
    setBusy("Friendbot");
    try {
      const r = await fetch("https://friendbot.stellar.org/?addr=" + wallet.address);
      if (!r.ok && r.status !== 400) throw new Error("Friendbot did not respond");
      await loadAccount();
      setMsg({ kind: "ok", text: "Friendbot request sent. Balances refreshed." });
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Friendbot failed" });
    } finally {
      setBusy(null);
    }
  }

  const needsFunding = useMemo(() => {
    if (!wallet.address || !acct) return false;
    return !acct.exists || Number(acct.xlm) < 2 || !acct.trustline || Number(acct.usdc) === 0;
  }, [wallet.address, acct]);

  const repayableNotes = (vault?.notes ?? []).filter((n) => ["Repaid", "Defaulted", "Repaying", "Delinquent"].includes(n.status));

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Issue or fund"
        title="Open a note."
        accent="Back a note."
        sub="Sellers open a revenue note on their vault. Backers buy shares in USDC, signed in Freighter. Every transaction is built here, signed by your wallet and submitted to Stellar testnet."
      />

      <div className="wrap mt-12 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        {/* left: wallet + funding */}
        <div className="flex flex-col gap-4">
          <div className="grid-dark island p-6 text-white md:p-7">
            <div className="flex items-center justify-between">
              <p className="mono text-[11px] uppercase tracking-[0.16em] text-[#a79fba]">Your wallet</p>
              {wallet.address && <button onClick={() => { loadAccount(); }} className="text-[#cfc8dc]" aria-label="Refresh balances"><RefreshCw size={15} /></button>}
            </div>
            {wallet.address ? (
              <>
                <a href={accountUrl(wallet.address)} target="_blank" rel="noreferrer" className="mono mt-3 inline-flex items-center gap-1 text-[15px]">{short(wallet.address, 8, 8)} <ExternalLink size={13} /></a>
                <p className="mt-1 text-[13px] text-[#b3acc0]">{isSeller ? "This is the vault seller." : "Backer account"}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/5 p-4"><p className="text-[12px] text-[#a79fba]">XLM</p><p className="mt-1 text-[22px] font-semibold">{acct ? Number(acct.xlm).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "..."}</p></div>
                  <div className="rounded-2xl bg-white/5 p-4"><p className="text-[12px] text-[#a79fba]">Test USDC</p><p className="mt-1 text-[22px] font-semibold">{acct ? Number(acct.usdc).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "..."}</p></div>
                </div>
                <button onClick={wallet.disconnect} className="mt-4 text-[13px] text-[#cfc8dc] underline underline-offset-4">Disconnect</button>
              </>
            ) : (
              <>
                <p className="mt-3 text-[22px] font-semibold tracking-tight">Connect Freighter to continue</p>
                <p className="mt-2 text-[14px] text-[#b3acc0]">Freighter signs every note, funding and claim transaction on Stellar testnet.</p>
                <button onClick={wallet.connect} disabled={wallet.connecting} className="btn-accent mt-5">{wallet.connecting ? "Connecting" : "Connect wallet"}</button>
                {wallet.error && <p className="mt-3 text-[13px] text-[#f3b7b7]">{wallet.error}</p>}
              </>
            )}
          </div>

          <div className="soft-card p-6 md:p-7">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Testnet funding</p>
            <h3 className="mt-2 text-[22px] font-semibold tracking-tight">Get ready to sign</h3>
            <ol className="mt-4 space-y-3 text-[14px] text-[var(--grey)]">
              <li className="flex gap-3"><span className="mono text-[12px] text-[var(--muted)]">01</span><span>Install Freighter and switch it to <b className="text-[var(--ink)]">Test Net</b> in Settings, Network.</span></li>
              <li className="flex gap-3"><span className="mono text-[12px] text-[var(--muted)]">02</span><span>Fund XLM for fees with Friendbot. {wallet.address && <button onClick={friendbot} className="font-semibold text-[#6d4fd1] underline underline-offset-4">Fund my wallet</button>}</span></li>
              <li className="flex gap-3"><span className="mono text-[12px] text-[var(--muted)]">03</span><span>Add a trustline to test USDC. {wallet.address && acct && !acct.trustline && <button onClick={() => simple("Add USDC trustline", "trust", {}, "usdc")} className="font-semibold text-[#6d4fd1] underline underline-offset-4">Add trustline</button>} {acct?.trustline && <span className="inline-flex items-center gap-1 text-[#1f7a4a]"><Check size={13} /> trustline set</span>}</span></li>
              <li className="flex gap-3"><span className="mono text-[12px] text-[var(--muted)]">04</span><span>Test USDC is issued by <span className="mono text-[12px] text-[var(--ink)]">{short("GDT7BO3T67KLDWRJWPGP67D6YSN6FISRWKH6HLGW6AUNE4QQDFYIL42M", 6, 6)}</span>. Ask the Accrua team for a test USDC transfer if your balance is zero.</span></li>
            </ol>
            {needsFunding && <p className="mt-4 rounded-xl bg-[#fbeedb] px-3 py-2 text-[13px] text-[#9a5b12]">This wallet still needs funding before it can back a note.</p>}
          </div>

          {done.length > 0 && (
            <div className="soft-card p-6">
              <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Your transactions</p>
              <ul className="mt-3 space-y-2 text-[14px]">
                {done.map((d) => (
                  <li key={d.hash} className="flex items-center justify-between gap-3">
                    <span>{d.label}</span>
                    <a href={txUrl(d.hash)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 text-[#6d4fd1]">{short(d.hash, 8, 6)} <ArrowUpRight size={12} /></a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* right: forms */}
        <div className="flex flex-col gap-4">
          <div className="soft-card p-6 md:p-8">
            <div className="flex items-center gap-2 rounded-full bg-[#eceaf0] p-1 w-fit">
              {(["fund", "issue"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={"relative rounded-full px-5 py-2 text-[14px] font-medium " + (tab === t ? "text-white" : "text-[var(--grey)]")}>
                  {tab === t && <motion.span layoutId="notes-tab" className="absolute inset-0 rounded-full bg-[#141218]" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <span className="relative">{t === "fund" ? "Fund a note" : "Issue a note"}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {tab === "issue" ? (
                <motion.div key="issue" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6">
                  <p className="text-[15px] text-[var(--grey)]">
                    {active ? "The vault already has note #" + active.id + " " + active.status.toLowerCase() + ". A new note can open once it closes." : "Set the terms. Backers see them on chain before they buy."}
                  </p>
                  {wallet.address && !isSeller && <p className="mt-2 text-[13px] text-[#9a5b12]">Only the vault seller can open a note on this vault.</p>}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="block text-[13px] text-[var(--grey)]">Raise target (USDC)
                      <input className="field mt-1.5" inputMode="decimal" value={raise} onChange={(e) => setRaise(e.target.value)} />
                    </label>
                    <label className="block text-[13px] text-[var(--grey)]">Repayment cap: {(cap / 100).toFixed(2)}x
                      <input type="range" min={110} max={130} step={1} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="mt-4 w-full accent-[#6d4fd1]" />
                    </label>
                    <label className="block text-[13px] text-[var(--grey)]">Revenue share to backers: {take}%
                      <input type="range" min={5} max={80} step={1} value={take} onChange={(e) => setTake(Number(e.target.value))} className="mt-4 w-full accent-[#6d4fd1]" />
                    </label>
                    <label className="block text-[13px] text-[var(--grey)]">Funding window (days)
                      <input className="field mt-1.5" inputMode="numeric" value={window_} onChange={(e) => setWindow(Math.max(1, Number(e.target.value) || 1))} />
                    </label>
                    <label className="block text-[13px] text-[var(--grey)]">Term (days)
                      <input className="field mt-1.5" inputMode="numeric" value={term} onChange={(e) => setTerm(Math.max(1, Number(e.target.value) || 1))} />
                    </label>
                    <div className="rounded-2xl bg-[#f3effa] p-4 text-[13px] text-[var(--grey)]">
                      Backers are owed up to <b className="text-[var(--ink)]">{(Number(raise || 0) * cap / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} USDC</b>, repaid from {take}% of each paid call.
                    </div>
                  </div>
                  <div className="btn-group mt-6">
                    <button onClick={issue} disabled={Boolean(active) || busy !== null} className="btn-accent disabled:opacity-50">
                      {busy === "Open note" ? <Loader2 size={16} className="animate-spin" /> : null}
                      {wallet.address ? "Open note in Freighter" : "Connect and open note"}
                    </button>
                    <button onClick={issue} disabled={Boolean(active) || busy !== null} className="btn-round disabled:opacity-50" aria-label="Open note"><ArrowUpRight size={18} /></button>
                  </div>
                  {active && isSeller && active.status === "Funding" && (
                    <button onClick={() => simple("Cancel note", "cancel_note", { note_id: active.id })} className="ml-4 text-[14px] text-[var(--grey)] underline underline-offset-4">Cancel note #{active.id}</button>
                  )}
                </motion.div>
              ) : (
                <motion.div key="fund" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6">
                  {funding ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[24px] font-semibold tracking-tight">Note #{funding.id}</p>
                        <StatusPill status={funding.status} />
                      </div>
                      <div className="mt-4 flex justify-between text-[13px] text-[var(--grey)]"><span>Raised {usdc(funding.raised, 0)} of {usdc(funding.raiseTarget, 0)} USDC</span><span>{usdc(String(remaining), 0)} USDC left</span></div>
                      <div className="progress mt-2"><span style={{ width: (Number(funding.raised) / Number(funding.raiseTarget)) * 100 + "%" }} /></div>
                      <div className="mt-5 grid grid-cols-3 gap-3 text-[13px]">
                        <div><p className="text-[var(--muted)]">Cap</p><p className="font-semibold">{(funding.capBps / 10000).toFixed(2)}x</p></div>
                        <div><p className="text-[var(--muted)]">Revenue share</p><p className="font-semibold">{funding.takeRateBps / 100}%</p></div>
                        <div><p className="text-[var(--muted)]">Backers</p><p className="font-semibold">{funding.backerCount}</p></div>
                      </div>
                      <label className="mt-6 block text-[13px] text-[var(--grey)]">Amount to back (USDC)
                        <input className="field mt-1.5" inputMode="decimal" placeholder={"Up to " + usdc(String(remaining), 0)} value={amount} onChange={(e) => setAmount(e.target.value)} />
                      </label>
                      <div className="btn-group mt-5">
                        <button onClick={() => fund(funding)} disabled={busy !== null} className="btn-accent">{busy === "Buy shares" ? <Loader2 size={16} className="animate-spin" /> : null}{wallet.address ? "Buy shares in Freighter" : "Connect and buy shares"}</button>
                        <button onClick={() => fund(funding)} disabled={busy !== null} className="btn-round" aria-label="Buy shares"><ArrowUpRight size={18} /></button>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-[22px] bg-[#f6f3fb] p-6">
                      <p className="text-[20px] font-semibold tracking-tight">No note is open for funding</p>
                      <p className="mt-2 text-[14px] text-[var(--grey)]">
                        {active ? "Note #" + active.id + " is " + active.status.toLowerCase() + " and is being repaid from paid calls. Watch it on the live vaults page." : "The seller has not opened a new note yet."}
                      </p>
                      {active && (
                        <div className="mt-4">
                          <div className="flex justify-between text-[13px] text-[var(--grey)]"><span>Repaid {usdc(active.repaid)} of {usdc(active.repayCap)} USDC</span><span>{(active.progressBps / 100).toFixed(2)}%</span></div>
                          <div className="progress mt-2"><span style={{ width: Math.max(1.2, active.progressBps / 100) + "%" }} /></div>
                        </div>
                      )}
                      <a href="/vaults" className="btn-ghost mt-5">View live vaults <ArrowUpRight size={15} /></a>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {msg && (
              <p className={"mt-5 rounded-xl px-4 py-3 text-[14px] " + (msg.kind === "ok" ? "bg-[#e3f3ea] text-[#1f7a4a]" : "bg-[#f9e2e2] text-[#a3302f]")}>{msg.text}</p>
            )}
          </div>

          <div className="soft-card p-6 md:p-8">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">Backer actions</p>
            <h3 className="mt-2 text-[22px] font-semibold tracking-tight">Claim or refund</h3>
            <p className="mt-1 text-[14px] text-[var(--grey)]">Claim repaid USDC from notes you backed, or refund a cancelled or expired note.</p>
            <div className="mt-4 divide-y divide-[var(--hair)]">
              {(vault?.notes ?? []).map((n) => (
                <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3"><span className="text-[16px] font-medium">Note #{n.id}</span><StatusPill status={n.status} /></div>
                  <div className="flex gap-2">
                    {repayableNotes.includes(n) && (
                      <button disabled={!wallet.address || busy !== null} onClick={() => simple("Claim note #" + n.id, "claim", { backer: wallet.address, note_id: n.id })} className="rounded-full border border-[#cfcad6] px-4 py-2 text-[13px] font-medium hover:bg-[#141218] hover:text-white disabled:opacity-40">Claim</button>
                    )}
                    {["Cancelled", "Expired"].includes(n.status) && (
                      <button disabled={!wallet.address || busy !== null} onClick={() => simple("Refund note #" + n.id, "refund", { backer: wallet.address, note_id: n.id })} className="rounded-full border border-[#cfcad6] px-4 py-2 text-[13px] font-medium hover:bg-[#141218] hover:text-white disabled:opacity-40">Refund</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {!wallet.address && <p className="mt-3 text-[13px] text-[var(--muted)]">Connect Freighter to claim.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
