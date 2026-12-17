"use client";

import Link from "next/link";
import { CONFERENCES, isAlive, statusLabel } from "@/config/candidates";
import { pumpUrl } from "@/config/site";
import { changeColor, fmtCompact, fmtDir, fmtOdds, fmtOddsDelta, fmtUsd, fmtUsdShort } from "@/lib/format";
import type { TeamRow } from "@/lib/market-context";

// A team's coin card, cut out of the bracket sheet: a jersey panel in team colours (nickname small,
// school big, the scoreboard code as a watermark, a sash in the second colour), then the numbers.
// No logos. Live coins show price + 24h and link to pump.fun. Before launch the headline number is
// the Polymarket title odds and the card links to that market (or to the board, with fallback="board").
export default function TokenCard({
  r,
  banner,
  id,
  fallback = "polymarket",
}: {
  r: TeamRow;
  banner?: React.ReactNode;
  id?: string;
  fallback?: "polymarket" | "board";
}) {
  const m = r.market;
  const out = !isAlive(r);
  const sub = r.status === "running" ? `${CONFERENCES[r.conference].short} · Alive` : statusLabel(r);

  const body = (
    <>
      {banner}
      <div className="relative h-[150px] overflow-hidden border-b-2 border-edge sm:h-[164px]" style={{ background: r.color, color: r.on }}>
        <div aria-hidden="true" className="absolute -right-6 -top-10 h-[160%] w-16 rotate-[24deg]" style={{ background: r.stripe }} />
        <div aria-hidden="true" className="absolute right-12 -top-10 h-[160%] w-2.5 rotate-[24deg] opacity-70" style={{ background: r.stripe }} />
        <div
          aria-hidden="true"
          className="absolute -right-1 bottom-[-0.16em] font-display text-[clamp(96px,13vw,140px)] font-black leading-none tracking-[-0.01em] opacity-[0.18]"
          style={{ color: r.on }}
        >
          {r.abbr}
        </div>
        <div className="relative p-4">
          <div className="font-narrow text-sm font-bold uppercase tracking-[0.08em] opacity-85">{r.nickname}</div>
          <div className="max-w-[80%] font-display text-[clamp(30px,3.2vw,40px)] font-black leading-[0.9] tracking-[-0.01em]">{r.school}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 px-4 py-3">
        <div className="flex flex-wrap gap-1.5 font-narrow text-[13px] font-bold uppercase tracking-[0.04em]">
          <span className="rounded-full border-2 border-edge bg-royal px-2 text-snow">${r.ticker}</span>
          <span className="rounded-full border-2 border-edge bg-night px-2">{sub}</span>
        </div>
        {m ? (
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[28px] font-black leading-none tracking-[-0.01em] tabular-nums">{fmtUsd(m.priceUsd)}</span>
            <span className={`font-mono text-sm font-bold tabular-nums ${changeColor(m.change24h)}`}>{fmtDir(m.change24h)}</span>
          </div>
        ) : (
          <div className="text-right">
            <span className="font-display text-[30px] font-black leading-none tracking-[-0.01em] tabular-nums">{fmtOdds(r.odds)}</span>
            <span className="block font-narrow text-[12px] font-bold uppercase tracking-[0.06em] text-snow/60">
              title odds{r.oddsWeek !== null && <span className={`ml-1.5 ${changeColor(r.oddsWeek)}`}>{fmtOddsDelta(r.oddsWeek)} 7d</span>}
            </span>
          </div>
        )}
      </div>
      <dl className="mt-auto grid grid-cols-3 divide-x-2 divide-edge border-t-2 border-edge bg-night text-center">
        {[
          ["Mkt cap", m ? fmtUsdShort(m.marketCap) : "Soon"],
          ["Vol 24h", m ? fmtUsdShort(m.volume24h) : "Soon"],
          r.holders ? ["Holders", fmtCompact(r.holders.count)] : ["Odds", fmtOdds(r.odds)],
        ].map(([k, v]) => (
          <div key={k} className="px-1 py-2">
            <dt className="font-narrow text-[12px] font-bold uppercase tracking-[0.06em] text-snow/55">{k}</dt>
            <dd className="font-mono text-[13px] font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );

  const cls = `press group relative flex flex-col overflow-hidden rounded-xl border-2 border-edge bg-plate shadow-hard scroll-mt-40 ${
    out ? "opacity-60 grayscale hover:opacity-100 hover:grayscale-0" : ""
  }`;

  const external = (href: string, label: string, hint: string) => (
    <a id={id} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cls}>
      <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full border-2 border-edge bg-royal px-2 py-0.5 font-narrow text-[12px] font-bold uppercase tracking-[0.04em] text-snow opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
        {hint} ↗
      </span>
      {body}
    </a>
  );
  if (r.mint) return external(pumpUrl(r.mint), `${r.name}: buy $${r.ticker} on pump.fun`, "Buy on pump.fun");
  if (fallback === "polymarket") return external(r.pmUrl, `${r.name}: title odds on Polymarket`, "Odds on Polymarket");
  return (
    <Link id={id} href={`/teams/#${r.id}`} aria-label={`${r.name} on the teams board`} className={cls}>
      {body}
    </Link>
  );
}
