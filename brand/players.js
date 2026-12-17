// X post graphic: the player coins are live. 1200x675 design, exported at 1600x900 to
// brand/out/x-post-players.png, plus the caption to post with it.
//
//   node players.js        every player coin the creator wallet launched, paired to its team
//
// Players are read live: the site's /api/stats/ lists the wallet's coins, DexScreener says which
// team coin each one trades against, and the team colours come from src/config/candidates.ts.
// Drawn by us: team colours and names only, no photos, no logos. Brand fonts have no emoji or
// arrows, so emoji only go in the caption and arrows are drawn.
const fs = require("node:fs");
const path = require("node:path");
const { C, DISPLAY, MONO, esc, placeBadge, sheet, headline, label, note, pill, render } = require("./render.js");

const SITE = "https://www.marchmadness2027.fun";
const OUT = path.join(__dirname, "out");
const CONSTS = { CHALK: "#f6f3ec", INK: "#070b14" }; // the on-colour names in candidates.ts

// Teams from the site config: name, ticker and colours.
function teams() {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "config", "candidates.ts"), "utf8");
  const out = [];
  for (const m of src.matchAll(/\{ id: "([^"]+)", name: "([^"]+)".*?abbr: "([^"]+)", ticker: "([^"]+)".*?color: "([^"]+)", stripe: "([^"]+)", on: (\w+|"[^"]+")/g)) {
    const on = m[7].startsWith('"') ? m[7].slice(1, -1) : CONSTS[m[7]];
    out.push({ id: m[1], name: m[2], abbr: m[3], ticker: m[4], color: m[5], stripe: m[6], on });
  }
  return out;
}

async function players() {
  const norm = (s) => s.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const stats = await fetch(`${SITE}/api/stats/`).then((r) => r.json());
  const coins = (stats.coins ?? []).filter((c) => !c.main);
  const config = teams();
  const pairs = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${coins.map((c) => c.mint).join(",")}`).then((r) => r.json());
  const quoteOf = new Map(pairs.map((p) => [p.baseToken.address, p.quoteToken.address]));
  // The team coins: the wallet's coins named after a team.
  const teamOfMint = new Map(coins.flatMap((c) => config.filter((t) => norm(c.name) === norm(t.name)).map((t) => [c.mint, t])));
  const list = [];
  for (const c of coins) {
    const team = teamOfMint.get(quoteOf.get(c.mint));
    if (!team || teamOfMint.has(c.mint)) continue;
    const [first, ...rest] = c.name.trim().split(/\s+/);
    list.push({ first: rest.length ? first : "", last: rest.length ? rest.join(" ") : first, ticker: c.symbol.replace(/^\$/, "").toUpperCase(), team });
  }
  return list;
}

// One player card in team colours: shoulder stripes, first name, last name, ticker, initials
// watermark, and the team coin it trades against along the bottom.
function card(i, p, x, y, w, h) {
  const t = p.team;
  const id = `c${i}`;
  const last = p.last.toUpperCase();
  const size = Math.min(36, (w - 28) / (last.length * 0.6));
  const initials = `${p.first.slice(0, 1)}${p.last.slice(0, 1)}`.toUpperCase();
  const tick = `$${p.ticker}`;
  const barH = 54;
  return `
  <defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/></clipPath></defs>
  <rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}" rx="22" fill="none" stroke="${C.line}" stroke-opacity="0.55" stroke-width="2"/>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${t.color}"/>
    <rect x="${x}" y="${y}" width="${w}" height="9" fill="${t.stripe}"/>
    <text x="${x + w + 4}" y="${y + h - barH + 10}" text-anchor="end" font-family="${DISPLAY}" font-weight="900" font-size="112" letter-spacing="-5" fill="${t.on}" opacity="0.14">${initials}</text>
    <text x="${x + 14}" y="${y + 44}" font-family="${MONO}" font-weight="700" font-size="13" letter-spacing="1" fill="${t.on}" opacity="0.85">${esc(p.first.toUpperCase())}</text>
    <text transform="translate(${x + 14} ${y + 44 + size * 1.02}) skewX(-11) scale(0.82 1)" font-family="${DISPLAY}" font-weight="900" font-size="${size.toFixed(1)}" fill="${t.on}">${esc(last)}</text>
    <rect x="${x + 14}" y="${y + 98}" width="${tick.length * 8.4 + 16}" height="24" rx="4" fill="${C.royal}"/>
    <text x="${x + 22}" y="${y + 115}" font-family="${MONO}" font-weight="700" font-size="13" fill="${C.snow}">${esc(tick)}</text>
    <rect x="${x}" y="${y + h - barH}" width="${w}" height="${barH}" fill="${C.plate}"/>
    <rect x="${x}" y="${y + h - barH}" width="${w}" height="2" fill="${C.edge}"/>
    <text x="${x + w / 2}" y="${y + h - barH + 21}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="11" letter-spacing="1.5" fill="${C.fog}">PAIRED TO</text>
    <text transform="translate(${x + w / 2} ${y + h - 10}) skewX(-11) scale(0.86 1)" text-anchor="middle" font-family="${DISPLAY}" font-weight="900" font-size="22" fill="${C.sky}">$${esc(t.ticker)}</text>
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="none" stroke="${C.edge}" stroke-width="1.5"/>`;
}

function chain(x, y) {
  const parts = ["PLAYER COIN", "TEAM COIN", "$MADNESS"];
  let s = "";
  let cx = x;
  parts.forEach((t, i) => {
    const w = t.length * 12 + 34;
    const main = i === 2;
    s += pill(cx, y, w, 40, 19, t, { fill: main ? C.royal : C.snow, color: main ? C.snow : C.night });
    cx += w;
    if (i < 2) {
      s += `<path d="M${cx + 12} ${y + 20} H${cx + 34} M${cx + 26} ${y + 12} L${cx + 35} ${y + 20} L${cx + 26} ${y + 28}" fill="none" stroke="${C.sky}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      cx += 47;
    }
  });
  return s;
}

function post(list) {
  const shown = list.slice(0, 6);
  const n = shown.length;
  const gap = 16;
  const w = Math.min(176, (1096 - gap * (n - 1)) / n);
  const x0 = (1200 - (w * n + gap * (n - 1))) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  ${sheet("p", 1200, 675, { slabs: [[1000, 300, C.royal], [950, 16, C.steel]] })}
  ${label(58, 70, 20, "MARCH MADNESS 2027 · NEW ON THE COURT", C.sky)}
  ${headline("ph", 54, 176, 104, "Player coins")}
  ${headline("ph2", 58, 250, 60, "are live", C.sky)}
  ${chain(330, 214)}
  ${placeBadge("pb", 1075, 132, 72)}
  ${shown.map((p, i) => card(i, p, x0 + i * (w + gap), 296, w, 220)).join("")}
  ${note(58, 580, 26, `${list.length} players · every player buy feeds the team and $MADNESS`)}
  ${label(58, 630, 26, "MARCHMADNESS2027.FUN/PLAYERS", C.snow)}
</svg>`;
}

function caption(list) {
  return [
    "🏀 Player coins are live on March Madness 2027.",
    "",
    "Every player coin trades against its team's coin, and every team coin trades against $MADNESS. Every player buy is buy volume for the team and for $MADNESS.",
    "",
    ...list.map((p) => `$${p.ticker} → $${p.team.ticker}`),
    "",
    "🔥 Fees from every coin are claimed every 5 minutes and burned.",
    "",
    "marchmadness2027.fun/players",
  ].join("\n");
}

async function main() {
  const list = await players();
  if (!list.length) throw new Error("No player coins found");
  fs.mkdirSync(OUT, { recursive: true });
  render(post(list), path.join(OUT, "x-post-players.png"), 1600);
  fs.writeFileSync(path.join(OUT, "x-post-players-caption.txt"), caption(list));
  console.log(`rendered out/x-post-players.png (${list.length} players)\n\n${caption(list)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
