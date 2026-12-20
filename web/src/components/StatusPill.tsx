const STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  Funding: { bg: "bg-[#ecfdf5] border-[#a7f3d0]", text: "text-[#065f46]", dot: "bg-[#10b981]" },
  Repaying: { bg: "bg-[#f2fbe0] border-[#d5f518]", text: "text-[#14432a]", dot: "bg-[#116b45]" },
  Repaid: { bg: "bg-[#eff6ff] border-[#bfdbfe]", text: "text-[#1e40af]", dot: "bg-[#3b82f6]" },
  Delinquent: { bg: "bg-[#fffbeb] border-[#fde68a]", text: "text-[#92400e]", dot: "bg-[#f59e0b]" },
  Defaulted: { bg: "bg-[#fef2f2] border-[#fecaca]", text: "text-[#991b1b]", dot: "bg-[#ef4444]" },
  Cancelled: { bg: "bg-[#f3f4f6] border-[#e5e7eb]", text: "text-[#4b5563]", dot: "bg-[#9ca3af]" },
};

export function StatusPill({ status, dark }: { status: string; dark?: boolean }) {
  if (dark) {
    const darkColors: Record<string, string> = {
      Funding: "bg-[#10b981]/15 text-[#6ee7b7] border-[#10b981]/30",
      Repaying: "bg-[#d5f518]/15 text-[#d5f518] border-[#d5f518]/30",
      Repaid: "bg-[#3b82f6]/15 text-[#93c5fd] border-[#3b82f6]/30",
      Delinquent: "bg-[#f59e0b]/15 text-[#fcd34d] border-[#f59e0b]/30",
      Defaulted: "bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/30",
      Cancelled: "bg-white/10 text-[#a6b4ac] border-white/15",
    };
    const cls = darkColors[status] ?? "bg-white/10 text-[#a6b4ac] border-white/15";
    return (
      <span className={"mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] " + cls}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {status}
      </span>
    );
  }

  const s = STYLES[status] ?? STYLES.Cancelled;
  return (
    <span className={"mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] " + s.bg + " " + s.text}>
      <span className={"h-1.5 w-1.5 rounded-full " + s.dot} />
      {status}
    </span>
  );
}
