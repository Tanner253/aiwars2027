"use client";

import Link from "next/link";
import { TEAMS } from "@/config/candidates";
import { EVENTS, STAGES, checkTime, type RaceEvent } from "@/config/race";
import { fmtDate, fmtOdds } from "@/lib/format";
import { useTeamRows } from "@/lib/market-context";
import { useNow } from "@/lib/useNow";
import TeamBadge from "../TeamBadge";

// Every checkpoint of the race, grouped by stage: who held #1 once a check is decided (from the
// `result` in config/race.ts, e.g. "Google #1"), the next check highlighted, and a tally of who has
// held the top spot most.
const labIn = (result?: string) => (result ? TEAMS.find((t) => result.toLowerCase().includes(t.school.toLowerCase())) : undefined);

function Cell({ e, next, favorite }: { e: RaceEvent; next: boolean; favorite?: { school: string; odds: number | null } }) {
  const lab = labIn(e.result);
  return (
    <li
      className={`flex min-h-[92px] flex-col justify-between rounded-lg border p-3 ${
        next ? "border-sky bg-plate-2 shadow-hard" : lab ? "border-edge bg-plate" : "border-edge bg-night-2"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2 font-narrow text-[12px] font-bold uppercase tracking-[0.06em]">
        <span className={next ? "text-sky" : "text-snow/60"}>{e.date ? fmtDate(e.date) : (e.when ?? "TBD")}</span>
        {next && <span className="animate-pulse text-sky">● Next</span>}
      </div>
      <div className="mt-1 text-sm font-semibold leading-tight">{e.title}</div>
      {lab ? (
        <div className="mt-2 flex items-center gap-2">
          <TeamBadge c={lab} size={26} />
          <span className="font-display text-base leading-none">{lab.school}</span>
          <span className="ml-auto font-mono text-xs text-sky">#1</span>
        </div>
      ) : e.result ? (
        <div className="mt-2 font-narrow text-sm font-bold uppercase text-sky">{e.result}</div>
      ) : next && favorite ? (
        <div className="mt-2 font-narrow text-[12px] font-bold uppercase tracking-[0.05em] text-snow/70">
          Favorite: <span className="text-snow">{favorite.school}</span> {fmtOdds(favorite.odds)}
        </div>
      ) : (
        <div className="mt-2 font-display text-lg leading-none text-snow/25">?</div>
      )}
    </li>
  );
}

export default function Checkpoints() {
  const now = useNow();
  const rows = useTeamRows();
  const favorite = [...rows].filter((r) => r.odds !== null).sort((a, b) => b.odds! - a.odds!)[0];
  const next = now === null ? null : EVENTS.find((e) => e.date && !e.result && checkTime(e.date) > now);

  const tally = new Map<string, number>();
  for (const e of EVENTS) {
    const lab = labIn(e.result);
    if (lab) tally.set(lab.id, (tally.get(lab.id) ?? 0) + 1);
  }
  const held = [...tally.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ lab: TEAMS.find((t) => t.id === id)!, n }));

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-[clamp(30px,4.6vw,56px)] leading-none">Every checkpoint</h2>
        <p className="mt-2 max-w-2xl text-snow/75">
          The Text Arena leaderboard is checked at noon ET on the 15th and the last day of every month. Here is who held #1 at each check, and who&apos;s favored at the next one.
        </p>
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-3 rounded-lg border border-edge bg-plate px-4 py-3">
        <span className="font-narrow text-sm font-bold uppercase tracking-[0.08em] text-sky">Times at #1</span>
        {held.length ? (
          held.map(({ lab, n }) => (
            <Link key={lab.id} href={`/labs/#${lab.id}`} className="flex items-center gap-2 rounded-md border border-edge bg-night px-2 py-1 hover:border-sky">
              <TeamBadge c={lab} size={22} />
              <span className="font-semibold">{lab.school}</span>
              <span className="font-mono text-sm text-sky">×{n}</span>
            </Link>
          ))
        ) : (
          <span className="text-snow/70">No checkpoint decided yet. The first is the 2026 crown, Dec 31 at noon ET.</span>
        )}
      </div>

      <div className="space-y-8">
        {STAGES.map((s) => {
          const list = EVENTS.filter((e) => e.stage === s.id);
          if (!list.length) return null;
          return (
            <section key={s.id}>
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
                <h3 className="font-display text-2xl leading-none">{s.label}</h3>
                <span className="font-narrow text-sm font-bold uppercase tracking-[0.08em] text-snow/55">{s.when}</span>
              </div>
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {list.map((e) => (
                  <Cell key={e.id} e={e} next={next?.id === e.id} favorite={favorite} />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
