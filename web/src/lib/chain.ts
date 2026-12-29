import "server-only";
import { contract, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import {
  FACTORY_ID,
  NETWORK_PASSPHRASE,
  RPC_URL,
  USDC_SAC_ID,
  VAULT_ID,
} from "./config";

export type NoteStatusName =
  | "Funding"
  | "Repaying"
  | "Repaid"
  | "Cancelled"
  | "Expired"
  | "Delinquent"
  | "Defaulted";

const STATUS: NoteStatusName[] = [
  "Funding",
  "Repaying",
  "Repaid",
  "Cancelled",
  "Expired",
  "Delinquent",
  "Defaulted",
];

export interface NoteView {
  vault: string;
  id: number;
  status: NoteStatusName;
  raiseTarget: string;
  raised: string;
  capBps: number;
  repayCap: string;
  repaid: string;
  takeRateBps: number;
  fundingDeadline: number;
  termSecs: number;
  openedAt: number;
  filledAt: number;
  closedAt: number;
  backerCount: number;
  totalShares: string;
  revenueTotal: string;
  paymentCount: number;
  distinctPayers: number;
  topPayerAmount: string;
  topPayerShareBps: number;
  directRevenue: string;
  selfPaidRevenue: string;
  secondsSinceLastPayment: number;
  termEndsAt: number;
  progressBps: number;
  stageCount: number;
  stagesReleased: number;
  principalReleased: string;
  principalLocked: string;
  principalReturned: string;
}

export interface VaultView {
  id: string;
  seller: string;
  asset: string;
  noteCount: number;
  activeNote: number | null;
  vaultBalance: string;
  stats: {
    notesOpened: number;
    notesRepaid: number;
    notesDefaulted: number;
    lifetimeRevenue: string;
    lifetimePayments: number;
    lifetimeToSeller: string;
    lifetimeToBackers: string;
  };
  notes: NoteView[];
}

export interface ActivityItem {
  txHash: string;
  ledger: number;
  at: string;
  vault: string;
  kind: string;
  noteId: number | null;
  actor: string | null;
  amount: string | null;
  toBackers: string | null;
  toSeller: string | null;
  repaid: string | null;
}

export interface OverviewData {
  factory: { id: string; vaultCount: number; vaults: string[] };
  vaults: VaultView[];
  activity: ActivityItem[];
  ledger: number;
  fetchedAt: number;
}

const clients = new Map<string, Promise<contract.Client>>();

export function getClient(contractId: string) {
  let c = clients.get(contractId);
  if (!c) {
    c = contract.Client.from({
      contractId,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
    });
    clients.set(contractId, c);
  }
  return c;
}

const s = (v: unknown) => (typeof v === "bigint" ? v.toString() : String(v ?? "0"));
const n = (v: unknown) => (typeof v === "bigint" ? Number(v) : Number(v ?? 0));

function unwrap<T>(r: unknown): T {
  if (r && typeof r === "object" && "value" in (r as Record<string, unknown>) && "isOk" in (r as object)) {
    return (r as { value: T }).value;
  }
  return r as T;
}

async function read<T>(contractId: string, method: string, args?: Record<string, unknown>): Promise<T> {
  const c = await getClient(contractId);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tx = await (c as any)[method](args ?? {});
  return tx.result as T;
}

export async function readNote(vault: string, id: number): Promise<NoteView> {
  const raw = unwrap<Record<string, unknown>>(await read(vault, "get_note", { note_id: id }));
  let t: Record<string, unknown> = {};
  try {
    t = unwrap<Record<string, unknown>>(await read(vault, "transparency", { note_id: id }));
  } catch {
    t = {};
  }
  const repayCap = BigInt(s(raw.repay_cap));
  const repaid = BigInt(s(raw.repaid));
  const progressBps = repayCap > 0n ? Number((repaid * 10000n) / repayCap) : 0;
  return {
    vault,
    id: n(raw.id),
    status: STATUS[n(raw.status)] ?? "Funding",
    raiseTarget: s(raw.raise_target),
    raised: s(raw.raised),
    capBps: n(raw.cap_bps),
    repayCap: repayCap.toString(),
    repaid: repaid.toString(),
    takeRateBps: n(raw.take_rate_bps),
    fundingDeadline: n(raw.funding_deadline),
    termSecs: n(raw.term_secs),
    openedAt: n(raw.opened_at),
    filledAt: n(raw.filled_at),
    closedAt: n(raw.closed_at),
    backerCount: n(raw.backer_count),
    totalShares: s(raw.total_shares),
    revenueTotal: s(raw.revenue_total),
    paymentCount: n(raw.payment_count),
    distinctPayers: n(raw.distinct_payers),
    topPayerAmount: s(raw.top_payer_amount),
    topPayerShareBps: n(t.top_payer_share_bps),
    directRevenue: s(raw.direct_revenue),
    selfPaidRevenue: s(raw.self_paid_revenue),
    secondsSinceLastPayment: n(t.seconds_since_last_payment),
    termEndsAt: n(t.term_ends_at),
    progressBps,
    stageCount: Math.max(1, n(raw.stage_count ?? 1)),
    stagesReleased: n(raw.stages_released ?? 0),
    principalReleased: s(raw.principal_released ?? "0"),
    principalLocked: s(raw.principal_locked ?? "0"),
    principalReturned: s(raw.principal_returned ?? "0"),
  };
}

export async function readVault(vault: string): Promise<VaultView> {
  const [config, noteCount, activeNote, stats, balance] = await Promise.all([
    read<Record<string, unknown>>(vault, "config"),
    read<number>(vault, "note_count"),
    read<number | null>(vault, "active_note"),
    read<Record<string, unknown>>(vault, "seller_stats"),
    read<bigint>(vault, "vault_balance"),
  ]);
  const count = n(noteCount);
  const notes = await Promise.all(
    Array.from({ length: count }, (_, i) => readNote(vault, i + 1)),
  );
  return {
    id: vault,
    seller: String(config.seller),
    asset: String(config.asset),
    noteCount: count,
    activeNote: activeNote === null || activeNote === undefined ? null : n(activeNote),
    vaultBalance: s(balance),
    stats: {
      notesOpened: n(stats.notes_opened),
      notesRepaid: n(stats.notes_repaid),
      notesDefaulted: n(stats.notes_defaulted),
      lifetimeRevenue: s(stats.lifetime_revenue),
      lifetimePayments: n(stats.lifetime_payments),
      lifetimeToSeller: s(stats.lifetime_to_seller),
      lifetimeToBackers: s(stats.lifetime_to_backers),
    },
    notes: notes.reverse(),
  };
}

export async function listVaults(): Promise<string[]> {
  const count = n(await read<number>(FACTORY_ID, "vault_count"));
  const indices: number[] = [];
  // Keep vault reads fast even if many judges deploy vaults: always include
  // index 0 + up to the 9 most recent vaults from the Factory.
  if (count <= 10) {
    for (let i = 0; i < count; i++) indices.push(i);
  } else {
    indices.push(0);
    for (let i = count - 9; i < count; i++) indices.push(i);
  }
  const fetched = await Promise.all(
    indices.map((index) => read<string>(FACTORY_ID, "vault_at", { index }).then(unwrap<string>)),
  );
  const unique = Array.from(new Set(fetched));
  const ordered = unique.filter((id) => id !== VAULT_ID);
  ordered.unshift(VAULT_ID);
  return ordered;
}

const EVENT_START_LEDGER = Number(process.env.EVENT_START_LEDGER ?? 6418272);

function topicName(t: xdr.ScVal): string | null {
  try {
    const v = scValToNative(t);
    return typeof v === "string" ? v : null;
  } catch {
    return null;
  }
}

export async function readActivity(vaults: string[], limit = 60): Promise<ActivityItem[]> {
  if (vaults.length === 0) return [];
  const server = new rpc.Server(RPC_URL);
  const health = await server.getHealth();
  const minLedger = Math.max(EVENT_START_LEDGER, health.oldestLedger + 1);
  const maxLedger = health.latestLedger;
  if (minLedger > maxLedger) return [];

  // Soroban RPC caps each getEvents scan window (~10k ledgers) and max 5 contractIds per filter.
  // Scan backwards from latestLedger in 9,500-ledger slices so fresh settlements & new vaults
  // always surface immediately without silently truncating at older ledgers.
  const WINDOW = 9500;
  const vaultChunks: string[][] = [];
  for (let i = 0; i < vaults.length; i += 5) {
    vaultChunks.push(vaults.slice(i, i + 5));
  }

  const slices: { startLedger: number; endLedger?: number }[] = [];
  for (let end = maxLedger; end >= minLedger; end -= WINDOW) {
    const start = Math.max(minLedger, end - WINDOW + 1);
    slices.push({
      startLedger: start,
      ...(end < maxLedger ? { endLedger: end } : {}),
    });
  }

  const seen = new Set<string>();
  const items: ActivityItem[] = [];

  // Fetch in parallel batches of 4 slices, newest first, stopping once we have enough events
  // (or after covering the full retention window back to EVENT_START_LEDGER).
  for (let b = 0; b < slices.length; b += 4) {
    const batch = slices.slice(b, b + 4);
    const batchResults = await Promise.all(
      batch.flatMap((slice) =>
        vaultChunks.map((contractIds) =>
          server
            .getEvents({
              startLedger: slice.startLedger,
              ...(slice.endLedger ? { endLedger: slice.endLedger } : {}),
              filters: [{ type: "contract" as const, contractIds }],
              limit: 200,
            })
            .catch(() => ({ events: [] as rpc.Api.EventResponse[] })),
        ),
      ),
    );

    for (const res of batchResults) {
      for (const e of res.events) {
        const topics = e.topic.map(topicName);
        const kind = topics[0] ?? "event";
        let data: unknown = null;
        try {
          data = scValToNative(e.value);
        } catch {
          data = null;
        }
        const d = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
        const noteFromTopic = e.topic.length > 1 ? safeNum(e.topic[1]) : null;
        const vaultId =
          typeof e.contractId === "string"
            ? e.contractId
            : e.contractId?.contractId() ?? vaults[0];
        const dedupeKey = `${e.id ?? ""}:${e.txHash}:${e.ledger}:${kind}:${noteFromTopic ?? ""}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        items.push({
          txHash: e.txHash,
          ledger: e.ledger,
          at: e.ledgerClosedAt,
          vault: vaultId,
          kind,
          noteId: noteFromTopic ?? (d.note_id !== undefined ? n(d.note_id) : null),
          actor: pickActor(topics, d),
          amount: pickAmount(kind, d),
          toBackers: d.to_backers !== undefined ? s(d.to_backers) : null,
          toSeller: d.to_seller !== undefined ? s(d.to_seller) : null,
          repaid: d.repaid !== undefined ? s(d.repaid) : null,
        });
      }
    }

    if (items.length >= limit) break;
  }

  items.sort((a, b) => b.ledger - a.ledger || Date.parse(b.at) - Date.parse(a.at));
  return items.slice(0, limit);
}

function safeNum(t: xdr.ScVal): number | null {
  try {
    const v = scValToNative(t);
    if (typeof v === "number") return v;
    if (typeof v === "bigint") return Number(v);
    return null;
  } catch {
    return null;
  }
}

function pickActor(topics: (string | null)[], d: Record<string, unknown>): string | null {
  for (const k of ["payer", "backer", "seller", "from"]) {
    if (typeof d[k] === "string") return d[k] as string;
  }
  for (let i = 1; i < topics.length; i++) {
    const t = topics[i];
    if (typeof t === "string" && (t.startsWith("G") || t.startsWith("C"))) return t;
  }
  return null;
}

function pickAmount(kind: string, d: Record<string, unknown>): string | null {
  if (d.amount !== undefined) return s(d.amount);
  if (kind === "note_filled" && d.advance !== undefined) return s(d.advance);
  if (d.raise_target !== undefined) return s(d.raise_target);
  if (d.raised !== undefined) return s(d.raised);
  if (d.shares !== undefined) return s(d.shares);
  if (d.repaid !== undefined) return s(d.repaid);
  return null;
}

export async function tokenBalance(holder: string): Promise<string> {
  const c = await getClient(USDC_SAC_ID);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tx = await (c as any).balance({ id: holder });
  return s(tx.result);
}

let cache: { at: number; data: OverviewData } | null = null;

export async function readOverview(maxAgeMs = 4000): Promise<OverviewData> {
  if (cache && Date.now() - cache.at < maxAgeMs) return cache.data;
  const vaults = await listVaults();
  const [views, activity, latest] = await Promise.all([
    Promise.all(vaults.map(readVault)),
    readActivity(vaults),
    new rpc.Server(RPC_URL).getLatestLedger(),
  ]);
  const data: OverviewData = {
    factory: { id: FACTORY_ID, vaultCount: vaults.length, vaults },
    vaults: views,
    activity,
    ledger: latest.sequence,
    fetchedAt: Date.now(),
  };
  cache = { at: Date.now(), data };
  return data;
}

export function clearOverviewCache() {
  cache = null;
}
