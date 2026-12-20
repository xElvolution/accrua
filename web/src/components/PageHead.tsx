export function PageHead({
  eyebrow,
  title,
  accent,
  sub,
  right,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <section className="pt-10 md:pt-14">
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="h-display mt-4 text-[38px] sm:text-[48px] md:text-[58px]">
              {title}{" "}
              {accent && <span className="mark">{accent}</span>}
            </h1>
            <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-[var(--grey)] md:text-[16.5px]">
              {sub}
            </p>
          </div>
          {right && <div className="shrink-0">{right}</div>}
        </div>
      </div>
    </section>
  );
}
