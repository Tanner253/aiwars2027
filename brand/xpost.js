// X post graphic: the burn so far, with live numbers. 1200x675 design, exported at 1600x900 to
// brand/out/x-post-burn.png, plus the caption to post with it.
//
//   node xpost.js                       live numbers from the site's /api/stats/ and DexScreener
//   node xpost.js '{"burned":"48.2M"}'  override any field (burned, pct, mcap, vol, holders, coins, lead, kicker)
//
// Brand fonts have no emoji, so emoji only ever go in the caption.
const fs = require("node:fs");
const path = require("node:path");
const { C, DISPLAY, MONO, esc, placeBadge, sheet, rankBars, dashes, headline, hl, label, note, prompt, panel, render } = require("./render.js");

const SITE = "https://www.aiwars2027.fun";
const OUT = path.join(__dirname, "out");

const compact = (n) => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n).toUpperCase();
const usd = (n) => `$${compact(n)}`;

async function live() {
  const stats = await fetch(`${SITE}/api/stats/`).then((r) => (r.ok ? r.json() : {}), () => ({}));
  const coins = Array.isArray(stats.coins) ? stats.coins : [];
  const main = coins.find((c) => c.main)?.mint;
  let mcap = null;
  let vol = null;
  if (main) {
    const pairs = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${main}`).then((r) => (r.ok ? r.json() : []), () => []);
    const best = [...pairs].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
    if (best) {
      mcap = best.marketCap ?? best.fdv ?? null;
      vol = pairs.reduce((a, p) => a + (p.volume?.h24 ?? 0), 0);
    }
  }
  const burned = Number(stats.totalBurned) || 0;
  const holders = main && stats.holders?.[main]?.count;
  return {
    burned: compact(burned),
    pct: `${((burned / 1e9) * 100).toFixed(2)}%`,
    mcap: mcap ? usd(mcap) : "SOON",
    vol: vol ? usd(vol) : "SOON",
    holders: holders ? compact(holders) : "—",
    coins: String(coins.length || 0),
    cycles: Number(stats.cycles) || 0,
  };
}

const tile = (x, y, w, h, value, name, fill = C.plate, color = C.snow) => `
  ${panel(x, y, w, h, { fill, stroke: fill === C.plate ? C.edge : fill, rim: false, r: 10 })}
  <text x="${x + w / 2}" y="${y + 62}" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="${value.length > 6 ? 36 : 44}" fill="${color}">${esc(value)}</text>
  <text x="${x + w / 2}" y="${y + 94}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="13" letter-spacing="1" fill="${color}" opacity="0.7">${name}</text>`;

function xpost(d) {
  const w = Math.max(260, d.burned.length * 82 + 40);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  ${sheet("x", 1200, 675, { glow: [0.15, -0.15], glow2: [1, 1] })}
  ${prompt(62, 80, 22)}
  ${label(96, 78, 20, d.kicker || "AI WARS 2027 · THE FEE ENGINE IS LIVE", C.sky)}
  ${hl(58, 112, w, 140)}
  ${headline("xh", 78, 228, 138, d.burned)}
  ${headline("xs", 62, 312, 56, "$AIWARS burned")}
  ${label(64, 352, 18, `${d.pct} OF THE SUPPLY · GONE FOR GOOD`, C.fog)}
  ${tile(66, 392, 158, 110, d.mcap, "MARKET CAP")}
  ${tile(240, 392, 158, 110, d.vol, "24H VOLUME")}
  ${tile(414, 392, 158, 110, d.holders, "HOLDERS")}
  ${tile(588, 392, 158, 110, d.coins, "COINS LIVE", C.snow, C.night)}
  ${panel(860, 74, 290, 430, { fill: C.plate })}
  ${placeBadge("xb", 1005, 190, 80)}
  ${rankBars(890, 300, 230, 110, { rows: 3 })}
  <g font-family="${MONO}" font-weight="700" font-size="15" letter-spacing="1" fill="${C.fog}" text-anchor="middle">
    <text x="1005" y="440">EVERY LAB COIN FEEDS</text>
    <text x="1005" y="462">THE BURN, EVERY</text>
  </g>
  ${headline("x5", 1005, 494, 26, "5 minutes", C.sky, "middle")}
  ${dashes(66, 540, 12, 16)}
  ${note(66, 594, 28, d.lead || "10 labs · USA vs China · one #1 · Dec 31, 2027", C.snow)}
  ${label(66, 638, 22, "AIWARS2027.FUN", C.fog)}
</svg>`;
}

function caption(d) {
  return [
    `🔥 ${d.burned} $AIWARS burned so far (${d.pct} of the supply).`,
    "",
    "Every trade on every lab coin pays a fee. Every 5 minutes the crank claims it and buys and burns $AIWARS.",
    "",
    `🤖 ${d.coins} coins live · market cap ${d.mcap}`,
    "aiwars2027.fun",
  ].join("\n");
}

async function main() {
  const override = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const d = { ...(await live()), ...override };
  fs.mkdirSync(OUT, { recursive: true });
  render(xpost(d), path.join(OUT, "x-post-burn.png"), 1600);
  fs.writeFileSync(path.join(OUT, "x-post-caption.txt"), caption(d));
  console.log(`rendered out/x-post-burn.png\n\n${caption(d)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
