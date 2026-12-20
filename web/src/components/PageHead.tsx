export function PageHead({
  title,
  sub,
  right,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <section className="border-b border-[var(--hair)] bg-[var(--surface)] py-6 md:py-7">
      <div className="wrap flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[var(--ink)] md:text-[26px]">
            {title}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--grey)]">{sub}</p>
        </div>
        {right && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{right}</div>}
      </div>
    </section>
  );
}
