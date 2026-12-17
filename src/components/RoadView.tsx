"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Flag, Ticket } from "lucide-react";
import { TEAMS } from "@/config/candidates";
import { EVENTS } from "@/config/race";
import PageHero from "./PageHero";
import Calendar from "./road/Calendar";
import Checkpoints from "./road/Checkpoints";
import Pickem from "./road/Pickem";
import "./road/race.css";

const views = [
  { key: "road", title: "Checkpoints", Icon: Flag },
  { key: "calendar", title: "Calendar", Icon: CalendarDays },
  { key: "pickem", title: "Pick’em", Icon: Ticket },
] as const;

function RaceContent({ view, code = null }: { view: (typeof views)[number]["key"]; code?: string | null }) {
  const decided = EVENTS.filter((e) => e.result).length;
  return (
    <>
      <div className="race-bar">
        <nav aria-label="Race views">
          {views.map(({ key, title, Icon }) => (
            <Link
              key={key}
              href={view === key && code ? `/race/?view=pickem&b=${encodeURIComponent(code)}` : `/race/?view=${key}`}
              scroll={false}
              aria-current={view === key ? "page" : undefined}
            >
              <Icon size={17} />{title}
            </Link>
          ))}
        </nav>
        <div className="race-progress">
          <span className="eyebrow"><b>{decided}</b> / {EVENTS.length} decided</span>
          <span aria-hidden="true">
            {EVENTS.map((event) => <i key={event.id} className={event.result ? "is-decided" : ""} />)}
          </span>
        </div>
      </div>
      {view === "road" && <Checkpoints />}
      {view === "calendar" && <Calendar />}
      {view === "pickem" && <Pickem code={code} />}
    </>
  );
}

function LinkedRaceView() {
  const params = useSearchParams();
  const view = views.find((v) => v.key === params.get("view"))?.key ?? "road";
  return <RaceContent view={view} code={view === "pickem" ? params.get("b") : null} />;
}

export default function RoadView() {
  return (
    <>
      <PageHero
        kicker={`${TEAMS.length} labs · ${EVENTS.length} checkpoints`}
        title="The race"
        subtitle="Which lab will build the best AI model? The team at #1 on Text Arena at noon ET on December 31, 2027 takes the crown."
      />
      <div className="wrap race">
        <Suspense fallback={<RaceContent view="road" />}>
          <LinkedRaceView />
        </Suspense>
      </div>
    </>
  );
}
