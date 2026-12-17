"use client";

import { useEffect, useState } from "react";
import { CONFERENCES, TEAMS, isAlive, statusLabel, statusTone } from "@/config/candidates";
import { SITE, pumpUrl } from "@/config/site";
import { changeColor, fmtCompact, fmtDir, fmtOdds, fmtOddsDelta, fmtPct, fmtUsdShort } from "@/lib/format";
import { useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import ConferencesSection from "./ConferencesSection";
import PageHero from "./PageHero";
import TeamBadge from "./TeamBadge";
import TokenCard from "./TokenCard";
import { Segmented, StatBlock, Wrap } from "./ui";

const VIEW_KEY = "aiw27_teams_view";
const ROW_H = 60;

type Ranked = TeamRow & { rank: number; move: number };

// The board ranks by market cap; before launch it ranks by Polymarket's odds of holding #1.
// Movement compares against the 24h-ago ranking (mcap / (1 + change), or odds − day change).
function rank(rows: TeamRow[], byMcap: boolean): Ranked[] {
  const now = (r: TeamRow) => (byMcap ? (r.market?.marketCap ?? -1) : (r.odds ?? -1));
  const then = (r: TeamRow) =>
    byMcap
      ? r.market
        ? r.market.marketCap / (1 + r.market.change24h / 100)
        : -1
      : r.odds !== null
        ? r.odds - (r.oddsDay ?? 0)
        : -1;
  const order = (key: (r: TeamRow) => number) =>
    [...rows].sort((a, b) => Number(isAlive(b)) - Number(isAlive(a)) || key(b) - key(a)).map((r) => r.id);
  const cur = order(now);
  const prev = order(then);
  return rows.map((r) => ({ ...r, rank: cur.indexOf(r.id), move: prev.indexOf(r.id) - cur.indexOf(r.id) }));
}

export default function TeamsView() {
  const rows = useTeamRows();
  const { loaded, oddsLoaded, oddsUrl } = useMarket();
  const [view, setView] = useState<"table" | "cards">("table");

  useEffect(() => {
    try {
      const v = localStorage.getItem(VIEW_KEY);
      if (v === "table" || v === "cards") setView(v);
    } catch {}
  }, []);
  const pickView = (v: "table" | "cards") => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {}
  };

  const live = rows.filter((r) => r.market);
  const byMcap = live.length > 0;
  const ranked = rank(rows, byMcap);
  const ordered = [...ranked].sort((a, b) => a.rank - b.rank);
  const alive = TEAMS.filter(isAlive).length;
  const totalCap = live.reduce((a, r) => a + r.market!.marketCap, 0);
  const totalVol = live.reduce((a, r) => a + r.market!.volume24h, 0);
  const avgChange = live.length ? live.reduce((a, r) => a + r.market!.change24h, 0) / live.length : null;
  const pre = !live.length;

  return (
    <>
      <PageHero
        variant="hoop"
        kicker={`${TEAMS.length} coins · one #1`}
        title="The Labs"
        titleClass="text-[clamp(48px,7vw,104px)]"
        subtitle={`The ${TEAMS.length} labs racing for the #1 model, ${alive} in the race. Every coin feeds $${SITE.ticker}.`}
        aside={
          <div className="grid auto-rows-fr grid-cols-2 gap-3 md:w-[440px]">
            <StatBlock tone="ink" label="In the race" value={`${alive}/${TEAMS.length}`} valueClass="text-[clamp(26px,3vw,38px)]" />
            <StatBlock label="Total market cap" value={pre ? (loaded ? "Pre-launch" : "—") : fmtUsdShort(totalCap)} valueClass="text-[clamp(22px,2.6vw,34px)]" />
            <StatBlock tone="volt" label="Avg 24h change" value={fmtPct(avgChange)} valueClass="text-[clamp(22px,2.6vw,34px)]" />
            <StatBlock tone="hoop" label="24h volume" value={pre ? "—" : fmtUsdShort(totalVol)} valueClass="text-[clamp(22px,2.6vw,34px)]" />
          </div>
        }
      />

      <Wrap className="pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Labs view"
            value={view}
            onChange={pickView}
            options={[
              { v: "table", l: "Table" },
              { v: "cards", l: "Cards" },
            ]}
          />
          <span className="font-narrow text-xs font-bold uppercase tracking-[0.08em] text-snow/60">Ranked by {byMcap ? "market cap" : "Polymarket odds of #1"}</span>
        </div>

        {view === "table" ? (
          <Board rows={ordered} byMcap={byMcap} ready={byMcap ? loaded : oddsLoaded} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ordered.map((r) => (
              <TokenCard key={r.id} id={r.id} r={r} />
            ))}
          </div>
        )}

        <p className="mt-5 font-narrow text-sm font-bold uppercase tracking-[0.06em] text-snow/55">
          Odds: live from{" "}
          <a href={oddsUrl} target="_blank" rel="noopener noreferrer" className="text-sky underline-offset-2 hover:underline">
            Polymarket ↗
          </a>
        </p>
      </Wrap>

      <ConferencesSection />
    </>
  );
}

function Board({ rows, byMcap, ready }: { rows: Ranked[]; byMcap: boolean; ready: boolean }) {
  // Only animate reorders after the first data has settled, so the board doesn't shuffle on load.
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setAnimate(true), 1200);
    return () => clearTimeout(t);
  }, [ready]);
  const anyHolders = rows.some((r) => r.holders);
  const cols = anyHolders
    ? "md:grid-cols-[44px_46px_minmax(0,1fr)_76px_96px_92px_96px_84px]"
    : "md:grid-cols-[44px_46px_minmax(0,1fr)_76px_96px_92px_96px]";
  const grid = `grid grid-cols-[22px_minmax(0,1fr)_58px_58px] items-center gap-2 px-2.5 md:gap-3 md:px-4 ${cols}`;
  const th = "font-narrow text-[12px] font-bold uppercase tracking-[0.06em]";

  return (
    <div className="panel rounded-lg">
      <div className={`${grid} sticky top-[124px] z-20 rounded-t-[14px] bg-plate-2 py-2.5 text-snow/65 lg:top-[68px]`}>
        <span className={th}>
          <span className="md:hidden">#</span>
          <span className="hidden md:inline">Pos</span>
        </span>
        <span className={`${th} hidden md:block`}>Mv</span>
        <span className={th}>Lab</span>
        <span className={`${th} text-right ${byMcap ? "hidden md:block" : "text-sky"}`}>Odds</span>
        <span className={`${th} text-right ${byMcap ? "text-sky" : "hidden md:block"}`}>Mkt cap</span>
        <span className={`${th} text-right`}>
          <span className="md:hidden">{byMcap ? "24H" : "7D"}</span>
          <span className="hidden md:inline">24H</span>
        </span>
        <span className={`${th} hidden text-right md:block`}>Volume</span>
        {anyHolders && <span className={`${th} hidden text-right md:block`}>Holders</span>}
      </div>

      <div className="relative" style={{ height: rows.length * ROW_H }}>
        {rows.map((r) => {
          const tone = statusTone(r);
          const sub = r.status === "running" ? CONFERENCES[r.conference].short : statusLabel(r);
          const cells = (
            <>
              <span className={`flex h-6 w-6 items-center justify-center rounded-md font-mono text-[12px] font-bold md:h-7 md:w-7 md:text-sm ${r.rank < 3 ? "bg-royal text-snow" : "bg-night-2"}`}>{r.rank + 1}</span>
              <span className="hidden font-mono text-xs font-bold md:block">
                {!ready ? "" : r.move > 0 ? <span className="text-up">▲{r.move}</span> : r.move < 0 ? <span className="text-down">▼{-r.move}</span> : <span className="text-snow/55">–</span>}
              </span>
              <span className="flex min-w-0 items-center gap-2.5">
                <TeamBadge c={r} size={34} square dim={false} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold leading-tight md:text-base" title={r.name}>
                    <span className="md:hidden">{r.school}</span>
                    <span className="hidden md:inline">{r.name}</span>
                  </span>
                  <span className="block truncate font-narrow text-[11px] font-bold uppercase tracking-[0.05em]">
                    <span className="text-sky">${r.ticker}</span>
                    <span
                      className={tone === "out" ? "text-down" : tone === "gold" ? "text-sky" : ""}
                      style={tone === "alive" ? { color: CONFERENCES[r.conference].text } : undefined}
                    >
                      {" "}
                      · {sub}
                    </span>
                  </span>
                </span>
              </span>
              <span className={`text-right font-mono text-xs font-bold tabular-nums md:text-sm ${byMcap ? "hidden md:block" : "text-snow"}`}>
                {ready || byMcap ? fmtOdds(r.odds) : <span className="skeleton ml-auto block h-4 w-10" />}
              </span>
              <span className={`text-right font-mono text-xs tabular-nums md:text-sm ${byMcap ? "" : "hidden text-snow/55 md:block"}`}>
                {r.market ? fmtUsdShort(r.market.marketCap) : "Soon"}
              </span>
              <span className={`text-right font-mono text-xs tabular-nums md:text-sm ${changeColor(byMcap ? r.market?.change24h : r.oddsWeek)}`}>
                <span className="md:hidden">
                  {byMcap ? (r.market ? fmtPct(r.market.change24h) : "—") : r.oddsWeek !== null ? fmtOddsDelta(r.oddsWeek).replace(" pts", "") : "—"}
                </span>
                <span className="hidden md:inline">{r.market ? fmtDir(r.market.change24h) : "—"}</span>
              </span>
              <span className="hidden text-right font-mono text-sm tabular-nums md:block">{r.market ? fmtUsdShort(r.market.volume24h) : "—"}</span>
              {anyHolders && <span className="hidden text-right font-mono text-sm tabular-nums md:block">{r.holders ? fmtCompact(r.holders.count) : "—"}</span>}
            </>
          );
          const cls = `${grid} absolute inset-x-0 border-b border-edge hover:bg-snow/[0.06] target:bg-royal/40 scroll-mt-48 ${
            animate ? "transition-[transform,background-color] duration-700 ease-[cubic-bezier(.34,.9,.3,1)]" : ""
          } ${tone === "out" ? "opacity-55" : ""} ${r.rank % 2 ? "bg-snow/[0.025]" : ""}`;
          const style = { height: ROW_H, transform: `translateY(${r.rank * ROW_H}px)` };
          return r.mint ? (
            <a key={r.id} id={r.id} href={pumpUrl(r.mint)} target="_blank" rel="noopener noreferrer" aria-label={`${r.name}: buy $${r.ticker} on pump.fun`} className={cls} style={style}>
              {cells}
            </a>
          ) : (
            <a key={r.id} id={r.id} href={r.pmUrl} target="_blank" rel="noopener noreferrer" aria-label={`${r.name}: odds of #1 on Polymarket`} className={cls} style={style}>
              {cells}
            </a>
          );
        })}
      </div>
    </div>
  );
}
