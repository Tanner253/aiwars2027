import type { BadgeKey } from "@/config/voters";

// Small shield-framed glyphs for the 8 Fan Card badges.
const GLYPHS: Record<BadgeKey, React.ReactNode> = {
  // Courtside: a ticket.
  REGISTERED: (
    <>
      <path d="M5 8h14v2.5a1.5 1.5 0 0 0 0 3V16H5v-2.5a1.5 1.5 0 0 0 0-3z" />
      <path d="M14 8v8" strokeDasharray="1.5 1.5" />
    </>
  ),
  // Captain: the "C" patch.
  STANDARD_BEARER: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M14.5 9.5a3.5 3.5 0 1 0 0 5" />
    </>
  ),
  // Die-Hard: a foam finger.
  DIE_HARD: (
    <>
      <path d="M10 18v-6H8.5a1.5 1.5 0 0 1 0-3H10V5.5a1.5 1.5 0 0 1 3 0V9h2.5a1.5 1.5 0 0 1 1.5 1.5V18z" />
    </>
  ),
  // Bracketologist: a bracket.
  BIG_TENT: (
    <>
      <path d="M4 6h4v4H4M4 14h4v4H4M8 8h3v8H8M11 12h3" />
      <path d="M20 6h-4v4h4M20 14h-4v4h4M16 8h-2v8h2" />
    </>
  ),
  // Final Four: a pennant.
  NOMINEE: (
    <>
      <path d="M7 19V5" />
      <path d="M7 6l11 3.5L7 13" />
    </>
  ),
  // Runner-Up: a medal.
  RUNNER_UP: (
    <>
      <circle cx="12" cy="14" r="4" />
      <path d="M9.5 10.5 8 5h3l1 3 1-3h3l-1.5 5.5" />
    </>
  ),
  // Champion: the net, cut down.
  PRESIDENT_ELECT: (
    <>
      <path d="M5 6h14" />
      <path d="M6.5 6 9 18h6l2.5-12" />
      <path d="M9.5 6l3 6-2 6M14.5 6l-3 6 2 6M7.5 11h9" />
    </>
  ),
  MYSTERY: <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.1" />,
};

export default function BadgeIcon({ k, lit, size = 28 }: { k: BadgeKey; lit: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 28" width={size} height={(size * 28) / 24} aria-hidden="true" className={lit ? "" : "opacity-25 grayscale"}>
      <path d="M2 1h20v17c0 4-5 7.5-10 9-5-1.5-10-5-10-9z" fill="var(--color-plate)" stroke="var(--color-snow)" strokeWidth="1.8" />
      <g fill="none" stroke={lit ? "var(--color-sky)" : "var(--color-snow)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[k]}
      </g>
    </svg>
  );
}
