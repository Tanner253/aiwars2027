"use client";

import Link from "next/link";
import { TEAMS } from "@/config/candidates";
import { CURRENT_STAGE, checkTime, stageLabel } from "@/config/race";
import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, fmtUsd } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { splitDuration, useNow } from "@/lib/useNow";
import BuyButton from "../BuyButton";
import { Chip, LiveDot, Note, StatBlock, Wrap } from "../ui";
import Scoreboard from "./Scoreboard";

// A leaderboard drawn big and faint behind the hero: ranked bars, longest on top.
function RankBars({ className = "" }: { className?: string }) {
  const bars = [400, 340, 290, 220, 180, 140, 110, 80];
  return (
    <svg viewBox="0 0 460 560" className={className} fill="currentColor" aria-hidden="true">
      {bars.map((w, i) => (
        <g key={i}>
          <rect x="0" y={20 + i * 66} width="34" height="40" rx="4" opacity="0.6" />
          <rect x="46" y={20 + i * 66} width={w} height="40" rx="4" />
        </g>
      ))}
    </svg>
  );
}

// The next crown: Dec 31, 2026 until it passes, then Dec 31, 2027.
const CROWNS = [
  { at: checkTime(SITE.titleDay), name: SITE.titleName, sub: "Thu, Dec 31, 2026 · noon ET" },
  { at: Date.parse(SITE.gameDay), name: SITE.gameName, sub: "Fri, Dec 31, 2027 · noon ET" },
];

export default function Hero() {
  const { markets, stats, mints, loaded, statsFailed, marketsFailed } = useMarket();
  const now = useNow();
  const caps = Object.values(markets).map((m) => m.marketCap);
  const crown = CROWNS.find((c) => now === null || c.at > now) ?? CROWNS[1];
  const days = now === null ? null : Math.max(0, splitDuration(crown.at - now).days);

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
      <RankBars className="pointer-events-none absolute -right-16 top-6 hidden h-[620px] -scale-x-100 text-royal/20 lg:block" />
      <Wrap className="relative grid gap-10 pb-8 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Chip tone="ink">
              <LiveDot color="var(--color-snow)" /> {stageLabel(CURRENT_STAGE)}
            </Chip>
            <Chip>Text Arena #1 · checked at noon ET</Chip>
          </div>
          <h1 className="mt-6 font-display text-[clamp(46px,6.6vw,100px)] leading-[0.9] tracking-[-0.02em]">
            <span className="whitespace-nowrap">The AI race,</span>
            <br />
            <span className="hl whitespace-nowrap">on-chain.</span>
          </h1>
          <div aria-hidden="true" className="dashes mt-6 w-72 max-w-full" />
          <p className="mt-6 max-w-xl text-lg text-fog sm:text-xl">
            One coin per frontier lab and one each for the USA and China, all feeding ${SITE.ticker} on the road to the {SITE.gameName}.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <BuyButton size="lg" />
            <Link href="/labs/" className="rounded-md border border-line/60 px-6 py-3.5 transition hover:border-sky hover:bg-plate hover:shadow-hard-sm">
              <span className="font-narrow text-lg font-bold uppercase tracking-[0.06em]">See the leaderboard →</span>
            </Link>
          </div>
          <Note className="mt-6 text-lg">
            {TEAMS.length} labs · USA vs China · every trade burns ${SITE.ticker}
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
          <StatBlock tone="hoop" label={`Days to the ${crown.name}`} value={days === null ? "—" : days} sub={crown.sub} />
        </div>
      </Wrap>
    </section>
  );
}
