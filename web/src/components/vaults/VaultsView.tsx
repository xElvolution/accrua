"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Coins,
  ExternalLink,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHead } from "../PageHead";
import { StatusPill } from "../StatusPill";
import { useOverview } from "../useOverview";
import { useWallet } from "../WalletProvider";
import { AnimatedNumber } from "./AnimatedNumber";
import { RevenueSplitChart } from "./RevenueSplitChart";
import { accountUrl, contractUrl, short, txUrl, usdc, type SafeguardsReport } from "@/lib/types";

type RoleMode = "builder" | "backer";
type NoteFilter = "all" | "repaying" | "closed";

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function VaultsView() {
  const { data, error, refresh } = useOverview(12000);
  const wallet = useWallet();
  const [role, setRole] = useState<RoleMode>("builder");
  const [selectedVaultId, setSelectedVaultId] = useState<string>("");
  const [walletBal, setWalletBal] = useState<{ xlm: string; usdc: string; trustline: boolean } | null>(null);
  const [noteFilter, setNoteFilter] = useState<NoteFilter>("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "cap">("newest");
  const [expandedNote, setExpandedNote] = useState<number | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [safeguards, setSafeguards] = useState<SafeguardsReport | null>(null);
  const [safeguardsBusy, setSafeguardsBusy] = useState(false);
  const [safeguardsOpen, setSafeguardsOpen] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!wallet.address) {
      setWalletBal(null);
      return;
    }
    let alive = true;
    fetch("/api/account?address=" + wallet.address, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (alive && j) setWalletBal({ xlm: j.xlm, usdc: j.usdc, trustline: j.trustline });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [wallet.address, wallet.setupStep, wallet.modalOpen]);

  const loadSafeguards = useCallback(async (simulateDiversion = false) => {
    setSafeguardsBusy(true);
    try {
      const r = await fetch(
        "/api/safeguards" + (simulateDiversion ? "?simulateDiversion=1" : ""),
        { cache: "no-store" },
      );
      if (r.ok) {
        setSafeguards((await r.json()) as SafeguardsReport);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setSafeguardsBusy(false);
    }
  }, []);

  useEffect(() => {
    loadSafeguards(false);
  }, [loadSafeguards]);
  const [payNotice, setPayNotice] = useState<{
    kind: "ok" | "err";
    text: string;
    tx?: string;
    toSeller?: string;
    toBackers?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("accrua_role");
      if (saved === "builder" || saved === "backer") setRole(saved);
    } catch {
      // ignore
    }
  }, []);

  function switchRole(next: RoleMode) {
    setRole(next);
    try {
      localStorage.setItem("accrua_role", next);
    } catch {
      // ignore
    }
  }

  const vaults = useMemo(() => data?.vaults ?? [], [data]);
  const primaryVault = vaults[0];
  const myVault = useMemo(
    () => (wallet.address ? vaults.find((v) => v.seller === wallet.address) ?? null : null),
    [wallet.address, vaults],
  );
  const vault = useMemo(() => {
    if (selectedVaultId) {
      const found = vaults.find((v) => v.id === selectedVaultId);
      if (found) return found;
    }
    return primaryVault;
  }, [vaults, selectedVaultId, primaryVault]);
  const isPrimaryVault = Boolean(vault && primaryVault && vault.id === primaryVault.id);
  const allNotes = vault?.notes ?? [];
  const openFundingOffer = useMemo(() => {
    for (const v of vaults) {
      const f = v.notes.find((n) => n.status === "Funding");
      if (f) return { vault: v, note: f };
    }
    return null;
  }, [vaults]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...allNotes]
      .filter((n) => {
        if (noteFilter === "repaying" && n.status !== "Repaying" && n.status !== "Funding") return false;
        if (noteFilter === "closed" && (n.status === "Repaying" || n.status === "Funding")) return false;
        if (q) {
          const hay = ("note #" + n.id + " " + n.status + " " + usdc(n.raiseTarget, 0)).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (sortBy === "cap" ? Number(b.repayCap) - Number(a.repayCap) : b.id - a.id));
  }, [allNotes, noteFilter, query, sortBy]);

  const vaultActivity = useMemo(
    () => (data?.activity ?? []).filter((a) => !vault || a.vault === vault.id),
    [data, vault],
  );

  const recentPayments = vaultActivity
    .filter((a) => a.toBackers !== null || a.amount !== null)
    .slice(0, 6);

  const lifetimeRevNum = vault ? Number(vault.stats.lifetimeRevenue) / 1e7 : 0;
  const lifetimeSellerNum = vault ? Number(vault.stats.lifetimeToSeller) / 1e7 : 0;
  const lifetimeBackersNum = vault ? Number(vault.stats.lifetimeToBackers) / 1e7 : 0;
  const lifetimeCallsNum = vault ? vault.stats.lifetimePayments : 0;
  const totalDeployedNum = allNotes.reduce((acc, n) => acc + Number(n.raised) / 1e7, 0);

  async function sendLivePayment() {
    if (paying) return;
    setPaying(true);
    setPayNotice(null);
    try {
      const r = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payer: "1" }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Payment failed");
      const tx = j.settlement?.transaction as string | undefined;
      const toB = j.route?.toBackers ? "$" + usdc(j.route.toBackers) : "$0.20";
      const toS = j.route?.toSeller ? "$" + usdc(j.route.toSeller) : "$0.80";
      setPayNotice({
        kind: "ok",
        text: "Settled $1.00 USDC on Stellar Testnet.",
        tx,
        toSeller: toS,
        toBackers: toB,
      });
      await Promise.all([refresh(), loadSafeguards(false)]);
    } catch (e) {
      setPayNotice({
        kind: "err",
        text: e instanceof Error ? e.message : "Could not complete payment",
      });
    } finally {
      setPaying(false);
    }
  }

  const kpis =
    role === "builder"
      ? [
          { label: "Total Revenue", val: lifetimeRevNum, prefix: "$", dec: 2, sub: "All customer payments received" },
          { label: "Kept by Seller", val: lifetimeSellerNum, prefix: "$", dec: 2, sub: "80% operating cashflow" },
          { label: "Paid to Backers", val: lifetimeBackersNum, prefix: "$", dec: 2, sub: "20% automatic repayments", accent: true },
          { label: "Total Sales", val: lifetimeCallsNum, prefix: "", dec: 0, sub: "Verified live settlements" },
        ]
      : [
          { label: "Paid to Backers", val: lifetimeBackersNum, prefix: "$", dec: 2, sub: "Cumulative pro-rata yield", accent: true },
          { label: "Capital Funded", val: totalDeployedNum, prefix: "$", dec: 2, sub: "Total USDC backed across notes" },
          { label: "Active Take Rate", val: 20, prefix: "", suffix: "%", dec: 0, sub: "Automatic slice per sale" },
          { label: "Notes Repaid", val: vault ? vault.stats.notesRepaid : 1, prefix: "", dec: 0, sub: "Completed full-cap rounds" },
        ];

  return (
    <div className="pb-20">
      <PageHead
        title="Overview"
        sub={
          role === "builder"
            ? "Builder workspace · Automatic 80/20 revenue split active on Stellar Testnet"
            : "Backer workspace · Track automatic 20% repayments and claimable USDC"
        }
        right={
          <>
            <div className="inline-flex items-center rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] p-1">
              {(
                [
                  ["builder", "Builder", Building2],
                  ["backer", "Backer", Coins],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = role === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchRole(id)}
                    className={
                      "relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors " +
                      (active ? "text-white" : "text-[var(--grey)] hover:text-[var(--ink)]")
                    }
                  >
                    {active && (
                      <motion.span
                        layoutId="overview-role-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#0f1110]"
                      />
                    )}
                    <Icon size={13} className="relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            <Link
              href="/app/notes"
              className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--surface)] px-4 text-[13px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              {role === "builder" ? "Create Note" : "Fund / Claim"}
            </Link>

            <button
              type="button"
              onClick={sendLivePayment}
              disabled={paying}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#d5f518] px-4.5 text-[13px] font-semibold text-[#0d0e0d] transition-all hover:bg-[#c5e800] active:scale-[0.98] disabled:opacity-70"
            >
              {paying ? <Loader2 size={14} className="animate-spin" /> : <Send size={13.5} />}
              {paying ? "Settling $1.00..." : "Send $1.00 API Payment"}
            </button>
          </>
        }
      />

      <div className="wrap mt-7 space-y-6">
        {error && (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] text-[#991b1b]">
            Connection notice: {error}
          </div>
        )}

        {/* Vault Switcher & Connected Wallet Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] bg-[var(--surface)] px-4 py-3 shadow-[0_2px_12px_rgba(10,18,14,0.03)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              <Layers size={13} className="text-[var(--emerald-text)]" /> Factory Vaults ({vaults.length || "..."})
            </span>
            {vaults.map((v, idx) => {
              const active = vault?.id === v.id;
              const isMine = Boolean(wallet.address && v.seller === wallet.address);
              const hasFunding = v.notes.some((n) => n.status === "Funding");
              const label = isMine
                ? "My Vault"
                : idx === 0
                  ? "Primary x402"
                  : hasFunding
                    ? "Funding Open"
                    : `Vault ${idx + 1}`;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVaultId(v.id)}
                  className={
                    "mono inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors " +
                    (active
                      ? "border-[#0f1110] bg-[#0f1110] text-[#d5f518]"
                      : "border-[var(--hair)] bg-[var(--surface-soft)] text-[var(--grey)] hover:border-[var(--ink)] hover:text-[var(--ink)]")
                  }
                >
                  {(isMine || hasFunding) && (
                    <span className={"h-1.5 w-1.5 rounded-full " + (isMine ? "bg-[#d5f518]" : "bg-[#10b981]")} />
                  )}
                  <span>{label}</span>
                  <span className="opacity-70">{short(v.id, 4, 4)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {wallet.address ? (
              <>
                <button
                  type="button"
                  onClick={wallet.openModal}
                  className="mono inline-flex items-center gap-1.5 rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] px-3 py-1 text-[11.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  <Wallet size={12} className="text-[var(--emerald-text)]" />
                  {walletBal ? `$${Number(walletBal.usdc).toFixed(2)} USDC` : short(wallet.address, 4, 4)}
                </button>
                {!myVault && (
                  <Link
                    href="/app/notes?tab=issue"
                    className="inline-flex items-center gap-1 rounded-full bg-[#07382b] px-3 py-1 text-[12px] font-semibold text-[#d5f518] transition-colors hover:bg-[#0f1110]"
                  >
                    <Plus size={12.5} /> Deploy My Vault
                  </Link>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={wallet.openModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ink)] bg-[var(--surface)] px-3.5 py-1 text-[12px] font-semibold text-[var(--ink)] transition-colors hover:bg-[#0f1110] hover:text-[#d5f518]"
              >
                <Wallet size={12.5} /> Connect Wallet to Deploy or Back
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {kpis.map((k, idx) => (
            <motion.div
              key={role + "-" + k.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-5 shadow-[0_2px_12px_rgba(10,18,14,0.03)] transition-colors hover:border-[var(--muted)]"
            >
              <p className="text-[12.5px] font-medium text-[var(--grey)]">{k.label}</p>
              <p
                className={
                  "mt-2 text-[26px] font-bold tracking-tight md:text-[30px] " +
                  (k.accent ? "text-[var(--emerald-text)]" : "text-[var(--ink)]")
                }
              >
                {data ? (
                  <AnimatedNumber value={k.val} prefix={k.prefix} suffix={k.suffix ?? ""} decimals={k.dec} />
                ) : (
                  "..."
                )}
              </p>
              <p className="mt-1 text-[12px] text-[var(--muted)]">{k.sub}</p>
            </motion.div>
          ))}
        </div>

        <AnimatePresence>
          {(paying || payNotice) && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              className={
                "rounded-2xl border px-5 py-4 " +
                (payNotice?.kind === "err"
                  ? "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                  : "border-[#10b981]/35 bg-[#0f1110] text-white shadow-lg")
              }
            >
              {paying ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Loader2 size={16} className="animate-spin text-[#d5f518]" />
                    <span className="text-[13.5px] font-semibold">
                      Settling $1.00 USDC payment on Stellar Testnet &amp; splitting 80% / 20%...
                    </span>
                  </div>
                  <span className="mono text-[11.5px] text-[#6ee7b7]">Soroban sync()</span>
                </div>
              ) : payNotice?.kind === "ok" ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981]/20 px-3 py-1 text-[12px] font-semibold text-[#6ee7b7]">
                      <CheckCircle2 size={14} /> Settled $1.00 USDC
                    </span>
                    <ArrowRight size={14} className="text-[#8b9890]" />
                    <span className="mono font-semibold text-white">+{payNotice.toSeller} Seller (80%)</span>
                    <span className="text-[#8b9890]">&middot;</span>
                    <span className="mono font-semibold text-[#d5f518]">+{payNotice.toBackers} Backers (20%)</span>
                  </div>
                  {payNotice.tx && (
                    <a
                      href={txUrl(payNotice.tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="mono inline-flex items-center gap-1 text-[12px] font-semibold text-[#6ee7b7] hover:underline"
                    >
                      Stellar Expert ({short(payNotice.tx, 6, 4)}) <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-[13.5px] font-medium">{payNotice?.text}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {openFundingOffer && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#10b981]/35 bg-[#ecfdf5] px-5 py-4 text-[#065f46]">
            <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
              <span className="live-dot" />
              <span>
                <strong>Open Funding Round Live:</strong> Vault{" "}
                <span className="mono font-semibold">{short(openFundingOffer.vault.id, 5, 4)}</span> Note #
                {openFundingOffer.note.id}:{" "}
                <strong>{"$" + usdc(openFundingOffer.note.raised, 0)}</strong> /{" "}
                <strong>{"$" + usdc(openFundingOffer.note.raiseTarget, 0)} USDC</strong> raised (
                {openFundingOffer.note.stageCount} staged escrow tranches)
              </span>
            </div>
            <Link
              href="/app/notes"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#07382b] px-4 py-2 text-[12.5px] font-semibold text-[#d5f518] transition-colors hover:bg-[#0f1110]"
            >
              Fund or Issue Note <ArrowUpRight size={14} />
            </Link>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <RevenueSplitChart
              notes={allNotes}
              activity={vaultActivity}
              liveRevenue={lifetimeRevNum}
              liveToSeller={lifetimeSellerNum}
              liveToBackers={lifetimeBackersNum}
            />

            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[16px] font-bold tracking-tight text-[var(--ink)]">
                  Funding Notes ({filteredNotes.length})
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] p-0.5">
                    {(
                      [
                        ["all", "All"],
                        ["repaying", "Active"],
                        ["closed", "Closed"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setNoteFilter(id)}
                        className={
                          "relative rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors " +
                          (noteFilter === id ? "text-white" : "text-[var(--grey)] hover:text-[var(--ink)]")
                        }
                      >
                        {noteFilter === id && (
                          <motion.span
                            layoutId="note-filter-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#0f1110]"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search note..."
                      className="h-8 w-[140px] rounded-full border border-[var(--hair)] bg-[var(--surface)] pl-8 pr-3 text-[12px] text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setSortBy((s) => (s === "newest" ? "cap" : "newest"))}
                    className="h-8 rounded-full border border-[var(--hair)] bg-[var(--surface)] px-3 text-[11.5px] font-semibold text-[var(--grey)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  >
                    Sort: {sortBy === "newest" ? "Newest" : "Highest Cap"}
                  </button>
                </div>
              </div>

              {!data && (
                <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-6 text-[14px] text-[var(--grey)]">
                  Loading live funding notes from Stellar Testnet...
                </div>
              )}

              {filteredNotes.map((n, idx) => {
                const pct = Math.min(100, Math.round(n.progressBps / 100));
                const takePct = Math.round(n.takeRateBps / 100);
                const isOpen = expandedNote === n.id;
                const selfPaid = Number(n.selfPaidRevenue) / 1e7;

                return (
                  <motion.div
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.03 }}
                    className="overflow-hidden rounded-2xl border border-[var(--hair)] bg-[var(--surface)] shadow-[0_2px_12px_rgba(10,18,14,0.03)] transition-colors hover:border-[var(--muted)]"
                  >
                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15.5px] font-bold text-[var(--ink)]">Note #{n.id}</span>
                          <StatusPill status={n.status} />
                          {n.stageCount > 1 && (
                            <span className="mono inline-flex items-center gap-1 rounded-full border border-[#10b981]/30 bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065f46]">
                              Stage {n.stagesReleased}/{n.stageCount}
                              {Number(n.principalLocked) > 0 ? " · $" + usdc(n.principalLocked, 0) + " locked" : ""}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href="/app/notes"
                            className="rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                          >
                            {n.status === "Funding" ? "Fund Note" : role === "backer" ? "Claim Yield" : "Manage"}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setExpandedNote(isOpen ? null : n.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--grey)] hover:bg-[var(--surface-soft)]"
                            aria-label="Toggle note details"
                          >
                            <ChevronDown size={15} className={"transition-transform duration-200 " + (isOpen ? "rotate-180" : "")} />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-[13.5px] text-[var(--grey)]">
                        Raised <strong className="text-[var(--ink)]">{"$" + usdc(n.raiseTarget, 0)}</strong> &middot; Repaying{" "}
                        <strong className="text-[var(--ink)]">{"$" + usdc(n.repayCap, 0)} cap</strong> &middot; {takePct}% of each sale goes to backers
                      </p>

                      {n.stageCount > 1 && (
                        <div className="mt-3.5 rounded-xl border border-[var(--hair)] bg-[var(--surface-soft)] px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                            <span className="mono font-semibold text-[var(--ink)]">
                              Staged Escrow ({n.stagesReleased} of {n.stageCount} unlocked)
                            </span>
                            <span className="tnum text-[var(--grey)]">
                              {"$" + usdc(n.principalReleased, 0)} released &middot;{" "}
                              {Number(n.principalReturned) > 0
                                ? "$" + usdc(n.principalReturned, 0) + " returned to backers"
                                : "$" + usdc(n.principalLocked, 0) + " locked"}
                            </span>
                          </div>
                          <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n.stageCount}, minmax(0, 1fr))` }}>
                            {Array.from({ length: n.stageCount }, (_, i) => {
                              const released = i < n.stagesReleased;
                              return (
                                <span
                                  key={i}
                                  className={
                                    "h-1.5 rounded-full transition-colors " +
                                    (released ? "bg-[#07382b]" : "bg-[#d1d8d3]")
                                  }
                                  title={`Stage ${i + 1}: ${released ? "Released" : "Locked in escrow"}`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="tnum font-semibold text-[var(--ink)]">
                            {"$" + usdc(n.repaid)}{" "}
                            <span className="font-normal text-[var(--muted)]">of {"$" + usdc(n.repayCap)} repaid</span>
                          </span>
                          <span className="mono font-semibold text-[var(--emerald-text)]">{pct}%</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: Math.max(pct, n.repaid !== "0" ? 3 : 0) + "%" }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full rounded-full bg-[#10b981]"
                          />
                        </div>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface-soft)]"
                        >
                          <div className="grid grid-cols-2 gap-3 p-4 text-[12.5px] sm:grid-cols-4">
                            <div>
                              <p className="text-[var(--muted)]">Total Sales</p>
                              <p className="tnum mt-0.5 font-semibold text-[var(--ink)]">
                                {n.paymentCount} calls ({"$" + usdc(n.revenueTotal)})
                              </p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Unique Payers</p>
                              <p className="tnum mt-0.5 font-semibold text-[var(--ink)]">{n.distinctPayers} distinct</p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Staged Principal</p>
                              <p className="tnum mt-0.5 font-semibold text-[var(--ink)]">
                                {n.stageCount > 1
                                  ? `${n.stagesReleased}/${n.stageCount} · $${usdc(n.principalLocked, 0)} locked`
                                  : "1/1 · Upfront"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Self-Paid Check</p>
                              <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
                                {selfPaid > 0 ? (
                                  <>
                                    <ShieldAlert size={13} className="text-[#d97706]" /> {"$" + usdc(n.selfPaidRevenue)}
                                  </>
                                ) : (
                                  <>
                                    <ShieldCheck size={13} className="text-[#10b981]" /> Clean ($0)
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}

              {data && filteredNotes.length === 0 && (
                <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-6 text-center text-[13.5px] text-[var(--grey)]">
                  No funding notes match your current filter.
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-5 shadow-[0_2px_12px_rgba(10,18,14,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold tracking-tight text-[var(--ink)]">Recent Payments</h2>
                <Link href="/app/activity" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--emerald-text)] hover:underline">
                  View all <ArrowUpRight size={13} />
                </Link>
              </div>

              <div className="mt-3 divide-y divide-[var(--hair)]">
                <AnimatePresence initial={false}>
                  {recentPayments.map((a, i) => (
                    <motion.div
                      key={a.txHash + i}
                      layout
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex items-center justify-between gap-3 py-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold capitalize text-[var(--ink)]">
                          {a.amount ? "$" + usdc(a.amount) + " " : ""}
                          {a.kind.replaceAll("_", " ")}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                          {a.toBackers !== null
                            ? "+$" + usdc(a.toSeller) + " seller · +$" + usdc(a.toBackers) + " backers"
                            : fmtTime(a.at)}
                        </p>
                      </div>
                      <a
                        href={txUrl(a.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="mono inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--surface-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--emerald-text)] hover:underline"
                      >
                        {short(a.txHash, 5, 4)} <ArrowUpRight size={11} />
                      </a>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {!data && <p className="py-4 text-[13.5px] text-[var(--grey)]">Loading live payments...</p>}
                {data && recentPayments.length === 0 && (
                  <p className="py-4 text-[13.5px] text-[var(--grey)]">
                    {isPrimaryVault
                      ? 'Click "Send $1.00 API Payment" above to record a live settlement.'
                      : "No x402 revenue settlements on this vault yet. Connect an endpoint in SDK Studio or fund its open note."}
                  </p>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[var(--hair)] bg-[var(--surface)] shadow-[0_2px_12px_rgba(10,18,14,0.03)]">
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {safeguards?.routing.status === "diverted" ? (
                      <ShieldAlert size={16} className="text-[#ef4444]" />
                    ) : (
                      <ShieldCheck size={16} className="text-[#10b981]" />
                    )}
                    <h2 className="text-[15px] font-bold tracking-tight text-[var(--ink)]">
                      Underwriting &amp; Routing Guard
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {isPrimaryVault && safeguards && (
                      <span
                        className={
                          "mono rounded-full px-2.5 py-0.5 text-[11.5px] font-bold " +
                          (safeguards.routing.status === "diverted"
                            ? "bg-[#fef2f2] text-[#b91c1c]"
                            : "bg-[#ecfdf5] text-[#065f46]")
                        }
                      >
                        Grade {safeguards.grade} &middot; {safeguards.score}/100
                      </span>
                    )}
                    {isPrimaryVault && (
                      <button
                        type="button"
                        onClick={() => loadSafeguards(false)}
                        disabled={safeguardsBusy}
                        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                        aria-label="Re-run live safeguards audit"
                      >
                        <RefreshCw size={13} className={safeguardsBusy ? "animate-spin" : ""} />
                      </button>
                    )}
                  </div>
                </div>

                {isPrimaryVault ? (
                  safeguards ? (
                  <>
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-[12px]">
                      <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface-soft)] p-3">
                        <p className="text-[var(--muted)]">x402 payTo Binding</p>
                        <p
                          className={
                            "mt-1 font-semibold " +
                            (safeguards.routing.status === "diverted"
                              ? "text-[#ef4444]"
                              : "text-[var(--emerald-text)]")
                          }
                        >
                          {safeguards.routing.status === "verified"
                            ? "Verified on Vault"
                            : safeguards.routing.status === "diverted"
                              ? "Diversion Detected!"
                              : "Probing..."}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface-soft)] p-3">
                        <p className="text-[var(--muted)]">1-Hop Sybil Scan</p>
                        <p
                          className={
                            "mt-1 font-semibold " +
                            (safeguards.sybil.status === "warning"
                              ? "text-[#d97706]"
                              : "text-[var(--emerald-text)]")
                          }
                        >
                          {safeguards.sybil.status === "warning"
                            ? safeguards.sybil.flaggedSybilPayers.length + " Flagged"
                            : "Clean (0 Seller-Funded)"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSafeguardsOpen((o) => !o)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--grey)] hover:text-[var(--ink)]"
                      >
                        {safeguardsOpen ? "Hide breakdown" : "Inspect 5 trust signals"}
                        <ChevronDown
                          size={13}
                          className={"transition-transform duration-200 " + (safeguardsOpen ? "rotate-180" : "")}
                        />
                      </button>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            loadSafeguards(safeguards.routing.status !== "diverted")
                          }
                          disabled={safeguardsBusy}
                          className="mono text-[11px] font-semibold text-[#d97706] hover:underline"
                        >
                          {safeguards.routing.status === "diverted"
                            ? "Restore Normal"
                            : "Simulate Diversion"}
                        </button>
                        <a
                          href="/.well-known/accrua-x402.json"
                          target="_blank"
                          rel="noreferrer"
                          className="mono inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--emerald-text)] hover:underline"
                        >
                          Manifest <ExternalLink size={10} />
                        </a>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-[12.5px] text-[var(--grey)]">
                    Verifying live HTTP 402 payTo destination &amp; Horizon 1-hop payer provenance...
                  </p>
                )) : (
                  <div className="mt-3 space-y-2.5 text-[12.5px] text-[var(--grey)]">
                    <p>
                      Viewing Factory Vault <span className="mono font-semibold text-[var(--ink)]">{short(vault?.id, 6, 4)}</span>. Bind your HTTPS API endpoint and commit its SHA-256 on-chain to enable automatic x402 routing verification.
                    </p>
                    <Link
                      href="/app/integrate"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1110] px-3.5 py-1.5 text-[12px] font-semibold text-[#d5f518]"
                    >
                      Bind Endpoint in SDK Studio <ArrowUpRight size={12.5} />
                    </Link>
                  </div>
                )}
              </div>

              <AnimatePresence initial={false}>
                {isPrimaryVault && safeguardsOpen && safeguards && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24 }}
                    className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface-soft)]"
                  >
                    <div className="space-y-2.5 p-4 text-[12px]">
                      {safeguards.factors.map((f) => (
                        <div key={f.key} className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--ink)]">{f.label}</p>
                            <p className="text-[11.5px] text-[var(--muted)]">{f.detail}</p>
                          </div>
                          <span
                            className={
                              "mono shrink-0 font-semibold " +
                              (f.status === "pass"
                                ? "text-[var(--emerald-text)]"
                                : f.status === "fail"
                                  ? "text-[#ef4444]"
                                  : "text-[#d97706]")
                            }
                          >
                            {f.score}/{f.max}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[var(--hair)] bg-[var(--surface)]">
              <button
                type="button"
                onClick={() => setVerifyOpen((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-[var(--surface-soft)]"
              >
                <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink)]">
                  <ShieldCheck size={16} className="text-[#10b981]" />
                  On-Chain Verification (Stellar Testnet)
                </span>
                <ChevronDown size={16} className={"text-[var(--grey)] transition-transform duration-200 " + (verifyOpen ? "rotate-180" : "")} />
              </button>

              <AnimatePresence initial={false}>
                {verifyOpen && vault && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24 }}
                    className="overflow-hidden border-t border-[var(--hair)] bg-[var(--surface-soft)]"
                  >
                    <div className="space-y-2.5 p-5 text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Factory Contract</span>
                        <a href={contractUrl(data!.factory.id)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(data!.factory.id, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Revenue Vault</span>
                        <a href={contractUrl(vault.id)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(vault.id, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Seller Account</span>
                        <a href={accountUrl(vault.seller)} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 font-semibold text-[var(--emerald-text)]">
                          {short(vault.seller, 6, 5)} <ExternalLink size={11} />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)]">Current Ledger</span>
                        <span className="mono font-semibold text-[var(--ink)]">#{data!.ledger.toLocaleString()}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
