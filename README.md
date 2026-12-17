# March Madness 2027 ($MADNESS)

The 2027 men's college basketball tournament on-chain: one pump.fun coin for each of the 16 title
favorites, a coin for each of five conferences (Big 12, SEC, Big Ten, ACC, Big East), all feeding the
main $MADNESS coin through the fee engine, on the road to the Final Four (Saturday, April 3, and
the national championship on Monday, April 5, 2027, Ford Field, Detroit). Built from the Super Bowl
2027 site.

Live: https://www.marchmadness2027.fun

Independent memecoin project. Not affiliated with the NCAA, any conference, any school or team, any
player, or Polymarket. No NCAA, conference or school logos, trophy artwork or player photos are used
anywhere.

## Pages

| Route | What's on it |
| --- | --- |
| `/` | Splash gate, court background, LED scoreboard (next round, next burn, teams alive, up next), burned / market cap / days to the Final Four, buy band, ticker, the five-way conference race, 4-step fee engine, "paired to $MADNESS", biggest odds movers, title favorites |
| `/madness/` | Video-board burn cam, contract address, market cap / volume / price / liquidity / holders / % burnt, chart, fee-engine totals |
| `/teams/` | Ranked board (position, movement, odds, market cap, 24h, volume, holders), team cards, the conference coins |
| `/players/` | Player coins, each paired to its team's coin (found on their own once launched) |
| `/road/` | Road to the Final Four bracket, tournament calendar, Pick'em (both finalists and the champion) with share links |
| `/fans/` | Fan Card: holder leaderboard with 5 tiers, 8 badges, wallet lookup |
| `/credits/` | Where every live number comes from |

Buzzer Beater, the signature game, opens from the nav on every page. It's mounted in the root
layout (`src/components/game/`), downloaded only on first open, and keeps its best score in the
browser.

## Data sources

| What | Where it comes from |
| --- | --- |
| Coin price, market cap, volume, 24h change | DexScreener public API in the browser every 60s, with Jupiter for coins quoted in $MADNESS |
| Title odds | Polymarket "2027 Men's College Basketball National Champion" (gamma `/markets/keyset`), every 5 min. Each team's market id is `polymarketId` in `src/config/candidates.ts` |
| Conference race | The same event: each conference's team markets summed (teams without coins are `OTHER_TEAMS`; `OTHER` = outside the five) |
| Burned total | Read from the chain by `/api/stats` |
| SOL routed, LP and marketing totals, cycle times, holder counts, burn log, coin list | MongoDB, written every 5 minutes by the crank (private repo `marchmadness2027-crank`), served by this site's read-only `/api/stats` route |
| Fan Card | `board-meta.json` + `board-{n}.json`, written by your internal claim process |

## Settings

| Variable | Where | Value |
| --- | --- | --- |
| `MONGODB_URI` | Vercel, Production | Read-only connection string for the `marchmadness2027` database |
| `SOLANA_RPC_URL` | Vercel, optional | Helius URL. Falls back to the public RPC. |
| `NEXT_PUBLIC_DEMO` | `.env.development` only | `1` shows fake numbers in `npm run dev`. Never set it in production. |

## Launch checklist

1. **Main coin:** paste the $MADNESS contract address into `mainMint` in `src/config/site.ts`. Until then the crank's coin list fills it in by ticker.
2. **Team and conference coins:** nothing to paste. The crank publishes every coin the creator wallet launched, and the site matches each on full team name first, then ticker (`src/lib/coins.ts`). An address typed into `mint` in `src/config/candidates.ts` or `src/config/parties.ts` still wins. Until a coin is live its card says "Soon".
3. **Socials:** fill in `socials` in `src/config/site.ts`; empty links stay hidden.
4. **Giveaway (optional):** set `BALLOT.prize` in `src/config/site.ts` to show winners × SOL and rules on the Pick'em. Edit or remove the home `ANNOUNCEMENT` band there too.
5. **Database:** add `MONGODB_URI` (read-only user) to the Vercel project's Production environment variables.
6. **Deploy:** `vercel deploy --prod --yes`.

## Fee-engine stats (MongoDB)

The crank saves one document (`_id: "current"`) in the `stats` collection of the `marchmadness2027`
database after every cycle. `/api/stats/` returns it (call it with the trailing slash), cached for 30
seconds at Vercel's edge, with `totalBurned` read straight from the chain:

```json
{
  "totalBurned": 0,
  "totalSolRouted": 0,
  "solToBurn": 0,
  "solToLp": 0,
  "solToMarketing": 0,
  "cycles": 0,
  "lastCycleAt": null,
  "nextCycleAt": null,
  "cycleIntervalMs": 300000,
  "capturedAt": null,
  "holders": { "<mint>": { "count": 1049, "change24h": -30 } },
  "coins": [{ "mint": "<mint>", "symbol": "DUKE", "name": "Duke Blue Devils", "image": null, "main": false }]
}
```

- `totalBurned` is in $MADNESS tokens; the SOL fields are in SOL; times are ISO strings.
- When the burned total rises between two refreshes, the page shows the Swish banner.
- Until `nextCycleAt` is set, the site shows "Burns start at launch" instead of a countdown.

## Fan Card files

The schema is documented at the top of `src/config/voters.ts` (keys are President's, so the same claim
process works unchanged). Host them at `VOTER_CARD.rosterUrl`, then set `VOTER_CARD.enabled: true` in
`src/config/site.ts`. Until then, the page shows "The roster opens when $MADNESS launches".

## Running the tournament

- **Selection Sunday (Mar 14):** add `seed` and `region` to each coin team in the field in `src/config/candidates.ts`. Teams that miss the field get `status: "out"`, `outAt: "conftourney"`.
- **A team is eliminated:** set `status: "out"`, `outAt` (the round they lost: `"opening"`, `"first"`, `"second"`, `"sweet16"`, `"elite8"`, `"finalfour"`) and optionally `outDate: "2027-03-20"`. They're greyed out everywhere, stop on the bracket at that round, and appear in the calendar.
- **Finalists (won a Final Four game):** set `status: "nominee"`. **Champion:** `status: "winner"`; the runner-up stays `"nominee"`. Pick'em cards score automatically.
- **The tournament moves on:** set `CURRENT_STAGE` in `src/config/race.ts`.
- **Calendar:** date or add games in `EVENTS` in `src/config/race.ts`, and set `result` once one is decided. Set `SITE.gameDay` once the Final Four tip-off time is announced.
- **After the title game:** keep the crank running and mark the champion.

## Brand

`brand/` renders the logo, banners, icons, share card and X post graphics. See `brand/README.md`.
