"use client";

import Link from "next/link";
import { SITE } from "@/config/site";
import { fmtUsdShort } from "@/lib/format";
import { useMarket, usePlayerRows, type PlayerRow } from "@/lib/market-context";
import PageHero from "./PageHero";
import PlayerCard from "./PlayerCard";
import SectionTitle from "./SectionTitle";
import TeamBadge from "./TeamBadge";
import { StatBlock, Wrap } from "./ui";

// Model coins, each paired to its lab's coin. They're found on their own: any coin the creator
// wallet launches that trades against a lab coin is listed here.
export default function PlayersView() {
  const rows = usePlayerRows();
  const { loaded, mints } = useMarket();
  const live = rows.filter((r) => r.market);
  const teams = new Set(rows.map((r) => r.team.id)).size;
  const totalCap = live.reduce((a, r) => a + r.market!.marketCap, 0);
  const totalVol = live.reduce((a, r) => a + (r.fullMarket ? r.market!.volume24h : 0), 0);
  // Coins found whose pair hasn't loaded yet.
  const waiting = !loaded || mints.others.length > rows.length;

  return (
    <>
      <PageHero
        variant="hoop"
        kicker="Paired to their labs"
        title="The Models"
        titleClass="text-[clamp(48px,7vw,104px)]"
        subtitle={`Model coins trade against their lab's coin, and every lab coin trades against $${SITE.ticker}. Every model buy is buy volume for the lab and for $${SITE.ticker}.`}
        aside={
          <div className="grid auto-rows-fr grid-cols-2 gap-3 md:w-[440px]">
            <StatBlock tone="ink" label="Model coins" value={loaded ? rows.length : "—"} valueClass="text-[clamp(26px,3vw,38px)]" />
            <StatBlock label="Labs with models" value={loaded ? teams : "—"} valueClass="text-[clamp(22px,2.6vw,34px)]" />
            <StatBlock tone="volt" label="Total market cap" value={live.length ? fmtUsdShort(totalCap) : "—"} valueClass="text-[clamp(22px,2.6vw,34px)]" />
            <StatBlock tone="hoop" label="24h volume" value={live.length ? fmtUsdShort(totalVol) : "—"} valueClass="text-[clamp(22px,2.6vw,34px)]" />
          </div>
        }
      />

      <Wrap className="pt-10">
        <PairingChain example={rows[0]} />

        {rows.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((p) => (
              <PlayerCard key={p.mint} p={p} />
            ))}
            {waiting && <div className="skeleton aspect-[4/3] rounded-xl" />}
          </div>
        ) : waiting ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton aspect-[4/3] rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="panel mt-8 rounded-xl p-8 text-center">
            <div className="font-display font-black text-3xl ">No model coins yet</div>
            <p className="mt-2 text-snow/75">They show up here as soon as they launch.</p>
          </div>
        )}

        <p className="mt-5 font-narrow text-sm font-bold uppercase tracking-[0.06em] text-snow/55">
          Model coin fees are paid in the lab coin and burned.
        </p>
      </Wrap>

      {rows.length > 0 && <ByTeam rows={rows} />}
    </>
  );
}

// Model → lab → $AIWARS, with a live example when there is one.
function PairingChain({ example }: { example?: PlayerRow }) {
  const steps = [
    { k: "Model coin", v: example ? `$${example.ticker}` : "$MODEL", note: "trades against" },
    { k: "Lab coin", v: example ? `$${example.team.ticker}` : "$LAB", note: "trades against" },
    { k: "The main coin", v: `$${SITE.ticker}`, note: "" },
  ];
  return (
    <ol className="panel grid gap-3 rounded-xl p-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:p-5" aria-label="How model coins are paired">
      {steps.map((s, i) => (
        <li key={s.k} className="contents">
          <div className={`rounded-md border px-4 py-3 ${i === 2 ? "border-edge bg-royal/40" : "border-edge bg-plate"}`}>
            <div className="font-narrow text-[11px] font-bold uppercase tracking-[0.11em] text-snow/60">{s.k}</div>
            <div className={`truncate font-display font-black text-[clamp(24px,2.6vw,32px)] leading-tight ${i === 2 ? "text-sky" : ""}`}>{s.v}</div>
          </div>
          {s.note && (
            <div aria-hidden="true" className="flex items-center justify-center gap-2 font-narrow text-xs font-bold uppercase tracking-[0.08em] text-sky">
              <span className="sm:hidden">↓</span>
              <span className="hidden sm:inline">→</span>
              <span className="sm:hidden">{s.note}</span>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

// Labs that have model coins, each with its models.
function ByTeam({ rows }: { rows: PlayerRow[] }) {
  const groups = new Map<string, PlayerRow[]>();
  for (const r of rows) groups.set(r.team.id, [...(groups.get(r.team.id) ?? []), r]);
  return (
    <section className="py-14 sm:py-20">
      <Wrap>
        <SectionTitle kicker="By lab" title="Who built what" />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...groups.values()].map((ps) => {
            const t = ps[0].team;
            return (
              <li key={t.id} className="panel flex items-center gap-3 rounded-xl p-3">
                <TeamBadge c={t} size={44} />
                <div className="min-w-0 flex-1">
                  <Link href={`/labs/#${t.id}`} className="block font-bold uppercase leading-tight hover:text-sky">
                    {t.name}
                  </Link>
                  <div className="mt-0.5 font-narrow text-[12px] font-bold uppercase tracking-[0.05em] text-snow/70">
                    <span className="text-sky">${t.ticker}</span> · {ps.map((p) => `$${p.ticker}`).join(" · ")}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Wrap>
    </section>
  );
}
