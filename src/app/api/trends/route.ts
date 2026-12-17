import { TEAMS } from "@/config/candidates";
import { SITE } from "@/config/site";
import { fetchRaceOdds, oddsName } from "@/lib/market";

type Sample = { timestamp: number; price: number };

async function series(id: string): Promise<Sample[]> {
  const query = new URLSearchParams({ interval: "1w", bucketSeconds: "7200", tokenId: id });
  const res = await fetch("https://data-api.polymarket.com/v2/prices-history?" + query, {
    signal: AbortSignal.timeout(5500), next: { revalidate: 300 },
  });
  if (!res.ok) return [];
  const { data } = await res.json() as { data: Sample[] };
  return data.filter(d => Number.isFinite(d.timestamp) && Number.isFinite(d.price) && d.price >= 0 && d.price <= 1);
}

// Only serve the active race. Multiple aliases for one lab must share the same
// time buckets for their combined history to match the odds on the board.
export async function GET() {
  try {
    const { event, odds } = await fetchRaceOdds(SITE.polymarketSeries);
    if (!event) return Response.json(null);
    const results = await Promise.all(TEAMS.map(async lab => {
      const markets = lab.pm.map(name => odds[oddsName(name)]).filter(Boolean);
      if (!markets.length || markets.some(m => !m.tokenId)) return [lab.id, []];
      const samples = await Promise.all(markets.map(m => series(m.tokenId!).catch(() => [])));
      const buckets = new Map<number, number[]>();
      for (const points of samples) {
        for (const d of points) {
          const values = buckets.get(d.timestamp) ?? [];
          values.push(d.price);
          buckets.set(d.timestamp, values);
        }
      }
      const history = [...buckets].filter(([,v]) => v.length === samples.length)
        .sort(([a],[b]) => a - b).map(([t,v]) => [t, v.reduce((sum, price) => sum + price, 0)]);
      return [lab.id, history];
    }));
    return Response.json({ slug: event.slug, history: Object.fromEntries(results) }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" }
    });
  } catch {
    return Response.json(null, { status: 503 });
  }
}
