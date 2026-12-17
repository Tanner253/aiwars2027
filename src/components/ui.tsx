// Small shared building blocks for the selection-night look. Use these instead of one-off styles.

// Page-width container used by every section.
export function Wrap({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

// Corner tab: a small notch in a card's top corner, like a bracket slot's seed tab. Parent must be `relative`.
export function Pylon({ color = "var(--color-royal)" }: { color?: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-b-2 border-l-2 border-edge"
      style={{ background: color }}
    />
  );
}

// Pulsing "live" dot.
export function LiveDot({ color = "var(--color-sky)" }: { color?: string }) {
  return <span aria-hidden="true" className="inline-block h-2.5 w-2.5 animate-pulse-dot rounded-full" style={{ background: color }} />;
}

// Small uppercase label used above numbers.
export function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`font-narrow text-[12px] font-bold uppercase tracking-[0.08em] ${className}`}>{children}</div>;
}

// Stat card. tone picks the fill: card (black plate), ink (deeper black, blue numbers), hoop (royal),
// volt (white plate, black text), cobalt (deep royal).
const TONES = {
  card: { box: "bg-plate text-snow", value: "", label: "text-fog" },
  ink: { box: "bg-night-2 text-snow", value: "text-sky", label: "text-fog" },
  hoop: { box: "bg-royal text-snow", value: "", label: "text-snow/75" },
  volt: { box: "bg-snow text-night", value: "", label: "text-night/60" },
  cobalt: { box: "bg-royal-2 text-snow", value: "", label: "text-snow/75" },
} as const;
export type Tone = keyof typeof TONES;

export function StatBlock({
  label,
  value,
  sub,
  tone = "card",
  className = "",
  valueClass = "text-[clamp(28px,4vw,44px)]",
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: Tone;
  className?: string;
  valueClass?: string;
}) {
  const t = TONES[tone];
  return (
    <div className={`relative overflow-hidden rounded-lg border border-edge p-4 shadow-hard ${t.box} ${className}`}>
      <Label className={t.label}>{label}</Label>
      <div className={`mt-1 font-display font-black leading-tight tracking-[-0.01em] tabular-nums ${t.value} ${valueClass}`}>{value}</div>
      {sub && <div className="mt-1 font-narrow text-sm font-bold uppercase tracking-[0.06em] opacity-80">{sub}</div>}
    </div>
  );
}

// Segmented control (Table | Cards, Past | Upcoming …).
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { v: T; l: React.ReactNode }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-edge bg-plate p-1 shadow-hard-sm">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          aria-pressed={value === o.v}
          className={`rounded px-4 py-1.5 font-narrow text-sm font-bold uppercase tracking-[0.08em] transition sm:px-6 ${
            value === o.v ? "bg-royal text-snow" : "text-fog hover:bg-plate-2 hover:text-snow"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

// A slot chip in the bracket style: a small boxed label, e.g. kickers and info chips.
export function Chip({ children, tone = "card", className = "" }: { children: React.ReactNode; tone?: "card" | "ink" | "volt" | "hoop"; className?: string }) {
  const t = { card: "border-edge bg-plate text-snow", ink: "border-royal bg-royal text-snow", volt: "border-snow bg-snow text-night", hoop: "border-royal bg-royal text-snow" }[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 font-narrow text-[13px] font-bold uppercase tracking-[0.08em] ${t} ${className}`}>
      {children}
    </span>
  );
}

// A side note: italic narrow capitals in grey.
export function Note({ children, className = "", color = "var(--color-fog)" }: { children: React.ReactNode; className?: string; color?: string }) {
  return (
    <span className={`inline-block font-hand text-lg leading-tight ${className}`} style={{ color }}>
      {children}
    </span>
  );
}
