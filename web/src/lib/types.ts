export type NoteStatusName =
  | "Funding"
  | "Repaying"
  | "Repaid"
  | "Cancelled"
  | "Expired"
  | "Delinquent"
  | "Defaulted";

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

export function usdc(v: string | number | null | undefined, digits = 2) {
  if (v === null || v === undefined) return "0";
  const n = Number(v) / 1e7;
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function short(id: string | null | undefined, a = 4, b = 4) {
  if (!id) return "";
  return id.slice(0, a) + "..." + id.slice(-b);
}

export const EXPLORER = "https://stellar.expert/explorer/testnet";
export const txUrl = (h: string) => EXPLORER + "/tx/" + h;
export const contractUrl = (id: string) => EXPLORER + "/contract/" + id;
export const accountUrl = (id: string) => EXPLORER + "/account/" + id;
