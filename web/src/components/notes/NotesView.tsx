"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ExternalLink, Loader2, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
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

  const [raise, setRaise] = useState("500");
  const [cap, setCap] = useState(120);
  const [take, setTake] = useState(20);
  const [window_, setWindow] = useState(7);
  const [term, setTerm] = useState(30);
  const [stages, setStages] = useState(4);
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
      setMsg({ kind: "ok", text: label + " confirmed on Stellar Testnet." });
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
        method: stages > 1 ? "open_note_staged" : "open_note",
        args:
          stages > 1
            ? {
                raise_target: stroops,
                cap_bps: cap * 100,
                take_rate_bps: take * 100,
                funding_window_secs: String(window_ * 86400),
                term_secs: String(term * 86400),
                stage_count: stages,
              }
            : {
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
      buildAndSend(wallet.sign, {
        source,
        target: "vault",
        method: "buy_shares",
        args: { backer: source, note_id: note.id, amount: stroops },
      }),
    );
  }

  async function simple(
    label: string,
    method: string,
    args: Record<string, unknown> = {},
    target: "vault" | "factory" | "usdc" = "vault",
  ) {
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

  const repayableNotes = (vault?.notes ?? []).filter((n) =>
    ["Repaid", "Defaulted", "Repaying", "Delinquent"].includes(n.status),
  );
  const cancelledNotes = (vault?.notes ?? []).filter((n) => n.status === "Cancelled");

  const raiseNum = Math.max(0, Number(raise) || 0);
  const projectedCap = raiseNum * (cap / 100);
  const projectedYield = projectedCap - raiseNum;
  const impliedApr = term > 0 ? ((cap - 100) * 365) / term : 0;
  const stageUpfront = stages > 0 ? raiseNum / stages : raiseNum;
  const stageLocked = Math.max(0, raiseNum - stageUpfront);

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Capital Markets Desk"
        title="Funding Notes"
        
        sub="Raise upfront USDC against future API sales, fund active revenue notes, or claim accrued payouts directly on Stellar Testnet."
      />

      <div className="wrap mt-12 grid gap-6 lg:grid-cols-12">
        {/* Left: Wallet & Onboarding Checklist */}
        <div className="space-y-6 lg:col-span-4">
          <div className="grid-dark island p-6 text-white">
            <div className="flex items-center justify-between">
              <span className="mono inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#d5f518]">
                <Wallet size={13} /> Freighter Wallet
              </span>
              {wallet.address && (
                <button
                  type="button"
                  onClick={() => loadAccount()}
                  className="rounded-lg p-1.5 text-[#a6b4ac] hover:bg-white/10 hover:text-white"
                  aria-label="Refresh balances"
                >
                  <RefreshCw size={14} />
                </button>
              )}
            </div>

            {wallet.address ? (
              <div className="mt-4">
                <a
                  href={accountUrl(wallet.address)}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1.5 text-[14px] font-semibold text-white hover:text-[#d5f518]"
                >
                  {short(wallet.address, 8, 8)} <ExternalLink size={12} />
                </a>
                <p className="mt-1 text-[12px] text-[#8b9890]">
                  Role: {isSeller ? "Vault Seller" : "Liquidity Backer"}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/5 p-3.5">
                    <p className="mono text-[10px] uppercase text-[#8b9890]">XLM Balance</p>
                    <p className="tnum mt-1 text-[18px] font-bold">{acct ? Number(acct.xlm).toFixed(1) : "..."}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5">
                    <p className="mono text-[10px] uppercase text-[#8b9890]">Test USDC</p>
                    <p className="tnum mt-1 text-[18px] font-bold text-[#d5f518]">
                      {acct ? Number(acct.usdc).toFixed(2) : "..."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={wallet.disconnect}
                  className="mt-4 text-[12.5px] text-[#a6b4ac] underline underline-offset-4 hover:text-white"
                >
                  Disconnect wallet
                </button>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-[14px] leading-relaxed text-[#a6b4ac]">
                  Connect your Freighter browser extension on Stellar Testnet to sign transactions directly.
                </p>
                <button
                  type="button"
                  onClick={wallet.connect}
                  disabled={wallet.connecting}
                  className="btn-lime btn-lime-on-dark mt-5 w-full"
                >
                  <span>{wallet.connecting ? "Connecting..." : "Connect Freighter"}</span>
                </button>
                {wallet.error && <p className="mt-3 text-[12.5px] text-[#fca5a5]">{wallet.error}</p>}
              </div>
            )}
          </div>

          {/* Testnet Readiness Checklist */}
          <div className="soft-card p-6">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Testnet Setup</span>
              {wallet.address && !needsFunding && (
                <span className="mono inline-flex items-center gap-1 text-[11px] font-semibold text-[#116b45]">
                  <ShieldCheck size={13} /> Ready
                </span>
              )}
            </div>
            <ol className="mt-4 space-y-3.5 text-[13.5px] text-[var(--grey)]">
              <li className="flex gap-3">
                <span className="mono text-[12px] font-semibold text-[var(--muted)]">01</span>
                <span>
                  Install{" "}
                  <a href="https://www.freighter.app" target="_blank" rel="noreferrer" className="font-semibold text-[var(--ink)] underline underline-offset-4">
                    Freighter
                  </a>{" "}
                  and switch network to Testnet.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="mono text-[12px] font-semibold text-[var(--muted)]">02</span>
                <span>
                  Fund XLM for gas via Friendbot.{" "}
                  {wallet.address && (
                    <button type="button" onClick={friendbot} className="font-semibold text-[#116b45] underline underline-offset-4">
                      Fund my wallet
                    </button>
                  )}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="mono text-[12px] font-semibold text-[var(--muted)]">03</span>
                <span>
                  Add test USDC trustline.{" "}
                  {wallet.address && acct && !acct.trustline && (
                    <button
                      type="button"
                      onClick={() => simple("Add USDC trustline", "trust", {}, "usdc")}
                      className="font-semibold text-[#116b45] underline underline-offset-4"
                    >
                      Add trustline
                    </button>
                  )}
                  {acct?.trustline && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#116b45]">
                      <Check size={13} /> Active
                    </span>
                  )}
                </span>
              </li>
            </ol>
          </div>
        </div>

        {/* Right: Issue / Fund Workspace + Claims */}
        <div className="space-y-6 lg:col-span-8">
          <div className="soft-card p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hair)] pb-5">
              <div className="inline-flex rounded-full bg-[#f4f5f2] p-1">
                {(["fund", "issue"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={
                      "relative rounded-full px-5 py-2 text-[14px] font-semibold transition-colors " +
                      (tab === t ? "text-white" : "text-[var(--grey)] hover:text-[var(--ink)]")
                    }
                  >
                    {tab === t && (
                      <motion.span
                        layoutId="notes-tab"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#0f1110]"
                      />
                    )}
                    <span className="relative z-10">{t === "fund" ? "Fund Note (Backer)" : "Issue Note (Seller)"}</span>
                  </button>
                ))}
              </div>
              {active && (
                <div className="flex items-center gap-2">
                  <span className="mono text-[12px] text-[var(--muted)]">Active Note #{active.id}</span>
                  <StatusPill status={active.status} />
                </div>
              )}
            </div>

            {msg && (
              <div
                className={
                  "mt-5 rounded-2xl border px-4 py-3 text-[13.5px] font-medium " +
                  (msg.kind === "ok"
                    ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                    : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]")
                }
              >
                {msg.text}
              </div>
            )}

            <AnimatePresence mode="wait">
              {tab === "issue" ? (
                <motion.div
                  key="issue"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-6 space-y-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Raise Target (USDC)</span>
                      <input
                        type="number"
                        min="1"
                        value={raise}
                        onChange={(e) => setRaise(e.target.value)}
                        className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-4 py-3 text-[16px] font-semibold outline-none focus:border-[#0d0e0d]"
                      />
                    </label>
                    <label className="block">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                        Repayment Cap ({(cap / 100).toFixed(2)}x · protocol range 1.10x–1.30x)
                      </span>
                      <input
                        type="range"
                        min={110}
                        max={130}
                        step={5}
                        value={cap}
                        onChange={(e) => setCap(Number(e.target.value))}
                        className="mt-4 w-full accent-[#07382b]"
                      />
                    </label>
                    <label className="block">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Backer Take Rate ({take}%)</span>
                      <input
                        type="range"
                        min={5}
                        max={60}
                        step={5}
                        value={take}
                        onChange={(e) => setTake(Number(e.target.value))}
                        className="mt-4 w-full accent-[#07382b]"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Window (d)</span>
                        <input
                          type="number"
                          min="1"
                          value={window_}
                          onChange={(e) => setWindow(Number(e.target.value))}
                          className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-3 py-2.5 text-[15px] font-semibold"
                        />
                      </label>
                      <label className="block">
                        <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Term (d)</span>
                        <input
                          type="number"
                          min="1"
                          value={term}
                          onChange={(e) => setTerm(Number(e.target.value))}
                          className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-3 py-2.5 text-[15px] font-semibold"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Staged Principal Tranches (Layer 2 Safeguard) */}
                  <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          Staged Payout Tranches ({stages} {stages === 1 ? "stage · full upfront" : "stages · milestone escrow"})
                        </span>
                        <p className="mt-0.5 text-[12.5px] text-[var(--grey)]">
                          {stages === 1
                            ? "100% of principal releases immediately on fill."
                            : `Releases $${stageUpfront.toFixed(0)} upfront and locks $${stageLocked.toFixed(0)} in vault escrow; each further $${stageUpfront.toFixed(0)} unlocks after backers receive $${stageUpfront.toFixed(0)} in repayments.`}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1 rounded-full border border-[var(--hair)] bg-white p-1">
                        {[1, 2, 4, 6, 12].map((sCount) => (
                          <button
                            key={sCount}
                            type="button"
                            onClick={() => setStages(sCount)}
                            className={
                              "mono rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors " +
                              (stages === sCount
                                ? "bg-[#0f1110] text-[#d5f518]"
                                : "text-[var(--grey)] hover:text-[var(--ink)]")
                            }
                          >
                            {sCount}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Live Projection Box */}
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0f1110] p-4 text-white sm:grid-cols-3 lg:grid-cols-6">
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Stage 1 Upfront</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-[#6ee7b7]">{"$" + stageUpfront.toFixed(0)}</p>
                    </div>
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Escrow Locked</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-white">{"$" + stageLocked.toFixed(0)}</p>
                    </div>
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Total Cap</p>
                      <p className="tnum mt-1 text-[18px] font-bold">{"$" + projectedCap.toFixed(0)}</p>
                    </div>
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Backer Yield</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-[#d5f518]">{"+$" + projectedYield.toFixed(0)}</p>
                    </div>
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Implied APR ({term}d)</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-white">{impliedApr.toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Seller Keeps</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-[#6ee7b7]">{100 - take}% / call</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="btn-group">
                      <button
                        type="button"
                        onClick={issue}
                        disabled={Boolean(active) || busy !== null}
                        className="btn-lime disabled:opacity-50"
                      >
                        <span>
                          {busy === "Open note" ? "Signing..." : active ? "Close active note first" : "Open note in Freighter"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={issue}
                        disabled={Boolean(active) || busy !== null}
                        className="btn-round disabled:opacity-50"
                        aria-label="Open note"
                      >
                        <ArrowUpRight size={17} />
                      </button>
                    </div>
                    {active && active.status === "Funding" && (
                      <button
                        type="button"
                        onClick={() => simple("Cancel note", "cancel_note", { note_id: active.id })}
                        className="text-[13.5px] font-medium text-[var(--grey)] underline underline-offset-4 hover:text-[var(--ink)]"
                      >
                        Cancel note #{active.id}
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="fund"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-6"
                >
                  {funding ? (
                    <div className="space-y-5">
                      <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold">Funding Note #{funding.id}</span>
                          <span className="mono text-[12px] font-semibold text-[#116b45]">
                            {"$" + usdc(remaining)} USDC remaining
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-3 text-[13px]">
                          <div>
                            <span className="block text-[var(--muted)]">Target</span>
                            <span className="tnum font-semibold">{"$" + usdc(funding.raiseTarget)}</span>
                          </div>
                          <div>
                            <span className="block text-[var(--muted)]">Cap</span>
                            <span className="tnum font-semibold">{"$" + usdc(funding.repayCap)}</span>
                          </div>
                          <div>
                            <span className="block text-[var(--muted)]">Take Rate</span>
                            <span className="tnum font-semibold">{(funding.takeRateBps / 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>

                      <label className="block">
                        <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Contribution Amount (USDC)</span>
                        <input
                          type="number"
                          min="1"
                          placeholder="100"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-4 py-3 text-[16px] font-semibold outline-none focus:border-[#0d0e0d]"
                        />
                      </label>

                      <div className="btn-group">
                        <button type="button" onClick={() => fund(funding)} disabled={busy !== null} className="btn-lime">
                          <span className="inline-flex items-center gap-2">
                            {busy === "Buy shares" && <Loader2 size={15} className="animate-spin" />}
                            {wallet.address ? "Buy shares in Freighter" : "Connect & buy shares"}
                          </span>
                        </button>
                        <button type="button" onClick={() => fund(funding)} disabled={busy !== null} className="btn-round" aria-label="Buy shares">
                          <ArrowUpRight size={17} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-6">
                      <p className="font-semibold text-[var(--ink)]">No note is currently in the Funding window.</p>
                      <p className="mt-1.5 text-[14px] text-[var(--grey)]">
                        {active
                          ? "Note #" + active.id + " is already filled and actively repaying (" + usdc(active.repaid) + " / " + usdc(active.repayCap) + " USDC). You can claim accrued yield below or run paid calls in the Simulator."
                          : "Switch to Issue Note to open a new funding round as the vault seller."}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Claims & Refunds */}
          <div className="soft-card p-6 md:p-7">
            <span className="eyebrow">Backer Actions</span>
            <h3 className="mt-2 text-[20px] font-bold tracking-tight">Claim accrued USDC &amp; escrow refunds</h3>

            <div className="mt-4 divide-y divide-[var(--hair)]">
              {repayableNotes.map((n) => (
                <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="mono font-bold">Note #{n.id}</span>
                      <StatusPill status={n.status} />
                      {n.stageCount > 1 && (
                        <span className="mono rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                          Stage {n.stagesReleased}/{n.stageCount}
                          {Number(n.principalLocked) > 0 ? " · $" + usdc(n.principalLocked, 0) + " locked" : ""}
                        </span>
                      )}
                      <span className="tnum text-[13px] text-[var(--grey)]">
                        {"$" + usdc(n.repaid)} / {"$" + usdc(n.repayCap)} repaid
                      </span>
                    </div>
                  <button
                    type="button"
                    disabled={!wallet.address || busy !== null}
                    onClick={() => simple("Claim note #" + n.id, "claim", { backer: wallet.address, note_id: n.id })}
                    className="rounded-full border border-[#0d0e0d] px-4 py-1.5 text-[13px] font-semibold transition-colors hover:bg-[#0d0e0d] hover:text-[#d5f518] disabled:opacity-40"
                  >
                    Claim USDC
                  </button>
                </div>
              ))}
              {cancelledNotes.map((n) => (
                <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="mono font-bold">Note #{n.id}</span>
                    <StatusPill status={n.status} />
                  </div>
                  <button
                    type="button"
                    disabled={!wallet.address || busy !== null}
                    onClick={() => simple("Refund note #" + n.id, "refund", { backer: wallet.address, note_id: n.id })}
                    className="rounded-full border border-[#0d0e0d] px-4 py-1.5 text-[13px] font-semibold transition-colors hover:bg-[#0d0e0d] hover:text-[#d5f518] disabled:opacity-40"
                  >
                    Refund escrow
                  </button>
                </div>
              ))}
              {repayableNotes.length === 0 && cancelledNotes.length === 0 && (
                <p className="py-4 text-[14px] text-[var(--grey)]">Loading notes from Stellar RPC...</p>
              )}
            </div>

            {done.length > 0 && (
              <div className="mt-5 border-t border-[var(--hair)] pt-4">
                <p className="mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">Submitted Transactions</p>
                <ul className="mt-2 space-y-1.5 text-[13px]">
                  {done.map((d) => (
                    <li key={d.hash} className="flex items-center justify-between">
                      <span className="font-medium">{d.label}</span>
                      <a href={txUrl(d.hash)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 text-[#116b45]">
                        {short(d.hash, 8, 6)} <ArrowUpRight size={12} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
