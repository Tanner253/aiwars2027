// Renders the $AIWARS brand images (PFP, banners, share card, badge, site icons) from SVG with the
// site's fonts. Run from this folder: npm install && node render.js. Everything is drawn here, by us:
// no AI lab's logo, artwork or marks, and no leaderboard's or market's branding.
const { Resvg } = require("@resvg/resvg-js");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.join(__dirname, "..");
const BRAND = path.join(ROOT, "public", "brand");

// The site's palette (src/app/globals.css).
const C = {
  night: "#07060b",
  night2: "#0d0b14",
  plate: "#13101c",
  plate2: "#1c1828",
  edge: "#2d2742",
  line: "#8e86a8",
  steel: "#5f5878",
  fog: "#a39cbc",
  snow: "#f2f0fa",
  royal: "#6d35ff",
  royal2: "#4a1fc2",
  violet: "#8b5cff",
  sky: "#35e8d5",
  ball: "#ff3d71",
  usa: "#3f6dff",
  china: "#f0353f",
};

// The site's fonts, from @fontsource (SIL Open Font License). resvg reads TrueType/OpenType, so the
// WOFF files are unpacked to plain font files in the temp folder first.
const FONT_SRC = [
  ["chakra-petch", "chakra-petch-latin-700-normal"],
  ["saira-condensed", "saira-condensed-latin-800-normal"],
  ["jetbrains-mono", "jetbrains-mono-latin-700-normal"],
];
const DISPLAY = "Chakra Petch";
const NARROW = "Saira Condensed ExtraBold";
const MONO = "JetBrains Mono";
// Kept for scripts that squeeze display text; Chakra Petch is drawn at full width.
const SQUEEZE = 1;

function woffToSfnt(woff) {
  if (woff.toString("ascii", 0, 4) !== "wOFF") throw new Error("not a WOFF file");
  const flavor = woff.readUInt32BE(4);
  const n = woff.readUInt16BE(12);
  const tables = [];
  for (let i = 0; i < n; i++) {
    const o = 44 + i * 20;
    const [offset, comp, orig] = [woff.readUInt32BE(o + 4), woff.readUInt32BE(o + 8), woff.readUInt32BE(o + 12)];
    const raw = woff.subarray(offset, offset + comp);
    tables.push({ tag: woff.subarray(o, o + 4), checksum: woff.readUInt32BE(o + 16), data: comp < orig ? zlib.inflateSync(raw) : raw });
  }
  const pow = 2 ** Math.floor(Math.log2(n));
  const head = Buffer.alloc(12 + n * 16);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(n, 4);
  head.writeUInt16BE(pow * 16, 6);
  head.writeUInt16BE(Math.log2(pow), 8);
  head.writeUInt16BE(n * 16 - pow * 16, 10);
  const body = [];
  let at = head.length;
  tables.forEach((t, i) => {
    const o = 12 + i * 16;
    t.tag.copy(head, o);
    head.writeUInt32BE(t.checksum, o + 4);
    head.writeUInt32BE(at, o + 8);
    head.writeUInt32BE(t.data.length, o + 12);
    const pad = (4 - (t.data.length % 4)) % 4;
    body.push(t.data, Buffer.alloc(pad));
    at += t.data.length + pad;
  });
  return Buffer.concat([head, ...body]);
}

let fontFiles;
function fonts() {
  if (fontFiles) return fontFiles;
  const dir = path.join(os.tmpdir(), "aiwars-brand-fonts");
  fs.mkdirSync(dir, { recursive: true });
  fontFiles = FONT_SRC.map(([pkg, file]) => {
    const out = path.join(dir, `${file}.ttf`);
    const src = require.resolve(`@fontsource/${pkg}/files/${file}.woff`);
    fs.writeFileSync(out, woffToSfnt(fs.readFileSync(src)));
    return out;
  });
  return fontFiles;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// The badge, in a 200 box: two code brackets facing off (violet and cyan) with a hot pink spark
// between them, on a black tile with a violet rim. Same artwork as src/components/Badge.tsx.
function badge() {
  return `
  <rect x="5" y="5" width="190" height="190" rx="44" fill="${C.night}" stroke="${C.royal}" stroke-width="6"/>
  <g fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">
    <path d="M76 58L34 100L76 142" stroke="${C.violet}"/>
    <path d="M124 58L166 100L124 142" stroke="${C.sky}"/>
  </g>
  <path d="M114 28L78 108H99L86 172L126 86H104L124 28Z" fill="${C.ball}" stroke="${C.night}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"/>`;
}

// The badge centred at cx,cy; r is half the tile's width.
const placeBadge = (id, cx, cy, r) => `<g transform="translate(${cx} ${cy}) scale(${(r * 2) / 200}) translate(-100 -100)">${badge(id)}</g>`;

// The mark without its tile: the two brackets and the spark, centred at cx,cy, w wide.
function mark(cx, cy, w, { glow = true } = {}) {
  const k = w / 140;
  return `<g transform="translate(${cx} ${cy}) scale(${k}) translate(-100 -100)">
    ${glow ? `<g fill="none" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"><path d="M76 58L34 100L76 142" stroke="${C.royal}"/><path d="M124 58L166 100L124 142" stroke="${C.sky}"/></g>` : ""}
    <g fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">
      <path d="M76 58L34 100L76 142" stroke="${C.violet}"/>
      <path d="M124 58L166 100L124 142" stroke="${C.sky}"/>
    </g>
    <path d="M114 28L78 108H99L86 172L126 86H104L124 28Z" fill="${C.ball}" stroke="${C.night}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"/>
  </g>`;
}

// The site's background: near-black, a violet glow and a cyan glow, a faint 48px grid, and faint
// scanlines.
function sheet(id, w, h, { glow = [0.2, -0.1], glow2 = [0.95, 1.05], grid = 48 } = {}) {
  return `
  <defs>
    <radialGradient id="${id}-glow" cx="${glow[0]}" cy="${glow[1]}" r="0.8">
      <stop offset="0" stop-color="${C.royal}" stop-opacity="0.42"/><stop offset="1" stop-color="${C.royal}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-glow2" cx="${glow2[0]}" cy="${glow2[1]}" r="0.6">
      <stop offset="0" stop-color="${C.sky}" stop-opacity="0.16"/><stop offset="1" stop-color="${C.sky}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}-grid" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse">
      <path d="M${grid} 0V${grid}H0" fill="none" stroke="#fff" stroke-opacity="0.045" stroke-width="1.5"/>
    </pattern>
    <pattern id="${id}-scan" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="#fff" opacity="0.018"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="${C.night}"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-grid)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-glow)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-glow2)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-scan)"/>`;
}

// Leaderboard bars, like the art behind the site's hero: a short rank tab and a bar per row, the
// top bar in cyan and the rest in violet, each shorter than the one above.
function rankBars(x, y, w, h, { rows = 6, opacity = 1, top = C.sky, rest = C.royal } = {}) {
  const gap = h / rows;
  const bh = gap * 0.62;
  const lens = [1, 0.84, 0.7, 0.55, 0.44, 0.34, 0.26, 0.2];
  let s = "";
  for (let i = 0; i < rows; i++) {
    const fill = i === 0 ? top : rest;
    const yy = y + i * gap;
    const tab = bh * 0.9;
    s += `<rect x="${x}" y="${yy}" width="${tab}" height="${bh}" rx="${bh * 0.12}" fill="${fill}" opacity="${opacity * 0.55}"/>`;
    s += `<rect x="${x + tab + bh * 0.3}" y="${yy}" width="${(w - tab - bh * 0.3) * lens[i % lens.length]}" height="${bh}" rx="${bh * 0.12}" fill="${fill}" opacity="${opacity * (i === 0 ? 1 : 0.85 - i * 0.08)}"/>`;
  }
  return s;
}

// The site's loading bar of blocks: one cyan, then violet, then steel.
function dashes(x, y, h = 12, count = 12) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const fill = i === 0 ? C.sky : i < count * 0.55 ? C.royal : C.steel;
    s += `<rect x="${x + i * h * 1.55}" y="${y}" width="${h}" height="${h}" fill="${fill}"/>`;
  }
  return s;
}

// Upright angular capitals, like the site's headlines.
const headline = (id, x, y, size, text, fill = C.snow, anchor = "start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${DISPLAY}" font-weight="700" font-size="${size}" letter-spacing="${(-size * 0.015).toFixed(1)}" fill="${fill}">${esc(String(text).toUpperCase())}</text>`;

// The violet block the site puts behind key words, with its cyan cursor on the right edge.
const hl = (x, y, w, h, fill = C.royal) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/><rect x="${x + w}" y="${y}" width="${Math.max(6, h * 0.11)}" height="${h}" fill="${C.sky}"/>`;

// Small mono label.
const label = (x, y, size, text, fill = C.fog, anchor = "start", opacity = 1) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${MONO}" font-weight="700" font-size="${size}" letter-spacing="${(size * 0.06).toFixed(1)}" fill="${fill}" opacity="${opacity}">${esc(text)}</text>`;

// Side note: narrow capitals.
const note = (x, y, size, text, fill = C.fog, anchor = "start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${NARROW}" font-size="${size}" letter-spacing="${(size * 0.04).toFixed(1)}" fill="${fill}">${esc(String(text).toUpperCase())}</text>`;

// The ">_" prompt mark the site puts before section kickers.
const prompt = (x, y, size, fill = C.sky) =>
  `<path d="M${x} ${y - size * 0.72}L${x + size * 0.36} ${y - size * 0.42}L${x} ${y - size * 0.12}M${x + size * 0.5} ${y - size * 0.04}H${x + size}" fill="none" stroke="${fill}" stroke-width="${size * 0.14}" stroke-linecap="square"/>`;

// A plate with a hairline edge and a faint violet rim around it.
const panel = (x, y, w, h, { fill = C.plate, r = 14, rim = true, stroke = C.edge } = {}) => `
  ${rim ? `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="${r + 4}" fill="none" stroke="${C.royal}" stroke-opacity="0.5" stroke-width="2"/>` : ""}
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;

// A button plate with capitals.
const pill = (x, y, w, h, size, text, { fill = C.royal, color = C.snow, font = DISPLAY, dot = false } = {}) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * 0.16}" fill="${fill}"/>
  ${dot ? `<circle cx="${x + h * 0.42}" cy="${y + h / 2}" r="${h * 0.1}" fill="${C.sky}"/>` : ""}
  <text x="${x + w / 2 + (dot ? h * 0.18 : 0)}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-family="${font}" font-weight="700" font-size="${size}" letter-spacing="${(size * 0.02).toFixed(1)}" fill="${color}">${esc(String(text).toUpperCase())}</text>`;

// A small outlined chip, like the site's hero chips.
const chip = (x, y, size, text, { color = C.snow, stroke = C.edge, fill = C.night2, w } = {}) => {
  const width = w ?? text.length * size * 0.64 + size * 1.6;
  const h = size * 2.2;
  return `<rect x="${x}" y="${y}" width="${width}" height="${h}" rx="${h * 0.2}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
  <text x="${x + width / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="${size}" letter-spacing="${(size * 0.05).toFixed(1)}" fill="${color}">${esc(text)}</text>`;
};

// The $AIWARS coin image: the mark big, "$AIWARS" under it, and "2027" on the violet block with
// its cursor. Everything sits inside the circle X and pump.fun crop it to.
function logo() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${sheet("l", 1024, 1024, { glow: [0.5, 0.3], glow2: [0.5, 1.1] })}
  <circle cx="512" cy="512" r="488" fill="none" stroke="${C.royal}" stroke-opacity="0.35" stroke-width="4"/>
  ${mark(512, 300, 430)}
  ${headline("lw", 512, 690, 176, "$AIWARS", C.snow, "middle")}
  ${hl(352, 730, 304, 128)}
  ${headline("ly", 504, 834, 118, "2027", C.snow, "middle")}
</svg>`;
}

// The badge tile on the site's background: the site icons (tab, home screen).
function pfp() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${sheet("p", 1024, 1024, { glow: [0.5, 0.35], glow2: [0.5, 1] })}
  ${placeBadge("pb", 512, 512, 390)}
</svg>`;
}

// X banner, designed at 1500x500 and exported at 1500, 1200 and 600 wide. The profile photo sits
// over the bottom-left corner, so the words start a quarter of the way in.
function banner() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500" width="1500" height="500">
  ${sheet("b", 1500, 500, { glow: [0.25, -0.2], glow2: [1, 1.1] })}
  <g opacity="0.22">${rankBars(1120, 34, 420, 440, { rows: 7 })}</g>
  ${placeBadge("bb", 470, 200, 92)}
  ${headline("bw", 594, 202, 124, "AI Wars")}
  ${hl(600, 230, 214, 92)}
  ${headline("by", 612, 306, 86, "2027")}
  ${label(866, 262, 20, "THE AI RACE, ON-CHAIN", C.sky)}
  ${label(866, 296, 18, "TEXT ARENA #1 · NOON ET", C.fog)}
  ${prompt(388, 416, 24)}
  ${note(424, 414, 32, "10 labs · USA vs China · every trade burns", C.snow)}
  ${dashes(428, 446, 12, 14)}
  ${pill(1086, 392, 352, 66, 28, "$AIWARS on pump.fun", { fill: C.snow, color: C.night })}
</svg>`;
}

// Share card for X / Telegram, 1200x630.
function og() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  ${sheet("o", 1200, 630, { glow: [0.1, -0.15], glow2: [1, 1] })}
  ${panel(800, 96, 340, 438, { fill: C.plate })}
  ${label(828, 140, 16, "TEXT ARENA #1", C.sky)}
  ${label(1112, 140, 16, "DEC 31, 2027", C.fog, "end")}
  ${placeBadge("ob", 970, 252, 74)}
  ${rankBars(828, 356, 284, 160, { rows: 4 })}
  ${chip(64, 70, 17, "THE 2027 CROWN", { color: C.snow, fill: C.royal, stroke: C.royal })}
  ${chip(276, 70, 17, "TEXT ARENA #1 · NOON ET", { color: C.fog })}
  ${headline("oh1", 60, 234, 104, "The AI race,")}
  ${hl(62, 258, 540, 112)}
  ${headline("oh2", 78, 352, 104, "on-chain.")}
  ${pill(64, 410, 392, 68, 28, "$AIWARS on pump.fun", { fill: C.snow, color: C.night })}
  ${dashes(66, 508, 12, 16)}
  ${note(64, 568, 30, "10 labs · USA vs China · every trade burns", C.snow)}
  ${label(64, 604, 18, "AIWARS2027.FUN", C.fog)}
</svg>`;
}

// The badge alone on transparent, for the site and anywhere else.
const badgeOnly = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${badge("x")}</svg>`;

// Simplified mark for tiny favicons (16-48px): thicker brackets, no rim.
function tiny() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="0" y="0" width="200" height="200" rx="44" fill="${C.night}"/>
  <g fill="none" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">
    <path d="M74 50L28 100L74 150" stroke="${C.violet}"/>
    <path d="M126 50L172 100L126 150" stroke="${C.sky}"/>
  </g>
  <path d="M116 20L76 110H100L84 180L128 84H104L126 20Z" fill="${C.ball}"/>
</svg>`;
}

function render(svg, file, width) {
  const r = new Resvg(svg, {
    font: { fontFiles: fonts(), loadSystemFonts: false, defaultFontFamily: MONO },
    fitTo: { mode: "width", value: width },
  });
  const png = r.render().asPng();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
  return png;
}

async function main() {
  const out = [];
  const put = (svg, file, width) => {
    render(svg, file, width);
    out.push(path.relative(ROOT, file));
  };
  for (const w of [1024, 400]) put(logo(), path.join(BRAND, `aiwars-pfp-${w}.png`), w);
  for (const [w, h] of [
    [1500, 500],
    [1200, 400],
    [600, 200],
  ])
    put(banner(), path.join(BRAND, `aiwars-banner-${w}x${h}.png`), w);
  put(badgeOnly(), path.join(BRAND, "badge.png"), 512);
  put(og(), path.join(ROOT, "public", "og.png"), 1200);
  // Site icons: browser tab, phone home screen, and a multi-size favicon.ico.
  put(pfp(), path.join(ROOT, "src", "app", "icon.png"), 512);
  put(pfp(), path.join(ROOT, "src", "app", "apple-icon.png"), 180);
  const small = [16, 32, 48].map((w) => new Resvg(tiny(), { fitTo: { mode: "width", value: w } }).render().asPng());
  const toIco = require("png-to-ico");
  fs.writeFileSync(path.join(ROOT, "src", "app", "favicon.ico"), await toIco(small));
  out.push("src/app/favicon.ico");
  console.log(out.join("\n"));
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });

module.exports = { logo, banner, og, C, DISPLAY, NARROW, MONO, SQUEEZE, esc, badge, placeBadge, mark, sheet, rankBars, dashes, headline, hl, label, note, prompt, panel, pill, chip, render };
