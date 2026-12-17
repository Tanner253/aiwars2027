"use client";

import { useEffect, useState } from "react";
import { CONFERENCES } from "@/config/candidates";
import { CURRENT_STAGE, checkTime, nextDatedEvent, stageLabel, upcomingEvents } from "@/config/race";
import { SITE } from "@/config/site";
import { fmtDate, fmtOdds } from "@/lib/format";
import { useMarket, useTeamRows } from "@/lib/market-context";
import { pad2, splitDuration, useNow } from "@/lib/useNow";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { nextCycleTarget } from "../Countdown";
import FlipTile from "../FlipTile";
import TeamBadge from "../TeamBadge";
import { LiveDot } from "../ui";

const PANELS = ["Next check", "Next burn", "Leader", "Up next"] as const;
const ROTATE_MS = 9000;

// The race card: one card with tabs that cycles through the race's key numbers.
export default function Scoreboard() {
  const [panel, setPanel] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused || reduced) return;
    const t = setInterval(() => setPanel((p) => (p + 1) % PANELS.length), ROTATE_MS);
    return () => clearInterval(t);
  }, [paused, reduced]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Race scoreboard"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative overflow-hidden rounded-xl border border-edge bg-plate shadow-hard-lg"
    >
      <div className="flex items-center justify-between gap-3 bg-plate-2 px-4 py-2.5 text-snow">
        <span className="flex items-center gap-2 font-narrow text-sm font-bold uppercase tracking-[0.08em] text-sky">
          <LiveDot color="var(--color-sky)" /> ${SITE.ticker} race card
        </span>
        <span className="font-narrow text-xs font-bold uppercase tracking-[0.08em] text-snow/70">{stageLabel(CURRENT_STAGE)}</span>
      </div>

      <div className="grid grid-cols-4 border-y border-edge">
        {PANELS.map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setPanel(i);
              setPaused(true);
            }}
            aria-pressed={i === panel}
            className={`relative min-h-[44px] px-1 py-2 font-narrow text-[13px] font-bold uppercase leading-tight tracking-[0.03em] transition [&:not(:last-child)]:border-r [&:not(:last-child)]:border-edge sm:text-sm ${
              i === panel ? "bg-royal text-snow" : "bg-plate text-fog hover:bg-plate-2 hover:text-snow"
            }`}
          >
            {name}
            {i === panel && !paused && !reduced && (
              <span
                key={panel}
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1 origin-left bg-snow/80"
                style={{ animation: `step-progress ${ROTATE_MS}ms linear` }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="relative min-h-[290px] p-5 sm:min-h-[270px] sm:p-6" aria-live="polite">
        <div key={panel} className="animate-rise">
          {panel === 0 && <NextRound />}
          {panel === 1 && <NextBurn />}
          {panel === 2 && <Leader />}
          {panel === 3 && <UpNext />}
        </div>
      </div>
    </section>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[clamp(24px,2.8vw,32px)] leading-none tracking-[-0.01em]">{children}</h2>;
}

const caption = "mt-4 font-narrow text-base font-bold uppercase tracking-[0.06em] text-snow/65";

function NextRound() {
  const now = useNow();
  const event = now === null ? null : nextDatedEvent(now);
  const target = event?.date ? checkTime(event.date) : Date.parse(SITE.gameDay);
  const d = now === null ? null : splitDuration(target - now);
  return (
    <>
      <PanelTitle>
        Next check <span className="text-sky">in</span>
      </PanelTitle>
      <div className="mt-5 flex gap-2 sm:gap-3">
        <FlipTile size="lg" value={d ? String(d.days) : "—"} unit="Days" />
        <FlipTile size="lg" value={d ? pad2(d.hours) : "—"} unit="Hours" />
        <FlipTile size="lg" value={d ? pad2(d.mins) : "—"} unit="Mins" />
        <FlipTile size="lg" value={d ? pad2(d.secs) : "—"} unit="Secs" />
      </div>
      <p className={caption}>{event ? `${event.title} · ${fmtDate(event.date!, true)} · noon ET` : `${SITE.gameName} · Dec 31, 2027`}</p>
    </>
  );
}

function NextBurn() {
  const { stats } = useMarket();
  const now = useNow();
  const target = now === null ? null : nextCycleTarget(stats?.nextCycleAt, stats?.cycleIntervalMs ?? 300_000, now);
  const d = now !== null && target !== null ? splitDuration(target - now) : null;
  return (
    <>
      <PanelTitle>
        Next <span className="text-sky">burn</span> in
      </PanelTitle>
      {d ? (
        <div className="mt-5 flex gap-2 sm:gap-3">
          <FlipTile size="lg" value={pad2(d.hours + d.days * 24)} unit="Hours" />
          <FlipTile size="lg" value={pad2(d.mins)} unit="Mins" />
          <FlipTile size="lg" value={pad2(d.secs)} unit="Secs" />
        </div>
      ) : (
        <div className="hatch mt-5 rounded-xl border-2 border-dashed border-edge px-4 py-7 text-center font-display text-2xl tracking-[-0.01em]">
          Burns start at launch
        </div>
      )}
      <p className={caption}>Creator fees claimed &amp; routed on-chain every 5 minutes</p>
    </>
  );
}

function Leader() {
  const { oddsLoaded } = useMarket();
  const rows = [...useTeamRows()].filter((r) => r.odds !== null).sort((a, b) => b.odds! - a.odds!);
  const top = rows[0];
  if (!top)
    return (
      <>
        <PanelTitle>Who holds #1?</PanelTitle>
        <p className={caption}>{oddsLoaded ? "Odds unavailable right now" : "Loading Polymarket odds…"}</p>
      </>
    );
  const max = top.odds!;
  return (
    <>
      <div className="flex items-center gap-4">
        <TeamBadge c={top} size={64} />
        <div className="min-w-0">
          <div className="font-narrow text-sm font-bold uppercase tracking-[0.08em] text-sky">Favorite to hold #1</div>
          <PanelTitle>{top.school}</PanelTitle>
        </div>
        <span className="ml-auto font-display text-[clamp(34px,4vw,48px)] leading-none tabular-nums text-sky">{fmtOdds(top.odds)}</span>
      </div>
      <ul className="mt-4 space-y-1.5">
        {rows.slice(1, 5).map((r, i) => (
          <li key={r.id} className="grid grid-cols-[18px_24px_minmax(0,1fr)_52px] items-center gap-2">
            <span className="font-mono text-xs text-snow/55">{i + 2}</span>
            <TeamBadge c={r} size={22} />
            <span className="relative h-6 overflow-hidden rounded bg-night">
              <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${Math.max(3, (r.odds! / max) * 100)}%`, background: CONFERENCES[r.conference].color, opacity: 0.55 }} />
              <span className="relative px-2 font-narrow text-[13px] font-bold uppercase leading-6 tracking-[0.04em]">{r.school}</span>
            </span>
            <span className="text-right font-mono text-xs tabular-nums text-snow/75">{fmtOdds(r.odds)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function UpNext() {
  const now = useNow();
  const events = now === null ? [] : upcomingEvents(now).slice(0, 3);
  return (
    <>
      <PanelTitle>Up next</PanelTitle>
      <ul className="mt-4 space-y-2">
        {events.map((e) => (
          <li key={e.id} className="flex items-center gap-3 rounded-xl border-2 border-edge bg-night px-3 py-2">
            <span className="w-20 shrink-0 rounded-md bg-royal px-1.5 py-1 text-center font-narrow text-sm font-bold uppercase text-snow">
              {e.date ? fmtDate(e.date) : "TBD"}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{e.title}</span>
              <span className="block truncate font-narrow text-xs font-bold uppercase tracking-[0.06em] text-snow/55">
                {e.date ? new Date(e.date).getUTCFullYear() : e.when} · {e.place}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
