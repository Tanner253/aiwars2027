"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, Swords } from "lucide-react";
import { isAlive, TEAMS } from "@/config/candidates";
import { fmtOdds } from "@/lib/format";
import { useTeamRows } from "@/lib/market-context";

export default function Matchup() {
  const teams = useTeamRows().filter(isAlive).sort((a,b) => (b.odds ?? -1) - (a.odds ?? -1)).slice(0,2);
  if (teams.length < 2) return null;
  return (
    <Link href={`/models/?a=${teams[0].id}&b=${teams[1].id}`} className="panel matchup">
      <h2 className="eyebrow"><Swords size={18} color="var(--accent)"/> Head to head</h2>
      <div className="versus">
        {teams.map(team =>
          <div key={team.id} style={{ "--n": TEAMS.findIndex(t => t.id === team.id) } as CSSProperties}>
            <div className="duel-portrait" aria-hidden="true"><span className="pilot-art" /></div>
            <span className="font-narrow">{team.name}</span>
            <strong>{fmtOdds(team.odds)}</strong>
          </div>
        )}
        <span className="font-display">VS</span>
      </div>
      <div className="text-link">Compare labs <ArrowRight size={16}/></div>
    </Link>
  );
}
