"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Coins, Flame, Gauge, Repeat2, ShieldCheck, Timer } from "lucide-react";
import { SITE } from "@/config/site";
import { TEAMS } from "@/config/candidates";
import { fmtCompact, fmtNum, fmtSol, fmtUsdShort } from "@/lib/format";
import { MAIN_KEY } from "@/lib/market";
import { useMarket } from "@/lib/market-context";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { CycleTimer } from "../Countdown";
import BurnFeed from "./BurnFeed";
import "./burns.css";

const token = `$${SITE.ticker}`;
const COINS = TEAMS.length + 1;
const BLOCKS = 100;
const perBlock = SITE.totalSupply / BLOCKS;

const steps = [
  { Icon: Repeat2, title: "Trade", body: `Buy or sell any of the ${COINS} coins on pump.fun.` },
  { Icon: Coins, title: "Fees", body: "Every trade pays a creator fee into one wallet." },
  { Icon: Timer, title: "Buy back", body: `Every 5 minutes the engine claims the fees and uses a share to buy ${token}.` },
  { Icon: Flame, title: "Burn", body: "Those tokens are destroyed on-chain. The supply only goes down." },
];

// Counts up to the target, then follows it from wherever it is.
function useTween(target: number, still: boolean) {
  const [value, setValue] = useState(still ? target : 0);
  const current = useRef(value);
  useEffect(() => {
    if (still) {
      current.current = target;
      setValue(target);
      return;
    }
    const start = performance.now();
    const begin = current.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 1400);
      current.current = begin + (target - begin) * (1 - (1 - k) ** 3);
      setValue(current.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, still]);
  return value;
}

// 24h trading volume per coin: the fees that fund the next burns.
function BurnFuel() {
  const { markets } = useMarket();
  const rows = [
    { id: MAIN_KEY, name: token, color: "var(--accent)", vol: markets[MAIN_KEY]?.volume24h ?? 0 },
    ...TEAMS.map((t) => ({ id: t.id, name: t.name, color: t.stripe, vol: markets[t.id]?.volume24h ?? 0 })),
  ].sort((a, b) => b.vol - a.vol);
  const total = rows.reduce((s, r) => s + r.vol, 0);
  if (!(total > 0)) return null;
  const top = rows[0].vol;
  return (
    <div className="fuel">
      <div className="fuel-head">
        <h3 className="eyebrow"><Gauge size={15} />Burn fuel</h3>
        <span>24h volume across all {COINS} coins · <strong>{fmtUsdShort(total)}</strong></span>
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.id} style={{ "--c": r.color } as CSSProperties}>
            <span className="fuel-name">{r.name}</span>
            <span className="fuel-bar" aria-hidden="true"><i style={{ width: `${Math.max(2, (r.vol / top) * 100)}%` }} /></span>
            <span className="fuel-val">{fmtUsdShort(r.vol)}</span>
          </li>
        ))}
      </ul>
      <p className="fuel-note">More trading means more fees, and more fees mean bigger burns.</p>
    </div>
  );
}

export default function BurnEngine() {
  const { stats, statsFailed, mints, loaded } = useMarket();
  const still = useReducedMotion();
  const burned = stats?.totalBurned ?? 0;
  const live = !!mints.main;
  const started = burned > 0;
  const pct = (burned / SITE.totalSupply) * 100;
  const shown = useTween(burned, still);
  const lit = burned / perBlock;
  const pctText = pct > 0 && pct < 0.01 ? "<0.01%" : `${Number(pct.toFixed(pct < 1 ? 3 : 2))}%`;
  // Before the first burn the headline is the full supply, waiting to shrink.
  const cold = loaded && !started;

  return (
    <section className="burn-engine" id="burns" aria-labelledby="burn-title">
      <div className="burn-head">
        <h2 id="burn-title" className="font-display">Burn <span>engine</span></h2>
        {live && loaded && !statsFailed && <span className="live-tag"><i />Live</span>}
        <Link href="/aiwars/" className="text-link">{token} details <ArrowRight size={15} /></Link>
      </div>

      <div className="burn-grid">
        <div className="furnace">
          <p className="eyebrow"><Flame size={15} />{cold ? `${token} supply` : `${token} burned forever`}</p>
          <p className={cold ? "burn-count cold font-display" : "burn-count font-display"} aria-hidden="true">
            {!loaded ? "—" : started ? fmtNum(shown) : fmtNum(SITE.totalSupply)}
          </p>
          <p className="sr-only" aria-live="polite">
            {!loaded ? "" : started ? `${fmtNum(burned)} ${token} burned, ${pctText} of the supply.` : `${fmtNum(SITE.totalSupply)} ${token} supply, none burned yet.`}
          </p>
          <p className="burn-note">
            {!loaded ? "Loading the supply…" : started ? (
              <><strong>{pctText}</strong> of the supply is gone{statsFailed && " · last known"}</>
            ) : live ? "Every trade shrinks it. The first burn lands within minutes." : "Every trade will shrink it. Burns start the moment the coins launch."}
          </p>

          <div className="supply-blocks" role="img"
            aria-label={`Supply: ${fmtNum(burned)} of ${fmtNum(SITE.totalSupply)} ${token} burned`}>
            {Array.from({ length: BLOCKS }, (_, i) => {
              const fill = Math.max(0, Math.min(1, lit - i));
              return (
                <i key={i} className={fill >= 1 ? "on" : fill > 0 ? "part" : undefined}
                  style={{ "--i": i, "--fill": fill } as CSSProperties} />
              );
            })}
          </div>
          <dl className="supply-legend">
            <div><dt>Started with</dt><dd>{fmtNum(SITE.totalSupply)}</dd></div>
            <div className="hot"><dt>Burned</dt><dd>{loaded ? fmtNum(burned) : "—"}</dd></div>
            <div><dt>Left</dt><dd>{loaded ? fmtNum(SITE.totalSupply - burned) : "—"}</dd></div>
          </dl>
          <p className="block-key">1 block = {fmtCompact(perBlock)} {token}</p>

          <dl className="burn-stats">
            <div><dt>SOL spent on burns</dt><dd>{stats && started ? fmtSol(stats.solToBurn) : "—"}</dd></div>
            <div><dt>Burn cycles</dt><dd>{stats && stats.cycles > 0 ? fmtNum(stats.cycles) : "—"}</dd></div>
            <div><dt>Next burn</dt><dd>
              {stats?.nextCycleAt && !statsFailed
                ? <CycleTimer next={stats.nextCycleAt} intervalMs={stats.cycleIntervalMs} />
                : "Every 5 min"}
            </dd></div>
          </dl>
        </div>

        <BurnFeed limit={7} />
      </div>

      <BurnFuel />

      <ol className="flywheel">
        {steps.map(({ Icon, title, body }, i) => (
          <li key={title}>
            <span className="step-no">0{i + 1}</span>
            <Icon size={22} aria-hidden="true" />
            <h3 className="font-display">{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>

      <ul className="token-facts">
        <li><Coins size={16} />{fmtCompact(SITE.totalSupply)} starting supply</li>
        <li><ShieldCheck size={16} />No new tokens can be minted</li>
        <li><Timer size={16} />A burn cycle every 5 minutes</li>
        <li>
          <Flame size={16} />
          {live ? (
            <a href={`https://solscan.io/token/${mints.main}`} target="_blank" rel="noopener noreferrer">
              Every burn is on Solscan <ArrowUpRight size={14} />
            </a>
          ) : "Every burn is public on Solana"}
        </li>
      </ul>
    </section>
  );
}
