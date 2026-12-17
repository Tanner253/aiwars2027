"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronRight, LayoutGrid, List, Search, X } from "lucide-react";
import { isAlive, statusLabel } from "@/config/candidates";
import { changeColor, fmtCompact, fmtOdds, fmtPct, fmtUsdShort } from "@/lib/format";
import { useFieldOdds, useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import LabDetails, { OddsMove } from "./LabDetails";
import PageHero from "./PageHero";
import TeamBadge from "./TeamBadge";
import { Trend, useTrends } from "./Trends";
import "./labs.css";

const VIEW_KEY = "aiw27_teams_view";
type Sort = "odds" | "gains" | "losses" | "marketCap" | "volume24h" | "name";

function order(rows: TeamRow[], sort: Sort) {
  const score = (r: TeamRow, prev: boolean) => {
    if (sort === "marketCap" || sort === "volume24h") {
      const m = r.market;
      if (!m) return -1;
      if (prev && sort === "marketCap" && m.change24h > -100) return m.marketCap / (1 + m.change24h / 100);
      return m[sort];
    }
    if (sort === "gains" || sort === "losses")
      return r.oddsWeek === null ? -Infinity : (sort === "gains" ? 1 : -1) * r.oddsWeek;
    return r.odds === null ? -1 : r.odds - (prev ? r.oddsDay ?? 0 : 0);
  };
  const ranked = (prev: boolean) => [...rows].sort((a,b) =>
    sort === "name" ? a.name.localeCompare(b.name) :
    Number(isAlive(b)) - Number(isAlive(a)) || score(b,prev) - score(a,prev)
  );
  const previous = ranked(true);
  return ranked(false).map((r,i) => ({
    row: r, rank: i + 1,
    move: (sort === "marketCap" && r.market || sort === "odds" && r.oddsDay !== null)
      ? previous.indexOf(r) - i : null,
  }));
}

function Highlights({ rows, open }: { rows: TeamRow[]; open: (id: string) => void }) {
  const rising = rows.filter(r => r.oddsWeek !== null).sort((a,b) => b.oddsWeek! - a.oddsWeek!);
  const movers = [rising[0], rising.at(-1)];
  if (rising.length < 2 || rising[0].oddsWeek! <= 0 || rising[rising.length - 1].oddsWeek! >= 0) return null;
  return (
    <div className="panel lab-highlights">
      {movers.map((r, i) => r && (
        <button key={r.id} type="button" onClick={() => open(r.id)}>
          <span className="eyebrow">{i ? "Biggest drop" : "Biggest rise"} · 7D</span>
          <span className="mt-3 flex items-center gap-2"><TeamBadge c={r} size={30}/>{r.name}</span>
          <span className="mt-2 block text-sm"><OddsMove change={r.oddsWeek} /></span>
        </button>
      ))}
    </div>
  );
}

export default function TeamsView() {
  const rows = useTeamRows();
  const fieldOdds = useFieldOdds();
  const { oddsUrl, oddsLoaded, oddsEvent, oddsFailed, marketsFailed, statsFailed } = useMarket();
  const [view, setView] = useState<"table" | "cards">("table");
  const [chosen, choose] = useState<Sort | null>(null);
  const [query, search] = useState("");
  const [selected, select] = useState("");
  const history = useTrends();
  const current = rows.find(r => r.id === selected);
  const markets = rows.flatMap(r => r.market ? [r.market] : []);
  const live = markets.length > 0;
  const sort = chosen ?? (live ? "marketCap" : "odds");
  const filtered = order(rows, sort).filter(({ row: r }) =>
    [r.name, r.nickname, "$"+r.ticker].some(s => s.toLowerCase().includes(query.trim().toLowerCase()))
  );

  useEffect(() => {
    try {
      const v = localStorage.getItem(VIEW_KEY);
      if (v === "table" || v === "cards") setView(v);
    } catch {}
  }, []);
  // Gallery links land on the same detail view as selecting a standings row.
  useEffect(() => {
    const readHash = () => select(window.location.hash.slice(1));
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);
  function closeDetails() {
    if (window.location.hash === "#" + selected) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    select("");
  }
  function show(v: "table" | "cards") {
    setView(v);
    try { localStorage.setItem(VIEW_KEY, v); } catch {}
  }

  return (
    <>
      <PageHero kicker={`${rows.filter(isAlive).length} labs in the race`} title="The labs"
        subtitle="Compare each lab’s chance of winning the next checkpoint. Open a lab for odds history, coin details and trading links."
        aside={<Highlights rows={rows} open={select} />}>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a className="text-link" href={oddsUrl} target="_blank" rel="noopener noreferrer">Polymarket <ArrowUpRight size={15} /></a>
        </div>
      </PageHero>

      <div className="wrap lab-browser">
        {live && <div className="panel lab-totals">
          <div><span className="eyebrow">Lab market cap</span><strong>{fmtUsdShort(markets.reduce((a,m) => a + m.marketCap,0))}</strong></div>
          <div><span className="eyebrow">24h volume</span><strong>{fmtUsdShort(markets.reduce((a,m) => a + m.volume24h,0))}</strong></div>
          <div><span className="eyebrow">Avg. 24h price change</span><strong>{fmtPct(markets.reduce((a,m) => a + m.change24h,0)/markets.length)}</strong></div>
        </div>}
        <div className="lab-tools">
          <div className="lab-search">
            <Search size={17} />
            <input aria-label="Search labs or tickers" placeholder="Search labs or tickers" value={query} onChange={e => search(e.target.value)}/>
            {query && <button type="button" onClick={() => search("")} aria-label="Clear search"><X size={16}/></button>}
          </div>
          <label className="lab-sort">
            <span className="sr-only">Sort labs by</span>
            <select value={sort} onChange={e => choose(e.target.value as Sort)}>
              <option value="odds">Win odds</option>
              <option value="gains">Biggest rises · 7D</option>
              <option value="losses">Biggest drops · 7D</option>
              {live && <option value="marketCap">Market cap</option>}
              {live && <option value="volume24h">24h volume</option>}
              <option value="name">Lab name A–Z</option>
            </select>
            <ChevronDown size={16}/>
          </label>
          <div role="group" className="lab-switch" aria-label="Lab layout">
            <button type="button" aria-label="Table view" aria-pressed={view === "table"} onClick={() => show("table")}><List size={19}/></button>
            <button type="button" aria-label="Card view" aria-pressed={view === "cards"} onClick={() => show("cards")}><LayoutGrid size={17}/></button>
          </div>
        </div>
        {(oddsFailed || (oddsLoaded && !oddsEvent)) && <p role="status" className="mb-4 text-sm text-fog">{oddsEvent ? "Showing the last available odds." : "No checkpoint odds available right now."}</p>}
        {(marketsFailed || statsFailed) && <p role="status" className="mb-4 text-sm text-fog">Coin updates are temporarily unavailable.</p>}
        {filtered.length === 0 ? <div className="panel p-10 text-center"><p className="mb-4">No matching labs</p><button type="button" className="btn compact" onClick={() => search("")}>Clear search</button></div> :
        <div className={`lab-results ${view === "cards" ? "lab-grid" : "lab-list panel"} ${live ? "with-markets" : ""}`}>
          {view === "table" && <div className="lab-line lab-labels eyebrow">
            <span>#</span><span>Lab</span><span>Win odds</span>
            <span className="lab-change">7D change</span>
            {!live && <span className="lab-trend">7D trend</span>}
            <span>{live ? "Mkt cap" : "Coin"}</span>
            {live && <><span className="lab-price">24h price</span><span className="lab-volume">Volume</span><span className="lab-holders">Holders</span></>}
          </div>}
          {filtered.map(({ row:r, rank, move }) => (
            <button id={r.id} key={r.id} type="button" onClick={() => select(r.id)}
              className={`lab-line lab-option ${view === "cards" ? "panel" : ""}`} aria-label={"View " + r.name + " details"}>
              <span className="lab-position">{rank}
                {!!move && <span className={move > 0 ? "text-up" : "text-down"} title="Rank change since yesterday">{move > 0 ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>}{Math.abs(move)}</span>}
              </span>
              <span className="flex min-w-0 items-center gap-3">
                <TeamBadge c={r} size={view === "cards" ? 46 : 38} />
                <span className="min-w-0"><strong className="block truncate">{r.name}</strong>
                <small className="block truncate">${r.ticker}<span className="lab-region"> · {r.status === "running" ? r.nickname : statusLabel(r)}</span></small></span>
              </span>
              <span className="lab-odds"><span className="eyebrow">Win odds</span>{fmtOdds(r.odds)}</span>
              <span className="lab-change"><span className="eyebrow">7D change</span><OddsMove change={r.oddsWeek}/></span>
              {(!live || view === "cards") && <span className="lab-trend"><Trend points={history[r.id]}/></span>}
              <span className="lab-market">{!r.mint && !r.market ? <span className="soon">Soon</span> : r.market ? fmtUsdShort(r.market.marketCap) : "Listed"}</span>
              {live && view === "table" && <>
                <span className={"lab-price "+changeColor(r.market?.change24h)}>{fmtPct(r.market?.change24h)}</span>
                <span className="lab-volume">{fmtUsdShort(r.market?.volume24h)}</span>
                <span className="lab-holders">{fmtCompact(r.holders?.count)}</span>
              </>}
              <ChevronRight className="lab-chevron" size={17}/>
            </button>
          ))}
        </div>}
        <p className="mt-4 text-sm text-fog">
          {fieldOdds !== null && <span className="mr-3 text-snow">Rest of the field <strong>{fmtOdds(fieldOdds)}</strong></span>}
          Win odds come from Polymarket. Changes are measured in percentage points.
        </p>

      </div>
      {current && <LabDetails lab={current} history={history} close={closeDetails} />}
    </>
  );
}
