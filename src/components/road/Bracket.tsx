"use client";

import Link from "next/link";
import { useState } from "react";
import { CONFERENCES, TEAMS, isAlive, seedLine, type Team } from "@/config/candidates";
import { STAGES } from "@/config/race";
import { fmtOdds } from "@/lib/format";
import { useTeamRows, type TeamRow } from "@/lib/market-context";
import { ROAD, currentColumn, finalists, reachedColumn, survival, winner } from "@/lib/race";
import Badge from "../Badge";
import TeamBadge from "../TeamBadge";

const whenOf = (i: number) => STAGES.find((s) => s.id === ROAD[i].stages[0])!.when;

function sortRows(rows: TeamRow[]) {
  return [...rows].sort((a, b) => survival(b) - survival(a) || (b.odds ?? -1) - (a.odds ?? -1));
}

// One team in the bracket, with its conference colour down the left edge. `ended` marks the
// column where an eliminated team's run ended.
function Chip({ r, ended }: { r: TeamRow; ended: boolean }) {
  const out = ended && !isAlive(r);
  const crowned = r.status === "nominee" || r.status === "winner";
  const seed = seedLine(r);
  return (
    <Link
      href={`/teams/#${r.id}`}
      title={`${r.name}${seed ? ` · ${seed}` : ""}${out ? " (eliminated)" : ""}`}
      className={`flex min-w-0 items-center gap-1.5 rounded border border-l-[3px] px-1.5 py-1 transition hover:-translate-y-0.5 hover:border-sky ${
        crowned ? "border-edge bg-royal text-snow" : out ? "border-edge bg-plate opacity-45" : "border-edge bg-night-2"
      }`}
      style={{ borderLeftColor: CONFERENCES[r.conference].color }}
    >
      <TeamBadge c={r} size={22} dim={false} />
      <span className={`min-w-0 flex-1 truncate font-narrow text-[12px] font-bold uppercase tracking-[0.03em] ${out ? "line-through" : ""}`}>
        {r.seed ? <span className="mr-1 opacity-60">{r.seed}</span> : null}
        {r.school}
      </span>
      <span className="font-mono text-[11px] tabular-nums opacity-80">{fmtOdds(r.odds)}</span>
    </Link>
  );
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="rounded border border-dashed border-edge px-2 py-2 text-center font-narrow text-[11px] font-bold uppercase tracking-[0.06em] text-snow/55">{label}</div>
  );
}

function Column({ i, rows, className = "flex min-w-0 flex-col gap-1.5" }: { i: number; rows: TeamRow[]; className?: string }) {
  const cur = currentColumn();
  const list = sortRows(rows.filter((r) => reachedColumn(r) >= i));
  return (
    <div className={className}>
      {i > cur && list.length === 0 ? <Placeholder label={i === ROAD.length - 1 ? "Final Four" : "TBD"} /> : list.map((r) => <Chip key={r.id} r={r} ended={reachedColumn(r) === i} />)}
    </div>
  );
}

function FinalSlot({ c, n }: { c?: Team; n: number }) {
  return (
    <div className="rounded-md border-2 border-edge bg-plate p-2 shadow-hard">
      <div className="font-narrow text-[10px] font-bold uppercase tracking-[0.08em] text-sky">Finalist {n}</div>
      {c ? (
        <div className="mt-1 flex items-center gap-2">
          <TeamBadge c={c} size={30} />
          <span className="truncate font-bold">{c.name}</span>
        </div>
      ) : (
        <div className="mt-1 font-display font-black text-lg tracking-[-0.01em] text-snow/55">To be decided</div>
      )}
    </div>
  );
}

function Final() {
  const w = winner();
  const [f1, f2] = finalists();
  return (
    <div className="flex flex-col gap-2">
      <div className="text-center font-narrow text-[11px] font-bold uppercase tracking-[0.1em] text-sky">Apr 5, 2027 · Ford Field</div>
      <FinalSlot c={f1} n={1} />
      <div className="text-center font-display font-black text-2xl text-sky">VS</div>
      <FinalSlot c={f2} n={2} />
      <div className="mt-2 rounded-lg border border-edge bg-plate p-3 text-center shadow-hard">
        {w ? (
          <Crowned c={w} label="◆ National Champion" />
        ) : (
          <>
            <Badge size={60} className="mx-auto" />
            <div className="mt-2 font-display font-black text-xl leading-tight tracking-[-0.01em]">National Championship</div>
            <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.08em] text-snow/60">One champion</div>
          </>
        )}
      </div>
    </div>
  );
}

function Crowned({ c, label }: { c: Team; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <TeamBadge c={c} size={56} />
      <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.08em] text-sky">{label}</div>
      <div className="font-display font-black text-xl leading-tight tracking-[-0.01em]">{c.name}</div>
    </div>
  );
}

export default function Bracket() {
  const rows = useTeamRows();
  const cur = currentColumn();
  const [tab, setTab] = useState(Math.min(cur, ROAD.length));
  const head = (i: number) => (
    <div className={`mb-2 border-b-2 pb-1.5 ${i === cur ? "border-edge" : "border-edge"}`}>
      <div className={`font-narrow text-xs font-bold uppercase tracking-[0.06em] ${i === cur ? "text-sky" : "text-snow/80"}`}>
        {ROAD[i].short} {i === cur && "●"}
      </div>
      <div className="font-narrow text-[10px] uppercase tracking-[0.06em] text-snow/55">{whenOf(i)}</div>
    </div>
  );

  return (
    <>
      {/* Desktop: every round left → right, narrowing to the title game on the right. */}
      <div className="hidden xl:block">
        <div className="grid grid-cols-[repeat(6,minmax(0,1fr))_minmax(210px,1.3fr)] gap-3">
          {ROAD.map((_, i) => (
            <div key={i}>
              {head(i)}
              <Column i={i} rows={rows} />
            </div>
          ))}
          <Final />
        </div>
        <p className="mt-6 text-center font-narrow text-xs font-bold uppercase tracking-[0.06em] text-snow/55">
          The {TEAMS.length} coin teams only · seeds and regions fill in on Selection Sunday, Mar 14
        </p>
      </div>

      {/* Mobile & tablet: one round at a time. */}
      <div className="xl:hidden">
        <div role="tablist" aria-label="Round" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[...ROAD.map((r) => r.short), "Title"].map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={`shrink-0 rounded-md border px-3 py-2 font-narrow text-sm font-bold uppercase tracking-[0.05em] ${
                tab === i ? "border-edge bg-royal text-snow" : i === cur ? "border-edge text-sky" : "border-edge text-snow/75"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mb-3 font-narrow text-sm font-bold uppercase tracking-[0.06em] text-snow/70">
          {tab < ROAD.length ? `${ROAD[tab].label} · ${whenOf(tab)}` : "National Championship · Apr 5, 2027"}
          {tab === cur && <span className="ml-2 text-sky">● Now</span>}
          {tab < cur && <span className="ml-2 text-snow/55">Decided</span>}
        </div>
        {tab < ROAD.length ? (
          <Column i={tab} rows={rows} className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4" />
        ) : (
          <div className="mx-auto max-w-sm">
            <Final />
          </div>
        )}
      </div>
    </>
  );
}
