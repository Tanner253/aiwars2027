"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, Crown } from "lucide-react";
import { isAlive, TEAMS } from "@/config/candidates";
import { fmtDate, fmtOdds } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useFieldOdds, useMarket, useTeamRows } from "@/lib/market-context";
import { Trend, useTrends } from "../Trends";
import LabDetails, { OddsMove } from "../LabDetails";
import "./standings-motion.css";

const pilotColors = ["#28f5b2", "#ff843b", "#ffe335", "#4d9fff", "#ff378f"];

export default function Standings() {
  const rows = useTeamRows();
  const { oddsLoaded, oddsFailed, oddsUrl, oddsEvent } = useMarket();
  const history = useTrends();
  const board = useRef<HTMLOListElement>(null);
  const [selected, select] = useState("");
  const rest = useFieldOdds();
  const [week, setWeek] = useState(true);
  const current = rows.find(r => r.id === selected);
  const sorted = [...rows].sort((a,b) => Number(isAlive(b)) - Number(isAlive(a)) || (b.odds ?? -1) - (a.odds ?? -1));

  // A row entering below the fold should still get its first reveal. Keep
  // each button usable even before hydration and stop observing after entry.
  useEffect(() => {
    if (!board.current || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-arrived", "");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px 48px" });
    for (const row of board.current.children) observer.observe(row);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="panel standings" id="standings">
      <div className="board-title">
        <h2 className="font-display">Lab <span>standings</span></h2>
        {oddsEvent && !oddsFailed && <span className="live-tag"><i className="animate-pulse-dot" /> Live</span>}
        <a className="board-source text-link" href={oddsUrl} target="_blank" rel="noopener noreferrer">
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5 17 1v18L2 15zm0 0 15 5-15 5" fill="none" stroke="#599dff" strokeWidth="2" strokeLinejoin="round"/></svg>
          Polymarket <ArrowUpRight size={14} />
        </a>
      </div>
      {oddsLoaded && (!oddsEvent || oddsFailed) && <p role="status" className="feed-notice">{oddsEvent ? "Updates paused. Showing the last available odds." : oddsFailed ? "Odds are unavailable. We’ll retry automatically." : "Waiting for the next checkpoint market to open."}</p>}
      <div className="standing-row col-labels eyebrow">
        <span>#</span><span>Lab</span><span>Win odds</span>
        <button type="button" aria-label={week ? "7 day change, switch to 24 hour change" : "24 hour change, switch to 7 day change"} onClick={() => setWeek(!week)}>{week ? "7D" : "24H"} <span>Change</span> <ChevronDown size={13} className={week ? undefined : "rotate-180"}/></button>
        <span className="trend-label">7D trend</span>
      </div>
      <ol id="rankings" ref={board}>
        {sorted.map((r,i) => {
          const pilot = TEAMS.findIndex(team => team.id === r.id);
          return (
          <li key={r.id} style={{ "--n": pilot, "--team-light": pilotColors[pilot] ?? r.stripe, "--row-delay": `${i * 55}ms` } as CSSProperties}>
            <button className="standing-row entry" type="button" onClick={() => select(r.id)} aria-haspopup="dialog"
              aria-label={`View ${r.name}, $${r.ticker}, ${fmtOdds(r.odds)} win odds`}>
              <span className="pos">{r.odds !== null ? String(i + 1).padStart(2, "0") : "–"}</span>
              <span className="lab-cell">
                <span aria-hidden="true" className="pilot-cut"><span className="pilot-art" /></span>
                <span><strong>{r.name}{i === 0 && r.odds !== null && <Crown className="leader" size={15} />}</strong>
                <small>${r.ticker}</small></span>
              </span>
              <span className="probability">
                {oddsLoaded ? <strong key={r.odds}>{fmtOdds(r.odds)}</strong> : <span className="skeleton h-4 w-11"/>}
                <span className="track">{r.odds !== null && <span style={{ width: r.odds*100+"%" }}/>}</span>
              </span>
              <span key={week ? "week" : "day"} className="move-cell"><OddsMove change={week ? r.oddsWeek : r.oddsDay}/></span>
              <span className="trend-cell"><Trend points={history[r.id]} /></span>
              <ChevronRight size={17} className="row-arrow" />
            </button>
          </li>
          );
        })}
      </ol>
      <div className="board-foot">
        <span className="field-odds">Rest of the field <strong>{fmtOdds(rest)}</strong></span>
        <Link className="text-link" href="/labs/">Lab coins <ArrowRight size={15} /></Link>
        <Link className="make-picks" href="/race/?view=pickem">Make your picks <ArrowRight size={17} strokeWidth={2.6} /></Link>
      </div>
      {oddsEvent && <p className="board-note">Odds of ranking #1 on Text Arena on {fmtDate(oddsCheckDate(oddsEvent), true)}. Changes are in percentage points.</p>}
      {current && <LabDetails lab={current} history={history} close={() => select("")} />}
    </section>
  );
}
