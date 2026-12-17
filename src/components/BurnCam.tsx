"use client";

import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, fmtPct } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { CycleTimer } from "./Countdown";
import styles from "./BurnCam.module.css";

// The outer track is calibrated in hundredths of the starting supply. Leave it
// empty when no burn has been reported, including the pre-launch state.
function BurnDial({ percentage }: { percentage: number }) {
  return (
    <svg viewBox="-110 -110 220 220" className={styles.dial} aria-hidden="true">
      <defs>
        <linearGradient id="burn-heat" x1="0" y1="0" x2=".3" y2="1">
          <stop stopColor="#ffac4b" />
          <stop offset=".54" stopColor="var(--accent)" />
          <stop offset="1" stopColor="#ed3604" />
        </linearGradient>
        <radialGradient id="burn-glow">
          <stop stopColor="#ff601c" stopOpacity=".23" />
          <stop offset="1" stopColor="#ff601c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="103" fill="none" stroke="#ffffff18" />
      <circle r="93" fill="none" stroke="#ffffff28" pathLength="100" strokeDasharray=".65 .35" strokeWidth="10" />
      <circle
        transform="rotate(-90)"
        r="93"
        fill="none"
        stroke="var(--accent)"
        pathLength="100"
        strokeDasharray={`${Math.min(100, Math.max(0, percentage))} 100`}
        strokeWidth="10"
      />
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${18 * i})`}
          d={i % 5 ? "M0 -81v4" : "M0 -81v10"}
          stroke={i % 5 ? "#ffffff42" : "#ffffffa1"}
          strokeWidth="1.5"
        />
      ))}
      <circle r="65" fill="#0e0f12" stroke="#ffffff14" />
      <circle r="65" fill="url(#burn-glow)" />
      <path d="M4 -45C7 -23 -15 -22 -13 2Q-22 -5 -21 -16C-45 12 -27 40 0 40C30 40 44 7 19 -21Q21 -8 14 -3C19 -20 14 -33 4 -45Z" fill="url(#burn-heat)" />
      <path d="M2 -7C4 9 -15 14 -12 29C-9 40 8 45 14 27Q17 19 12 11Q11 17 7 19Q11 3 2 -7Z" fill="#ffdf89" />
    </svg>
  );
}

export default function BurnCam() {
  const { stats, statsFailed, mints, loaded } = useMarket();
  const burned = stats?.totalBurned ?? 0;
  const percentage = (burned / SITE.totalSupply) * 100;
  const hasData = !!stats && (burned > 0 || stats.cycles > 0);
  const offline = statsFailed && !!mints.main;
  const timer = !statsFailed && stats?.nextCycleAt;
  return (
    <section className={`panel ${styles.meter}`} aria-label="Burn meter">
      <div className={styles.readout}>
        <BurnDial percentage={percentage} />
        <div aria-live="polite">
          <h2 className="eyebrow">{hasData ? `$${SITE.ticker} burned` : "Burn meter"}</h2>
          <p className={`font-display ${styles.amount}`}>
            {!loaded ? "—" : hasData ? fmtCompact(burned) : offline ? "Offline" : "Standby"}
          </p>
          <p className="text-[13px] leading-relaxed text-fog sm:text-sm">
            {!loaded ? "Loading supply…" : hasData ? (
              <>{percentage > 0 && percentage < 0.01 ? "<0.01%" : fmtPct(percentage, false)} of supply{statsFailed && " · Last known"}</>
            ) : offline ? "Supply unavailable" : mints.main ? "Awaiting the first burn" : "Burns start at launch"}
          </p>
        </div>
      </div>
      <dl className={styles.foot}>
        <div>
          <dt className="eyebrow">Initial supply</dt>
          <dd>{fmtNum(SITE.totalSupply)}</dd>
        </div>
        <div>
          <dt className="eyebrow">{timer ? "Next cycle" : "Cycle time"}</dt>
          <dd>
            {timer && stats ? <CycleTimer next={timer} intervalMs={stats.cycleIntervalMs} /> : "5 min"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
