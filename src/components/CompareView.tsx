"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeftRight, ArrowRight, ArrowUpRight, Check, ChevronDown, Link2 } from "lucide-react";
import { isAlive } from "@/config/candidates";
import { fmtDate, fmtOdds } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import { OddsMove } from "./LabDetails";
import PageHero from "./PageHero";
import TeamBadge from "./TeamBadge";
import OddsChart from "@/app/models/OddsChart";
import "./compare.css";

const pathFor = (a: string, b: string) => `/models/?${new URLSearchParams({ a, b })}`;

function CopyMatch({ path }: { path: string }) {
  const [result, setResult] = useState("");
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(""), 2400);
    return () => clearTimeout(timer);
  }, [result]);
  async function copy() {
    const url = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult(url);
    }
  }
  return (
    <>
      <button type="button" className="text-link" onClick={copy} aria-live="polite">
        {result === "copied" ? <><Check size={16} />Link copied</> : <><Link2 size={16} />Copy matchup</>}
      </button>
      {result && result !== "copied" && (
        <input className="max-w-full rounded border border-edge p-2 text-sm" aria-label="Matchup link"
          readOnly value={result} onFocus={e => e.target.select()} />
      )}
    </>
  );
}

function LabPicker({ rows, lab, label, pick }: {
  rows: TeamRow[];
  lab: TeamRow;
  label: string;
  pick: (id: string) => void;
}) {
  return (
    <label className="duel-picker">
      <TeamBadge c={lab} size={47} />
      <span>{lab.name}<ChevronDown size={17} /></span>
      <select aria-label={label} value={lab.id} onChange={e => pick(e.target.value)}>
        {rows.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </label>
  );
}

export default function CompareView() {
  const params = useSearchParams();
  const rows = useTeamRows();
  const { oddsEvent, oddsFailed, oddsLoaded, oddsUrl } = useMarket();
  const ranked = [...rows].sort((a,b) => Number(isAlive(b)) - Number(isAlive(a)) || (b.odds ?? -1) - (a.odds ?? -1));
  const requestedB = rows.find(r => r.id === params.get("b"));
  const a = rows.find(r => r.id === params.get("a")) ?? ranked.find(r => r !== requestedB)!;
  const b = requestedB && requestedB !== a ? requestedB : ranked.find(r => r !== a)!;
  const path = pathFor(a.id, b.id);

  function pick(first: string, second: string) {
    // Selecting the lab on the opposite side exchanges the two positions.
    const next = first === second ? pathFor(b.id, a.id) : pathFor(first, second);
    window.history.replaceState(null, "", next);
  }
  const metrics = [
    { label: "Win odds", value: (r: TeamRow) => <strong className="font-display">{fmtOdds(r.odds)}</strong> },
    { label: "24h change", value: (r: TeamRow) => <OddsMove change={r.oddsDay} /> },
    { label: "7d change", value: (r: TeamRow) => <OddsMove change={r.oddsWeek} /> },
    { label: "Lab coin", value: (r: TeamRow) => (
      <Link className="text-link" href={`/labs/#${r.id}`} aria-label={`View ${r.name} and $${r.ticker}`}>
        ${r.ticker} <ArrowRight size={14} />
      </Link>
    ) },
  ];

  return (
    <>
      <PageHero
        kicker={oddsEvent ? `${fmtDate(oddsCheckDate(oddsEvent), true)} checkpoint` : "Checkpoint odds"}
        title="Head to head"
        subtitle="Pick two labs to compare their chances of taking first place on Text Arena against the full field."
      >
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <CopyMatch key={path} path={path} />
          <a className="text-link" href={oddsUrl} target="_blank" rel="noopener noreferrer">
            Polymarket <ArrowUpRight size={15} />
          </a>
        </div>
      </PageHero>
      <div className="wrap duel">
        {oddsLoaded && (!oddsEvent || oddsFailed) && (
          <p role="status" className="mb-4 text-sm text-fog">
            {oddsEvent ? "Updates paused. Showing the last available odds." : "No checkpoint odds available right now."}
          </p>
        )}
        <div className="panel duel-table" style={{ "--first": a.stripe, "--second": b.stripe } as React.CSSProperties}>
          <table aria-label="Checkpoint odds comparison" aria-busy={!oddsLoaded}>
            <colgroup><col /><col className="duel-center"/><col /></colgroup>
            <thead>
              <tr>
                <th id="duel-a" scope="col">
                  <LabPicker label="First lab" rows={rows} lab={a} pick={id => pick(id, b.id)} />
                </th>
                <td>
                  <button className="btn" type="button" aria-label="Swap labs" title="Swap labs" onClick={() => pick(b.id, a.id)}>
                    <ArrowLeftRight size={18} />
                  </button>
                </td>
                <th id="duel-b" scope="col">
                  <LabPicker label="Second lab" rows={rows} lab={b} pick={id => pick(a.id, id)} />
                </th>
              </tr>
            </thead>
            <tbody>
              {metrics.map(({ label, value }, i) => (
                <tr key={label}>
                  <td headers={`duel-a metric-${i}`}>{value(a)}</td>
                  <th id={`metric-${i}`} className="eyebrow" scope="row">{label}</th>
                  <td headers={`duel-b metric-${i}`}>{value(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <OddsChart labs={[a,b]} />
        <p className="mt-4 text-sm leading-relaxed text-fog">
          Odds come from Polymarket. Changes are in percentage points.
        </p>
      </div>
    </>
  );
}
