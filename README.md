# AI Wars 2027 ($AIWARS)

AI Wars 2027 has one main coin ($AIWARS) and five lab coins. The featured labs are OpenAI, Anthropic, Google, Meta and xAI. The race is scored on the Text
Arena leaderboard at noon ET on the 15th and the last day of every month, from the 2026 crown
(Thursday, December 31, 2026) to the 2027 crown (Friday, December 31, 2027).

[Production site](https://aiwars2027.vercel.app)

Independent memecoin project. Not affiliated with, endorsed by, or associated with any AI lab or
company named here, any AI model, the Text Arena leaderboard, or Polymarket. No AI lab's logo,
artwork or marks are used anywhere.

## Pages

| Route | What's on it |
| --- | --- |
| `/` | Arcade, five pilots, live standings, combined odds of the rest of the field, next checkpoint and head-to-head comparison |
| `/aiwars/` | Burn cam, contract address, market cap / volume / price / liquidity / holders / % burnt, chart, fee-engine totals |
| `/labs/` | Searchable and sortable table and cards for the five lab coins, with odds history and launch details |
| `/models/` | Compare any two labs. Use `?a=openai&b=anthropic` to share an exact matchup |
| `/race/` | All 25 checkpoints with times at #1, the calendar, Pick'em (the top two labs and #1 at the 2027 crown) with share links |
| `/fans/` | Fan Card: holder leaderboard with 5 tiers, 8 badges, wallet lookup |
| `/credits/` | Where every live number comes from |

On the homepage, choose a pilot and start a 24-second time trial. Steer with A/D, arrow keys or touch. Scale Up opens from the arcade menu or the navigation on other pages. It keeps existing high scores in the browser. Both games run locally. Scores never affect the real lab odds or coin activity.

The three.js scene in `src/components/war/` renders the ships, city and highway. The first pilot's attract loop uses a pre-rendered MP4, with a smaller portrait encode for phones. Choosing another pilot loads the 3D engine on demand. Time trials require WebGL 2. Still images and Scale Up remain available without WebGL. Use `/#coins` to open the coin gallery directly.

## Data sources

| What | Where it comes from |
| --- | --- |
| Coin price, market cap, volume, 24h change | DexScreener public API in the browser every 60s, with Jupiter for coins quoted in $AIWARS |
| Odds of #1 | Polymarket's "Best AI Company" series (`SITE.polymarketSeries`, gamma `/events?series_id=`), every 5 min. The site follows the open checkpoint market that closes next, on its own: the year-end 2026 market, then each mid-month and month-end market. Placeholder outcomes ("Company A", "Other") are skipped. Each lab's market names are `pm` in `src/config/candidates.ts` (xAI is also listed as "SpaceXAI") |
| Rest of the field | Sum of the remaining named outcomes in the same market. Prices are displayed as quoted and can total more or less than 100%. |
| Trends | `/api/trends/` reads seven days of Polymarket price history in two-hour buckets. Only data that matches the current event is shown. |
| Burned total | Read from the chain by `/api/stats` |
| SOL routed, cycle times, holder counts, burn log, coin list | MongoDB, written every 5 minutes by the crank (private repo `aiwars2027-crank`), served by this site's read-only `/api/stats` route |
| Fan Card | `board-meta.json` + `board-{n}.json`, written by your internal claim process |

## Settings

| Variable | Where | Value |
| --- | --- | --- |
| `MONGODB_URI` | Vercel, Production | Connection string for the `aiwars2027` database |
| `SOLANA_RPC_URL` | Vercel, optional | Helius URL. Falls back to the public RPC. |
| `NEXT_PUBLIC_DEMO` | `.env.development.local` only | `1` shows fake numbers in `npm run dev`. Never set it in production. |

## Launch checklist

1. **Main coin:** paste the $AIWARS contract address into `mainMint` in `src/config/site.ts`. Until then the crank's coin list fills it in by ticker.
2. **Lab coins:** nothing to paste. The crank publishes every coin the creator wallet launched, and the site matches each on the lab's name inside the coin name first, then ticker (`src/lib/coins.ts`). An address typed into `mint` in `src/config/candidates.ts` still wins. Until a coin is live its card says "Soon".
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
- **Roster** is defined in `TEAMS` in `src/config/candidates.ts`. A new Polymarket outcome outside those five labs belongs to the rest of the field.
- **The odds market:** nothing to update. The site follows the series to the next open checkpoint market.

## Brand

The site uses `public/duel.webp`, `public/finish.webp`, `public/race-share.png` and the mark in `src/components/Brand.tsx`. The original token artwork and social scripts are documented in `brand/README.md`.
