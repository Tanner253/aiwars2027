"use client";

import Link from "next/link";
import { TEAMS } from "@/config/candidates";
import { GROUP_COINS } from "@/config/parties";
import { CURRENT_STAGE, stageLabel } from "@/config/race";
import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, fmtUsd } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { splitDuration, useNow } from "@/lib/useNow";
import BuyButton from "../BuyButton";
import { Chip, LiveDot, Note, StatBlock, Wrap } from "../ui";
import Scoreboard from "./Scoreboard";

// Eight lines narrowing to one, drawn big and faint in blue behind the hero.
function BracketLines({ className = "" }: { className?: string }) {
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 30 + i * 70);
  const d = [
    ...[0, 2, 4, 6].map((i) => `M0 ${rows[i]}H120V${rows[i + 1]}H0`),
    ...[0, 4].map((i) => `M120 ${(rows[i] + rows[i + 1]) / 2}H230V${(rows[i + 2] + rows[i + 3]) / 2}H120`),
    `M230 ${(rows[0] + rows[3]) / 2}H330V${(rows[4] + rows[7]) / 2}H230`,
    `M330 ${(rows[0] + rows[7]) / 2}H420`,
  ].join("");
  return (
    <svg viewBox="0 0 420 560" className={className} fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="miter" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Hero() {
  const { markets, stats, mints, loaded, statsFailed, marketsFailed } = useMarket();
  const now = useNow();
  const caps = Object.values(markets).map((m) => m.marketCap);
  const days = now === null ? null : splitDuration(Date.parse(SITE.gameDay) - now).days;

  const burned = !loaded ? null : stats ? (
    <>
      <span className="sm:hidden">{fmtCompact(stats.totalBurned)}</span>
      <span className="hidden sm:inline">{fmtNum(stats.totalBurned)}</span>
    </>
  ) : statsFailed && mints.any ? (
    "—"
  ) : (
    "Starts at launch"
  );
  const ecoCap = !loaded ? null : caps.length ? fmtUsd(caps.reduce((a, b) => a + b, 0)) : marketsFailed ? "—" : "Pre-launch";
  const small = "text-[clamp(24px,2.6vw,32px)]";

  return (
    <section className="relative overflow-hidden border-b border-edge">
      <BracketLines className="pointer-events-none absolute -right-10 top-6 hidden h-[620px] -scale-x-100 text-royal/25 lg:block" />
      <Wrap className="relative grid gap-10 pb-8 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Chip tone="ink">
              <LiveDot color="var(--color-snow)" /> {stageLabel(CURRENT_STAGE)}
            </Chip>
            <Chip>
              {SITE.gameName} · Detroit · Apr 3–5, 2027
            </Chip>
          </div>
          <h1 className="mt-6 font-display text-[clamp(52px,7vw,108px)] font-black leading-[0.86] tracking-[-0.005em]">
            <span className="whitespace-nowrap">The madness,</span>
            <br />
            <span className="hl whitespace-nowrap">on-chain.</span>
          </h1>
          <div aria-hidden="true" className="dashes ml-3 mt-6 w-72 max-w-full" />
          <p className="mt-6 max-w-xl text-lg text-fog sm:text-xl">
            One coin per title contender and one per conference, all feeding ${SITE.ticker} on the road to the {SITE.gameName}.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <BuyButton size="lg" />
            <Link href="/teams/" className="-skew-x-12 border border-line/60 px-6 py-3.5 transition hover:border-sky hover:bg-plate">
              <span className="inline-block skew-x-12 font-narrow text-lg font-black uppercase tracking-[0.06em]">Browse the field →</span>
            </Link>
          </div>
          <Note className="mt-6 text-lg">
            {TEAMS.length} teams · {GROUP_COINS.length} conferences · every trade burns ${SITE.ticker}
          </Note>
        </div>
        <div className="min-w-0">
          <Scoreboard />
        </div>
      </Wrap>
      <Wrap className="relative pb-12">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatBlock
            tone="ink"
            label={`$${SITE.ticker} burned`}
            value={burned ?? <span className="skeleton inline-block h-10 w-48 align-middle">loading</span>}
            valueClass={typeof burned === "string" && burned.length > 3 ? small : undefined}
          />
          <StatBlock
            tone="volt"
            label="Total ecosystem marketcap"
            value={ecoCap ?? <span className="skeleton inline-block h-10 w-40 align-middle">loading</span>}
            valueClass={ecoCap === "Pre-launch" ? small : undefined}
          />
          <StatBlock tone="hoop" label="Days to the Final Four" value={days === null ? "—" : days} sub="Sat, Apr 3, 2027 · Ford Field" />
        </div>
      </Wrap>
    </section>
  );
}
