"use client";

import { pad2, splitDuration, useNow } from "@/lib/useNow";

// Time until the next claim cycle, or null when the claim process hasn't published a schedule.
// A past nextCycleAt rolls forward by whole intervals.
export function nextCycleTarget(next: string | null | undefined, intervalMs: number, now: number) {
  if (!next) return null;
  const t = Date.parse(next);
  if (Number.isNaN(t)) return null;
  return t > now ? t : t + Math.ceil((now - t) / intervalMs) * intervalMs;
}

export function CycleTimer({ next, intervalMs }: { next: string | null; intervalMs: number }) {
  const now = useNow();
  const target = now === null ? null : nextCycleTarget(next, intervalMs, now);
  if (now === null || target === null) return <span className="tabular-nums">--:--</span>;
  const d = splitDuration(target - now);
  return (
    <span className="tabular-nums">
      {d.hours > 0 ? `${d.hours}:` : ""}
      {pad2(d.mins)}:{pad2(d.secs)}
    </span>
  );
}
