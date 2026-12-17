# AI Wars 2027 ($AIWARS)

The race for the #1 AI model, on-chain: one pump.fun coin for each of ten frontier labs (OpenAI,
Anthropic, Google, Meta, xAI, Alibaba, DeepSeek, Moonshot, Z.ai, Mistral) and one each for the USA
and China, all feeding the main $AIWARS coin through the fee engine. The race is scored on the Text
Arena leaderboard at noon ET on the 15th and the last day of every month, from the 2026 crown
(Thursday, December 31, 2026) to the 2027 crown (Friday, December 31, 2027). Built from the March
Madness 2027 site.

Live: https://www.aiwars2027.fun

Independent memecoin project. Not affiliated with, endorsed by, or associated with any AI lab or
company named here, any AI model, the Text Arena leaderboard, or Polymarket. No AI lab's logo,
artwork or marks are used anywhere.

## Pages

| Route | What's on it |
| --- | --- |
| `/` | Splash gate, rank-bar hero, race card (next check, next burn, leader, up next), burned / market cap / days to the next crown, buy band, ticker, the live leaderboard ranked by odds of #1, USA vs China, 4-step fee engine, "paired to $AIWARS", biggest movers, the favorites |
| `/aiwars/` | Burn cam, contract address, market cap / volume / price / liquidity / holders / % burnt, chart, fee-engine totals |
| `/labs/` | Ranked board (position, movement, odds, market cap, 24h, volume, holders), lab cards, the USA and China coins |
| `/models/` | Model coins, each paired to its lab's coin (found on their own once launched) |
| `/race/` | All 25 checkpoints with times at #1, the calendar, Pick'em (the top two labs and #1 at the 2027 crown) with share links |
| `/fans/` | Fan Card: holder leaderboard with 5 tiers, 8 badges, wallet lookup |
| `/credits/` | Where every live number comes from |

Scale Up, the signature game, opens from the nav on every page. It's mounted in the root layout
(`src/components/game/`), downloaded only on first open, and keeps its best score in the browser.

## Data sources

| What | Where it comes from |
| --- | --- |
| Coin price, market cap, volume, 24h change | DexScreener public API in the browser every 60s, with Jupiter for coins quoted in $AIWARS |
| Odds of #1 | Polymarket's "Best AI Company" series (`SITE.polymarketSeries`, gamma `/events?series_id=`), every 5 min. The site follows the open checkpoint market that closes next, on its own: the year-end 2026 market, then each mid-month and month-end market. Placeholder outcomes ("Company A", "Other") are skipped. Each lab's market names are `pm` in `src/config/candidates.ts` (xAI is also listed as "SpaceXAI") |
| USA vs China | The same market: each side's labs summed (labs without coins are `OTHER_TEAMS`; `OTHER` = the rest of the world) |
| Burned total | Read from the chain by `/api/stats` |
| SOL routed, LP and marketing totals, cycle times, holder counts, burn log, coin list | MongoDB, written every 5 minutes by the crank (private repo `aiwars2027-crank`), served by this site's read-only `/api/stats` route |
| Fan Card | `board-meta.json` + `board-{n}.json`, written by your internal claim process |

## Settings

| Variable | Where | Value |
| --- | --- | --- |
| `MONGODB_URI` | Vercel, Production | Connection string for the `aiwars2027` database |
| `SOLANA_RPC_URL` | Vercel, optional | Helius URL. Falls back to the public RPC. |
| `NEXT_PUBLIC_DEMO` | `.env.development` only | `1` shows fake numbers in `npm run dev`. Never set it in production. |

## Launch checklist

1. **Main coin:** paste the $AIWARS contract address into `mainMint` in `src/config/site.ts`. Until then the crank's coin list fills it in by ticker.
2. **Lab, group and model coins:** nothing to paste. The crank publishes every coin the creator wallet launched, and the site matches each on the lab's name inside the coin name first, then ticker (`src/lib/coins.ts`). Any other coin paired to a lab coin shows up on `/models/`. An address typed into `mint` in `src/config/candidates.ts` or `src/config/parties.ts` still wins. Until a coin is live its card says "Soon".
3. **Socials:** fill in `socials` in `src/config/site.ts`; empty links stay hidden.
4. **Giveaway (optional):** set `BALLOT.prize` in `src/config/site.ts` to show winners × SOL and rules on the Pick'em. Edit or remove the home `ANNOUNCEMENT` band there too.
5. **Database:** add `MONGODB_URI` to the Vercel project's Production environment variables.
6. **Deploy:** `vercel deploy --prod --yes`.

## Fee-engine stats (MongoDB)

The crank saves one document (`_id: "current"`) in the `stats` collection of the `aiwars2027`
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
  "coins": [{ "mint": "<mint>", "symbol": "OAIWIN", "name": "OpenAI to Win", "image": null, "main": false }]
}
```

- `totalBurned` is in $AIWARS tokens; the SOL fields are in SOL; times are ISO strings.
- When the burned total rises between two refreshes, the page shows the "Burned!" banner.
- Until `nextCycleAt` is set, the site shows "Burns start at launch" instead of a countdown.

## Fan Card files

The schema is documented at the top of `src/config/voters.ts` (keys are President's, so the same claim
process works unchanged). Host them at `VOTER_CARD.rosterUrl`, then set `VOTER_CARD.enabled: true` in
`src/config/site.ts`. Until then, the page shows "The roster opens when $AIWARS launches".

## Running the race

- **After each check (noon ET on the 15th and last day of the month):** set `result` on that checkpoint in `EVENTS` in `src/config/race.ts`, e.g. `result: "Google #1"`. The checkpoint grid, the times-at-#1 tally and the calendar update from it.
- **The race moves into a new quarter:** set `CURRENT_STAGE` in `src/config/race.ts` (`crown26`, `q1` to `q4`, `crown27`).
- **A lab leaves the race:** set `status: "out"` in `src/config/candidates.ts`. It's greyed out everywhere.
- **The 2027 crown:** set `status: "nominee"` on the top two labs and `status: "winner"` on #1. Pick'em cards score automatically.
- **A new lab breaks into the top:** add it to `TEAMS` with its Polymarket names in `pm` (or move it from `OTHER_TEAMS`), then launch its coin. Its card says "Soon" until then.
- **The odds market:** nothing to update. The site follows the series to the next open checkpoint market.

## Brand

`brand/` renders the logo, banners, icons, share card and X post graphics. See `brand/README.md`.
