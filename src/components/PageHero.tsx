import { BracketMark } from "./SectionTitle";
import { Wrap } from "./ui";

// Top of every inner page: a big italic title, a slanted colour slab and a blue bracket in the corner.
const ACCENTS = {
  hoop: "var(--color-royal)",
  volt: "var(--color-royal-2)",
  cobalt: "var(--color-royal)",
} as const;

export default function PageHero({
  variant = "volt",
  kicker,
  title,
  subtitle,
  children,
  aside,
  titleClass = "text-[clamp(52px,9.5vw,132px)]",
}: {
  variant?: keyof typeof ACCENTS;
  kicker?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  titleClass?: string;
}) {
  const accent = ACCENTS[variant];
  return (
    <section className="relative overflow-hidden border-b border-edge">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-10 h-[120%] w-[30%] min-w-[220px] -skew-x-[18deg] opacity-80" style={{ background: accent }} />
        <div className="absolute -right-24 -top-10 mr-[calc(30%+18px)] h-[120%] w-5 -skew-x-[18deg] bg-steel/50 max-[640px]:hidden" />
        <svg viewBox="0 0 240 200" className={`absolute right-[8%] bottom-6 w-[280px] text-sky/60 ${aside ? "hidden" : "hidden md:block"}`} fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
          <path d="M0 20H70V70H0M70 45H120M0 130H70V180H0M70 155H120M120 45V155M120 100H200" />
        </svg>
      </div>
      <Wrap className="relative grid gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-w-0">
          {kicker && (
            <div className="flex items-center gap-2.5 font-narrow text-[15px] font-bold uppercase tracking-[0.14em] text-sky">
              <BracketMark />
              {kicker}
            </div>
          )}
          <h1 className={`mt-3 break-words font-display font-black leading-[0.86] tracking-[-0.01em] ${titleClass}`}>{title}</h1>
          {subtitle && <p className="mt-5 max-w-xl text-lg text-fog">{subtitle}</p>}
          {children}
        </div>
        {aside && <div className="relative min-w-0">{aside}</div>}
      </Wrap>
    </section>
  );
}
