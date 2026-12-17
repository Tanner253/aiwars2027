"use client";

import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import { isAlive } from "@/config/candidates";
import { fmtOdds } from "@/lib/format";
import { useTeamRows } from "@/lib/market-context";
import TeamBadge from "../TeamBadge";

export default function Matchup() {
  const teams = useTeamRows().filter(isAlive).sort((a,b) => (b.odds ?? -1) - (a.odds ?? -1)).slice(0,2);
  if (teams.length < 2) return null;
  return (
    <Link href={`/models/?a=${teams[0].id}&b=${teams[1].id}`} className="panel matchup">
      <h2 className="eyebrow"><Swords size={18} color="var(--accent)"/> Head to head</h2>
      <div className="versus">
        {teams.map(team =>
          <div key={team.id}>
            <TeamBadge c={team} size={38} />
            <span>{team.name}</span>
            <strong>{fmtOdds(team.odds)}</strong>
          </div>
        )}
        <span className="font-display">VS</span>
      </div>
      <div className="text-link">Compare labs <ArrowRight size={16}/></div>
    </Link>
  );
}
