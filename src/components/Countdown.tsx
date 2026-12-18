"use client";

import { pad2, splitDuration, useNow } from "@/lib/useNow";
import { useMarket } from "@/lib/market-context";

// Supply can be available from Solana even if the fee engine is offline.
export function useNextCycle() {
  const { stats, statsFailed } = useMarket();
  const now = useNow();
  if (statsFailed || now === null || !stats?.cycles || !stats.lastCycleAt || !stats.nextCycleAt) return null;
  const last = Date.parse(stats.lastCycleAt);
  return last <= now && now - last <= stats.cycleIntervalMs * 2 && Date.parse(stats.nextCycleAt) > now
    ? stats.nextCycleAt : null;
}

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
