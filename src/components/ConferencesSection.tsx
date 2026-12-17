"use client";

import { CONFERENCES } from "@/config/candidates";
import { GROUP_COINS, groupKey } from "@/config/parties";
import { pumpUrl } from "@/config/site";
import { changeColor, fmtCompact, fmtDir, fmtUsd, fmtUsdShort } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import SectionTitle from "./SectionTitle";
import { Label, Wrap } from "./ui";

// The conference coins: a card each, in the conference's colour, linking to pump.fun once live.
export default function ConferencesSection() {
  const { markets, holders, stats, mints } = useMarket();
  const images = Object.fromEntries((stats?.coins ?? []).map((c) => [c.mint, c.image]));

  return (
    <Wrap className="pt-16">
      <SectionTitle kicker="Pick a conference" title="The Conferences" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GROUP_COINS.map((c) => {
          const p = CONFERENCES[c.conference];
          const mint = mints.groups[c.id] ?? "";
          const m = markets[groupKey(c.id)];
          const h = holders[groupKey(c.id)];
          const img = mint ? images[mint] : null;
          const inner = (
            <>
              <div className="relative flex items-center gap-4 overflow-hidden p-5">
                <div aria-hidden="true" className="absolute -right-3 -top-5 font-display text-[120px] font-black leading-none tracking-[-0.01em] opacity-20">
                  {c.ticker}
                </div>
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt="" referrerPolicy="no-referrer" className="relative h-14 w-14 shrink-0 rounded-xl border-2 border-edge object-cover" />
                )}
                <div className="relative min-w-0">
                  <div className="font-display text-[clamp(32px,3.4vw,44px)] font-black leading-[0.9] tracking-[-0.01em]">{c.name}</div>
                  <div className="mt-1 font-narrow text-sm font-bold uppercase tracking-[0.06em] opacity-85">{p.name}</div>
                  <span className="mt-2 inline-block rounded-full border-2 border-edge bg-royal px-2 font-narrow text-[13px] font-bold uppercase tracking-[0.04em] text-snow">
                    ${c.ticker}
                    {!mint && " · Soon"}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x-2 divide-edge border-t-2 border-edge bg-plate text-snow">
                <div className="px-3 py-2">
                  <Label className="text-snow/55">Mkt cap</Label>
                  <div className="font-mono text-sm tabular-nums">{m ? fmtUsdShort(m.marketCap) : "Soon"}</div>
                </div>
                <div className="px-3 py-2">
                  <Label className="text-snow/55">24h</Label>
                  <div className={`font-mono text-sm tabular-nums ${m ? changeColor(m.change24h) : ""}`}>{m ? fmtDir(m.change24h) : "—"}</div>
                </div>
                <div className="px-3 py-2">
                  <Label className="text-snow/55">{h ? "Holders" : "Price"}</Label>
                  <div className="font-mono text-sm tabular-nums">{h ? fmtCompact(h.count) : m ? fmtUsd(m.priceUsd) : "—"}</div>
                </div>
              </div>
            </>
          );
          const cls = "press block overflow-hidden rounded-xl border-2 border-edge shadow-hard";
          const style = { background: p.color, color: p.on };
          return mint ? (
            <a key={c.id} href={pumpUrl(mint)} target="_blank" rel="noopener noreferrer" aria-label={`${c.name}: buy $${c.ticker} on pump.fun`} className={cls} style={style}>
              {inner}
            </a>
          ) : (
            <div key={c.id} className={cls} style={style}>
              {inner}
            </div>
          );
        })}
      </div>
    </Wrap>
  );
}
