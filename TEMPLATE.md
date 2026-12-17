# Reusing this site for the next event

Every file and value the next event changes, in the order to change them. The crank has its own
`TEMPLATE.md`. Start from a fresh copy (no `.git`, `.vercel`, `node_modules`, `.next` or `out`).

## Safety renames (before anything is deployed)

| File | Value here | Change to |
| --- | --- | --- |
| `package.json`, `package-lock.json` | `"name": "aiwars2027"` | The new slug |
| `brand/package.json`, `brand/package-lock.json` | `"name": "aiwars2027-brand"` | The new slug |
| `src/app/api/stats/route.ts` | `.db("aiwars2027")` and the comment above it | The new slug. A leftover name reads this project's live stats. |
| `src/config/site.ts` | `url: "https://www.aiwars2027.fun"` | The new domain |
| `src/config/site.ts` | `mainMint` (filled in after launch) | `""` until the new main coin launches |
| `src/config/candidates.ts`, `src/config/parties.ts` | every `mint` | `""` |
| `src/lib/splash.ts` | `ENTERED_KEY = "aiw27_entered"` | A new key, so returning visitors see the new splash |
| `src/components/TeamsView.tsx`, `road/Pickem.tsx`, `game/ScaleUp.tsx` | `aiw27_` / `aiw27-` localStorage keys | New prefixes |
| `brand/players.js`, `brand/xpost.js` | `SITE = "https://www.aiwars2027.fun"` and the URL drawn on the graphics | The new domain |

Then search the copy for `aiwars2027`, `AIWARS`, `aiw27`, the main coin CA and the creator wallet. All must return nothing.

## Event content

| File | What it holds |
| --- | --- |
| `src/config/site.ts` | `SITE` (name, ticker, URL, `gameDay`/`gameName` for the final crown, `titleDay`/`titleName` for the first one, `venue`, `polymarketSeries` and the fallback `polymarketEvent`), `ANNOUNCEMENT`, `BALLOT`, `VOTER_CARD`, and `ENGINE_STEPS` / `PAIRING`. Keep the fee engine and pairing copy word for word, swapping only names. Nothing about the dev cut is shown on the site. |
| `src/config/candidates.ts` | The contenders (`TEAMS`): name, ticker, group, `pm` (their names in the Polymarket market), colours, status, city. `OTHER_TEAMS`: market names without coins that still count toward the group odds. `CONFERENCES` and `CONFERENCE_ORDER`: the two groups plus "OTHER". |
| `src/config/parties.ts` | The group coins (`GROUP_COINS`) |
| `src/config/race.ts` | `STAGES`, `CURRENT_STAGE`, `EVENTS` (every checkpoint; `checkTime` gives noon ET on a date) |
| `src/lib/race.ts` | `currentStage()` and the 3-slot pick game (`Ballot`: the top two and #1, share code, scoring) |
| `src/lib/market.ts` | `fetchRaceOdds`: the soonest-closing open market in the series, placeholder outcomes skipped; `labOdds` sums a contender's names |
| `src/lib/coins.ts` | How a launched coin is matched to a contender or group (name inside the coin name first, then ticker) |
| `src/lib/market-context.tsx` | Odds loading, the odds market link (`oddsUrl`) and the group odds sum (`useConferenceOdds`) |
| `src/config/voters.ts` | Fan Card tier and badge labels. Keep the JSON keys. |
| `src/components/home/*` | Home sections; `TheField.tsx` is the leaderboard, `ConferenceBar.tsx` USA vs China, `Ticker.tsx` the headline line, `Scoreboard.tsx` the race card |
| `src/components/road/*`, `RoadView.tsx` | Checkpoints, calendar, pick game and its celebration |
| `src/components/TokenCard.tsx`, `TeamBadge.tsx`, `ConferencesSection.tsx` | Contender and group cards and badges (our own colours, no logos) |
| `src/components/Footer.tsx`, `src/app/credits/page.tsx` | The not-affiliated line and data credits |
| `src/app/layout.tsx` | Fonts and the meta description |
| `src/app/*/page.tsx` | Route names and page titles; `src/components/Nav.tsx` and `Splash.tsx` list the routes |

## Theme and signature feature

| File | What it holds |
| --- | --- |
| `src/app/globals.css` | Colour tokens (night, plate, edge, line, snow, royal violet, sky cyan, ball pink, one per group), the grid-and-glow background, type rules (upright angular capitals for `font-display`), utility classes (`panel`, `press`, `hl`, `hatch`, `dashes`, `draw`), keyframes, reduced-motion rules |
| `src/components/PageHero.tsx`, `ui.tsx`, `SectionTitle.tsx` | Shared look |
| `src/components/home/Hero.tsx` | The rank-bar hero art |
| `src/components/BurnCelebration.tsx` | What plays when a burn lands |
| `src/components/game/*` | The signature game: `GameProvider` (lazy mount in the root layout), `ScaleUp` (window, menus, input), `stack` (rules and drawing) |
| `src/components/Badge.tsx` | The inline logo |

## Brand

| File | Change |
| --- | --- |
| `brand/render.js`, `brand/xpost.js`, `brand/players.js`, `brand/package.json` | Artwork, wording and fonts (from `@fontsource`); then `node render.js` |
| `src/lib/og.ts` | Bump `?v=` on the share card |

## Deploy

1. `vercel link` → new project named after the slug, framework Next.js.
2. Production env: `MONGODB_URI`, optional `SOLANA_RPC_URL`. Never `NEXT_PUBLIC_DEMO`.
3. `vercel deploy --prod --yes`, then add the domain.
