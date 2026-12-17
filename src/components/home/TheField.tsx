"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CONFERENCES, isAlive } from "@/config/candidates";
import { fmtDate, fmtOdds, fmtUsdShort } from "@/lib/format";
import { oddsCheckDate } from "@/lib/market";
import { useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import { winner } from "@/lib/race";
import Badge from "../Badge";
import SectionTitle from "../SectionTitle";
import TeamBadge from "../TeamBadge";
import { Wrap } from "../ui";

// The leaderboard: every lab with a coin, ranked by Polymarket's odds of holding the #1 model at
// the next checkpoint, with bars that fill in once the board scrolls into view.

// Fill the bars once the board scrolls into view.
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

const pts = (v: number | null) => (v === null || Math.abs(v) < 0.0005 ? null : `${v > 0 ? "▲" : "▼"} ${Math.abs(v * 100).toFixed(1)}`);

function Row({ r, rank, max, seen, i }: { r: TeamRow; rank: number; max: number; seen: boolean; i: number }) {
  const width = r.odds !== null && max > 0 ? Math.max(2, (r.odds / max) * 100) : 0;
  const week = pts(r.oddsWeek);
  const lead = rank === 1;
  return (
    <li>
      <Link
        href={`/labs/#${r.id}`}
        className={`group grid grid-cols-[34px_40px_minmax(0,1fr)_64px] items-center gap-3 rounded-lg border px-3 py-2.5 transition hover:border-sky hover:bg-plate-2 sm:grid-cols-[40px_44px_minmax(0,1.1fr)_minmax(0,1.6fr)_70px_80px_90px] ${
          lead ? "border-royal bg-royal/15 shadow-hard" : "border-edge bg-plate"
        } ${isAlive(r) ? "" : "opacity-45"}`}
      >
        <span className={`text-center font-display text-2xl tabular-nums leading-none ${lead ? "text-sky" : "text-snow/60"}`}>{rank}</span>
        <TeamBadge c={r} size={40} dim={false} />
        <span className="min-w-0">
          <span className="block truncate font-display text-lg leading-tight">{r.school}</span>
          <span className="block truncate font-narrow text-[12px] font-bold uppercase tracking-[0.06em]" style={{ color: CONFERENCES[r.conference].text }}>
            {CONFERENCES[r.conference].short} · ${r.ticker}
          </span>
        </span>
        <span className="relative hidden h-7 overflow-hidden rounded bg-night sm:block" aria-hidden="true">
          <span
            className="absolute inset-y-0 left-0 rounded transition-[width] duration-1000 ease-out"
            style={{
              width: seen ? `${width}%` : "0%",
              transitionDelay: `${i * 60}ms`,
              background: lead ? "linear-gradient(90deg, var(--color-royal), var(--color-sky))" : CONFERENCES[r.conference].color,
              opacity: lead ? 1 : 0.55,
            }}
          />
        </span>
        <span className={`text-right font-display text-xl tabular-nums leading-none ${lead ? "text-sky" : ""}`}>{fmtOdds(r.odds)}</span>
        <span className={`hidden text-right font-mono text-xs tabular-nums sm:block ${week ? (r.oddsWeek! > 0 ? "text-up" : "text-down") : "text-snow/35"}`}>
          {week ?? "—"}
          {week && <span className="text-snow/40"> 7d</span>}
        </span>
        <span className="hidden text-right font-mono text-xs tabular-nums text-snow/70 sm:block">{r.market ? fmtUsdShort(r.market.marketCap) : "Soon"}</span>
      </Link>
    </li>
  );
}

function Crown() {
  const w = winner();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-edge bg-royal p-5 text-center shadow-hard-lg">
      <span className="font-narrow text-[13px] font-bold uppercase tracking-[0.12em]">The 2027 crown</span>
      {w ? <TeamBadge c={w} size={84} /> : <Badge size={84} />}
      <span className="font-display text-2xl leading-tight">{w ? w.school : "Who holds #1?"}</span>
      <span className="font-mono text-[12px] text-snow/70">Dec 31, 2027 · noon ET</span>
    </div>
  );
}

export default function TheField() {
  const { oddsEvent, oddsUrl, oddsLoaded } = useMarket();
  const rows = [...useTeamRows()].sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1));
  const max = rows[0]?.odds ?? 0;
  const [ref, seen] = useSeen<HTMLOListElement>();

  return (
    <section className="border-b border-edge py-14 sm:py-20">
      <Wrap>
        <SectionTitle
          kicker="The leaderboard"
          title={
            <>
              {rows.length} labs. <span className="hl">One #1.</span>
            </>
          }
          aside={
            <p className="max-w-xs font-hand text-lg leading-snug text-sky">
              ranked by Polymarket&apos;s odds of holding the #1 model
              {oddsEvent ? ` at the ${fmtDate(oddsCheckDate(oddsEvent))} check` : ""}
            </p>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0">
            <div className="mb-2 hidden grid-cols-[40px_44px_minmax(0,1.1fr)_minmax(0,1.6fr)_70px_80px_90px] gap-3 px-3 font-narrow text-[12px] font-bold uppercase tracking-[0.08em] text-snow/50 sm:grid">
              <span className="text-center">#</span>
              <span />
              <span>Lab</span>
              <span>Chance of #1</span>
              <span className="text-right">Odds</span>
              <span className="text-right">Move</span>
              <span className="text-right">Coin cap</span>
            </div>
            <ol ref={ref} className="space-y-2">
              {rows.map((r, i) => (
                <Row key={r.id} r={r} rank={i + 1} max={max} seen={seen} i={i} />
              ))}
            </ol>
            <p className="mt-3 font-narrow text-[13px] font-bold uppercase tracking-[0.05em] text-snow/50">
              {oddsEvent ? (
                <>
                  Odds:{" "}
                  <a href={oddsUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-1 underline-offset-2 hover:text-sky">
                    {oddsEvent.title} ↗
                  </a>
                </>
              ) : oddsLoaded ? (
                "Polymarket odds unavailable right now"
              ) : (
                "Loading Polymarket odds…"
              )}
            </p>
          </div>
          <div className="h-72 lg:sticky lg:top-24 lg:h-80 lg:self-start">
            <Crown />
          </div>
        </div>
      </Wrap>
    </section>
  );
}
