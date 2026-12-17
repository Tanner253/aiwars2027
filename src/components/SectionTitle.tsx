// Section heading: a prompt mark and kicker, the title in angular capitals, then a loading bar of
// blocks.
export function BracketMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="26" height="20" viewBox="0 0 26 20" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l7 7-7 7" />
      <path d="M14 17h10" />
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
        <h2 id={id} className="mt-2 font-display text-[clamp(34px,5.4vw,72px)] leading-[0.95] tracking-[-0.02em]">
          {title}
        </h2>
        <div aria-hidden="true" className="dashes mt-5 !h-2 w-44 max-w-full" />
      </div>
      {aside}
    </div>
  );
}
