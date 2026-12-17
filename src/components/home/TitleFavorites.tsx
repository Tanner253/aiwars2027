"use client";

import Link from "next/link";
import { useState } from "react";
import { CONFERENCES } from "@/config/candidates";
import { SITE } from "@/config/site";
import { changeColor, fmtDir, fmtOdds, fmtUsdShort } from "@/lib/format";
import { useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import SectionTitle from "../SectionTitle";
import TeamBadge from "../TeamBadge";
import { Wrap } from "../ui";

const COLS = {
  name: { label: "Lab", key: (r: TeamRow) => r.name, text: true },
  odds: { label: "Odds", key: (r: TeamRow) => r.odds ?? -1, text: false },
  mcap: { label: "Mkt cap", key: (r: TeamRow) => r.market?.marketCap ?? -1, text: false },
  change: { label: "24h", key: (r: TeamRow) => r.market?.change24h ?? -Infinity, text: false },
} as const;
type Col = keyof typeof COLS;

// The power rankings: the top 8 labs by odds of holding #1, sortable.
export default function TitleFavorites() {
  const rows = useTeamRows();
  const { oddsLoaded, oddsUrl } = useMarket();
  const [sort, setSort] = useState<{ col: Col; desc: boolean }>({ col: "odds", desc: true });

  const top8 = [...rows].sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1)).slice(0, 8);
  const sorted = [...top8].sort((a, b) => {
    const c = COLS[sort.col];
    const x = c.key(a);
    const y = c.key(b);
    const d = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number);
    return (sort.desc ? -d : d) || 0;
  });

  const head = (col: Col, cls = "") => {
    const active = sort.col === col;
    return (
      <button
        type="button"
        onClick={() => setSort((s) => ({ col, desc: s.col === col ? !s.desc : !COLS[col].text }))}
        className={`flex items-center gap-1 font-narrow text-[13px] font-bold uppercase tracking-[0.06em] ${active ? "text-sky" : "text-snow/65 hover:text-snow"} ${cls}`}
        aria-label={`Sort by ${COLS[col].label}`}
      >
        {COLS[col].label}
        {active && <span aria-hidden="true">{sort.desc ? "▼" : "▲"}</span>}
      </button>
    );
  };

  const grid = "grid grid-cols-[28px_minmax(0,1fr)_64px] items-center gap-3 md:grid-cols-[36px_minmax(0,1fr)_80px_100px_90px]";

  return (
    <section className="py-14 sm:py-20">
      <Wrap>
        <SectionTitle
          kicker="Live from Polymarket"
          title="The favorites"
          aside={
            <a href={oddsUrl} target="_blank" rel="noopener noreferrer" className="font-narrow text-lg font-bold uppercase tracking-[0.04em] underline decoration-2 underline-offset-4 hover:text-sky">
              Polymarket ↗
            </a>
          }
        />
        <div className="panel overflow-hidden rounded-xl">
          <div className={`${grid} bg-plate-2 px-4 py-2.5`}>
            <span className="font-narrow text-[13px] font-bold uppercase tracking-[0.06em] text-snow/65">#</span>
            {head("name")}
            {head("odds", "justify-end")}
            {head("mcap", "hidden justify-end md:flex")}
            {head("change", "hidden justify-end md:flex")}
          </div>
          {!oddsLoaded
            ? Array.from({ length: 8 }, (_, i) => (
                <div key={i} className={`${grid} border-b-2 border-edge px-4 py-3 last:border-0`}>
                  <span className="skeleton h-5 w-5" />
                  <span className="skeleton h-5 w-40" />
                  <span className="skeleton h-5 w-12 justify-self-end" />
                </div>
              ))
            : sorted.map((r, i) => (
                <Link
                  key={r.id}
                  href={`/labs/#${r.id}`}
                  className={`${grid} border-b-2 border-edge px-4 py-2.5 transition last:border-0 hover:bg-royal`}
                >
                  <span className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-sm font-bold ${i < 3 ? "bg-royal text-snow" : "bg-night-2"}`}>{i + 1}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <TeamBadge c={r} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        <span className="sm:hidden">{r.school}</span>
                        <span className="hidden sm:inline">{r.name}</span>
                      </span>
                      <span className="block font-narrow text-[13px] font-bold uppercase tracking-[0.04em]" style={{ color: CONFERENCES[r.conference].text }}>
                        {CONFERENCES[r.conference].short} · ${r.ticker}
                      </span>
                    </span>
                  </span>
                  <span className="text-right font-display text-xl font-black tracking-[-0.01em] tabular-nums">{fmtOdds(r.odds)}</span>
                  <span className="hidden text-right font-mono text-sm tabular-nums md:block">{r.market ? fmtUsdShort(r.market.marketCap) : "Soon"}</span>
                  <span className={`hidden text-right font-mono text-sm tabular-nums md:block ${changeColor(r.market?.change24h)}`}>
                    {r.market ? fmtDir(r.market.change24h) : "—"}
                  </span>
                </Link>
              ))}
        </div>
        <div className="mt-5 text-center">
          <Link href="/labs/" className="font-narrow text-lg font-bold uppercase tracking-[0.04em] underline decoration-2 underline-offset-4 hover:text-sky">
            All {rows.length} labs →
          </Link>
        </div>
      </Wrap>
    </section>
  );
}
