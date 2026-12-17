"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Flag } from "lucide-react";
import { EVENTS, checkTime } from "@/config/race";
import { fmtDate } from "@/lib/format";
import { pad2, splitDuration } from "@/lib/useNow";
import "./checkpoint.css";

const units = ["days", "hours", "mins", "secs"] as const;
const unitNames = { days: "day", hours: "hour", mins: "minute", secs: "second" };
type Tick = { now: number; previous: number | null };

// Align to wall-clock seconds. Resume straight at the correct time after a hidden
// tab or suspended device, without spinning through missed digits.
function useClock() {
  const [tick, setTick] = useState<Tick | null>(null);
  useEffect(() => {
    let timer: number;
    function sync() {
      clearTimeout(timer);
      if (document.hidden) return;
      const stamp = Date.now();
      const now = stamp - stamp % 1000;
      setTick(last => last?.now === now ? last : {
        now,
        previous: last?.now === now - 1000 ? last.now : null,
      });
      timer = window.setTimeout(sync, now + 1000 - stamp);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return tick;
}

function Wheels({ text, previous }: { text: string; previous?: string }) {
  return (
    <strong>
      {Array.from(text, (digit, i) => {
        const last = previous?.[i];
        const changed = last !== undefined && digit !== last;
        return (
          <span key={`${i}-${digit}`} className={changed ? "clock-wheel rolling" : "clock-wheel"}>
            {changed && <span className="wheel-out" data-digit={last} />}
            <span className="wheel-in">{digit}</span>
          </span>
        );
      })}
    </strong>
  );
}

export default function Checkpoint({ compact = false }: { compact?: boolean }) {
  const tick = useClock();
  const event = EVENTS.find(e => e.date && !e.result && checkTime(e.date) > (tick?.now ?? 0));
  const deadline = event?.date ? checkTime(event.date) : null;
  const time = tick && deadline ? splitDuration(deadline - tick.now) : null;
  const before = tick?.previous && deadline ? splitDuration(deadline - tick.previous) : null;

  return (
    <section className="panel checkpoint" aria-label={event ? "Next checkpoint" : "Final checkpoint"}>
      <div className="eyebrow"><Flag size={16} color="var(--accent)" fill="var(--accent)" />{event ? "Next checkpoint" : "Final checkpoint"}</div>
      <h2 className="font-display">{event?.title.replace(/^The /i, "") ?? "Race complete"}</h2>
      {event?.date && (
        <>
          <p>{fmtDate(event.date, true)} <span>·</span> 12:00 PM ET</p>
          <div className="checkpoint-clock" role="timer" aria-live="off" aria-label="Time remaining">
            <span className="sr-only">{time && units.map(k => `${time[k]} ${unitNames[k]}${time[k] === 1 ? "" : "s"}`).join(", ")}</span>
            {units.map(k => (
              <div key={k} aria-hidden="true">
                <Wheels text={time ? pad2(time[k]) : "––"} previous={before ? pad2(before[k]) : undefined} />
                <small className="eyebrow">{k}</small>
              </div>
            ))}
          </div>
        </>
      )}
      {!compact && <Link className="text-link" href="/race/?view=calendar">View race calendar <ArrowRight size={16} /></Link>}
    </section>
  );
}
