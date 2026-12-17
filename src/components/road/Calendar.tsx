"use client";

import { useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import { EVENTS, checkTime, stageLabel, type RaceEvent } from "@/config/race";
import { fmtDate } from "@/lib/format";
import { useNow } from "@/lib/useNow";

const dropouts: RaceEvent[] = TEAMS.filter((team) => team.status === "out" && team.outDate).map((team) => ({
  id: `out-${team.id}`,
  title: `${team.name} out of the race`,
  stage: team.outAt ?? "q1",
  date: team.outDate!,
  place: team.nickname,
  result: "Out",
}));

const events = [...EVENTS, ...dropouts].sort((a, b) => (a.date ?? "z").localeCompare(b.date ?? "z"));
const monthKey = (date: string | null) => date?.slice(0, 7) ?? "";
const monthLabel = (month: string) => month
  ? new Date(month + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
  : "Date TBD";

const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

function calendarFile(event: RaceEvent, now: number) {
  const start = checkTime(event.date!);
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AI Wars 2027//Checkpoints//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@aiwars2027.fun`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `SUMMARY:AI Wars 2027 - ${event.title}`,
    "DESCRIPTION:Check the Text Arena leaderboard for the #1 AI model.",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(content);
}

function MonthGrid({ list, today }: { list: RaceEvent[]; today: string }) {
  const [month, setMonth] = useState("");
  const months = [...new Set(list.map((e) => monthKey(e.date)).filter(Boolean))].sort();
  const active = months.includes(month) ? month : monthKey(list.find((e) => e.date)?.date ?? null);
  if (!active) return null;
  const first = new Date(active + "-01");
  const dayCount = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const index = months.indexOf(active);
  return (
    <section className="panel race-month">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={!index} onClick={() => setMonth(months[index - 1])}>
          <ChevronLeft size={17} />
        </button>
        <h2 className="text-base font-semibold tracking-tight" aria-live="polite">{monthLabel(active)}</h2>
        <button type="button" aria-label="Next month" disabled={index === months.length - 1} onClick={() => setMonth(months[index + 1])}>
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="race-month-days">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => <span key={i} className="eyebrow">{day}</span>)}
        {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length: dayCount }, (_, i) => {
          const day = i + 1;
          const date = `${active}-${String(day).padStart(2, "0")}`;
          const event = list.find((e) => e.date === date);
          const current = date === today ? "date" : undefined;
          return event ? (
            <a key={day} href={`#${event.id}`} aria-current={current} aria-label={`${fmtDate(date)} · ${event.title}`}>
              {day}
            </a>
          ) : <span key={day} aria-current={current}>{day}</span>;
        })}
      </div>
      <p className="flex items-center justify-center gap-2 text-xs text-fog">
        <span className="size-2 rounded-sm bg-[var(--accent)]" />Race dates · select to jump
      </p>
    </section>
  );
}

const filters = ["Upcoming", "Past", "All"] as const;

export default function Calendar() {
  const now = useNow(15_000) ?? 0;
  const today = new Date(now).toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
  const [filter, setFilter] = useState<(typeof filters)[number]>("Upcoming");
  const past = (e: RaceEvent) => !!e.result || (!!e.date && checkTime(e.date) <= now);
  const list = events.filter((e) => filter === "All" || past(e) === (filter === "Past"));
  if (filter === "Past") list.reverse();
  const months = [...new Set(list.map((e) => monthKey(e.date)))];

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="race-filters" role="group" aria-label="Calendar filter">
          {filters.map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-2 text-sm text-fog"><Clock3 size={16} />All checkpoints at noon ET</div>
      </div>

      {!list.length ? (
        <div role="status" className="panel py-12 text-center text-sm text-fog">
          {filter === "Past" ? "No past events yet." : "No upcoming events."}
          <button type="button" onClick={() => setFilter("All")} className="race-action ml-3">View all</button>
        </div>
      ) : (
        <div className="race-grid race-calendar">
          <MonthGrid key={filter} list={list} today={today} />
          <div className="panel race-schedule">
            {months.map((month) => (
              <section key={month}>
                <h2 className="eyebrow">{monthLabel(month)}</h2>
                <ul>
                  {list.filter((e) => monthKey(e.date) === month).map((e) => (
                    <li key={e.id} id={e.id} tabIndex={-1}>
                      <div className="race-date" aria-current={e.date === today ? "date" : undefined}>
                        {e.date ? (
                          <>
                            <span className="eyebrow">{new Date(e.date).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}</span>
                            <span className="text-xl font-semibold">{e.date.slice(-2)}</span>
                          </>
                        ) : e.when ?? "TBD"}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold tracking-tight">{e.title}</div>
                        <p className="mt-0.5 text-xs text-fog">
                          {e.date === today && <span className="text-[var(--accent)]">Today · </span>}
                          {e.stage.startsWith("crown") ? e.place : `${stageLabel(e.stage)} · ${e.place}`}
                        </p>
                      </div>
                      {past(e) ? (
                        <span className="ml-auto text-right text-xs font-medium">{e.result ?? "Pending"}</span>
                      ) : e.date && (
                        <a
                          className="race-calendar-add"
                          href={calendarFile(e, now)}
                          download={`aiwars-${e.date}.ics`}
                          aria-label={`Add ${e.title} to calendar`}
                          title="Download calendar event"
                        >
                          <CalendarPlus size={17} /><span className="hidden sm:inline">Add to calendar</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
