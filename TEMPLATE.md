# Reusing this site for the next event

Every file and value the next event changes, in the order to change them. The crank has its own
`TEMPLATE.md`. Start from a fresh copy (no `.git`, `.vercel`, `node_modules`, `.next` or `out`).

## Safety renames (before anything is deployed)

| File | Value here | Change to |
| --- | --- | --- |
| `package.json`, `package-lock.json` | `"name": "aiwars2027"` | The new slug |
| `brand/package.json`, `brand/package-lock.json` | `"name": "aiwars2027-brand"` | The new slug |
| `src/app/api/stats/route.ts` | `.db("aiwars2027")` and the comment above it | The new slug. A leftover name reads this project's live stats. |
| `src/config/site.ts` | `url: "https://aiwars2027.vercel.app"` | The new domain |
| `src/config/site.ts` | `mainMint` (filled in after launch) | `""` until the new main coin launches |
| `src/config/candidates.ts` | every `mint` | `""` |
| `src/components/TeamsView.tsx`, `road/Pickem.tsx`, `game/ScaleUp.tsx` | `aiw27_` / `aiw27-` localStorage keys | New prefixes |
| `brand/players.js`, `brand/xpost.js` | `SITE = "https://www.aiwars2027.fun"` and the URL drawn on the graphics | The new domain |

Then search the copy for `aiwars2027`, `AIWARS`, `aiw27`, the main coin CA and the creator wallet. All must return nothing.

## Event content

| File | What it holds |
| --- | --- |
| `src/config/site.ts` | `SITE` (name, ticker, URL, `gameDay`/`gameName` for the final crown, `titleDay`/`titleName` for the first one, `venue`, `polymarketSeries` and the fallback `polymarketEvent`), `ANNOUNCEMENT`, `BALLOT`, `VOTER_CARD` and the settings in `MainToken.tsx`. |
| `src/config/candidates.ts` | The contenders (`TEAMS`): name, ticker, `pm` (their names in the Polymarket market), colours, status, city. Other named markets count toward the rest of the field. |
| `src/config/race.ts` | `STAGES`, `CURRENT_STAGE`, `EVENTS` (every checkpoint; `checkTime` gives noon ET on a date) |
| `src/lib/race.ts` | `currentStage()` and the 3-slot pick game (`Ballot`: the top two and #1, share code, scoring) |
| `src/lib/market.ts` | `fetchRaceOdds`: the soonest-closing open market in the series, placeholder outcomes skipped; `labOdds` sums a contender's names |
| `src/lib/coins.ts` | How a launched coin is matched to a contender (name inside the coin name first, then ticker) |
| `src/lib/market-context.tsx` | Odds loading, the odds market link (`oddsUrl`) and the field odds (`useFieldOdds`) |
| `src/config/voters.ts` | Fan Card tier and badge labels. Keep the JSON keys. |
| `src/components/home/*` | Home sections including `Standings.tsx` and `Matchup.tsx` |
| `src/components/road/*`, `RoadView.tsx` | Checkpoints, calendar, pick game and its celebration |
| `src/components/TeamsView.tsx`, `TeamBadge.tsx`, `LabDetails.tsx` | Lab views and custom emblems |
| `src/components/Footer.tsx`, `src/app/credits/page.tsx` | The not-affiliated line and data credits |
| `src/app/layout.tsx` | Fonts and the meta description |
| `src/app/*/page.tsx` | Route names and page titles; `src/components/Nav.tsx` lists the routes |

## Theme and signature feature

| File | What it holds |
| --- | --- |
| `src/app/globals.css` | Palette, typography, panel styles and reduced motion |
| `src/components/PageHero.tsx`, `src/app/shell.css` | Shared look |
| `src/components/home/Hero.tsx` | The home illustration in `public/duel.webp` |
| `src/components/BurnCelebration.tsx` | What plays when a burn lands |
| `src/components/game/*` | The signature game: `GameProvider` (lazy mount in the root layout), `ScaleUp` (window, menus, input), `stack` (rules and drawing) |
| `src/components/Brand.tsx` | The inline logo |

## Brand

| File | Change |
| --- | --- |
| `brand/render.js`, `brand/xpost.js`, `brand/players.js`, `brand/package.json` | Artwork, wording and fonts (from `@fontsource`); then `node render.js` |
| `src/lib/og.ts` | Point to the correct website share card |

## Deploy

1. `vercel link` → new project named after the slug, framework Next.js.
2. Production env: `MONGODB_URI`, optional `SOLANA_RPC_URL`. Never `NEXT_PUBLIC_DEMO`.
3. `vercel deploy --prod --yes`, then add the domain.
