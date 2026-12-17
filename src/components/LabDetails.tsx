"use client";

import { ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { statusLabel } from "@/config/candidates";
import { fmtDate, fmtNum, fmtOdds, fmtPct, fmtUsd, fmtUsdShort } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useMarket, type TeamRow } from "@/lib/market-context";
import Modal from "./Modal";
import BuyButton from "./BuyButton";
import CopyAddress from "./CopyAddress";
import TeamBadge from "./TeamBadge";
import { Trend, type History } from "./Trends";

export function OddsMove({ change }: { change: number | null }) {
  if (change === null) return <span className="text-fog">—</span>;
  const Icon = change > 0 ? ChevronUp : ChevronDown;
  const points = Number((Math.abs(change) * 100).toFixed(2));
  return <span className={`odds-move ${change > 0 ? "text-up" : change < 0 ? "text-down" : "text-fog"}`}
      title={`${change > 0 ? "+" : change < 0 ? "−" : ""}${points} percentage points`}>
      {change !== 0 && <Icon strokeWidth={2.6} size={15}/>}
      <span className="sr-only">{change > 0 ? "Up " : change < 0 ? "Down " : ""}</span>
      {points} <span>pts</span>
    </span>;
}

export default function LabDetails({ lab, history, close }: { lab: TeamRow; history: History; close: () => void }) {
  const { oddsEvent, oddsFailed } = useMarket();
  const market = lab.market;
  return (
    <Modal label={lab.name + " details"} onClose={close}>
      <div className="flex items-center gap-4 pr-8">
        <TeamBadge size={56} c={lab} />
        <div className="min-w-0"><h2 className="text-2xl font-semibold tracking-tight">{lab.name}</h2>
          <p className="mt-1 text-sm text-fog">{lab.nickname} · {statusLabel(lab)}</p></div>
      </div>
      <div className="mt-6 mb-4 flex flex-wrap items-end justify-between gap-3 border-t border-edge pt-5">
        <div><p className="eyebrow">{oddsFailed ? "Last known odds" : "Win odds"}{oddsEvent && " · " + fmtDate(oddsCheckDate(oddsEvent), true)}</p>
          <strong className="mt-2 block text-3xl font-semibold">{fmtOdds(lab.odds)}</strong></div>
        <a className="text-link" href={lab.pmUrl} target="_blank" rel="noopener noreferrer">Polymarket <ArrowUpRight size={15}/></a>
      </div>
      <Trend points={history[lab.id]} detailed />
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div>24h <OddsMove change={lab.oddsDay}/></div>
        <div>7d <OddsMove change={lab.oddsWeek}/></div>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-edge pt-5">
        <span className="text-lg font-semibold">${lab.ticker}</span>
        {!lab.mint && <span className="soon">Soon</span>}
      </div>
      {market && <dl className="my-4 grid grid-cols-2 gap-4 text-sm">
        {[["Price",fmtUsd(market.priceUsd)],["Market cap",fmtUsdShort(market.marketCap)],["24h volume",fmtUsdShort(market.volume24h)],
          ["24h price",fmtPct(market.change24h)],["Holders",fmtNum(lab.holders?.count)],["Liquidity", fmtUsdShort(market.liquidityUsd)]].map(([k,v]) =>
          <div key={k}><dt className="eyebrow mb-1">{k}</dt><dd>{v}</dd></div>)}
      </dl>}
      {lab.mint ? <div className="mt-4 grid gap-3"><CopyAddress address={lab.mint}/><BuyButton mint={lab.mint} ticker={lab.ticker}/></div>
        : <p className="mt-2 text-sm text-fog">Contract address and trading links will appear at launch.</p>}
    </Modal>
  );
}
