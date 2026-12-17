"use client";

import { useEffect, useState } from "react";
import { TEAMS, isAlive } from "@/config/candidates";
import { CURRENT_STAGE, nextDatedEvent, stageLabel, upcomingEvents } from "@/config/race";
import { SITE } from "@/config/site";
import { fmtDate } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { pad2, splitDuration, useNow } from "@/lib/useNow";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { nextCycleTarget } from "../Countdown";
import FlipTile from "../FlipTile";
import TeamBadge from "../TeamBadge";
import { LiveDot } from "../ui";

const PANELS = ["Next round", "Next burn", "Alive", "Up next"] as const;
const ROTATE_MS = 9000;

// The game card: one card with tabs that cycles through the tournament's key numbers.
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
      aria-label="Season scoreboard"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative overflow-hidden rounded-xl border border-edge bg-plate shadow-hard-lg"
    >
      <div className="flex items-center justify-between gap-3 bg-plate-2 px-4 py-2.5 text-snow">
        <span className="flex items-center gap-2 font-narrow text-sm font-bold uppercase tracking-[0.08em] text-sky">
          <LiveDot color="var(--color-sky)" /> ${SITE.ticker} game card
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
          {panel === 2 && <Remaining />}
          {panel === 3 && <UpNext />}
        </div>
      </div>
    </section>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[clamp(26px,3vw,34px)] font-black leading-none tracking-[-0.01em]">{children}</h2>;
}

const caption = "mt-4 font-narrow text-base font-bold uppercase tracking-[0.06em] text-snow/65";

function NextRound() {
  const now = useNow();
  const event = now === null ? null : nextDatedEvent(now);
  const target = event?.date ? Date.parse(`${event.date}T00:00:00-04:00`) : Date.parse(SITE.gameDay);
  const d = now === null ? null : splitDuration(target - now);
  return (
    <>
      <PanelTitle>
        Next round <span className="text-sky">in</span>
      </PanelTitle>
      <div className="mt-5 flex gap-2 sm:gap-3">
        <FlipTile size="lg" value={d ? String(d.days) : "—"} unit="Days" />
        <FlipTile size="lg" value={d ? pad2(d.hours) : "—"} unit="Hours" />
        <FlipTile size="lg" value={d ? pad2(d.mins) : "—"} unit="Mins" />
        <FlipTile size="lg" value={d ? pad2(d.secs) : "—"} unit="Secs" />
      </div>
      <p className={caption}>{event ? `${event.title} · ${fmtDate(event.date!, true)}` : `${SITE.gameName} · Apr 3, 2027`}</p>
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
        <div className="hatch mt-5 rounded-xl border-2 border-dashed border-edge px-4 py-7 text-center font-display text-2xl font-black tracking-[-0.01em]">
          Burns start at launch
        </div>
      )}
      <p className={caption}>Creator fees claimed &amp; routed on-chain every 5 minutes</p>
    </>
  );
}

function Remaining() {
  const alive = TEAMS.filter(isAlive);
  return (
    <>
      <div className="flex items-end gap-3">
        <span className="font-display text-[clamp(64px,8vw,92px)] font-black leading-[0.78] tracking-[-0.01em] text-sky">{alive.length}</span>
        <PanelTitle>
          coin teams
          <br />
          still alive
        </PanelTitle>
      </div>
      <ul className="mt-5 grid grid-cols-6 gap-x-1 gap-y-2.5 sm:grid-cols-8">
        {alive.map((c) => (
          <li key={c.id} className="flex flex-col items-center gap-1">
            <TeamBadge c={c} size={34} />
            <span className="max-w-full truncate font-narrow text-[11px] font-bold uppercase text-snow/70">{c.abbr}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-hand text-lg text-sky">survive and advance!</p>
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
