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
  fetchOdds,
  fetchStats,
  type EngineStats,
  type Holders,
  type Odds,
  type TokenMarket,
} from "./market";

// A burn that landed since the page opened (the burned total went up between two refreshes).
export type BurnLanded = { amount: number; total: number; at: number };

type MarketState = {
  markets: Record<string, TokenMarket>;
  odds: Record<string, Odds>;
  // Keyed like markets (team id, group key or MAIN_KEY), resolved from stats.holders by mint.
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
const ODDS_IDS = [...TEAMS.flatMap((c) => (c.polymarketId ? [c.polymarketId] : [])), ...OTHER_TEAMS.map((t) => t.polymarketId)];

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
      const odds = await fetchOdds(ODDS_IDS).catch(() => null);
      if (alive) setState((s) => ({ ...s, odds: odds ?? s.odds, oddsLoaded: true }));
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
  // Title probability 0–1 and its day/week change in probability points (0–1 scale).
  odds: number | null;
  oddsDay: number | null;
  oddsWeek: number | null;
  holders: Holders | null;
  // This team's market on polymarket.com (or the event page until the slug loads).
  pmUrl: string;
};

export function useTeamRows(): TeamRow[] {
  const { markets, odds, holders, mints } = useMarket();
  return useMemo(
    () =>
      TEAMS.map((c) => {
        const o = c.polymarketId ? odds[c.polymarketId] : undefined;
        return {
          ...c,
          mint: mints.byId[c.id] ?? "",
          ticker: mints.symbols[c.id] ?? c.ticker,
          market: markets[c.id] ?? null,
          odds: o?.p ?? null,
          oddsDay: o?.day ?? null,
          oddsWeek: o?.week ?? null,
          holders: holders[c.id] ?? null,
          pmUrl: o?.slug ? `${SITE.polymarketEvent}/${o.slug}` : SITE.polymarketEvent,
        };
      }),
    [markets, odds, holders, mints],
  );
}

// Each conference's chance that the champion comes from it: the sum of its teams' title odds on
// Polymarket, normalised so the five plus the rest of the field add up to 100%. null until loaded.
export type ConferenceOdds = Record<Conference | "OTHER", number> | null;

export function useConferenceOdds(): ConferenceOdds {
  const { odds } = useMarket();
  return useMemo(() => {
    const sum: Record<Conference | "OTHER", number> = { BIG12: 0, SEC: 0, BIGTEN: 0, ACC: 0, BIGEAST: 0, OTHER: 0 };
    let seen = 0;
    for (const t of [...TEAMS, ...OTHER_TEAMS]) {
      const o = t.polymarketId ? odds[t.polymarketId] : undefined;
      if (!o) continue;
      sum[t.conference] += o.p;
      seen++;
    }
    const total = Object.values(sum).reduce((a, b) => a + b, 0);
    if (!seen || !total) return null;
    return Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / total])) as Record<Conference | "OTHER", number>;
  }, [odds]);
}

export type PlayerRow = {
  mint: string;
  // As launched on pump.fun, e.g. "Patrick Mahomes": first word, then the rest.
  name: string;
  first: string;
  last: string;
  ticker: string;
  // The team coin it trades against.
  team: TeamRow;
  market: TokenMarket | null;
  // False when the price was worked out from the team coin's (no 24h change or volume then).
  fullMarket: boolean;
  holders: Holders | null;
};

// pump.fun coins all start with 1,000,000,000 tokens.
const SUPPLY = 1_000_000_000;

// Player coins: every other coin the creator wallet launched whose pair trades against a team
// coin (read from DexScreener, so a new player shows up on its own once it has a pair). Ranked by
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
      // No USD price yet (a fresh pair trading against its team coin): its price in the team coin
      // times the team coin's USD price.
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
