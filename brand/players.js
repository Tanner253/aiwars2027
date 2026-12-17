// X post graphic: the model coins are live. 1200x675 design, exported at 1600x900 to
// brand/out/x-post-models.png, plus the caption to post with it.
//
//   node players.js        every model coin the creator wallet launched, paired to its lab
//
// Models are read live: the site's /api/stats/ lists the wallet's coins, DexScreener says which
// lab coin each one trades against, and the lab colours come from src/config/candidates.ts.
// Drawn by us: our own colours and names only, no lab logos or marks. Brand fonts have no emoji or
// arrows, so emoji only go in the caption and arrows are drawn.
const fs = require("node:fs");
const path = require("node:path");
const { C, DISPLAY, MONO, esc, placeBadge, sheet, headline, label, note, prompt, pill, render } = require("./render.js");

const SITE = "https://www.aiwars2027.fun";
const OUT = path.join(__dirname, "out");
const CONSTS = { SNOW: "#f2f0fa", INK: "#07060b" }; // the on-colour names in candidates.ts

// Labs from the site config: name, ticker and colours.
function labs() {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "config", "candidates.ts"), "utf8");
  const out = [];
  for (const m of src.matchAll(/\{ id: "([^"]+)", name: "([^"]+)".*?abbr: "([^"]+)", ticker: "([^"]+)".*?color: "([^"]+)", stripe: "([^"]+)", on: (\w+|"[^"]+")/g)) {
    const on = m[7].startsWith('"') ? m[7].slice(1, -1) : CONSTS[m[7]];
    out.push({ id: m[1], name: m[2], abbr: m[3], ticker: m[4], color: m[5], stripe: m[6], on });
  }
  return out;
}

async function models() {
  const norm = (s) => s.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const stats = await fetch(`${SITE}/api/stats/`).then((r) => r.json());
  const coins = (stats.coins ?? []).filter((c) => !c.main);
  const config = labs();
  const pairs = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${coins.map((c) => c.mint).join(",")}`).then((r) => r.json());
  const quoteOf = new Map(pairs.map((p) => [p.baseToken.address, p.quoteToken.address]));
  // The lab coins: the wallet's coins whose name carries a lab's name.
  const labOfMint = new Map(coins.flatMap((c) => config.filter((t) => norm(c.name).includes(norm(t.name))).map((t) => [c.mint, t])));
  const list = [];
  for (const c of coins) {
    const lab = labOfMint.get(quoteOf.get(c.mint));
    if (!lab || labOfMint.has(c.mint)) continue;
    list.push({ name: c.name.trim(), ticker: c.symbol.replace(/^\$/, "").toUpperCase(), lab });
  }
  return list;
}

// One model card: a stripe in the lab's colour, the model name, its ticker, and the lab coin it
// trades against along the bottom.
function card(i, p, x, y, w, h) {
  const t = p.lab;
  const id = `c${i}`;
  const name = p.name.toUpperCase();
  const size = Math.min(34, (w - 28) / (name.length * 0.62));
  const tick = `$${p.ticker}`;
  const barH = 54;
  return `
  <defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/></clipPath></defs>
  <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="18" fill="none" stroke="${C.royal}" stroke-opacity="0.5" stroke-width="2"/>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.plate}"/>
    <rect x="${x}" y="${y}" width="${w}" height="10" fill="${t.color}"/>
    <text x="${x + w - 10}" y="${y + h - barH - 12}" text-anchor="end" font-family="${DISPLAY}" font-weight="700" font-size="88" fill="${t.color}" opacity="0.08">${esc(t.abbr)}</text>
    <text x="${x + 14}" y="${y + 40}" font-family="${MONO}" font-weight="700" font-size="12" letter-spacing="1" fill="${C.fog}">MODEL</text>
    <text x="${x + 14}" y="${y + 44 + size * 1.02}" font-family="${DISPLAY}" font-weight="700" font-size="${size.toFixed(1)}" fill="${C.snow}">${esc(name)}</text>
    <rect x="${x + 14}" y="${y + 104}" width="${tick.length * 8.4 + 16}" height="24" rx="4" fill="${C.royal}"/>
    <text x="${x + 22}" y="${y + 121}" font-family="${MONO}" font-weight="700" font-size="13" fill="${C.snow}">${esc(tick)}</text>
    <rect x="${x}" y="${y + h - barH}" width="${w}" height="${barH}" fill="${C.night2}"/>
    <rect x="${x}" y="${y + h - barH}" width="${w}" height="1.5" fill="${C.edge}"/>
    <text x="${x + w / 2}" y="${y + h - barH + 20}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="11" letter-spacing="1.5" fill="${C.fog}">PAIRED TO</text>
    <text x="${x + w / 2}" y="${y + h - 11}" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="20" fill="${C.sky}">$${esc(t.ticker)}</text>
  </g>`;
}

function chain(x, y) {
  const parts = ["MODEL COIN", "LAB COIN", "$AIWARS"];
  let s = "";
  let cx = x;
  parts.forEach((t, i) => {
    const w = t.length * 12.5 + 34;
    const main = i === 2;
    s += pill(cx, y, w, 40, 18, t, { fill: main ? C.royal : C.snow, color: main ? C.snow : C.night });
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
  ${sheet("p", 1200, 675, { glow: [0.15, -0.15], glow2: [1, 1] })}
  ${prompt(58, 72, 22)}
  ${label(92, 70, 20, "AI WARS 2027 · NEW IN THE RACE", C.sky)}
  ${headline("ph", 54, 172, 96, "Model coins")}
  ${headline("ph2", 58, 244, 56, "are live", C.sky)}
  ${chain(330, 210)}
  ${placeBadge("pb", 1075, 132, 72)}
  ${shown.map((p, i) => card(i, p, x0 + i * (w + gap), 296, w, 220)).join("")}
  ${note(58, 582, 26, `${list.length} models · every model buy feeds the lab and $AIWARS`, C.snow)}
  ${label(58, 628, 24, "AIWARS2027.FUN/MODELS", C.fog)}
</svg>`;
}

function caption(list) {
  return [
    "🤖 Model coins are live on AI Wars 2027.",
    "",
    "Every model coin trades against its lab's coin, and every lab coin trades against $AIWARS. Every model buy is buy volume for the lab and for $AIWARS.",
    "",
    ...list.map((p) => `$${p.ticker} → $${p.lab.ticker}`),
    "",
    "🔥 Fees from every coin are claimed every 5 minutes and burned.",
    "",
    "aiwars2027.fun/models",
  ].join("\n");
}

async function main() {
  const list = await models();
  if (!list.length) throw new Error("No model coins found");
  fs.mkdirSync(OUT, { recursive: true });
  render(post(list), path.join(OUT, "x-post-models.png"), 1600);
  fs.writeFileSync(path.join(OUT, "x-post-models-caption.txt"), caption(list));
  console.log(`rendered out/x-post-models.png (${list.length} models)\n\n${caption(list)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
