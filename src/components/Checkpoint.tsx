"use client";

import Link from "next/link";
import { ArrowRight, Flag } from "lucide-react";
import { EVENTS, checkTime } from "@/config/race";
import { fmtDate } from "@/lib/format";
import { pad2, splitDuration, useNow } from "@/lib/useNow";
import "./checkpoint.css";

export default function Checkpoint({ compact = false }: { compact?: boolean }) {
  const now = useNow();
  const event = EVENTS.find(e => e.date && !e.result && checkTime(e.date) > (now ?? 0));
  const time = now && event?.date ? splitDuration(checkTime(event.date) - now) : null;

  return (
    <section className="panel checkpoint" aria-label="Next checkpoint">
      <div className="eyebrow"><Flag size={16} color="var(--accent)" fill="var(--accent)" />{event ? "Next checkpoint" : "Final checkpoint"}</div>
      <h2 className="font-display">{event?.title.replace(/^The /i, "") ?? "Race complete"}</h2>
      {event?.date && (
        <>
          <p>{fmtDate(event.date, true)} <span>·</span> 12:00 PM ET</p>
          <div className="checkpoint-clock" role="timer" aria-label="Time remaining">
            {(["days","hours","mins","secs"] as const).map(k => (
              <div key={k}><strong>{time ? pad2(time[k]) : "––"}</strong><small className="eyebrow">{k}</small></div>
            ))}
          </div>
        </>
      )}
      {!compact && <Link className="text-link" href="/race/?view=calendar">View race calendar <ArrowRight size={16} /></Link>}
    </section>
  );
}
