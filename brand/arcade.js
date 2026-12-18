// The profile picture and X banner in the site's arcade look: the sunset city, a neon grid road, the chrome
// AI WARS 2027 title from the home page and the five pilots. Run from brand/ after
// npm ci in the site root (it uses the site's sharp and fonts) and in brand/.
//
//   node arcade.js
//
// Writes public/brand/aiwars-pfp-1024.png and -400.png (profile picture and coin image) and
// aiwars-banner-1500x500.png, -1200x400.png and -600x200.png (X header).

const fs = require("fs");
const os = require("os");
const path = require("path");
const sharp = require("sharp");
const { Resvg } = require("@resvg/resvg-js");
const { woffToSfnt } = require("./render.js");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const BRAND = path.join(PUBLIC, "brand");
const W = 1500;
const H = 500;

const PILOTS = ["#2af6c2", "#ff794c", "#ffda28", "#55a2ff", "#ff4caa"];
const ACCENT = "#ffe335";
const INK = "#080918";

function fontFiles() {
  const dir = path.join(os.tmpdir(), "aiwars-arcade-fonts");
  fs.mkdirSync(dir, { recursive: true });
  return [
    ["anton", "anton-latin-400-normal"],
    ["barlow-condensed", "barlow-condensed-latin-600-normal"],
    ["barlow-condensed", "barlow-condensed-latin-700-normal"],
  ].map(([pkg, file]) => {
    const out = path.join(dir, `${file}.ttf`);
    fs.writeFileSync(out, woffToSfnt(fs.readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}.woff`))));
    return out;
  });
}

async function art(file, width) {
  const png = await sharp(path.join(PUBLIC, file)).resize({ width }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

// The home page title (src/components/war/Title.tsx) as plain SVG, 1040x424.
function title() {
  return `
  <defs>
    <linearGradient id="t-chrome" x2="0" y2="1">
      <stop stop-color="#a4dcff"/><stop offset=".08" stop-color="#fff"/><stop offset=".37" stop-color="#f6fdff"/>
      <stop offset=".48" stop-color="#cde8ff"/><stop offset=".485" stop-color="#618dd7"/><stop offset=".535" stop-color="#86c4ff"/>
      <stop offset=".79" stop-color="#ecfdff"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#98ccff"/>
    </linearGradient>
    <linearGradient id="t-flare" x2="0" y2="1">
      <stop stop-color="#fff8ac"/><stop offset=".12" stop-color="#ffed38"/><stop offset=".5" stop-color="#ffcc00"/>
      <stop offset=".53" stop-color="#ff9a00"/><stop offset="1" stop-color="#ff5b00"/>
    </linearGradient>
    <path id="t-a" d="M0 184 42 18 63 0H124L155 184H101L98 152H58L51 184ZM65 115H94L88 52H81Z"/>
    <g id="t-letters" transform="translate(78 20) skewX(-15) scale(1 1.11)">
      <use href="#t-a"/>
      <path d="M166 0H218V159L196 184H166Z"/>
      <path d="M262 0H319L326 105 350 13H395L418 105 427 0H484L456 165 436 184H396L372 107 347 184H287Z"/>
      <use href="#t-a" x="460"/>
      <path d="M627 184V0H747L774 26V97L743 123 780 184H714L686 130H680V184ZM680 42V88H711L722 78V49L714 42Z"/>
      <path d="M940 0H820L793 29V85L818 108H886V131L880 139H790V184H909L940 154V92L914 68H848V49L854 43H923L940 23Z"/>
    </g>
    <path id="t-two" d="M1 42V20L21 0H90L109 19V54L41 96H109V126H0V83L73 37V30H36V42Z"/>
    <g id="t-year" transform="translate(305 237) skewX(-17) scale(1.04 1.14)">
      <use href="#t-two"/>
      <path d="M122 20 142 0H212L232 20V106L212 126H142L122 106ZM159 36V90L165 96H189L195 90V36L189 30H165Z"/>
      <use href="#t-two" x="245"/>
      <path d="M366 0H473V28L419 126H377L434 32H366Z"/>
    </g>
    <path id="t-wings" d="M21 251H282L272 282H103ZM90 295H268L260 321H160ZM166 334H256L249 357ZM807 251H1017L973 282H797ZM793 295H937L877 321H785ZM781 334H848L774 357Z"/>
    <mask id="t-polish" maskUnits="userSpaceOnUse" x="0" y="0" width="1040" height="240">
      <use href="#t-letters" fill="white"/>
    </mask>
    <g id="t-outline">
      <path d="M135 37H930L961 113 915 224H778L686 366H273L256 277 234 229H42Z"/>
      <use href="#t-letters"/><use href="#t-wings"/><use href="#t-year"/>
    </g>
  </defs>
  <g fill-rule="evenodd" stroke-linejoin="round">
    <use href="#t-outline" y="13" fill="#070922" stroke="#070922" stroke-width="37"/>
    <use href="#t-outline" y="12" fill="#ff136a" stroke="#ff136a" stroke-width="29"/>
    <use href="#t-outline" y="2" fill="#090f32" stroke="#090f32" stroke-width="28"/>
    <use href="#t-letters" y="5" fill="#1c3b75" stroke="#193468" stroke-width="6"/>
    <use href="#t-letters" fill="url(#t-chrome)" stroke="#fff" stroke-width="3"/>
    <path mask="url(#t-polish)" fill="white" opacity=".28"
      d="M43 220 201 20H249L89 220ZM103 220 260 20H272L115 220ZM378 220 535 20H577L421 220ZM454 220 612 20H628L470 220ZM730 220 888 20H920L763 220ZM778 220 935 20H947L790 220Z"/>
    <use href="#t-wings" fill="url(#t-flare)" stroke="#ffde36" stroke-width="2"/>
    <use href="#t-year" y="5" fill="#c92720" stroke="#cf2e1c" stroke-width="4"/>
    <use href="#t-year" fill="url(#t-flare)" stroke="#fff39c" stroke-width="3"/>
  </g>`;
}

// The neon road: a dark floor below the horizon with lines running to the sun.
function road(horizon, vx, W = 1500, H = 500, step = 150) {
  let lines = "";
  for (let i = -14; i <= 14; i++) {
    const x = vx + i * step;
    lines += `<line x1="${vx + i * 9}" y1="${horizon}" x2="${x}" y2="${H}"/>`;
  }
  let rows = "";
  for (let i = 1; i <= 9; i++) {
    const y = horizon + (H - horizon) * Math.pow(i / 9, 2.1);
    rows += `<line x1="0" y1="${y.toFixed(1)}" x2="${W}" y2="${y.toFixed(1)}"/>`;
  }
  return `
  <linearGradient id="floor" x2="0" y2="1">
    <stop stop-color="#1a0f3d"/><stop offset=".45" stop-color="#0d0b26"/><stop offset="1" stop-color="${INK}"/>
  </linearGradient>
  <linearGradient id="haze" x2="0" y2="1">
    <stop stop-color="#ff5aa8" stop-opacity=".55"/><stop offset="1" stop-color="#ff5aa8" stop-opacity="0"/>
  </linearGradient>
  <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
  <rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#floor)"/>
  <rect y="${horizon}" width="${W}" height="46" fill="url(#haze)"/>
  <g stroke="#ff3fa4" stroke-width="3" opacity=".85" filter="url(#glow)">${lines}${rows}</g>
  <g stroke="#ff8fd0" stroke-width="1.4" opacity=".9">${lines}${rows}</g>
  <rect y="${horizon - 2}" width="${W}" height="4" fill="#ffb3e1"/>
  <rect y="${horizon - 5}" width="${W}" height="10" fill="#ff5aa8" opacity=".45" filter="url(#glow)"/>`;
}

// Five slanted pilot cards from the site's pilot sheet (public/pilots.webp, five panels).
function pilots(sheet, cx, top, cardW, cardH, gap) {
  const skew = cardH * 0.18;
  const total = 5 * cardW + 4 * gap;
  let s = "";
  for (let i = 0; i < 5; i++) {
    const x = cx - total / 2 + i * (cardW + gap);
    const shape = `M${x + skew} ${top}H${x + cardW + skew}L${x + cardW - skew} ${top + cardH}H${x - skew}Z`;
    // The sheet is 2172x724; panel i spans 434.4 px. Scale it so one panel covers the card.
    const scale = (cardH * 1.05) / 724;
    const sw = 2172 * scale;
    const panel = 434.4 * scale;
    const ix = x + cardW / 2 - (i + 0.5) * panel;
    s += `
    <clipPath id="card${i}"><path d="${shape}"/></clipPath>
    <path d="${shape}" transform="translate(5 7)" fill="${INK}"/>
    <g clip-path="url(#card${i})"><image href="${sheet}" x="${ix}" y="${top - cardH * 0.03}" width="${sw}" height="${cardH * 1.05}" preserveAspectRatio="none"/></g>
    <path d="${shape}" fill="none" stroke="${PILOTS[i]}" stroke-width="4"/>
    <path d="M${x + skew + 4} ${top + 4}H${x + skew + 26}" stroke="#fff" stroke-width="3" opacity=".8"/>`;
  }
  return s;
}

// A slanted eyebrow chip over one or two big Anton lines, set beside the title.
function side(x, anchor, eyebrow, eyebrowColor, lines, color) {
  const chipW = eyebrow.length * 13.4 + 34;
  const chipX = anchor === "start" ? x : x - chipW;
  const big = lines
    .map((line, i) => `
    <text x="${x + 5}" y="${222 + i * 64 + 6}" fill="${INK}">${line}</text>
    <text x="${x}" y="${222 + i * 64}" fill="${color}">${line}</text>`)
    .join("");
  return `
  <g>
    <path d="M${chipX + 10} 126H${chipX + chipW}L${chipX + chipW - 10} 160H${chipX}Z" fill="${INK}" stroke="${eyebrowColor}" stroke-width="2"/>
    <text x="${chipX + chipW / 2}" y="151" font-family="Barlow Condensed" font-weight="700" font-size="23" letter-spacing="2.6" fill="${eyebrowColor}" text-anchor="middle">${eyebrow}</text>
    <g font-family="Anton" font-size="64" letter-spacing="1" text-anchor="${anchor}">${big}
    </g>
  </g>`;
}

// The slanted yellow call-to-action plate with an ink drop shadow.
function tag(x, y, w, h, text) {
  const d = `M${h * 0.25} 0H${w}L${w - h * 0.25} ${h}H0Z`;
  return `
  <g transform="translate(${x} ${y})">
    <path d="${d}" fill="${INK}" transform="translate(6 7)"/>
    <path d="${d}" fill="${ACCENT}"/>
    <text x="${w / 2}" y="${h * 0.71}" font-family="Anton" font-size="${h * 0.56}" letter-spacing="1.6" fill="${INK}" text-anchor="middle">${text}</text>
  </g>`;
}

async function banner() {
  const sky = await art("dusk.webp", 1600);
  const sheet = await art("pilots.webp", 1086);
  const horizon = 372;
  // dusk.webp is 1942x809; at 1600 wide it is 667 high. Its skyline sits on the horizon.
  const skyH = 1600 * 809 / 1942;
  const skyY = horizon - skyH * 0.955;
  const titleW = 650;
  const titleH = titleW * 424 / 1040;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="dim" x2="0" y2="1">
      <stop stop-color="#0a0626" stop-opacity=".55"/><stop offset=".55" stop-color="#0a0626" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="sides">
      <stop stop-color="#0a0626" stop-opacity=".78"/><stop offset=".3" stop-color="#0a0626" stop-opacity="0"/>
      <stop offset=".7" stop-color="#0a0626" stop-opacity="0"/><stop offset="1" stop-color="#0a0626" stop-opacity=".78"/>
    </linearGradient>
    <radialGradient id="vignette" cx=".5" cy=".45" r=".75">
      <stop offset=".6" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".7"/>
    </radialGradient>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".16"/></pattern>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <image href="${sky}" x="${(W - 1600) / 2}" y="${skyY.toFixed(1)}" width="1600" height="${skyH.toFixed(1)}" preserveAspectRatio="none"/>
  <rect width="${W}" height="${horizon}" fill="url(#dim)"/>
  <rect width="${W}" height="${horizon}" fill="url(#sides)"/>
  ${road(horizon, W / 2)}
  <ellipse cx="${W / 2}" cy="150" rx="380" ry="120" fill="#0a0626" opacity=".35" filter="url(#soft)"/>
  <g transform="translate(${W / 2 - titleW / 2} 16) scale(${titleW / 1040})">${title()}</g>
  ${pilots(sheet, W / 2, 302, 84, 104, 16)}

  ${side(70, "start", "THE RACE FOR #1", ACCENT, ["5 AI LABS.", "1 CROWN."], "#ffffff")}
  ${side(W - 70, "end", "EVERY TRADE BURNS", "#61f2ff", ["$AIWARS"], ACCENT)}
  ${tag(W - 360, 414, 320, 54, "AIWARS2027.FUN")}
  <rect width="${W}" height="${H}" fill="url(#scan)"/>
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
</svg>`;
}

// The profile picture and coin image: the title over the sunset and grid, kept inside the
// circle X and pump.fun crop to.
async function avatar() {
  const S = 1024;
  const sky = await art("dusk.webp", 1942);
  const horizon = 742;
  const skyH = 809 * 1.08;
  const skyW = 1942 * 1.08;
  const titleW = 900;
  const titleH = titleW * 424 / 1040;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <defs>
    <radialGradient id="ring" cx=".5" cy=".5" r=".5">
      <stop offset=".78" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".75"/>
    </radialGradient>
    <linearGradient id="dim" x2="0" y2="1">
      <stop stop-color="#0a0626" stop-opacity=".5"/><stop offset=".6" stop-color="#0a0626" stop-opacity="0"/>
    </linearGradient>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".14"/></pattern>
  </defs>
  <rect width="${S}" height="${S}" fill="${INK}"/>
  <image href="${sky}" x="${(S - skyW) / 2}" y="${horizon - skyH * 0.955}" width="${skyW}" height="${skyH}" preserveAspectRatio="none"/>
  <rect width="${S}" height="${horizon}" fill="url(#dim)"/>
  ${road(horizon, S / 2, S, S, 120)}
  <g transform="translate(${(S - titleW) / 2} ${430 - titleH / 2}) scale(${titleW / 1040})">${title()}</g>
  <rect width="${S}" height="${S}" fill="url(#scan)"/>
  <rect width="${S}" height="${S}" fill="url(#ring)"/>
</svg>`;
}

async function main() {
  const svg = await banner();
  const fonts = fontFiles();
  const outDir = process.argv[2] ? path.resolve(process.argv[2]) : BRAND;
  fs.mkdirSync(outDir, { recursive: true });
  const pfp = await avatar();
  for (const w of [1024, 400]) {
    const file = path.join(outDir, `aiwars-pfp-${w}.png`);
    fs.writeFileSync(file, new Resvg(pfp, { font: { fontFiles: fonts, loadSystemFonts: false }, fitTo: { mode: "width", value: w } }).render().asPng());
    console.log(path.relative(ROOT, file));
  }
  for (const [w, h] of [[1500, 500], [1200, 400], [600, 200]]) {
    const png = new Resvg(svg, { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Barlow Condensed" }, fitTo: { mode: "width", value: w } }).render().asPng();
    const file = path.join(outDir, `aiwars-banner-${w}x${h}.png`);
    fs.writeFileSync(file, png);
    console.log(path.relative(ROOT, file));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
