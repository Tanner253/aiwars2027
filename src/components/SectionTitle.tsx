// Section heading: a blue bracket mark and kicker, the title in heavy italic capitals, then a row of
// slanted dashes.
export function BracketMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="26" height="20" viewBox="0 0 26 20" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
      <path d="M2 2.5H11V17.5H2M11 10H24" />
    </svg>
  );
}

export default function SectionTitle({
  kicker,
  title,
  aside,
  id,
}: {
  kicker: string;
  title: React.ReactNode;
  aside?: React.ReactNode;
  id?: string;
  dark?: boolean;
}) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 font-narrow text-[14px] font-bold uppercase tracking-[0.14em] text-sky">
          <BracketMark />
          {kicker}
        </div>
        <h2 id={id} className="mt-2 font-display text-[clamp(38px,6vw,78px)] font-black leading-[0.9] tracking-[-0.01em]">
          {title}
        </h2>
        <div aria-hidden="true" className="dashes ml-2 mt-5 !h-2 w-44 max-w-full" />
      </div>
      {aside}
    </div>
  );
}
