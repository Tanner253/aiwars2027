import type { LaunchedCoin } from "./coins";

export const MAIN_KEY = "__main";
// Optional local layout fixtures. The site defaults to real markets.
export const DEMO = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO === "1";

export type TokenMarket = {
  priceUsd: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  liquidityUsd: number;
  // The coin it trades against on its deepest pair (a model coin's lab coin), and the price in
  // that coin, from DexScreener.
  quoteMint: string;
  priceNative: number;
};

export type Holders = { count: number; change24h: number | null };

// One burn the claim process made. coin: "candidates" (lab coin fees), "main" ($AIWARS fees) or
// "holdings" ($AIWARS the wallet already held).
export type BurnEntry = { at: string; coin: string; amount: number; signature: string };

export type EngineStats = {
  totalBurned: number;
  totalSolRouted: number;
  solToBurn: number;
  solToLp: number;
  solToMarketing: number;
  cycles: number;
  lastCycleAt: string | null;
  nextCycleAt: string | null;
  cycleIntervalMs: number;
  // When the claim process last wrote the file.
  capturedAt: string | null;
  // Optional holder counts, keyed by mint.
  holders: Record<string, Holders>;
  // Every coin the creator wallet launched, oldest first (see lib/coins.ts).
  coins: LaunchedCoin[];
  // The latest burns, newest first.
  burnLog: BurnEntry[];
};

export type Odds = {
  // Win probability, 0–1.
  p: number;
  // Change in probability points (0–1 scale) over the last day / week, when Polymarket reports it.
  day: number | null;
  week: number | null;
  // Market slug, for linking to the market on polymarket.com.
  slug: string | null;
  tokenId?: string;
};

type DexPair = {
  baseToken?: { address?: string };
  quoteToken?: { address?: string };
  priceNative?: string;
  priceUsd?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  marketCap?: number;
  fdv?: number;
  liquidity?: { usd?: number };
};

const DEX_API = "https://api.dexscreener.com/tokens/v1/solana/";
const DEX_BATCH = 30;

const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
};
const numOrNull = (v: unknown) => {
  const n = num(v, NaN);
  return Number.isFinite(n) ? n : null;
};
const isoOrNull = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);

// Keyed by our own key (lab id or MAIN_KEY), not by mint.
// Throws when every request fails, so callers keep the last good data instead of blanking it.
export async function fetchMarkets(entries: { key: string; mint: string }[]) {
  const byMint = new Map(entries.filter((e) => e.mint).map((e) => [e.mint, e.key]));
  const mints = [...byMint.keys()];
  const out: Record<string, TokenMarket> = {};
  let ok = 0;

  for (let i = 0; i < mints.length; i += DEX_BATCH) {
    const res = await fetch(DEX_API + mints.slice(i, i + DEX_BATCH).join(","));
    if (!res.ok) continue;
    ok++;
    const pairs: DexPair[] = await res.json();
    for (const p of pairs) {
      const key = byMint.get(p.baseToken?.address ?? "");
      if (!key) continue;
      const liq = num(p.liquidity?.usd);
      const vol = num(p.volume?.h24);
      const prev = out[key];
      // A coin can have a bonding-curve pair and a post-graduation pool: price from the deepest, volume summed.
      if (prev && prev.liquidityUsd >= liq) {
        prev.volume24h += vol;
        continue;
      }
      out[key] = {
        priceUsd: num(p.priceUsd),
        change24h: num(p.priceChange?.h24),
        volume24h: vol + (prev?.volume24h ?? 0),
        marketCap: num(p.marketCap ?? p.fdv),
        liquidityUsd: liq,
        quoteMint: p.quoteToken?.address ?? "",
        priceNative: num(p.priceNative),
      };
    }
  }
  // DexScreener has no USD numbers for coins quoted in another token (labs paired with
  // $AIWARS on the bonding curve); Jupiter prices those, so fill them from there.
  const unpriced = mints.filter((m) => !(out[byMint.get(m)!]?.priceUsd > 0));
  for (let i = 0; i < unpriced.length; i += JUP_BATCH) {
    try {
      const res = await fetch(JUP_API + unpriced.slice(i, i + JUP_BATCH).join(","));
      if (!res.ok) continue;
      ok++;
      const tokens: JupToken[] = await res.json();
      for (const t of tokens) {
        const key = byMint.get(t.id);
        if (!key || !num(t.usdPrice)) continue;
        out[key] = {
          priceUsd: num(t.usdPrice),
          change24h: num(t.stats24h?.priceChange),
          volume24h: num(t.stats24h?.buyVolume) + num(t.stats24h?.sellVolume),
          marketCap: num(t.mcap ?? t.fdv),
          liquidityUsd: num(t.liquidity),
          quoteMint: out[key]?.quoteMint ?? "",
          priceNative: out[key]?.priceNative ?? 0,
        };
      }
    } catch {
      // Keep whatever DexScreener gave.
    }
  }
  if (mints.length && !ok) throw new Error("DexScreener unavailable");
  return out;
}

const JUP_API = "https://lite-api.jup.ag/tokens/v2/search?query=";
const JUP_BATCH = 50;
type JupToken = {
  id: string;
  usdPrice?: number;
  mcap?: number;
  fdv?: number;
  liquidity?: number;
  stats24h?: { priceChange?: number; buyVolume?: number; sellVolume?: number };
};

export function normalizeStats(raw: unknown): EngineStats | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const holders: Record<string, Holders> = {};
  if (r.holders && typeof r.holders === "object") {
    for (const [mint, h] of Object.entries(r.holders as Record<string, Record<string, unknown>>)) {
      const count = numOrNull(h?.count);
      if (count !== null) holders[mint] = { count, change24h: numOrNull(h?.change24h) };
    }
  }
  const interval = num(r.cycleIntervalMs, 300_000);
  const coins: LaunchedCoin[] = [];
  if (Array.isArray(r.coins)) {
    for (const c of r.coins as Record<string, unknown>[]) {
      if (typeof c?.mint !== "string" || !c.mint) continue;
      const str = (v: unknown) => (typeof v === "string" ? v : "");
      coins.push({ mint: c.mint, symbol: str(c.symbol), name: str(c.name), image: str(c.image) || null, main: c.main === true });
    }
  }
  const burnLog: BurnEntry[] = [];
  if (Array.isArray(r.burnLog)) {
    for (const b of r.burnLog as Record<string, unknown>[]) {
      const at = isoOrNull(b?.at);
      const amount = numOrNull(b?.amount);
      if (!at || amount === null || amount <= 0 || typeof b.signature !== "string") continue;
      burnLog.push({ at, amount, coin: typeof b.coin === "string" ? b.coin : "", signature: b.signature });
    }
  }
  return {
    coins,
    burnLog,
    totalBurned: num(r.totalBurned),
    totalSolRouted: num(r.totalSolRouted),
    solToBurn: num(r.solToBurn),
    solToLp: num(r.solToLp),
    solToMarketing: num(r.solToMarketing),
    cycles: num(r.cycles),
    lastCycleAt: isoOrNull(r.lastCycleAt),
    nextCycleAt: isoOrNull(r.nextCycleAt),
    cycleIntervalMs: interval > 0 ? interval : 300_000,
    capturedAt: isoOrNull(r.capturedAt),
    holders,
  };
}

export async function fetchStats(url: string): Promise<EngineStats | null> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`stats ${res.status}`);
  return normalizeStats(await res.json());
}

const GAMMA_EVENTS = "https://gamma-api.polymarket.com/events";
// Unlisted placeholder outcomes ("Company A") and the catch-all.
const PLACEHOLDER = /^(company [a-z]|other)$/i;

// Outcome names compare without case or punctuation ("Z.ai" = "zai").
export const oddsName = (s: string) => s.replace(/[^a-z0-9]/gi, "").toLowerCase();

// The checkpoint market the odds come from.
export type OddsEvent = { slug: string; title: string; endDate: string };

// The day a checkpoint market is checked (YYYY-MM-DD): its end date is just after midnight ET the
// day after, so step back a few hours.
export const oddsCheckDate = (e: OddsEvent) => new Date(Date.parse(e.endDate) - 6 * 3_600_000).toISOString().slice(0, 10);

type GammaMarket = {
  slug?: string;
  closed?: boolean;
  groupItemTitle?: string;
  outcomePrices?: string;
  clobTokenIds?: string;
  oneDayPriceChange?: number;
  oneWeekPriceChange?: number;
};

// Win odds per lab (keyed by oddsName), from the open market in Polymarket's "Best AI Company"
// series that closes next: the year-end 2026 market first, then each mid-month and month-end
// checkpoint in turn. No ids to update as the year goes on.
export async function fetchRaceOdds(series: string, now = Date.now()): Promise<{ event: OddsEvent | null; odds: Record<string, Odds> }> {
  const res = await fetch(`${GAMMA_EVENTS}?series_id=${series}&closed=false&limit=50`, { signal: AbortSignal.timeout(7500) });
  if (!res.ok) throw new Error(`polymarket ${res.status}`);
  const events: { slug: string; title: string; endDate: string; closed?: boolean; markets?: GammaMarket[] }[] = await res.json();
  const real = (m: GammaMarket) => !m.closed && !!m.groupItemTitle && !PLACEHOLDER.test(m.groupItemTitle.trim());
  const next = events
    .filter((e) => !e.closed && Date.parse(e.endDate) > now && (e.markets ?? []).some(real))
    .sort((a, b) => Date.parse(a.endDate) - Date.parse(b.endDate))[0];
  const odds: Record<string, Odds> = {};
  if (!next) return { event: null, odds };
  for (const m of (next.markets ?? []).filter(real)) {
    let yes = NaN;
    try {
      yes = Number(JSON.parse(m.outcomePrices ?? "[]")[0]);
    } catch {}
    let tokenId: string | undefined;
    try {
      const id = JSON.parse(m.clobTokenIds ?? "[]")[0];
      if (typeof id === "string" && /^\d+$/.test(id)) tokenId = id;
    } catch {}
    if (Number.isFinite(yes) && yes >= 0 && yes <= 1)
      odds[oddsName(m.groupItemTitle!)] = { p: yes, day: numOrNull(m.oneDayPriceChange), week: numOrNull(m.oneWeekPriceChange), slug: m.slug ?? null, tokenId };
  }
  return { event: { slug: next.slug, title: next.title, endDate: next.endDate }, odds };
}

// A lab's odds under any of its Polymarket names (summed, for a lab listed under two names).
export function labOdds(names: string[], odds: Record<string, Odds>): Odds | undefined {
  const hits = names.map((n) => odds[oddsName(n)]).filter((o): o is Odds => !!o);
  if (!hits.length) return undefined;
  const sum = (f: (o: Odds) => number | null) => (hits.some((o) => f(o) === null) ? null : hits.reduce((a, o) => a + (f(o) ?? 0), 0));
  return { p: hits.reduce((a, o) => a + o.p, 0), day: sum((o) => o.day), week: sum((o) => o.week), slug: hits[0].slug };
}

// Stable fake numbers so the layout can be previewed before any coin is live.
export function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function demoMarkets(keys: string[]) {
  const out: Record<string, TokenMarket> = {};
  for (const key of keys) {
    const r = seeded(key);
    const marketCap = 3_000 + r() ** 3 * 600_000;
    out[key] = {
      marketCap,
      priceUsd: marketCap / 1e9,
      change24h: (r() - 0.4) * 90,
      volume24h: marketCap * r() * 0.8,
      liquidityUsd: marketCap * 0.15,
      quoteMint: "",
      priceNative: 0,
    };
  }
  return out;
}

export function demoHolders(keys: string[]) {
  const out: Record<string, Holders> = {};
  for (const key of keys) {
    const r = seeded(`holders:${key}`);
    out[key] = { count: Math.round(80 + r() ** 2 * 9000), change24h: Math.round((r() - 0.45) * 120) };
  }
  return out;
}

export function demoStats(): EngineStats {
  const cycle = 5 * 60_000;
  const now = Date.now();
  const last = Math.floor(now / cycle) * cycle;
  return {
    totalBurned: 48_215_330,
    totalSolRouted: 812.4,
    solToBurn: 690.5,
    solToLp: 0,
    solToMarketing: 0,
    cycles: 214,
    lastCycleAt: new Date(last).toISOString(),
    nextCycleAt: new Date(last + cycle).toISOString(),
    cycleIntervalMs: cycle,
    capturedAt: new Date(last).toISOString(),
    holders: {},
    coins: [],
    burnLog: Array.from({ length: 8 }, (_, i) => {
      const r = seeded(`burn:${i}`);
      return {
        at: new Date(last - i * cycle).toISOString(),
        coin: i % 3 === 2 ? "main" : "candidates",
        amount: Math.round(90_000 + r() ** 2 * 1_400_000),
        signature: Array.from({ length: 88 }, () => "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[Math.floor(r() * 58)]).join(""),
      };
    }),
  };
}
