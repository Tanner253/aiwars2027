"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONFERENCES, CONFERENCE_ORDER, OTHER_TEAMS, TEAMS, type Conference } from "@/config/candidates";
import { SITE } from "@/config/site";
import { fmtOdds, fmtUsdShort } from "@/lib/format";
import { useConferenceOdds, useTeamRows, type TeamRow } from "@/lib/market-context";
import SectionTitle from "../SectionTitle";
import TeamBadge from "../TeamBadge";
import { Wrap } from "../ui";

// One decimal so the shares never visibly add up to 101%.
const pct1 = (p: number) => `${(p * 100).toFixed(1)}%`;

type Segment = { key: string; share: number; color: string };

// The conference race: which league the champion comes from, five ways plus the rest of the field.
export default function ConferenceBar() {
  const conf = useConferenceOdds();
  const rows = useTeamRows();
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(t);
  }, []);

  const caps = Object.fromEntries(
    CONFERENCE_ORDER.map((c) => [c, rows.filter((r) => r.conference === c && r.market).reduce((a, r) => a + r.market!.marketCap, 0)]),
  ) as Record<Conference, number>;
  const capTotal = CONFERENCE_ORDER.reduce((a, c) => a + caps[c], 0);
  const front = (c: Conference) => [...rows].filter((r) => r.conference === c).sort((a, b) => (b.odds ?? -1) - (a.odds ?? -1))[0];
  const lead = conf ? CONFERENCE_ORDER.reduce((a, b) => (conf[b] > conf[a] ? b : a)) : null;
  const capLead = capTotal ? CONFERENCE_ORDER.reduce((a, b) => (caps[b] > caps[a] ? b : a)) : null;

  const oddsBar: Segment[] = conf
    ? [...CONFERENCE_ORDER.map((c) => ({ key: c, share: conf[c], color: CONFERENCES[c].color })), { key: "OTHER", share: conf.OTHER, color: "transparent" }]
    : [];
  const capBar: Segment[] = capTotal ? CONFERENCE_ORDER.map((c) => ({ key: c, share: caps[c] / capTotal, color: CONFERENCES[c].color })) : [];

  return (
    <section className="border-b-2 border-edge bg-night-2/60 py-14 sm:py-20">
      <Wrap>
        <SectionTitle
          kicker="Where the title is headed"
          title="The conference race"
          aside={
            <a href={SITE.polymarketEvent} target="_blank" rel="noopener noreferrer" className="font-narrow text-lg font-bold uppercase tracking-[0.04em] underline decoration-2 underline-offset-4 hover:text-sky">
              Title odds on Polymarket ↗
            </a>
          }
        />

        <div className="panel rounded-xl p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CONFERENCE_ORDER.map((c) => (
              <div key={c} className="relative min-w-0 rounded-lg border-2 border-edge p-3" style={{ background: `color-mix(in srgb, ${CONFERENCES[c].color} 14%, var(--color-plate))` }}>
                <div className="flex items-center gap-2 font-narrow text-sm font-bold uppercase tracking-[0.06em]">
                  <span aria-hidden="true" className="h-3 w-3 rounded-full border-2 border-edge" style={{ background: CONFERENCES[c].color }} />
                  {CONFERENCES[c].short}
                  {lead === c && <span className="rounded-full border-2 border-edge bg-royal px-1.5 text-[11px] tracking-[0.04em]">Leads</span>}
                </div>
                <div className="mt-1 font-display text-[clamp(34px,4.6vw,56px)] font-black leading-none tracking-[-0.01em] tabular-nums" style={{ color: CONFERENCES[c].text }}>
                  {conf ? pct1(conf[c]) : "—"}
                </div>
              </div>
            ))}
          </div>

          <StackBar label="Polymarket · chance the champion comes from each conference" segments={drawn ? oddsBar : []} rightNote={conf ? `Rest of the field ${pct1(conf.OTHER)}` : undefined} />

          <StackBar
            label="The coin vote · team market cap by conference"
            segments={drawn ? capBar : []}
            empty={capTotal ? undefined : "Tip-off when the team coins launch"}
            rightNote={capLead ? `${CONFERENCES[capLead].short} leads · ${fmtUsdShort(caps[capLead])}` : undefined}
          />

          <p className="mt-4 font-narrow text-sm font-bold uppercase tracking-[0.05em] text-snow/55">
            Summed title odds of all {TEAMS.length + OTHER_TEAMS.length} teams on Polymarket&apos;s title market · hatched is the rest of the field
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
      <div className="hatch relative h-11 overflow-hidden rounded-full border-2 border-edge bg-plate">
        {empty ? (
          <div className="relative flex h-full items-center justify-center font-hand text-lg text-snow/60">{empty}</div>
        ) : (
          segments.map((s) => {
            const style = { left: `${left * 100}%`, width: `${s.share * 100}%`, background: s.color };
            left += s.share;
            return (
              <div
                key={s.key}
                className="absolute inset-y-0 border-r-2 border-edge transition-[left,width] duration-1000 ease-out last:border-r-0"
                style={style}
                title={s.key === "OTHER" ? "Rest of the field" : CONFERENCES[s.key as Conference].short}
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
    <Link href={`/teams/#${r.id}`} className="press flex items-center gap-3 rounded-lg border-2 border-edge bg-plate px-3 py-2 shadow-hard-sm">
      <TeamBadge c={r} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block font-narrow text-[12px] font-bold uppercase tracking-[0.06em]" style={{ color: CONFERENCES[conf].text }}>
          {CONFERENCES[conf].short} favorite
        </span>
        <span className="block truncate font-semibold">{r.school}</span>
      </span>
      <span className="font-display text-xl font-black tracking-[-0.01em] tabular-nums">{fmtOdds(r.odds)}</span>
    </Link>
  );
}
