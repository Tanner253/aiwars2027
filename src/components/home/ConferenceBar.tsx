"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONFERENCES, CONFERENCE_ORDER, OTHER_TEAMS, TEAMS, type Conference } from "@/config/candidates";
import { GROUP_COINS, groupKey } from "@/config/parties";
import { fmtOdds, fmtUsdShort } from "@/lib/format";
import { useConferenceOdds, useMarket, useTeamRows, type TeamRow } from "@/lib/market-context";
import SectionTitle from "../SectionTitle";
import TeamBadge from "../TeamBadge";
import { Wrap } from "../ui";

// One decimal so the shares never visibly add up to 101%.
const pct1 = (p: number) => `${(p * 100).toFixed(1)}%`;

type Segment = { key: string; share: number; color: string };

// USA vs China: which side the #1 lab comes from, by summed Polymarket odds, and where the coin
// money is.
export default function ConferenceBar() {
  const conf = useConferenceOdds();
  const rows = useTeamRows();
  const { markets, oddsUrl } = useMarket();
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Each side's coin money: its lab coins plus its group coin.
  const caps = Object.fromEntries(
    CONFERENCE_ORDER.map((c) => [
      c,
      rows.filter((r) => r.conference === c && r.market).reduce((a, r) => a + r.market!.marketCap, 0) +
        GROUP_COINS.filter((g) => g.conference === c).reduce((a, g) => a + (markets[groupKey(g.id)]?.marketCap ?? 0), 0),
    ]),
  ) as Record<Conference, number>;
  const capTotal = CONFERENCE_ORDER.reduce((a, c) => a + caps[c], 0);
  const front = (c: Conference) => [...rows].filter((r) => r.conference === c).sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1))[0];
  const lead = conf ? CONFERENCE_ORDER.reduce((a, b) => (conf[b] > conf[a] ? b : a)) : null;
  const capLead = capTotal ? CONFERENCE_ORDER.reduce((a, b) => (caps[b] > caps[a] ? b : a)) : null;

  // USA fills from the left, China from the right, the rest of the world in between.
  const oddsBar: Segment[] = conf
    ? [
        { key: "USA", share: conf.USA, color: CONFERENCES.USA.color },
        { key: "OTHER", share: conf.OTHER, color: "transparent" },
        { key: "CHINA", share: conf.CHINA, color: CONFERENCES.CHINA.color },
      ]
    : [];
  const capBar: Segment[] = capTotal ? CONFERENCE_ORDER.map((c) => ({ key: c, share: caps[c] / capTotal, color: CONFERENCES[c].color })) : [];

  return (
    <section className="border-b border-edge bg-night-2/60 py-14 sm:py-20">
      <Wrap>
        <SectionTitle
          kicker="Where #1 is headed"
          title={
            <>
              USA <span className="text-snow/40">vs</span> China
            </>
          }
          aside={
            <a href={oddsUrl} target="_blank" rel="noopener noreferrer" className="font-narrow text-lg font-bold uppercase tracking-[0.04em] underline decoration-2 underline-offset-4 hover:text-sky">
              Odds on Polymarket ↗
            </a>
          }
        />

        <div className="panel rounded-xl p-4 sm:p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            {CONFERENCE_ORDER.map((c, i) => (
              <div
                key={c}
                className={`relative min-w-0 rounded-lg border border-edge p-3 sm:p-4 ${i ? "order-3 text-right" : "order-1"}`}
                style={{ background: `color-mix(in srgb, ${CONFERENCES[c].color} 16%, var(--color-plate))` }}
              >
                <div className={`flex items-center gap-2 font-narrow text-sm font-bold uppercase tracking-[0.06em] ${i ? "justify-end" : ""}`}>
                  <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: CONFERENCES[c].color }} />
                  {CONFERENCES[c].name}
                  {lead === c && <span className="rounded bg-royal px-1.5 text-[11px] tracking-[0.04em]">Leads</span>}
                </div>
                <div className="mt-1 font-display text-[clamp(36px,6vw,72px)] leading-none tracking-[-0.02em] tabular-nums" style={{ color: CONFERENCES[c].text }}>
                  {conf ? pct1(conf[c]) : "—"}
                </div>
              </div>
            ))}
            <span className="order-2 font-display text-[clamp(22px,3vw,36px)] text-snow/40">vs</span>
          </div>

          <StackBar
            label="Polymarket · chance the #1 lab is American or Chinese"
            segments={drawn ? oddsBar : []}
            rightNote={conf ? `Rest of the world ${pct1(conf.OTHER)}` : undefined}
          />

          <StackBar
            label="The coin vote · lab and group coin market cap by side"
            segments={drawn ? capBar : []}
            empty={capTotal ? undefined : "Starts when the lab coins launch"}
            rightNote={capLead ? `${CONFERENCES[capLead].short} leads · ${fmtUsdShort(caps[capLead])}` : undefined}
          />

          <p className="mt-4 font-narrow text-sm font-bold uppercase tracking-[0.05em] text-snow/55">
            Summed odds of {TEAMS.length + OTHER_TEAMS.length} labs on Polymarket&apos;s next checkpoint market · hatched is the rest of the world
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {CONFERENCE_ORDER.map((c) => (
              <Favorite key={c} r={front(c)} conf={c} />
            ))}
          </div>
        </div>
      </Wrap>
    </section>
  );
}

function StackBar({ label, segments, empty, rightNote }: { label: string; segments: Segment[]; empty?: string; rightNote?: string }) {
  let left = 0;
  return (
    <div className="mt-6">
      <div className="mb-1.5 flex flex-wrap justify-between gap-x-3 gap-y-1 font-narrow text-[13px] font-bold uppercase tracking-[0.05em] text-snow/65">
        <span>{label}</span>
        {rightNote && <span className="tabular-nums">{rightNote}</span>}
      </div>
      <div className="hatch relative h-11 overflow-hidden rounded-md border border-edge bg-plate">
        {empty ? (
          <div className="relative flex h-full items-center justify-center font-hand text-lg text-snow/60">{empty}</div>
        ) : (
          segments.map((s) => {
            const style = { left: `${left * 100}%`, width: `${s.share * 100}%`, background: s.color };
            left += s.share;
            return (
              <div
                key={s.key}
                className="absolute inset-y-0 transition-[left,width] duration-1000 ease-out"
                style={style}
                title={CONFERENCES[s.key as Conference | "OTHER"].name}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

function Favorite({ r, conf }: { r?: TeamRow; conf: Conference }) {
  if (!r) return null;
  return (
    <Link href={`/labs/#${r.id}`} className="press flex items-center gap-3 rounded-lg border border-edge bg-plate px-3 py-2 shadow-hard-sm">
      <TeamBadge c={r} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block font-narrow text-[12px] font-bold uppercase tracking-[0.06em]" style={{ color: CONFERENCES[conf].text }}>
          {CONFERENCES[conf].short} favorite
        </span>
        <span className="block truncate font-semibold">{r.school}</span>
      </span>
      <span className="font-display text-xl tracking-[-0.01em] tabular-nums">{fmtOdds(r.odds)}</span>
    </Link>
  );
}
