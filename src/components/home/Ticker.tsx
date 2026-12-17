"use client";

import { CONFERENCES, CONFERENCE_ORDER, TEAMS, isAlive } from "@/config/candidates";
import { checkTime, nextDatedEvent } from "@/config/race";
import { SITE } from "@/config/site";
import { fmtOdds } from "@/lib/format";
import { useConferenceOdds, useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import { splitDuration, useNow } from "@/lib/useNow";
import { nextCycleTarget } from "../Countdown";
import { LiveDot } from "../ui";

// The feed strip: a LIVE tag, rolling updates from around the leaderboard, and an Eastern Time clock.
export default function Ticker() {
  const rows = useTeamRows();
  const conf = useConferenceOdds();
  const { stats } = useMarket();
  const now = useNow();

  const headlines: React.ReactNode[] = [];
  if (conf)
    headlines.push(
      <>
        #1 odds, USA vs China
        {[...CONFERENCE_ORDER]
          .sort((a, b) => conf[b] - conf[a])
          .map((c) => (
            <span key={c} style={{ color: CONFERENCES[c].text }}>
              {" "}
              · {CONFERENCES[c].short} {fmtOdds(conf[c])}
            </span>
          ))}
      </>,
    );
  headlines.push(<>{TEAMS.filter(isAlive).length} labs in the race · one #1 model</>);
  if (now !== null) {
    const e = nextDatedEvent(now);
    if (e?.date) headlines.push(<>{splitDuration(checkTime(e.date) - now).days} days to the {e.title.replace(/^The /, "")}</>);
    const burn = nextCycleTarget(stats?.nextCycleAt, stats?.cycleIntervalMs ?? 300_000, now);
    headlines.push(burn === null ? <>${SITE.ticker} burns start at launch</> : <>Next ${SITE.ticker} burn in {Math.ceil((burn - now) / 60000)} min</>);
  }

  // A headline after every few labs.
  const sorted = [...rows].sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1));
  const items: React.ReactNode[] = [];
  sorted.forEach((r, i) => {
    if (i % 5 === 0 && headlines.length) items.push(<Headline key={`h${i}`}>{headlines[(i / 5) % headlines.length]}</Headline>);
    items.push(<Item key={r.id} r={r} />);
  });

  const clock =
    now === null ? "--:--" : new Date(now).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });

  return (
    <div className="relative flex h-11 items-stretch overflow-hidden border-b border-edge bg-night-2 text-[14px] font-semibold">
      <div className="relative z-10 flex shrink-0 items-center gap-2 bg-royal px-4 font-narrow text-[15px] font-bold uppercase tracking-[0.1em] text-snow">
        <LiveDot color="var(--color-snow)" />
        Live
      </div>
      <div className="relative z-10 hidden shrink-0 items-center border-r border-edge bg-plate-2 px-4 font-narrow text-[15px] font-bold uppercase tracking-[0.1em] text-sky md:flex">
        The leaderboard
      </div>
      <div className="group relative min-w-0 flex-1 overflow-hidden" aria-hidden="true">
        <div className="marquee flex h-full w-max items-center group-hover:[animation-play-state:paused]">
          <div className="flex">{items}</div>
          <div className="flex">{items}</div>
        </div>
      </div>
      <div className="relative z-10 hidden shrink-0 items-center gap-1 border-l border-edge bg-plate px-4 font-mono text-[13px] tabular-nums sm:flex">
        {clock} <span className="font-bold text-sky">ET</span>
      </div>
      <span className="sr-only">Live updates from the AI race and Polymarket odds on the #1 model.</span>
    </div>
  );
}

function Headline({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap px-5">
      <span className="bg-royal px-2 font-narrow text-[12px] font-bold uppercase tracking-[0.08em]">Update</span>
      {children}
      <span className="pl-5 font-bold">✳</span>
    </span>
  );
}

function Item({ r }: { r: TeamRow }) {
  const delta = r.market ? r.market.change24h : r.oddsWeek !== null ? r.oddsWeek * 100 : null;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap px-4 font-mono text-[13px]">
      <span className="font-bold">${r.ticker}</span>
      <span className="tabular-nums text-snow/70">{fmtOdds(r.odds)}</span>
      {delta !== null && delta !== 0 && (
        <span className={`tabular-nums font-bold ${delta > 0 ? "text-up" : "text-down"}`}>
          {delta > 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}
          {r.market ? "%" : " pts"}
        </span>
      )}
      <span className="pl-4 text-snow/30">/</span>
    </span>
  );
}
