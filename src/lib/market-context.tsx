"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { OTHER_TEAMS, TEAMS, type Conference, type Team } from "@/config/candidates";
import { GROUP_COINS, groupKey } from "@/config/parties";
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
  // Keyed like markets (lab id, group key or MAIN_KEY), resolved from stats.holders by mint.
  holders: Record<string, Holders>;
  stats: EngineStats | null;
  // Contract addresses: the config's, plus every coin the crank has found.
  mints: Mints;
  // First load attempt finished (whether or not it succeeded).
  loaded: boolean;
  oddsLoaded: boolean;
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
  marketsFailed: false,
  statsFailed: false,
  lastBurn: null,
};

const Ctx = createContext<MarketState>(EMPTY);

// Markets / holders key for a player coin.
export const playerKey = (mint: string) => `player:${mint}`;

const entriesFor = (m: Mints) => [
  { key: MAIN_KEY, mint: m.main },
  ...TEAMS.map((c) => ({ key: c.id, mint: m.byId[c.id] ?? "" })),
  ...GROUP_COINS.map((g) => ({ key: groupKey(g.id), mint: m.groups[g.id] ?? "" })),
  ...m.others.map((c) => ({ key: playerKey(c.mint), mint: c.mint })),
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
      const r = await fetchRaceOdds(SITE.polymarketSeries).catch(() => null);
      if (alive)
        setState((s) =>
          r?.event
            ? { ...s, odds: r.odds, oddsEvent: r.event, oddsUrl: `https://polymarket.com/event/${r.event.slug}`, oddsLoaded: true }
            : { ...s, oddsLoaded: true },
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

// Each group's chance that the #1 lab at the next checkpoint comes from it: the summed odds of its
// labs (with or without a coin), normalised so USA, China and the rest add up to 100%. null until
// loaded.
export type ConferenceOdds = Record<Conference | "OTHER", number> | null;

export function useConferenceOdds(): ConferenceOdds {
  const { odds } = useMarket();
  return useMemo(() => {
    const sum: Record<Conference | "OTHER", number> = { USA: 0, CHINA: 0, OTHER: 0 };
    const total = Object.values(odds).reduce((a, o) => a + o.p, 0);
    if (!total) return null;
    for (const t of [...TEAMS, ...OTHER_TEAMS]) {
      if (t.conference === "OTHER") continue;
      sum[t.conference] += labOdds(t.pm, odds)?.p ?? 0;
    }
    sum.OTHER = Math.max(0, total - sum.USA - sum.CHINA);
    return { USA: sum.USA / total, CHINA: sum.CHINA / total, OTHER: sum.OTHER / total };
  }, [odds]);
}

export type PlayerRow = {
  mint: string;
  // As launched on pump.fun, e.g. "Frontier Model": first word, then the rest.
  name: string;
  first: string;
  last: string;
  ticker: string;
  // The lab coin it trades against.
  team: TeamRow;
  market: TokenMarket | null;
  // False when the price was worked out from the lab coin's (no 24h change or volume then).
  fullMarket: boolean;
  holders: Holders | null;
};

// pump.fun coins all start with 1,000,000,000 tokens.
const SUPPLY = 1_000_000_000;

// Model coins: every other coin the creator wallet launched whose pair trades against a lab coin
// (read from DexScreener, so a new model coin shows up on its own once it has a pair). Ranked by
// market cap.
export function usePlayerRows(): PlayerRow[] {
  const { markets, holders, mints } = useMarket();
  const teams = useTeamRows();
  return useMemo(() => {
    const byMint = new Map(teams.filter((t) => t.mint).map((t) => [t.mint, t]));
    const rows: PlayerRow[] = [];
    for (const c of mints.others) {
      const market = markets[playerKey(c.mint)] ?? null;
      const team = market ? byMint.get(market.quoteMint) : undefined;
      if (!market || !team) continue;
      // No USD price yet (a fresh pair trading against its lab coin): its price in the lab coin
      // times the lab coin's USD price.
      const teamUsd = team.market?.priceUsd ?? 0;
      const derived = !(market.priceUsd > 0) && market.priceNative > 0 && teamUsd > 0;
      const priceUsd = derived ? market.priceNative * teamUsd : market.priceUsd;
      const name = c.name.trim() || c.symbol;
      const [first, ...rest] = name.split(/\s+/);
      rows.push({
        mint: c.mint,
        name,
        first: rest.length ? first : "",
        last: rest.length ? rest.join(" ") : first,
        ticker: c.symbol.replace(/^\$/, "").toUpperCase(),
        team,
        market: priceUsd > 0 ? { ...market, priceUsd, marketCap: market.marketCap || priceUsd * SUPPLY } : null,
        fullMarket: !derived,
        holders: holders[playerKey(c.mint)] ?? null,
      });
    }
    return rows.sort((a, b) => (b.market?.marketCap ?? -1) - (a.market?.marketCap ?? -1));
  }, [markets, holders, mints, teams]);
}
