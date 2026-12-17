// Renders the $MADNESS brand images (PFP, banners, share card, badge, site icons) from SVG with the
// site's fonts. Run from this folder: npm install && node render.js. Everything is drawn here, by us:
// no NCAA, conference, school or trophy artwork.
const { Resvg } = require("@resvg/resvg-js");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.join(__dirname, "..");
const BRAND = path.join(ROOT, "public", "brand");

// The site's palette (src/app/globals.css).
const C = {
  night: "#0a0b0d",
  night2: "#111216",
  plate: "#17181c",
  plate2: "#202227",
  edge: "#30333a",
  line: "#c4c8cd",
  steel: "#6c737b",
  fog: "#9ba2aa",
  snow: "#f3f5f7",
  royal: "#1d66db",
  royal2: "#0d47a8",
  sky: "#6aa8ff",
  ball: "#ff6b1a",
};

// The site's fonts, from @fontsource (SIL Open Font License). resvg reads TrueType/OpenType, so the
// WOFF files are unpacked to plain font files in the temp folder first.
const FONT_SRC = [
  ["archivo", "archivo-latin-900-normal"],
  ["archivo", "archivo-latin-800-normal"],
  ["archivo", "archivo-latin-700-normal"],
  ["geist-mono", "geist-mono-latin-700-normal"],
  ["geist-mono", "geist-mono-latin-500-normal"],
  ["saira-condensed", "saira-condensed-latin-900-normal"],
];
const DISPLAY = "Archivo";
// Squared-off condensed capitals for the wordmark only (Saira Condensed, SIL Open Font License).
const BLOCK = "Saira Condensed Black";
const MONO = "Geist Mono";
// The site sets Archivo italic at about 72% width; resvg draws the static files upright and full
// width, so the display text is slanted and squeezed here to match.
const SQUEEZE = 0.78;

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
  const dir = path.join(os.tmpdir(), "madness-brand-fonts");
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

// The badge, in a 200 box: a blue bracket feeding a basketball on a black tile with a grey rim.
// Same artwork as src/components/Badge.tsx.
function badge(id) {
  return `
  <defs><clipPath id="${id}-ball"><circle cx="128" cy="100" r="50"/></clipPath></defs>
  <rect x="5" y="5" width="190" height="190" rx="44" fill="${C.night}" stroke="${C.line}" stroke-width="6"/>
  <g fill="none" stroke="#2a74ec" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
    <path d="M28 52H60V148H28"/><path d="M60 100H80"/>
  </g>
  <circle cx="128" cy="100" r="50" fill="${C.ball}"/>
  <g clip-path="url(#${id}-ball)" fill="none" stroke="${C.night}" stroke-width="7" stroke-linecap="round">
    <path d="M128 46V154"/><path d="M74 100H182"/>
    <path d="M94 58C110 74 115 88 115 100S110 126 94 142"/><path d="M162 58C146 74 141 88 141 100S146 126 162 142"/>
  </g>
  <circle cx="128" cy="100" r="50" fill="none" stroke="${C.night}" stroke-width="6"/>`;
}

// The badge centred at cx,cy; r is half the tile's width.
const placeBadge = (id, cx, cy, r, rotate = 0) =>
  `<g transform="translate(${cx} ${cy}) rotate(${rotate}) scale(${(r * 2.0833) / 200}) translate(-100 -100)">${badge(id)}</g>`;

// A parallelogram leaning like italic type: x,y is the top-left of its bounding box.
const slant = (x, y, w, h, fill, lean = 0.2) => {
  const s = h * lean;
  return `<polygon points="${x + s},${y} ${x + w},${y} ${x + w - s},${y + h} ${x},${y + h}" fill="${fill}"/>`;
};

// The site's background: black with a royal glow off the top, faint speed lines, and optional
// slanted colour slabs ([x, width, fill], full height).
function sheet(id, w, h, { slabs = [], glow = [0.15, -0.3] } = {}) {
  return `
  <defs>
    <radialGradient id="${id}-glow" cx="${glow[0]}" cy="${glow[1]}" r="0.9">
      <stop offset="0" stop-color="${C.royal}" stop-opacity="0.45"/><stop offset="1" stop-color="${C.royal}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}-speed" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
      <rect width="2" height="26" fill="#fff" opacity="0.03"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="${C.night}"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-glow)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-speed)"/>
  ${slabs.map(([x, sw, f]) => slant(x, -2, sw + h * 0.36, h + 4, f, 0.36 * (h / (h + 4)))).join("")}`;
}

// Bracket lines: four slots narrowing to one, in royal blue. mirror flips it to point left.
function bracket(x, y, w, h, { stroke = C.royal, opacity = 1, width = 9, mirror = false } = {}) {
  const ys = [0, 1, 2, 3].map((i) => y + (h * (2 * i + 1)) / 8);
  const a = w * 0.42;
  const b = w * 0.76;
  const m1 = (ys[0] + ys[1]) / 2;
  const m2 = (ys[2] + ys[3]) / 2;
  const X = (v) => (mirror ? x + w - v : x + v);
  const d = `M${X(0)} ${ys[0]}H${X(a)}V${ys[1]}H${X(0)}M${X(0)} ${ys[2]}H${X(a)}V${ys[3]}H${X(0)}M${X(a)} ${m1}H${X(b)}V${m2}H${X(a)}M${X(b)} ${(m1 + m2) / 2}H${X(w)}`;
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linejoin="miter"/>`;
}

// A row of slanted steel dashes, like the site's dividers.
function dashes(x, y, h = 12, count = 6, fill = C.steel) {
  const lens = [52, 26, 74, 52, 26, 40, 74, 26];
  let s = "";
  let cx = x;
  for (let i = 0; i < count; i++) {
    const w = (lens[i % lens.length] * h) / 12;
    s += slant(cx, y, w, h, fill, 0.9);
    cx += w + h * 0.9;
  }
  return s;
}

// Heavy italic condensed capitals, like the site's headlines.
const headline = (id, x, y, size, text, fill = C.snow, anchor = "start") =>
  `<text transform="translate(${x} ${y}) skewX(-11) scale(${SQUEEZE} 1)" text-anchor="${anchor}" font-family="${DISPLAY}" font-weight="900" font-size="${size}" letter-spacing="${(size * 0.005).toFixed(1)}" fill="${fill}">${esc(String(text).toUpperCase())}</text>`;

// The slanted royal plate the site puts behind key words.
const hl = (x, y, w, h, fill = C.royal) => slant(x, y, w, h, fill, 0.2);

// Small mono label.
const label = (x, y, size, text, fill = C.fog, anchor = "start", opacity = 1) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${MONO}" font-weight="700" font-size="${size}" letter-spacing="${(size * 0.08).toFixed(1)}" fill="${fill}" opacity="${opacity}">${esc(text)}</text>`;

// Side note: italic narrow capitals.
const note = (x, y, size, text, fill = C.fog) =>
  `<text transform="translate(${x} ${y}) skewX(-10) scale(0.86 1)" font-family="${DISPLAY}" font-weight="800" font-size="${size}" letter-spacing="${(size * 0.04).toFixed(1)}" fill="${fill}">${esc(String(text).toUpperCase())}</text>`;

// A black plate with a hairline edge and the grey rim around it.
const panel = (x, y, w, h, { fill = C.plate, r = 14, rim = true, stroke = C.edge } = {}) => `
  ${rim ? `<rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}" rx="${r + 5}" fill="none" stroke="${C.line}" stroke-opacity="0.55" stroke-width="2"/>` : ""}
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;

// A slanted button plate with italic capitals.
const pill = (x, y, w, h, size, text, { fill = C.royal, color = C.snow, font = DISPLAY, squeeze = 0.86 } = {}) => `
  ${slant(x, y, w, h, fill, 0.22)}
  <text transform="translate(${x + w / 2} ${y + h / 2 + size * 0.36}) skewX(-10) scale(${squeeze} 1)" text-anchor="middle" font-family="${font}" font-weight="900" font-size="${size}" letter-spacing="${(size * 0.03).toFixed(1)}" fill="${color}">${esc(String(text).toUpperCase())}</text>`;

// A basketball centred at cx,cy with seams in night black.
function ball(id, cx, cy, r) {
  const k = r / 50;
  const X = (v) => cx + (v - 128) * k;
  const Y = (v) => cy + (v - 100) * k;
  return `
  <defs><clipPath id="${id}-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.ball}"/>
  <g clip-path="url(#${id}-clip)" fill="none" stroke="${C.night}" stroke-width="${7 * k}" stroke-linecap="round">
    <path d="M${X(128)} ${Y(46)}V${Y(154)}"/><path d="M${X(74)} ${Y(100)}H${X(182)}"/>
    <path d="M${X(94)} ${Y(58)}C${X(110)} ${Y(74)} ${X(115)} ${Y(88)} ${X(115)} ${Y(100)}S${X(110)} ${Y(126)} ${X(94)} ${Y(142)}"/>
    <path d="M${X(162)} ${Y(58)}C${X(146)} ${Y(74)} ${X(141)} ${Y(88)} ${X(141)} ${Y(100)}S${X(146)} ${Y(126)} ${X(162)} ${Y(142)}"/>
  </g>`;
}

// The $MADNESS wordmark: a slanted black plate with a grey rim, a ball sitting on its top edge,
// "$MADNESS" in heavy italic capitals, and "2027" on a royal plate between two brackets that close
// in on it. Drawn around 0,0 (the plate's centre); the plate is 844x420 and the ball rises 312 above
// centre. Our own artwork, not anyone's tournament mark.
// Points of a parallelogram leaning like italic type (see slant).
const slantPts = (x, y, w, h, lean = 0.2) => {
  const s = h * lean;
  return `${x + s},${y} ${x + w},${y} ${x + w - s},${y + h} ${x},${y + h}`;
};

// Squared italic capitals for the wordmark, centred on x.
const block = (x, y, size, text, fill = C.snow, anchor = "middle") =>
  `<text transform="translate(${x} ${y}) skewX(-12)" text-anchor="${anchor}" font-family="${BLOCK}" font-weight="900" font-size="${size}" letter-spacing="${(size * 0.01).toFixed(1)}" fill="${fill}">${esc(String(text).toUpperCase())}</text>`;

// The $MADNESS wordmark: a slanted black plate with a grey rim, a ball sitting on its top edge,
// "$MADNESS" in squared italic capitals over a row of grey hatching, and "2027" on a royal plate
// with brackets closing in on it from both sides, breaking out past the plate's edges. Drawn
// around 0,0 (the plate's centre); the plate is 844x420 and the ball rises 312 above centre. Our
// own artwork, not anyone's tournament mark.
function lockup(id, cx, cy, scale = 1) {
  const w = 844;
  const h = 420;
  const shapes = [
    slantPts(-w / 2, -h / 2, w, h, 0.2),
    slantPts(-470, 68, 132, 142, 0.2),
    slantPts(318, 68, 98, 142, 0.2),
  ];
  const lens = [70, 30, 96, 30, 54, 120, 30, 70];
  let hatch = "";
  let hx = -312;
  for (const len of lens) {
    hatch += slant(hx, 52, len, 15, C.steel, 1);
    hx += len + 16;
  }
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">
  ${shapes.map((p) => `<polygon points="${p}" fill="${C.line}" stroke="${C.line}" stroke-width="24" stroke-linejoin="miter"/>`).join("")}
  ${shapes.map((p) => `<polygon points="${p}" fill="${C.night}"/>`).join("")}
  ${slant(-318, -184, 40, 30, C.steel, 1)}${slant(-268, -184, 40, 30, C.steel, 1)}
  <circle cx="0" cy="${-h / 2}" r="108" fill="${C.line}"/>
  <circle cx="0" cy="${-h / 2}" r="96" fill="${C.night}"/>
  ${ball(`${id}-ball`, 0, -h / 2, 84)}
  ${block(-6, 30, 176, "$Madness")}
  ${hatch}
  ${bracket(-450, 82, 280, 116, { width: 12 })}
  ${bracket(114, 82, 280, 116, { width: 12, mirror: true })}
  ${hl(-176, 88, 296, 104)}
  ${block(-36, 177, 116, "2027")}
</g>`;
}

// The profile picture / coin image: the wordmark on the site's background.
function logo() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${sheet("l", 1024, 1024, { slabs: [[-330, 380, C.royal], [690, 40, C.steel], [800, 600, C.royal]], glow: [0.5, 0.45] })}
  ${lockup("lk", 512, 548, 1)}
</svg>`;
}

// The badge tile on the site's background: the site icons (tab, home screen).
function pfp() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${sheet("p", 1024, 1024, { slabs: [[-260, 420, C.royal], [600, 90, C.royal2], [760, 600, C.royal]], glow: [0.5, 0.5] })}
  ${placeBadge("pb", 512, 512, 330)}
</svg>`;
}

// X banner, designed at 1500x500 and exported at 1500, 1200 and 600 wide. The profile photo sits
// over the bottom-left corner, so the words start a third of the way in.
function banner() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500" width="1500" height="500">
  ${sheet("b", 1500, 500, { slabs: [[-200, 400, C.royal], [270, 14, C.steel]] })}
  ${lockup("bl", 724, 282, 0.66)}
  ${label(1064, 146, 20, "MARCH MADNESS 2027", C.sky)}
  ${label(1064, 180, 17, "FINAL FOUR · DETROIT · APR 3–5", C.fog)}
  ${pill(1056, 210, 372, 62, 32, "$MADNESS on pump.fun", { fill: C.snow, color: C.night, font: BLOCK, squeeze: 1 })}
  ${dashes(1066, 300, 11, 6)}
  ${block(1062, 364, 32, "Every trade burns $MADNESS", C.fog, "start")}
</svg>`;
}

// Share card for X / Telegram, 1200x630.
function og() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  ${sheet("o", 1200, 630, { slabs: [[960, 400, C.royal], [900, 20, C.steel]] })}
  ${bracket(806, 238, 146, 260)}
  ${label(72, 100, 24, "FINAL FOUR · FORD FIELD, DETROIT · APR 3–5, 2027", C.sky)}
  ${headline("oh1", 64, 228, 116, "March Madness")}
  ${hl(58, 256, 300, 124)}
  ${headline("oh2", 84, 364, 132, "2027")}
  ${pill(392, 288, 380, 70, 30, "$MADNESS on pump.fun", { fill: C.snow, color: C.night })}
  ${dashes(72, 420, 14, 7)}
  ${note(72, 498, 30, "16 teams · 5 conferences · every trade burns")}
  ${label(72, 566, 20, "ONE COIN PER TITLE CONTENDER · ONE PER CONFERENCE", C.fog, "start", 0.8)}
  ${placeBadge("ob", 1060, 318, 108)}
</svg>`;
}

// The badge alone on transparent, for the site and anywhere else.
const badgeOnly = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${badge("x")}</svg>`;

// Simplified mark for tiny favicons (16-48px), where the ball's seams and the rim would be noise.
function mark() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="0" y="0" width="200" height="200" rx="44" fill="${C.night}"/>
  <path d="M22 46H58V154H22M58 100H74" fill="none" stroke="#2a74ec" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="132" cy="100" r="54" fill="${C.ball}"/>
  <path d="M132 50V150M82 100H182" fill="none" stroke="${C.night}" stroke-width="11"/>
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
  for (const w of [1024, 400]) put(logo(), path.join(BRAND, `madness-pfp-${w}.png`), w);
  for (const [w, h] of [
    [1500, 500],
    [1200, 400],
    [600, 200],
  ])
    put(banner(), path.join(BRAND, `madness-banner-${w}x${h}.png`), w);
  put(badgeOnly(), path.join(BRAND, "badge.png"), 512);
  put(og(), path.join(ROOT, "public", "og.png"), 1200);
  // Site icons: browser tab, phone home screen, and a multi-size favicon.ico.
  put(pfp(), path.join(ROOT, "src", "app", "icon.png"), 512);
  put(pfp(), path.join(ROOT, "src", "app", "apple-icon.png"), 180);
  const small = [16, 32, 48].map((w) => new Resvg(mark(), { fitTo: { mode: "width", value: w } }).render().asPng());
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

module.exports = { logo, lockup, ball, banner, C, DISPLAY, MONO, SQUEEZE, esc, badge, placeBadge, slant, sheet, bracket, dashes, headline, hl, label, note, panel, pill, render };
