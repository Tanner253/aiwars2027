import { BracketMark } from "./SectionTitle";
import { Wrap } from "./ui";

// Top of every inner page: a big title, a violet slab on the right with a faint grid, and ranked bars in the corner.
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
        <div className="absolute inset-y-0 right-0 w-[26%] min-w-[160px] opacity-70" style={{ background: `linear-gradient(90deg, transparent, ${accent})` }} />
        <div className="absolute inset-y-0 right-[26%] w-1 bg-sky/50 max-[640px]:hidden" />
        <svg viewBox="0 0 240 200" className={`absolute right-[8%] bottom-6 w-[260px] text-sky/50 ${aside ? "hidden" : "hidden md:block"}`} fill="currentColor" aria-hidden="true">
          {[220, 170, 130, 90].map((w, i) => (
            <rect key={i} x={240 - w} y={10 + i * 48} width={w} height="34" rx="4" opacity={1 - i * 0.2} />
          ))}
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
