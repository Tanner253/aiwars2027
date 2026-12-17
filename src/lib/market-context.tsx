"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { TEAMS, type Team } from "@/config/candidates";
import { SITE } from "@/config/site";
import { CONFIG_MINTS, resolveMints, type Mints } from "./coins";
import {
  DEMO,
  MAIN_KEY,
  demoHolders,
  demoMarkets,
  demoStats,
  fetchMarkets,
  fetchRaceOdds,
  fetchStats,
  labOdds,
  oddsName,
  type EngineStats,
  type Holders,
  type Odds,
  type OddsEvent,
  type TokenMarket,
} from "./market";

// A burn that landed since the page opened (the burned total went up between two refreshes).
export type BurnLanded = { amount: number; total: number; at: number };

type MarketState = {
  markets: Record<string, TokenMarket>;
  // Keyed by Polymarket outcome name (see oddsName); read a lab's with labOdds(lab.pm, odds).
  odds: Record<string, Odds>;
  // The checkpoint market the odds are from, and its page on polymarket.com.
  oddsEvent: OddsEvent | null;
  oddsUrl: string;
  // Keyed like markets (lab id or MAIN_KEY), resolved from stats.holders by mint.
  holders: Record<string, Holders>;
  stats: EngineStats | null;
  // Contract addresses: the config's, plus every coin the crank has found.
  mints: Mints;
  // First load attempt finished (whether or not it succeeded).
  loaded: boolean;
  oddsLoaded: boolean;
  oddsFailed: boolean;
  // Last attempt failed; the data shown is the last good copy, if any.
  marketsFailed: boolean;
  statsFailed: boolean;
  lastBurn: BurnLanded | null;
};

const EMPTY: MarketState = {
  markets: {},
  odds: {},
  oddsEvent: null,
  oddsUrl: SITE.polymarketEvent,
  holders: {},
  stats: null,
  mints: CONFIG_MINTS,
  loaded: false,
  oddsLoaded: false,
  oddsFailed: false,
  marketsFailed: false,
  statsFailed: false,
  lastBurn: null,
};

const Ctx = createContext<MarketState>(EMPTY);

const entriesFor = (m: Mints) => [
  { key: MAIN_KEY, mint: m.main },
  ...TEAMS.map((c) => ({ key: c.id, mint: m.byId[c.id] ?? "" })),
];

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MarketState>(EMPTY);

  useEffect(() => {
    let alive = true;
    // Last good stats, kept if a refresh fails.
    let lastStats: EngineStats | null = null;
    const loadMarkets = async () => {
      if (DEMO) {
        const keys = entriesFor(CONFIG_MINTS).map((e) => e.key);
        setState((s) => ({ ...s, markets: demoMarkets(keys), holders: demoHolders(keys), stats: demoStats(), loaded: true }));
        return;
      }
      // Stats first: they carry the coin list, which says which contract addresses to price.
      const st = await fetchStats(SITE.statsUrl).then(
        (v) => ({ ok: true, v }),
        () => ({ ok: false, v: null }),
      );
      const before = lastStats?.totalBurned ?? null;
      if (st.v) lastStats = st.v;
      const after = lastStats?.totalBurned ?? null;
      const landed = before !== null && after !== null && after > before ? { amount: after - before, total: after, at: Date.now() } : null;
      const mints = resolveMints(lastStats?.coins ?? []);
      const entries = entriesFor(mints);
      const m = await fetchMarkets(entries).then(
        (v) => ({ ok: true, v }),
        () => ({ ok: false, v: null }),
      );
      if (!alive) return;
      const holders: Record<string, Holders> = {};
      for (const e of entries) if (e.mint && lastStats?.holders[e.mint]) holders[e.key] = lastStats.holders[e.mint];
      setState((s) => ({
        ...s,
        markets: m.v ?? s.markets,
        stats: lastStats,
        mints,
        holders,
        loaded: true,
        marketsFailed: !m.ok,
        statsFailed: !st.ok,
        lastBurn: landed ?? s.lastBurn,
      }));
    };
    const loadOdds = async () => {
      const r = await fetchRaceOdds(SITE.polymarketSeries).catch(async () => {
        try {
          const res = await fetch("/api/odds/", { signal: AbortSignal.timeout(9000) });
          if (res.ok) return (await res.json()) as Awaited<ReturnType<typeof fetchRaceOdds>>;
        } catch {}
        return null;
      });
      if (alive)
        setState((s) =>
          r?.event && Object.keys(r.odds).length
            ? { ...s, odds: r.odds, oddsEvent: r.event, oddsUrl: `https://polymarket.com/event/${r.event.slug}`, oddsLoaded: true, oddsFailed: false }
            : !r && s.oddsEvent && Date.parse(s.oddsEvent.endDate) > Date.now()
              ? { ...s, oddsLoaded: true, oddsFailed: true }
              : { ...s, odds: {}, oddsEvent: null, oddsUrl: SITE.polymarketEvent, oddsLoaded: true, oddsFailed: !r },
        );
    };
    const tick = (fn: () => void) => () => {
      if (!document.hidden) fn();
    };
    const onVisible = () => {
      if (!document.hidden) {
        loadMarkets();
        loadOdds();
      }
    };
    loadMarkets();
    loadOdds();
    const t1 = setInterval(tick(loadMarkets), SITE.marketRefreshMs);
    const t2 = setInterval(tick(loadOdds), SITE.oddsRefreshMs);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(t1);
      clearInterval(t2);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useMarket = () => useContext(Ctx);

export type TeamRow = Team & {
  market: TokenMarket | null;
  // Chance of holding #1 at the next checkpoint, 0–1, and its day/week change in probability
  // points (0–1 scale).
  odds: number | null;
  oddsDay: number | null;
  oddsWeek: number | null;
  holders: Holders | null;
  // This lab's market on polymarket.com (or the event page until the slug loads).
  pmUrl: string;
};

export function useTeamRows(): TeamRow[] {
  const { markets, odds, oddsUrl, holders, mints } = useMarket();
  return useMemo(
    () =>
      TEAMS.map((c) => {
        const o = labOdds(c.pm, odds);
        return {
          ...c,
          mint: mints.byId[c.id] ?? "",
          ticker: mints.symbols[c.id] ?? c.ticker,
          market: markets[c.id] ?? null,
          odds: o?.p ?? null,
          oddsDay: o?.day ?? null,
          oddsWeek: o?.week ?? null,
          holders: holders[c.id] ?? null,
          pmUrl: o?.slug ? `${oddsUrl}/${o.slug}` : oddsUrl,
        };
      }),
    [markets, odds, oddsUrl, holders, mints],
  );
}


const featured = new Set(TEAMS.flatMap(team => team.pm.map(oddsName)));

// Keep quoted prices intact. Summing actual unfeatured outcomes avoids treating
// the difference between 100% and the five prices as an imaginary sixth market.
export function useFieldOdds() {
  const { odds, oddsEvent } = useMarket();
  if (!oddsEvent) return null;
  return Object.entries(odds).reduce((sum,[name, outcome]) =>
    featured.has(name) ? sum : sum + outcome.p, 0);
}
