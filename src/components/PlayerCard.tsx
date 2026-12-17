"use client";

import { pumpUrl } from "@/config/site";
import { changeColor, fmtCompact, fmtDir, fmtUsd, fmtUsdShort } from "@/lib/format";
import type { PlayerRow } from "@/lib/market-context";

// A player coin's card, in its team's colours: first name small, last name set big, the player's
// initials as a watermark and the team coin it trades against. No photos, no logos.
export default function PlayerCard({ p }: { p: PlayerRow }) {
  const t = p.team;
  const m = p.market;
  const initials = `${p.first.slice(0, 1)}${p.last.slice(0, 1)}`.toUpperCase();
  return (
    <a
      href={pumpUrl(p.mint)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${p.name}: buy $${p.ticker} on pump.fun`}
      className="press group relative flex flex-col overflow-hidden rounded-xl border-2 border-edge bg-plate shadow-hard"
    >
      <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full border-2 border-edge bg-royal px-2 py-0.5 font-narrow text-[12px] font-bold uppercase tracking-[0.04em] text-snow opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
        Buy on pump.fun ↗
      </span>
      <div className="relative h-[150px] overflow-hidden border-b-2 border-edge" style={{ background: t.color, color: t.on }}>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2.5" style={{ background: t.stripe }} />
        <div aria-hidden="true" className="absolute inset-x-0 top-4 h-1 opacity-70" style={{ background: t.stripe }} />
        <div
          aria-hidden="true"
          className="absolute -right-1 bottom-[-0.16em] font-display text-[clamp(96px,13vw,140px)] font-black leading-none tracking-[-0.01em] opacity-[0.18]"
          style={{ color: t.on }}
        >
          {initials}
        </div>
        <div className="relative p-4 pt-7">
          {p.first && <div className="font-narrow text-sm font-bold uppercase tracking-[0.08em] opacity-85">{p.first}</div>}
          <div className="max-w-[82%] truncate font-display text-[clamp(30px,3.4vw,40px)] font-black leading-[0.9] tracking-[-0.01em]" title={p.name}>
            {p.last}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 px-4 py-3">
        <div className="flex flex-wrap gap-1.5 font-narrow text-[13px] font-bold uppercase tracking-[0.04em]">
          <span className="rounded-full border-2 border-edge bg-royal px-2 text-snow">${p.ticker}</span>
          <span className="rounded-full border-2 border-edge bg-night px-2">Paired to ${t.ticker}</span>
        </div>
        {m ? (
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[28px] font-black leading-none tracking-[-0.01em] tabular-nums">{fmtUsd(m.priceUsd)}</span>
            {p.fullMarket && <span className={`font-mono text-sm font-bold tabular-nums ${changeColor(m.change24h)}`}>{fmtDir(m.change24h)}</span>}
          </div>
        ) : (
          <div className="font-narrow text-sm font-bold uppercase tracking-[0.06em] text-snow/60">Price loading</div>
        )}
      </div>
      <dl className="mt-auto grid grid-cols-3 divide-x-2 divide-edge border-t-2 border-edge bg-night text-center">
        {[
          ["Mkt cap", m ? fmtUsdShort(m.marketCap) : "—"],
          ["Vol 24h", m && p.fullMarket ? fmtUsdShort(m.volume24h) : "—"],
          p.holders ? ["Holders", fmtCompact(p.holders.count)] : ["Team", t.abbr],
        ].map(([k, v]) => (
          <div key={k} className="px-1 py-2">
            <dt className="font-narrow text-[12px] font-bold uppercase tracking-[0.06em] text-snow/55">{k}</dt>
            <dd className="font-mono text-[13px] font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </a>
  );
}
