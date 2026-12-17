import { SITE } from "@/config/site";
import { fetchRaceOdds } from "@/lib/market";

// Same-origin fallback for clients that cannot reach the public Gamma API.
export async function GET() {
  try {
    const result = await fetchRaceOdds(SITE.polymarketSeries);
    return Response.json(result, { headers: { "Cache-Control": "public, s-maxage=60" } });
  } catch {
    return Response.json(null, { status: 503 });
  }
}
