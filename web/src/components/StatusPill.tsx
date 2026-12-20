import type { NoteStatusName } from "@/lib/types";

const TONE: Record<NoteStatusName, string> = {
  Funding: "bg-[#efe9fa] text-[#5a3fbf]",
  Repaying: "bg-[#e8e1f8] text-[#4b32a8]",
  Repaid: "bg-[#e3f3ea] text-[#1f7a4a]",
  Cancelled: "bg-[#eceaf0] text-[#5d5963]",
  Expired: "bg-[#eceaf0] text-[#5d5963]",
  Delinquent: "bg-[#fbeedb] text-[#9a5b12]",
  Defaulted: "bg-[#f9e2e2] text-[#a3302f]",
};

export function StatusPill({ status, dark = false }: { status: NoteStatusName; dark?: boolean }) {
  return (
    <span className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium " + (dark ? "bg-white/10 text-white" : TONE[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
