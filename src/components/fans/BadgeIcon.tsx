import type { BadgeKey } from "@/config/voters";

// Small hexagonal glyphs for the 8 Fan Card badges.
const GLYPHS: Record<BadgeKey, React.ReactNode> = {
  // Early Access: a pass.
  REGISTERED: (
    <>
      <path d="M5 8h14v2.5a1.5 1.5 0 0 0 0 3V16H5v-2.5a1.5 1.5 0 0 0 0-3z" />
      <path d="M14 8v8" strokeDasharray="1.5 1.5" />
    </>
  ),
  // Main Character: a prompt cursor.
  STANDARD_BEARER: (
    <>
      <rect x="5" y="6" width="14" height="12" rx="2" />
      <path d="M8 10l2.5 2L8 14M12 14h4" />
    </>
  ),
  // True Believer: a line that dips and comes back up.
  DIE_HARD: (
    <>
      <path d="M5 9l4 5 3-3 7 5" />
      <path d="M15 16h4v-4" />
    </>
  ),
  // Ensemble: five dots, one network.
  BIG_TENT: (
    <>
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="6" cy="7" r="1.6" />
      <circle cx="18" cy="7" r="1.6" />
      <circle cx="6" cy="17" r="1.6" />
      <circle cx="18" cy="17" r="1.6" />
      <path d="M7.3 8l3.4 3M16.7 8l-3.4 3M7.3 16l3.4-3M16.7 16l-3.4-3" />
    </>
  ),
  // 2026 Crown: a small crown.
  NOMINEE: (
    <>
      <path d="M6 16l-1-8 4 3 3-5 3 5 4-3-1 8z" />
      <path d="M6 18.5h12" />
    </>
  ),
  // Runner-Up: a medal.
  RUNNER_UP: (
    <>
      <circle cx="12" cy="14" r="4" />
      <path d="M9.5 10.5 8 5h3l1 3 1-3h3l-1.5 5.5" />
    </>
  ),
  // 2027 Crown: a trophy.
  PRESIDENT_ELECT: (
    <>
      <path d="M8 5h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 7H5.5a2.5 2.5 0 0 0 2.5 4M16 7h2.5a2.5 2.5 0 0 1-2.5 4M12 14v3M9 19h6" />
    </>
  ),
  MYSTERY: <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.1" />,
};

export default function BadgeIcon({ k, lit, size = 28 }: { k: BadgeKey; lit: boolean; size?: number }) {
  const color = !lit ? "#767980" : k === "PRESIDENT_ELECT" || k === "NOMINEE" ? "#ffc756" : k === "RUNNER_UP" ? "#cfd7e4" : "#ff783f";
  return (
    <svg viewBox="0 0 32 36" width={size} height={size * 1.125} aria-hidden="true" color={color}>
      <path d="M16 1 31 9.5v17L16 35 1 26.5v-17Z" fill={color} opacity=".16" />
      <path d="M16 1 31 9.5v17L16 35 1 26.5v-17Z" fill="none" stroke={color} strokeWidth="1.2" opacity=".7" />
      <path d="M1 9.5 16 1l15 8.5-2.6 1.6L16 4 3.6 11.1Z" fill={color} opacity=".6" />
      <path d="M1 26.5 16 35l15-8.5-2.6-1.6L16 32 3.6 24.9Z" fill={color} />
      <g transform="translate(1 3) scale(1.25)" fill="none" stroke={lit ? "#fff6ef" : color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[k]}
      </g>
    </svg>
  );
}
