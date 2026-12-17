"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ChevronDown, Crown, Flag, Trophy } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import { CURRENT_STAGE, EVENTS, STAGES, checkTime, type RaceEvent } from "@/config/race";
import { fmtDate, fmtOdds } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useMarket, useTeamRows } from "@/lib/market-context";
import { useNow } from "@/lib/useNow";
import Checkpoint from "../Checkpoint";
import TeamBadge from "../TeamBadge";

const stages = STAGES.map((stage) => ({
  ...stage,
  events: EVENTS.filter((event) => event.stage === stage.id),
})).filter((stage) => stage.events.length);

const quarters = stages.filter((stage) => stage.events.length > 1);
const leader = (result?: string) => TEAMS.find((team) => result?.toLowerCase().includes(team.school.toLowerCase()));

function Standings() {
  const wins = TEAMS.map((team) => ({
    team,
    count: EVENTS.filter((e) => leader(e.result)?.id === team.id).length,
  })).filter((entry) => entry.count).sort((a, b) => b.count - a.count);

  return (
    <section className="panel race-tally">
      <div className="flex items-center gap-3">
        <Trophy size={20} color="var(--accent)" />
        <h2 className="text-lg font-semibold tracking-tight">Times at #1</h2>
      </div>
      {wins.length ? (
        <ol className="mt-3 divide-y divide-edge">
          {wins.map(({ team, count }) => (
            <li key={team.id}>
              <Link href={`/labs/#${team.id}`} className="flex items-center gap-3 py-3 text-sm font-medium hover:text-[var(--accent)]">
                <TeamBadge c={team} size={30} /> {team.name}
                <span className="ml-auto font-mono">{count}</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-fog">Each time a lab leads Text Arena at a checkpoint, it earns a spot here.</p>
      )}
    </section>
  );
}

function Favorite() {
  const { oddsEvent, oddsUrl } = useMarket();
  const favorite = useTeamRows().filter((lab) => lab.odds !== null).sort((a, b) => b.odds! - a.odds!)[0];
  if (!favorite || !oddsEvent) return null;
  return (
    <a href={oddsUrl} target="_blank" rel="noreferrer" className="panel race-favorite">
      <span className="eyebrow flex items-center justify-between gap-2">
        {fmtDate(oddsCheckDate(oddsEvent))} favorite · Polymarket <ArrowUpRight size={16} />
      </span>
      <span className="mt-3 flex items-center gap-3 text-lg font-semibold tracking-tight">
        <TeamBadge c={favorite} size={36} /> {favorite.name}
        <span className="ml-auto font-mono text-base">{fmtOdds(favorite.odds)}</span>
      </span>
    </a>
  );
}

function Result({ event, now, next }: { event: RaceEvent; now: number; next: boolean }) {
  const lab = leader(event.result);
  if (lab) return (
    <Link className="race-winner" href={`/labs/#${lab.id}`}>
      <TeamBadge c={lab} size={24} />{lab.school} <span className="sr-only">at #1</span>
    </Link>
  );
  if (event.result) return <span className="text-sm">{event.result}</span>;
  if (next) return <span className="race-next">Next</span>;
  return <span className="text-xs text-fog">{event.date && checkTime(event.date) <= now ? "Pending" : "Scheduled"}</span>;
}

export default function Checkpoints() {
  const now = useNow(15_000) ?? 0;
  const next = EVENTS.find((e) => e.date && !e.result && checkTime(e.date) > now);
  const [open, setOpen] = useState(() => quarters.filter((stage) => stage.events.some((e) => !e.result)).slice(0, 1).map((s) => s.id));
  const allOpen = open.length === quarters.length;

  return (
    <div className="race-grid">
      <section className="panel race-season">
        <header>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="race-title font-display">Season timeline</h2>
            <button className="race-action" type="button" onClick={() => setOpen(allOpen ? [] : quarters.map((s) => s.id))}>
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-fog">We record the top lab on Text Arena at noon ET on the 15th and last day of each month.</p>
        </header>
        <ol>
          {stages.map((stage) => {
            const current = stage.id === CURRENT_STAGE;
            const closed = stage.events.every((e) => e.result);
            const expanded = open.includes(stage.id);
            const single = stage.events.length === 1;
            const Icon = single ? Crown : closed ? Check : Flag;
            return (
              <li key={stage.id} className="race-stage" aria-current={current ? "step" : undefined}>
                <span className="race-marker"><Icon size={17} /></span>
                {single ? (
                  <div className="race-stage-title">
                    <div>
                      <h3>{stage.short}</h3>
                      <p>{stage.when}</p>
                    </div>
                    <Result event={stage.events[0]} now={now} next={next?.id === stage.events[0].id} />
                  </div>
                ) : (
                  <>
                    <h3>
                      <button
                        type="button"
                        className="race-stage-title"
                        aria-expanded={expanded}
                        aria-controls={stage.id}
                        onClick={() => setOpen(expanded ? open.filter((id) => id !== stage.id) : [...open, stage.id])}
                      >
                        <span>
                          {stage.label}
                          <span className="block mt-0.5 text-xs font-normal text-fog">{stage.when} · {stage.events.length} checkpoints</span>
                        </span>
                        {next?.stage === stage.id && !expanded && <span className="race-next ml-auto">Next</span>}
                        <ChevronDown size={18} />
                      </button>
                    </h3>
                    <ol id={stage.id} hidden={!expanded}>
                      {stage.events.map((event) => (
                        <li key={event.id} className="race-stop">
                          <span className="font-mono text-xs text-fog">{event.date ? fmtDate(event.date) : event.when ?? "TBD"}</span>
                          <span>{event.title}</span>
                          <Result event={event} now={now} next={event.id === next?.id} />
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <aside className="race-aside">
        <Checkpoint compact />
        <Favorite />
        <Standings />
      </aside>
    </div>
  );
}
