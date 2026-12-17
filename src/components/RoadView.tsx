"use client";

import { useEffect, useState } from "react";
import { TEAMS } from "@/config/candidates";
import { CURRENT_STAGE, EVENTS, STAGES, stageIndex } from "@/config/race";
import PageHero from "./PageHero";
import Calendar from "./road/Calendar";
import Checkpoints from "./road/Checkpoints";
import Pickem from "./road/Pickem";
import { Segmented, Wrap } from "./ui";

type View = "road" | "calendar" | "pickem";
const VIEWS: View[] = ["road", "calendar", "pickem"];

export default function RoadView() {
  const [view, setView] = useState<View>("road");
  const decided = EVENTS.filter((e) => e.result).length;
  const current = stageIndex(CURRENT_STAGE);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("view") as View | null;
    if (v && VIEWS.includes(v)) setView(v);
  }, []);

  const pick = (v: View) => {
    setView(v);
    const url = new URL(window.location.href);
    url.searchParams.set("view", v);
    if (v !== "pickem") url.searchParams.delete("b");
    history.replaceState(null, "", url);
  };

  const chips = [
    ["Stage", STAGES[current].label],
    ["Checkpoints", `${decided}/${EVENTS.length} decided`],
    ["Crown", "Dec 31, 2027 · noon ET"],
  ];

  return (
    <>
      <PageHero variant="cobalt" kicker="Road to the 2027 crown" title="The Race" subtitle={`${TEAMS.length} labs, ${EVENTS.length} checkpoints, one crown. Who holds the #1 model when the leaderboard is checked?`}>
        <div className="mt-6 flex flex-wrap gap-2">
          {chips.map(([k, v]) => (
            <span key={k} className="rounded-md border border-edge bg-plate px-3 py-1.5 font-narrow text-sm font-bold uppercase tracking-[0.06em]">
              <span className="text-snow/60">{k}</span> <span className="text-sky">{v}</span>
            </span>
          ))}
        </div>
      </PageHero>

      <Wrap className="pt-8">
        <ol className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [mask-image:linear-gradient(90deg,#000_85%,transparent)] sm:mx-0 sm:px-0 lg:[mask-image:none]">
          {STAGES.map((s, i) => {
            const state = i < current ? "done" : i === current ? "now" : "next";
            return (
              <li
                key={s.id}
                aria-current={state === "now" ? "step" : undefined}
                className={`min-w-[150px] flex-1 rounded-lg border p-3 ${
                  state === "now"
                    ? "border-edge bg-royal text-snow shadow-hard"
                    : state === "done"
                      ? "border-edge bg-plate text-snow/55"
                      : "border-edge bg-plate"
                }`}
              >
                <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.07em] opacity-80">
                  {s.when}
                  {state === "now" && " · ● Now"}
                  {state === "done" && " · ✓"}
                </div>
                <div className="mt-1 font-display text-xl leading-tight tracking-[-0.01em]">{s.label}</div>
                {state === "now" && <div className="mt-1 text-sm">{s.blurb}</div>}
              </li>
            );
          })}
        </ol>

        <div className="mb-8 mt-8">
          <Segmented
            label="Race view"
            value={view}
            onChange={pick}
            options={[
              { v: "road", l: "Checkpoints" },
              { v: "calendar", l: "Calendar" },
              { v: "pickem", l: "Pick'em" },
            ]}
          />
        </div>

        {view === "road" && <Checkpoints />}
        {view === "calendar" && <Calendar />}
        {view === "pickem" && <Pickem />}
      </Wrap>
    </>
  );
}
