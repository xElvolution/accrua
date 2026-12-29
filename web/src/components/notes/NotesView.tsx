"use client";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Coins,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { buildAndSend, useWallet } from "../WalletProvider";
import { USDC_SAC_ID } from "@/lib/config";
import { accountUrl, contractUrl, short, txUrl, usdc, type NoteView, type VaultView } from "@/lib/types";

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
  const vaults = useMemo(() => data?.vaults ?? [], [data]);
  const primaryVault = vaults[0] ?? null;

  // All notes currently open in the Funding window across every Factory vault
  const openFundingEntries = useMemo(() => {
    const out: { vault: VaultView; note: NoteView }[] = [];
    for (const v of vaults) {
      for (const n of v.notes) {
        if (n.status === "Funding") out.push({ vault: v, note: n });
      }
    }
    return out;
  }, [vaults]);

  // Connected wallet's own Seller Vault (if already deployed via Factory)
  const myVault = useMemo(
    () => (wallet.address ? vaults.find((v) => v.seller === wallet.address) ?? null : null),
    [wallet.address, vaults],
  );
  const myActiveNote = useMemo(
    () => (myVault?.activeNote ? myVault.notes.find((n) => n.id === myVault.activeNote) ?? null : null),
    [myVault],
  );

  const [selectedFundingKey, setSelectedFundingKey] = useState<string>("");
  const selectedFunding = useMemo(() => {
    if (openFundingEntries.length === 0) return null;
    const match = openFundingEntries.find(
      (e) => `${e.vault.id}:${e.note.id}` === selectedFundingKey,
    );
    return match ?? openFundingEntries[0];
  }, [openFundingEntries, selectedFundingKey]);

  const [acct, setAcct] = useState<AccountInfo | null>(null);
  const [tab, setTab] = useState<"issue" | "fund">("fund");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("tab");
      if (t === "issue" || t === "fund") setTab(t);
    }
  }, []);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string; hash?: string } | null>(null);
  const [done, setDone] = useState<Done[]>([]);

  const [raise, setRaise] = useState("200");
  const [cap, setCap] = useState(120);
  const [take, setTake] = useState(20);
  const [window_, setWindow] = useState(14);
  const [term, setTerm] = useState(30);
  const [stages, setStages] = useState(4);
  const [amount, setAmount] = useState("10");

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
  }, [loadAccount, wallet.setupStep, wallet.modalOpen]);

  const remaining = selectedFunding
    ? Math.max(0, Number(selectedFunding.note.raiseTarget) - Number(selectedFunding.note.raised))
    : 0;

  async function act(label: string, fn: () => Promise<{ hash: string }>) {
    setBusy(label);
    setMsg(null);
    try {
      const r = await fn();
      setDone((d) => [{ label, hash: r.hash }, ...d]);
      setMsg({ kind: "ok", text: label + " confirmed on Stellar Testnet.", hash: r.hash });
      await Promise.all([refresh(), loadAccount()]);
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Transaction failed" });
    } finally {
      setBusy(null);
    }
  }

  async function ensureWallet() {
    if (wallet.address) return wallet.address;
    wallet.openModal();
    return null;
  }

  async function deployMyVault() {
    const source = await ensureWallet();
    if (!source) return;
    act("Deploy Seller Vault", () =>
      buildAndSend(wallet.sign, {
        source,
        target: "factory",
        method: "create_vault",
        args: { seller: source, asset: USDC_SAC_ID },
      }),
    );
  }

  async function issueWithFreighter() {
    const source = await ensureWallet();
    if (!source) return;
    if (!myVault) {
      await deployMyVault();
      return;
    }
    const stroops = toStroops(raise);
    if (!stroops) return setMsg({ kind: "err", text: "Enter a raise target above zero." });
    act("Open note", () =>
      buildAndSend(wallet.sign, {
        source,
        target: "vault",
        vault: myVault.id,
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

  async function issueWithDemoSeller() {
    setBusy("Demo issue");
    setMsg(null);
    try {
      const r = await fetch("/api/demo-note", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "issue",
          raiseUsdc: Number(raise) || 200,
          capBps: cap * 100,
          takeRateBps: take * 100,
          windowDays: window_,
          termDays: term,
          stageCount: stages,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Could not open demo note.");
      setDone((d) => [{ label: `Open Note #${j.noteId} (Demo Seller)`, hash: j.hash }, ...d]);
      setSelectedFundingKey(`${j.vault}:${j.noteId}`);
      setMsg({
        kind: "ok",
        text:
          `Note #${j.noteId} opened live on Stellar Testnet` +
          (j.deployHash ? ` in newly deployed sandbox vault ${short(j.vault, 6, 4)}.` : ` (vault ${short(j.vault, 6, 4)}).`) +
          " Switch to Fund Note to back it now.",
        hash: j.hash,
      });
      await refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Demo note creation failed." });
    } finally {
      setBusy(null);
    }
  }

  async function fundWithFreighter(vaultId: string, note: NoteView) {
    const source = await ensureWallet();
    if (!source) return;
    const stroops = toStroops(amount);
    if (!stroops) return setMsg({ kind: "err", text: "Enter an amount above zero." });
    act(`Fund Note #${note.id}`, () =>
      buildAndSend(wallet.sign, {
        source,
        target: "vault",
        vault: vaultId,
        method: "buy_shares",
        args: { backer: source, note_id: note.id, amount: stroops },
      }),
    );
  }

  async function fundWithDemoBacker(vaultId: string, note: NoteView) {
    setBusy("Demo fund");
    setMsg(null);
    try {
      const reqAmt = Math.min(25, Math.max(1, Number(amount) || 5));
      const r = await fetch("/api/demo-note", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "fund",
          vault: vaultId,
          noteId: note.id,
          amountUsdc: reqAmt,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Testnet backer funding failed.");
      const paid = usdc(j.amountStroops);
      setDone((d) => [{ label: `Back $${paid} into Note #${note.id}`, hash: j.hash }, ...d]);
      setMsg({
        kind: "ok",
        text: `Funded $${paid} USDC into Note #${note.id} on Stellar Testnet.`,
        hash: j.hash,
      });
      await refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Testnet funding failed." });
    } finally {
      setBusy(null);
    }
  }

  async function simple(
    label: string,
    method: string,
    args: Record<string, unknown> = {},
    target: "vault" | "factory" | "usdc" = "vault",
    vaultId?: string,
  ) {
    const source = await ensureWallet();
    if (!source) return;
    act(label, () => buildAndSend(wallet.sign, { source, target, vault: vaultId, method, args }));
  }

  async function friendbot() {
    if (!wallet.address) return;
    setBusy("Friendbot");
    setMsg(null);
    try {
      const r = await fetch("https://friendbot.stellar.org/?addr=" + wallet.address);
      if (!r.ok && r.status !== 400) throw new Error("Friendbot did not respond");
      await loadAccount();
      setMsg({ kind: "ok", text: "Friendbot XLM funded. Balances refreshed." });
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Friendbot failed" });
    } finally {
      setBusy(null);
    }
  }

  async function requestTestUsdc() {
    if (!wallet.address) return;
    setBusy("Mint USDC");
    setMsg(null);
    try {
      const r = await fetch("/api/faucet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: wallet.address }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Could not send Test USDC.");
      setDone((d) => [{ label: "Faucet +50 Test USDC", hash: j.hash }, ...d]);
      setMsg({ kind: "ok", text: "Sent 50.00 Test USDC to your wallet on Stellar Testnet.", hash: j.hash });
      await loadAccount();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Test USDC faucet failed." });
    } finally {
      setBusy(null);
    }
  }

  const needsFunding = useMemo(() => {
    if (!wallet.address || !acct) return false;
    return !acct.exists || Number(acct.xlm) < 2 || !acct.trustline || Number(acct.usdc) === 0;
  }, [wallet.address, acct]);

  const repayableNotes = useMemo(() => {
    const out: { vault: VaultView; note: NoteView }[] = [];
    for (const v of vaults) {
      for (const n of v.notes) {
        if (["Repaid", "Defaulted", "Repaying", "Delinquent"].includes(n.status)) {
          out.push({ vault: v, note: n });
        }
      }
    }
    return out;
  }, [vaults]);

  const cancelledNotes = useMemo(() => {
    const out: { vault: VaultView; note: NoteView }[] = [];
    for (const v of vaults) {
      for (const n of v.notes) {
        if (n.status === "Cancelled" || n.status === "Expired") {
          out.push({ vault: v, note: n });
        }
      }
    }
    return out;
  }, [vaults]);

  const raiseNum = Math.max(0, Number(raise) || 0);
  const projectedCap = raiseNum * (cap / 100);
  const projectedYield = projectedCap - raiseNum;
  const impliedApr = term > 0 ? ((cap - 100) * 365) / term : 0;
  const stageUpfront = stages > 0 ? raiseNum / stages : raiseNum;
  const stageLocked = Math.max(0, raiseNum - stageUpfront);

  const primaryActive = primaryVault?.activeNote
    ? primaryVault.notes.find((n) => n.id === primaryVault.activeNote) ?? null
    : null;

  return (
    <div className="pb-24">
      <PageHead
        eyebrow="Capital Markets Desk"
        title="Funding Notes"
        sub="Back open revenue notes, deploy your own Soroban vault to issue a staged note, or claim accrued USDC directly on Stellar Testnet."
      />

      <div className="wrap mt-8 grid gap-6 sm:mt-12 lg:grid-cols-12">
        {/* Left: Wallet & Testnet Faucet Checklist */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          <div className="grid-dark island min-w-0 p-5 text-white sm:p-6">
            <div className="flex items-center justify-between">
              <span className="mono inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#d5f518]">
                <Wallet size={13} />{" "}
                {wallet.mode === "local" ? "Browser Testnet Wallet" : "Stellar Wallet"}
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
                  {myVault ? `Seller Vault: ${short(myVault.id, 6, 4)}` : "Ready to back notes or deploy a vault"}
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

                <div className="mt-4 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={wallet.openModal}
                    className="text-[12.5px] font-semibold text-[#d5f518] underline underline-offset-4 hover:text-white"
                  >
                    Manage wallet
                  </button>
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="text-[12.5px] text-[#a6b4ac] underline underline-offset-4 hover:text-white"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-[14px] leading-relaxed text-[#a6b4ac]">
                  Connect Freighter or create a 1-click self-custody Browser Testnet Wallet (auto-funded with XLM &amp; 50 Test USDC) to sign vaults and notes directly.
                </p>
                <button
                  type="button"
                  onClick={wallet.openModal}
                  disabled={wallet.connecting}
                  className="btn-lime btn-lime-on-dark mt-5 w-full"
                >
                  <span>{wallet.connecting ? "Setting up wallet..." : "Connect Stellar Wallet"}</span>
                </button>
                {wallet.error && <p className="mt-3 text-[12.5px] text-[#fca5a5]">{wallet.error}</p>}
              </div>
            )}
          </div>

          {/* Testnet Readiness Checklist */}
          <div className="soft-card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Testnet Setup</span>
              {wallet.address && !needsFunding && (
                <span className="mono inline-flex items-center gap-1 text-[11px] font-semibold text-[#116b45]">
                  <ShieldCheck size={13} /> Ready
                </span>
              )}
            </div>
            <ul className="mt-4 space-y-3.5 text-[13.5px] text-[var(--grey)]">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#10b981]" />
                <span>
                  Install{" "}
                  <a href="https://www.freighter.app" target="_blank" rel="noreferrer" className="font-semibold text-[var(--ink)] underline underline-offset-4">
                    Freighter
                  </a>{" "}
                  and switch network to Testnet.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#10b981]" />
                <span>
                  Fund XLM for gas via Friendbot.{" "}
                  {wallet.address && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={friendbot}
                      className="font-semibold text-[#116b45] underline underline-offset-4 disabled:opacity-50"
                    >
                      {busy === "Friendbot" ? "Funding..." : "Fund XLM"}
                    </button>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#10b981]" />
                <span>
                  Add Test USDC trustline.{" "}
                  {wallet.address && acct && !acct.trustline && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => simple("Add USDC trustline", "trust", {}, "usdc")}
                      className="font-semibold text-[#116b45] underline underline-offset-4 disabled:opacity-50"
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
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#10b981]" />
                <span>
                  Get Test USDC to back notes.{" "}
                  {wallet.address && acct?.trustline && Number(acct.usdc) < 100 && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={requestTestUsdc}
                      className="font-semibold text-[#116b45] underline underline-offset-4 disabled:opacity-50"
                    >
                      {busy === "Mint USDC" ? "Sending..." : "Send 50 Test USDC"}
                    </button>
                  )}
                  {acct && Number(acct.usdc) >= 100 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#116b45]">
                      <Check size={13} /> Funded
                    </span>
                  )}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right: Fund / Issue Workspace + Claims */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <div className="soft-card min-w-0 p-5 sm:p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hair)] pb-5">
              <div className="inline-flex w-full rounded-full bg-[#f4f5f2] p-1 sm:w-auto">
                {(["fund", "issue"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={
                      "relative flex-1 rounded-full px-4 py-2 text-center text-[13.5px] font-semibold transition-colors sm:flex-initial sm:px-5 sm:text-[14px] " +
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
                    <span className="relative z-10">
                      {t === "fund"
                        ? `Fund Note${openFundingEntries.length > 0 ? ` (${openFundingEntries.length})` : ""}`
                        : "Issue Note"}
                    </span>
                  </button>
                ))}
              </div>
              {openFundingEntries.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="live-dot" />
                  <span className="mono text-[12px] font-semibold text-[#116b45]">
                    {openFundingEntries.length} Funding {openFundingEntries.length === 1 ? "Round" : "Rounds"} Open
                  </span>
                </div>
              )}
            </div>

            {msg && (
              <div
                className={
                  "mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-[13.5px] font-medium " +
                  (msg.kind === "ok"
                    ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                    : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]")
                }
              >
                <span className="break-words">{msg.text}</span>
                {msg.hash && (
                  <a
                    href={txUrl(msg.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="mono inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold underline"
                  >
                    {short(msg.hash, 6, 4)} <ArrowUpRight size={12} />
                  </a>
                )}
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
                  {/* Seller Vault Status Callout */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-4 py-3.5 text-[13px]">
                    <div className="min-w-0">
                      {wallet.address ? (
                        myVault ? (
                          <p className="text-[var(--ink)]">
                            Issuing on your Soroban Vault{" "}
                            <a
                              href={contractUrl(myVault.id)}
                              target="_blank"
                              rel="noreferrer"
                              className="mono font-semibold text-[#116b45] underline"
                            >
                              {short(myVault.id, 6, 4)}
                            </a>
                            {myActiveNote ? ` (Note #${myActiveNote.id} is ${myActiveNote.status})` : " (ready for a new note)"}.
                          </p>
                        ) : (
                          <p className="text-[var(--ink)]">
                            Your wallet does not have a Revenue Vault yet. Click below to deploy your own Soroban Vault via the Accrua Factory in one transaction.
                          </p>
                        )
                      ) : (
                        <p className="text-[var(--ink)]">
                          Configure note terms below. Connect Freighter to deploy your own Soroban Vault, or test live right now with a Testnet Sandbox Seller.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">Raise Target (USDC)</span>
                      <input
                        type="number"
                        min="20"
                        value={raise}
                        onChange={(e) => setRaise(e.target.value)}
                        className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-4 py-3 text-[16px] font-semibold outline-none focus:border-[#0d0e0d]"
                      />
                    </label>
                    <label className="block">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                        Repayment Cap ({(cap / 100).toFixed(2)}x · range 1.10x–1.30x)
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
                          max="30"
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
                          max="180"
                          value={term}
                          onChange={(e) => setTerm(Number(e.target.value))}
                          className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-3 py-2.5 text-[15px] font-semibold"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Staged Principal Tranches */}
                  <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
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

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="btn-group w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={issueWithFreighter}
                        disabled={Boolean(myActiveNote) || busy !== null}
                        className="btn-lime min-w-0 flex-1 disabled:opacity-50 sm:flex-initial"
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          {(busy === "Open note" || busy === "Deploy Seller Vault") && (
                            <Loader2 size={14} className="shrink-0 animate-spin" />
                          )}
                          <span className="truncate">
                            {busy === "Deploy Seller Vault"
                              ? "Deploying Vault..."
                              : busy === "Open note"
                                ? "Signing Note..."
                                : !wallet.address
                                  ? "Connect & Deploy Vault"
                                  : !myVault
                                    ? "Deploy My Seller Vault"
                                    : myActiveNote
                                      ? `Note #${myActiveNote.id} Active`
                                      : "Open Note On-Chain"}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={issueWithFreighter}
                        disabled={Boolean(myActiveNote) || busy !== null}
                        className="btn-round disabled:opacity-50"
                        aria-label="Issue note with Freighter"
                      >
                        {!myVault ? <Plus size={17} /> : <ArrowUpRight size={17} />}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={issueWithDemoSeller}
                      disabled={busy !== null}
                      className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#0d0e0d] bg-white px-5 text-[13.5px] font-semibold text-[#0d0e0d] transition-colors hover:bg-[#0f1110] hover:text-[#d5f518] disabled:opacity-50 sm:w-auto"
                    >
                      {busy === "Demo issue" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                      {busy === "Demo issue" ? "Opening on Testnet..." : "Issue Live Note (Demo Seller)"}
                    </button>

                    {myVault && myActiveNote && myActiveNote.status === "Funding" && (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => simple("Cancel note", "cancel_note", { note_id: myActiveNote.id }, "vault", myVault.id)}
                        className="text-[13.5px] font-medium text-[var(--grey)] underline underline-offset-4 hover:text-[var(--ink)]"
                      >
                        Cancel Note #{myActiveNote.id}
                      </button>
                    )}
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">
                    Demo Seller deploys a fresh Testnet sandbox vault via the Factory and opens your staged note on-chain without touching existing open notes.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="fund"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-6"
                >
                  {selectedFunding ? (
                    <div className="space-y-5">
                      {openFundingEntries.length > 1 && (
                        <div className="flex flex-wrap gap-2">
                          {openFundingEntries.map((entry) => {
                            const key = `${entry.vault.id}:${entry.note.id}`;
                            const activePick = key === `${selectedFunding.vault.id}:${selectedFunding.note.id}`;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedFundingKey(key)}
                                className={
                                  "mono rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors " +
                                  (activePick
                                    ? "border-[#0f1110] bg-[#0f1110] text-[#d5f518]"
                                    : "border-[var(--hair)] bg-[#f9faf7] text-[var(--grey)] hover:border-[var(--ink)]")
                                }
                              >
                                Vault {short(entry.vault.id, 4, 4)} &middot; Note #{entry.note.id}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[var(--ink)]">
                              Funding Note #{selectedFunding.note.id}
                            </span>
                            <StatusPill status={selectedFunding.note.status} />
                            {selectedFunding.note.stageCount > 1 && (
                              <span className="mono rounded-full border border-[#10b981]/30 bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065f46]">
                                {selectedFunding.note.stageCount} Staged Tranches
                              </span>
                            )}
                          </div>
                          <span className="mono text-[12px] font-semibold text-[#116b45]">
                            {"$" + usdc(remaining)} USDC remaining
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
                          <span>Vault:</span>
                          <a
                            href={contractUrl(selectedFunding.vault.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="mono inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:text-[#116b45]"
                          >
                            {short(selectedFunding.vault.id, 8, 6)} <ExternalLink size={11} />
                          </a>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
                          <div>
                            <span className="block text-[var(--muted)]">Raised</span>
                            <span className="tnum font-semibold text-[#116b45]">
                              {"$" + usdc(selectedFunding.note.raised)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[var(--muted)]">Target</span>
                            <span className="tnum font-semibold">{"$" + usdc(selectedFunding.note.raiseTarget)}</span>
                          </div>
                          <div>
                            <span className="block text-[var(--muted)]">Repay Cap</span>
                            <span className="tnum font-semibold">{"$" + usdc(selectedFunding.note.repayCap)}</span>
                          </div>
                          <div>
                            <span className="block text-[var(--muted)]">Take Rate</span>
                            <span className="tnum font-semibold">
                              {(selectedFunding.note.takeRateBps / 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#e2e5de]">
                            <div
                              className="h-full rounded-full bg-[#10b981] transition-all duration-500"
                              style={{
                                width:
                                  Math.min(
                                    100,
                                    Math.max(
                                      4,
                                      Math.round(
                                        (Number(selectedFunding.note.raised) /
                                          Math.max(1, Number(selectedFunding.note.raiseTarget))) *
                                          100,
                                      ),
                                    ),
                                  ) + "%",
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                            Contribution Amount (USDC)
                          </span>
                          <div className="flex items-center gap-1.5">
                            {["5", "10", "25"].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setAmount(preset)}
                                className={
                                  "mono rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors " +
                                  (amount === preset
                                    ? "border-[#0f1110] bg-[#0f1110] text-[#d5f518]"
                                    : "border-[var(--hair)] bg-[#f9faf7] text-[var(--grey)] hover:border-[var(--ink)]")
                                }
                              >
                                ${preset}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="number"
                          min="1"
                          placeholder="10"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="tnum mt-1.5 w-full rounded-2xl border border-[var(--hair)] bg-[#f9faf7] px-4 py-3 text-[16px] font-semibold outline-none focus:border-[#0d0e0d]"
                        />
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        <div className="btn-group w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => fundWithFreighter(selectedFunding.vault.id, selectedFunding.note)}
                            disabled={busy !== null}
                            className="btn-lime min-w-0 flex-1 sm:flex-initial"
                          >
                            <span className="inline-flex items-center gap-2 truncate">
                              {busy?.startsWith("Fund Note") && <Loader2 size={15} className="shrink-0 animate-spin" />}
                              <span className="truncate">
                                {wallet.address ? "Buy Note Shares" : "Connect & Buy Shares"}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fundWithFreighter(selectedFunding.vault.id, selectedFunding.note)}
                            disabled={busy !== null}
                            className="btn-round"
                            aria-label="Buy shares in Freighter"
                          >
                            <ArrowUpRight size={17} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => fundWithDemoBacker(selectedFunding.vault.id, selectedFunding.note)}
                          disabled={busy !== null}
                          className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#0d0e0d] bg-white px-5 text-[13.5px] font-semibold text-[#0d0e0d] transition-colors hover:bg-[#0f1110] hover:text-[#d5f518] disabled:opacity-50 sm:w-auto"
                        >
                          {busy === "Demo fund" ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Coins size={14} />
                          )}
                          {busy === "Demo fund"
                            ? "Funding on Testnet..."
                            : `Fund $${Math.min(25, Math.max(1, Number(amount) || 5))} (Testnet Backer)`}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[var(--hair)] bg-[#f9faf7] p-6">
                      <p className="font-semibold text-[var(--ink)]">No note is currently in the Funding window.</p>
                      <p className="mt-1.5 text-[14px] text-[var(--grey)]">
                        {primaryActive
                          ? "Primary Vault Note #" + primaryActive.id + " is actively repaying (" + usdc(primaryActive.repaid) + " / " + usdc(primaryActive.repayCap) + " USDC). Open a brand-new live note in one click to test Funding right away."
                          : "Open a new funding round to test backing on Stellar Testnet."}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("issue")}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0f1110] px-4 py-2 text-[13px] font-semibold text-[#d5f518]"
                      >
                        Go to Issue Note <ArrowUpRight size={14} />
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Claims & Refunds across all vaults */}
          <div className="soft-card p-5 sm:p-6 md:p-7">
            <span className="eyebrow">Backer Actions</span>
            <h3 className="mt-2 text-[20px] font-bold tracking-tight">Claim accrued USDC &amp; escrow refunds</h3>

            <div className="mt-4 divide-y divide-[var(--hair)]">
              {repayableNotes.map(({ vault: v, note: n }) => (
                <div key={`${v.id}-${n.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mono font-bold">Note #{n.id}</span>
                    <StatusPill status={n.status} />
                    <span className="mono text-[11px] text-[var(--muted)]">{short(v.id, 4, 4)}</span>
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
                    onClick={() => simple("Claim note #" + n.id, "claim", { backer: wallet.address, note_id: n.id }, "vault", v.id)}
                    className="rounded-full border border-[#0d0e0d] px-4 py-1.5 text-[13px] font-semibold transition-colors hover:bg-[#0d0e0d] hover:text-[#d5f518] disabled:opacity-40"
                  >
                    Claim USDC
                  </button>
                </div>
              ))}
              {cancelledNotes.map(({ vault: v, note: n }) => (
                <div key={`${v.id}-${n.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="mono font-bold">Note #{n.id}</span>
                    <StatusPill status={n.status} />
                    <span className="mono text-[11px] text-[var(--muted)]">{short(v.id, 4, 4)}</span>
                  </div>
                  <button
                    type="button"
                    disabled={!wallet.address || busy !== null}
                    onClick={() => simple("Refund note #" + n.id, "refund", { backer: wallet.address, note_id: n.id }, "vault", v.id)}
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
                    <li key={d.hash} className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium">{d.label}</span>
                      <a href={txUrl(d.hash)} target="_blank" rel="noreferrer" className="mono inline-flex shrink-0 items-center gap-1 text-[#116b45]">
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
