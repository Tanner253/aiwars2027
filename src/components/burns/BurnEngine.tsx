"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Coins, Flame, Repeat2, ShieldCheck, Timer } from "lucide-react";
import { SITE } from "@/config/site";
import { TEAMS } from "@/config/candidates";
import { fmtCompact, fmtNum, fmtSol } from "@/lib/format";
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

// Counts up to the target once, then follows it.
function useTween(target: number, still: boolean) {
  const [value, setValue] = useState(still ? target : 0);
  const from = useRef(0);
  useEffect(() => {
    if (still) {
      setValue(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 1400);
      const v = begin + (target - begin) * (1 - (1 - k) ** 3);
      setValue(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, still]);
  return value;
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

  return (
    <section className="burn-engine" id="burns" aria-labelledby="burn-title">
      <div className="burn-head">
        <h2 id="burn-title" className="font-display">Burn <span>engine</span></h2>
        {live && loaded && !statsFailed && <span className="live-tag"><i />Live</span>}
        <Link href="/aiwars/" className="text-link">{token} details <ArrowRight size={15} /></Link>
      </div>

      <div className="burn-grid">
        <div className="furnace">
          <p className="eyebrow"><Flame size={15} />{token} burned forever</p>
          <p className="burn-count font-display" aria-live="polite">
            {!loaded ? "—" : started ? fmtNum(shown) : "0"}
          </p>
          <p className="burn-note">
            {!loaded ? "Loading the supply…" : started ? (
              <><strong>{pctText}</strong> of the supply is gone{statsFailed && " · last known"}</>
            ) : live ? "The first burn lands within minutes of the first trades." : "Burns start the moment the coins launch."}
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
