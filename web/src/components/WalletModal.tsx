"use client";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Coins,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { buildAndSend, useWallet } from "./WalletProvider";
import { accountUrl, short, txUrl } from "@/lib/types";

interface AccountStatus {
  exists: boolean;
  xlm: string;
  usdc: string;
  trustline: boolean;
}

export function WalletModal() {
  const wallet = useWallet();
  const [acct, setAcct] = useState<AccountStatus | null>(null);
  const [loadingAcct, setLoadingAcct] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importKey, setImportKey] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ kind: "ok" | "err"; text: string; hash?: string } | null>(null);

  const loadAccount = useCallback(async () => {
    if (!wallet.address) {
      setAcct(null);
      return;
    }
    setLoadingAcct(true);
    try {
      const r = await fetch("/api/account?address=" + wallet.address, { cache: "no-store" });
      if (r.ok) setAcct((await r.json()) as AccountStatus);
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingAcct(false);
    }
  }, [wallet.address]);

  useEffect(() => {
    if (wallet.modalOpen && wallet.address) {
      loadAccount();
    }
  }, [wallet.modalOpen, wallet.address, wallet.setupStep, loadAccount]);

  useEffect(() => {
    if (!wallet.modalOpen) {
      setActionMsg(null);
      setShowSecret(false);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") wallet.closeModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wallet]);

  function copyAddress() {
    if (!wallet.address) return;
    navigator.clipboard?.writeText(wallet.address);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1600);
  }

  function copySecret() {
    const sec = wallet.exportLocalSecret();
    if (!sec) return;
    navigator.clipboard?.writeText(sec);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 1600);
  }

  async function fundXlm() {
    if (!wallet.address) return;
    setActionBusy("xlm");
    setActionMsg(null);
    try {
      const r = await fetch("https://friendbot.stellar.org/?addr=" + wallet.address);
      if (!r.ok && r.status !== 400) throw new Error("Friendbot did not respond.");
      await new Promise((res) => setTimeout(res, 1000));
      await loadAccount();
      setActionMsg({ kind: "ok", text: "Testnet XLM funded via Stellar Friendbot." });
    } catch (e) {
      setActionMsg({ kind: "err", text: e instanceof Error ? e.message : "Friendbot funding failed." });
    } finally {
      setActionBusy(null);
    }
  }

  async function addTrustline() {
    if (!wallet.address) return;
    setActionBusy("trust");
    setActionMsg(null);
    try {
      const res = await buildAndSend(wallet.sign, {
        source: wallet.address,
        target: "usdc",
        method: "trust",
      });
      await loadAccount();
      setActionMsg({ kind: "ok", text: "Test USDC trustline activated on Stellar Testnet.", hash: res.hash });
    } catch (e) {
      setActionMsg({ kind: "err", text: e instanceof Error ? e.message : "Could not add USDC trustline." });
    } finally {
      setActionBusy(null);
    }
  }

  async function dripUsdc() {
    if (!wallet.address) return;
    setActionBusy("usdc");
    setActionMsg(null);
    try {
      const r = await fetch("/api/faucet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: wallet.address }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Could not send Test USDC.");
      await loadAccount();
      setActionMsg({ kind: "ok", text: "Sent 50.00 Test USDC to your wallet.", hash: j.hash });
    } catch (e) {
      setActionMsg({ kind: "err", text: e instanceof Error ? e.message : "Test USDC faucet failed." });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importKey.trim()) return;
    const addr = await wallet.importLocalSecret(importKey.trim());
    if (addr) {
      setImportKey("");
      setShowImport(false);
    }
  }

  const localSecret = wallet.mode === "local" ? wallet.exportLocalSecret() : null;
  const needsXlm = !acct || !acct.exists || Number(acct.xlm) < 2;
  const needsTrust = Boolean(acct && acct.exists && !acct.trustline);
  const needsUsdc = Boolean(acct && acct.trustline && Number(acct.usdc) < 10);

  return (
    <AnimatePresence>
      {wallet.modalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={wallet.closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="Stellar wallet connection"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[28px] border border-[var(--hair)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-2xl sm:p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0f1110] text-[#d5f518]">
                    <Wallet size={16} />
                  </span>
                  <h2 className="text-[18px] font-bold tracking-tight">
                    {wallet.address ? "Connected Stellar Wallet" : "Connect Stellar Wallet"}
                  </h2>
                </div>
                <p className="mono mt-1.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  <span className="live-dot" /> Stellar Testnet · Soroban Protocol 30
                </p>
              </div>
              <button
                type="button"
                onClick={wallet.closeModal}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hair)] text-[var(--grey)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                aria-label="Close wallet dialog"
              >
                <X size={15} />
              </button>
            </div>

            {/* Live Setup Progress Banner */}
            {wallet.setupStep && (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[#10b981]/35 bg-[#0f1110] px-4 py-3 text-[13px] text-white">
                <Loader2 size={15} className="shrink-0 animate-spin text-[#d5f518]" />
                <span>{wallet.setupStep}</span>
              </div>
            )}

            {/* Error Alert */}
            {wallet.error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#991b1b]">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <span className="break-words">{wallet.error}</span>
              </div>
            )}

            {wallet.address ? (
              /* CONNECTED VIEW */
              <div className="mt-5 space-y-4">
                {wallet.networkWarning && (
                  <div className="rounded-2xl border border-[#f59e0b]/40 bg-[#fffbeb] p-3.5 text-[12.5px] text-[#92400e]">
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#d97706]" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">Wrong Freighter Network</p>
                        <p className="mt-0.5">{wallet.networkWarning}</p>
                        <button
                          type="button"
                          onClick={wallet.refreshNetwork}
                          className="mt-2 inline-flex items-center gap-1 font-semibold underline"
                        >
                          <RefreshCw size={12} /> Re-check network
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-[var(--hair)] bg-[#0f1110] p-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[#10b981]/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6ee7b7]">
                      <ShieldCheck size={12} />
                      {wallet.mode === "local" ? "Browser Testnet Wallet" : "Freighter Extension"}
                    </span>
                    <button
                      type="button"
                      onClick={loadAccount}
                      disabled={loadingAcct}
                      className="rounded-lg p-1 text-[#9aa49e] hover:bg-white/10 hover:text-white"
                      aria-label="Refresh balances"
                    >
                      <RefreshCw size={13} className={loadingAcct ? "animate-spin" : ""} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="mono truncate text-[13.5px] font-semibold text-white">
                      {short(wallet.address, 10, 8)}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={copyAddress}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11.5px] text-[#d5ded9] hover:bg-white/20"
                      >
                        {copiedAddr ? <Check size={12} className="text-[#d5f518]" /> : <Copy size={12} />}
                        {copiedAddr ? "Copied" : "Copy"}
                      </button>
                      <a
                        href={accountUrl(wallet.address)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11.5px] text-[#d5f518] hover:bg-white/20"
                      >
                        Explorer <ArrowUpRight size={12} />
                      </a>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Testnet XLM</p>
                      <p className="tnum mt-1 text-[18px] font-bold">
                        {acct ? Number(acct.xlm).toFixed(1) : "..."}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="mono text-[10px] uppercase text-[#8b9890]">Test USDC</p>
                      <p className="tnum mt-1 text-[18px] font-bold text-[#d5f518]">
                        {acct ? Number(acct.usdc).toFixed(2) : "..."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Testnet Funding Tools */}
                {acct && (needsXlm || needsTrust || needsUsdc) && !wallet.setupStep && (
                  <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-4">
                    <p className="mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                      Testnet Wallet Setup
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {needsXlm && (
                        <button
                          type="button"
                          onClick={fundXlm}
                          disabled={actionBusy !== null}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1110] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1e2421] disabled:opacity-50"
                        >
                          {actionBusy === "xlm" ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} className="text-[#d5f518]" />}
                          Fund XLM (Friendbot)
                        </button>
                      )}
                      {needsTrust && (
                        <button
                          type="button"
                          onClick={addTrustline}
                          disabled={actionBusy !== null}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1110] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1e2421] disabled:opacity-50"
                        >
                          {actionBusy === "trust" ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} className="text-[#d5f518]" />}
                          Add USDC Trustline
                        </button>
                      )}
                      {needsUsdc && (
                        <button
                          type="button"
                          onClick={dripUsdc}
                          disabled={actionBusy !== null}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#d5f518] px-3.5 py-2 text-[12.5px] font-semibold text-[#0d0e0d] hover:bg-[#c5e800] disabled:opacity-50"
                        >
                          {actionBusy === "usdc" ? <Loader2 size={13} className="animate-spin" /> : <Coins size={13} />}
                          Get 50 Test USDC
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {actionMsg && (
                  <div
                    className={
                      "flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[12.5px] font-medium " +
                      (actionMsg.kind === "ok"
                        ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                        : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]")
                    }
                  >
                    <span>{actionMsg.text}</span>
                    {actionMsg.hash && (
                      <a
                        href={txUrl(actionMsg.hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="mono inline-flex items-center gap-1 text-[11.5px] font-semibold underline"
                      >
                        {short(actionMsg.hash, 5, 4)} <ArrowUpRight size={11} />
                      </a>
                    )}
                  </div>
                )}

                {/* Self-Custody Key Export for Browser Wallet */}
                {localSecret && (
                  <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink)]">
                        <KeyRound size={13.5} className="text-[var(--emerald-text)]" />
                        Self-Custody Testnet Secret
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSecret((v) => !v)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--grey)] hover:text-[var(--ink)]"
                      >
                        {showSecret ? <EyeOff size={13} /> : <Eye size={13} />}
                        {showSecret ? "Hide" : "Reveal"}
                      </button>
                    </div>
                    {showSecret && (
                      <div className="mt-2.5 space-y-2">
                        <p className="mono break-all rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-2.5 text-[11px] text-[var(--ink)]">
                          {localSecret}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[var(--muted)]">
                            Testnet only. Import into Freighter anytime.
                          </span>
                          <button
                            type="button"
                            onClick={copySecret}
                            className="mono inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--emerald-text)] hover:underline"
                          >
                            {copiedSecret ? <Check size={12} /> : <Copy size={12} />}
                            {copiedSecret ? "Copied" : "Copy Key"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hair)] px-4 py-2 text-[13px] font-semibold text-[var(--grey)] transition-colors hover:border-[#ef4444] hover:text-[#ef4444]"
                  >
                    <LogOut size={14} /> Disconnect
                  </button>
                  <button
                    type="button"
                    onClick={wallet.closeModal}
                    className="rounded-full bg-[#0f1110] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#1e2421]"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* DISCONNECTED VIEW */
              <div className="mt-5 space-y-3.5">
                {/* Option 1: Freighter Extension */}
                <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f1110] text-[#d5f518]">
                        <Wallet size={16} />
                      </span>
                      <div>
                        <p className="text-[14.5px] font-bold">Freighter Wallet</p>
                        <p className="text-[12px] text-[var(--grey)]">Official Stellar browser extension</p>
                      </div>
                    </div>
                    <span
                      className={
                        "mono rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold " +
                        (wallet.installed
                          ? "bg-[#ecfdf5] text-[#065f46]"
                          : "bg-[var(--chip)] text-[var(--muted)]")
                      }
                    >
                      {wallet.installed === null ? "Checking" : wallet.installed ? "Detected" : "Not detected"}
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => wallet.connectFreighter()}
                      disabled={wallet.connecting}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0f1110] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1e2421] disabled:opacity-60"
                    >
                      {wallet.connecting && !wallet.setupStep && <Loader2 size={14} className="animate-spin" />}
                      Connect Freighter
                    </button>
                    {wallet.installed === false && (
                      <a
                        href="https://www.freighter.app"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2.5 text-[12.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        Install <ArrowUpRight size={13} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Option 2: Instant Self-Custody Browser Testnet Wallet */}
                <div className="rounded-2xl border border-[#10b981]/35 bg-[#0f1110] p-4 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d5f518] text-[#0d0e0d]">
                        <Sparkles size={16} />
                      </span>
                      <div>
                        <p className="text-[14.5px] font-bold">Instant Stellar Testnet Wallet</p>
                        <p className="text-[12px] text-[#9aa49e]">No extension needed · works on desktop &amp; mobile</p>
                      </div>
                    </div>
                    <span className="mono shrink-0 rounded-full bg-[#10b981]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#6ee7b7]">
                      1-CLICK
                    </span>
                  </div>
                  <p className="mt-3 text-[12.5px] leading-relaxed text-[#b8c4bd]">
                    Generates a real Ed25519 Stellar keypair locally in your browser, funds 10,000 Testnet XLM via Friendbot, adds the USDC trustline, and mints 50 Test USDC so you can sign live vaults, notes, and x402 API calls immediately.
                  </p>
                  <button
                    type="button"
                    onClick={() => wallet.createLocalWallet()}
                    disabled={wallet.connecting}
                    className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#d5f518] px-4 py-2.5 text-[13.5px] font-bold text-[#0d0e0d] transition-colors hover:bg-[#c5e800] disabled:opacity-60"
                  >
                    {wallet.setupStep ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Setting up wallet...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} /> Create &amp; Fund Testnet Wallet
                      </>
                    )}
                  </button>
                </div>

                {/* Option 3: Import Existing Testnet Key */}
                <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface-soft)] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setShowImport((v) => !v)}
                    className="flex w-full items-center justify-between text-[13px] font-semibold text-[var(--grey)] hover:text-[var(--ink)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <KeyRound size={14} /> Import Testnet Secret Key (S...)
                    </span>
                    <span className="mono text-[11px]">{showImport ? "Hide" : "Open"}</span>
                  </button>

                  {showImport && (
                    <form onSubmit={handleImport} className="mt-3 space-y-2.5">
                      <input
                        type="password"
                        value={importKey}
                        onChange={(e) => setImportKey(e.target.value)}
                        placeholder="S..."
                        autoComplete="off"
                        className="mono w-full rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-3.5 py-2 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--muted)]">
                          Testnet only. Never sent to any server.
                        </span>
                        <button
                          type="submit"
                          disabled={wallet.connecting || !importKey.trim()}
                          className="rounded-full bg-[#0f1110] px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                        >
                          Connect Key
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
