# $AIWARS brand

Every image here is drawn in code by `render.js`: our own artwork (the $AIWARS mark of two code brackets facing off with
a spark between them, leaderboard bars, the violet highlight block with its cyan cursor, block loading bars and a faint
grid on near-black), with the site's fonts from `@fontsource` (Chakra Petch, Saira Condensed and JetBrains Mono; all SIL
Open Font License). No AI lab's logo, artwork or marks are used, and no leaderboard's or market's branding.

```bash
cd brand
npm install
node render.js
```

`render.js` writes:

| File | Size | Use |
| --- | --- | --- |
| `public/brand/aiwars-pfp-1024.png`, `-400.png` | 1024, 400 | The coin image: profile picture (X, Telegram, pump.fun image) |
| `public/brand/aiwars-banner-1500x500.png`, `-1200x400`, `-600x200` | 3:1 | X header and smaller banners |
| `public/brand/badge.png` | 512, transparent | The badge alone |
| `public/og.png` | 1200x630 | Share card (bump `?v=` in `src/lib/og.ts` after changing it, or X keeps the old one) |
| `src/app/icon.png`, `apple-icon.png`, `favicon.ico` | 512, 180, 16/32/48 | Site icons |

## X post graphics

```bash
node xpost.js
node players.js
```

`xpost.js` reads the live numbers (burned total, coins, holders from `https://www.aiwars2027.fun/api/stats/`,
market cap and volume from DexScreener) and writes `out/x-post-burn.png` (1600x900) and
`out/x-post-caption.txt`. Override any field with JSON:

```bash
node xpost.js '{"kicker":"THE 2026 CROWN IS TOMORROW","burned":"48.2M"}'
```

Fields: `burned`, `pct`, `mcap`, `vol`, `holders`, `coins`, `lead`, `kicker`.

`players.js` finds every model coin the creator wallet launched (a coin paired to a lab coin) and writes
`out/x-post-models.png` and `out/x-post-models-caption.txt`.

Caption format (emoji only in the caption; the brand fonts have none):

```
🔥 <burned> $AIWARS burned so far (<pct> of the supply).

Every trade on every lab coin pays a fee. Every 5 minutes the crank claims it and buys and burns $AIWARS.

🤖 <coins> coins live · market cap <mcap>
aiwars2027.fun
```
