"use client";

import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, timeAgo } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { useNow } from "@/lib/useNow";

// The burn meter: the live $MADNESS burn count, how much of the supply is gone, and when the last burn landed.
export default function BurnCam() {
  const { stats, loaded, statsFailed, mints } = useMarket();
  const now = useNow();
  const burned = stats?.totalBurned ?? 0;
  const live = !!stats && (stats.cycles > 0 || burned > 0);
  const pct = (burned / SITE.totalSupply) * 100;

  return (
    <div className="ruled-dark relative w-full overflow-hidden rounded-xl border-2 border-edge bg-plate-2 text-snow shadow-hard-lg">
      <div className="flex items-center justify-between border-b-2 border-edge px-5 py-3">
        <span className="flex items-center gap-2 font-narrow text-base font-bold uppercase tracking-[0.06em]">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-sky" fill="currentColor" aria-hidden="true">
            <path d="M12 2c2 3.5 6 6 6 11a6 6 0 0 1-12 0c0-3 1.6-4.6 3-6.4.3 2.2 1.3 3.2 2.3 3.6C11 7 11.2 4.4 12 2z" />
          </svg>
          Burn meter
        </span>
        <span className={`rounded-full border-2 px-2 font-narrow text-[13px] font-bold uppercase tracking-[0.04em] ${live ? "border-sky text-sky" : "border-edge text-snow/60"}`}>
          {live ? (statsFailed ? "Last known" : "Live") : "Standby"}
        </span>
      </div>

      <div className="px-5 pb-6 pt-5" aria-live="polite">
        {!loaded ? (
          <div className="skeleton h-20 w-3/4 !bg-plate-2" />
        ) : live ? (
          <>
            <div className="font-display text-[clamp(56px,8vw,96px)] font-black leading-[0.85] tracking-[-0.01em] text-sky tabular-nums">{fmtCompact(burned)}</div>
            <div className="mt-2 font-narrow text-lg font-bold uppercase tracking-[0.06em]">${SITE.ticker} burned for good</div>
            <div className="mt-5 h-5 overflow-hidden rounded-full border-2 border-edge bg-plate" role="img" aria-label={`${pct.toFixed(2)}% of the supply burned`}>
              <div className="h-full rounded-full bg-royal" style={{ width: `${Math.max(1.5, Math.min(100, pct))}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[12px] text-snow/70">
              <span>{pct.toFixed(2)}% of supply</span>
              <span>{fmtNum(burned)} tokens</span>
              {stats?.lastCycleAt && now !== null && <span>last burn {timeAgo(stats.lastCycleAt, now)}</span>}
            </div>
          </>
        ) : (
          <>
            <div className="font-display text-[clamp(40px,6vw,64px)] font-black leading-[0.9] tracking-[-0.01em]">
              Burns start
              <br />
              <span className="text-sky">at launch.</span>
            </div>
            <div className="mt-5 h-5 overflow-hidden rounded-full border-2 border-edge bg-plate">
              <div className="hatch h-full w-full opacity-60 [filter:invert(1)]" />
            </div>
            <div className="mt-2 font-mono text-[12px] text-snow/60">{statsFailed && mints.any ? "No signal" : `0% of the ${fmtCompact(SITE.totalSupply)} supply burned so far`}</div>
          </>
        )}
      </div>
    </div>
  );
}
