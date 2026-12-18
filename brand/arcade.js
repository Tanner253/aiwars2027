// The profile picture and X banner in the site's arcade look. Run from brand/ after npm ci in
// the site root (it uses the site's sharp and fonts) and in brand/:
//
//   node arcade.js [outDir]
//
// Writes public/brand/aiwars-pfp-1024.png and -400.png (profile picture and coin image) and
// aiwars-banner-1500x500.png, -1200x400.png and -600x200.png (X header). The banner background
// is the intro video at 5.5 s, saved as assets/race-frame.jpg with
//   ffmpeg -ss 5.5 -i ../public/intro.mp4 -frames:v 1 -q:v 2 assets/race-frame.jpg

const fs = require("fs");
const os = require("os");
const path = require("path");
const sharp = require("sharp");
const { Resvg } = require("@resvg/resvg-js");
const { woffToSfnt } = require("./render.js");

const ROOT = path.join(__dirname, "..");
const BRAND = path.join(ROOT, "public", "brand");

const ACCENT = "#ffe335";
const CYAN = "#61f2ff";
const PINK = "#ff136a";
const INK = "#080918";

function fontFiles() {
  const dir = path.join(os.tmpdir(), "aiwars-arcade-fonts");
  fs.mkdirSync(dir, { recursive: true });
  return [
    ["anton", "anton-latin-400-normal"],
    ["barlow-condensed", "barlow-condensed-latin-700-normal"],
  ].map(([pkg, file]) => {
    const out = path.join(dir, `${file}.ttf`);
    fs.writeFileSync(out, woffToSfnt(fs.readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}.woff`))));
    return out;
  });
}

async function dataUri(file, width) {
  const png = await sharp(file).resize({ width }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

// The title lettering from src/components/war/Title.tsx, 184 units tall before its slant.
const GLYPH = {
  A: "M0 184 42 18 63 0H124L155 184H101L98 152H58L51 184ZM65 115H94L88 52H81Z",
  I: "M166 0H218V159L196 184H166Z",
  W: "M262 0H319L326 105 350 13H395L418 105 427 0H484L456 165 436 184H396L372 107 347 184H287Z",
  R: "M627 184V0H747L774 26V97L743 123 780 184H714L686 130H680V184ZM680 42V88H711L722 78V49L714 42Z",
  S: "M940 0H820L793 29V85L818 108H886V131L880 139H790V184H909L940 154V92L914 68H848V49L854 43H923L940 23Z",
};

const gradients = `
    <linearGradient id="chrome" x2="0" y2="1">
      <stop stop-color="#a4dcff"/><stop offset=".08" stop-color="#fff"/><stop offset=".37" stop-color="#f6fdff"/>
      <stop offset=".48" stop-color="#cde8ff"/><stop offset=".485" stop-color="#618dd7"/><stop offset=".535" stop-color="#86c4ff"/>
      <stop offset=".79" stop-color="#ecfdff"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#98ccff"/>
    </linearGradient>
    <linearGradient id="flare" x2="0" y2="1">
      <stop stop-color="#fff8ac"/><stop offset=".12" stop-color="#ffed38"/><stop offset=".5" stop-color="#ffcc00"/>
      <stop offset=".53" stop-color="#ff9a00"/><stop offset="1" stop-color="#ff5b00"/>
    </linearGradient>`;

// The full home page title, 1040x424, as plain SVG. Needs the gradients above in the same file.
function title() {
  return `
  <defs>
    <path id="t-a" d="${GLYPH.A}"/>
    <g id="t-letters" transform="translate(78 20) skewX(-15) scale(1 1.11)">
      <use href="#t-a"/><path d="${GLYPH.I}"/><path d="${GLYPH.W}"/>
      <use href="#t-a" x="460"/><path d="${GLYPH.R}"/><path d="${GLYPH.S}"/>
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
    <use href="#t-outline" y="12" fill="${PINK}" stroke="${PINK}" stroke-width="29"/>
    <use href="#t-outline" y="2" fill="#090f32" stroke="#090f32" stroke-width="28"/>
    <use href="#t-letters" y="5" fill="#1c3b75" stroke="#193468" stroke-width="6"/>
    <use href="#t-letters" fill="url(#chrome)" stroke="#fff" stroke-width="3"/>
    <path mask="url(#t-polish)" fill="white" opacity=".28"
      d="M43 220 201 20H249L89 220ZM103 220 260 20H272L115 220ZM378 220 535 20H577L421 220ZM454 220 612 20H628L470 220ZM730 220 888 20H920L763 220ZM778 220 935 20H947L790 220Z"/>
    <use href="#t-wings" fill="url(#flare)" stroke="#ffde36" stroke-width="2"/>
    <use href="#t-year" y="5" fill="#c92720" stroke="#cf2e1c" stroke-width="4"/>
    <use href="#t-year" fill="url(#flare)" stroke="#fff39c" stroke-width="3"/>
  </g>`;
}

// One word of the title lettering as a sticker, centered on cx with its top at y and the given
// visual width: ink and pink outlines, a dark rim, a depth layer, then the face.
function sticker(id, inner, unitsWide, cx, y, width, face, depth) {
  const slant = Math.tan((15 * Math.PI) / 180) * 184 * 1.11;
  const s = width / (unitsWide + slant);
  const x = cx - (s * (unitsWide - slant)) / 2;
  return `
  <defs><g id="${id}">${inner}</g></defs>
  <g transform="translate(${x.toFixed(1)} ${y}) scale(${s.toFixed(4)}) skewX(-15) scale(1 1.11)" fill-rule="evenodd" stroke-linejoin="round">
    <use href="#${id}" y="14" fill="${INK}" stroke="${INK}" stroke-width="34"/>
    <use href="#${id}" y="12" fill="${PINK}" stroke="${PINK}" stroke-width="26"/>
    <use href="#${id}" y="2" fill="#090f32" stroke="#090f32" stroke-width="22"/>
    <use href="#${id}" y="5" fill="${depth}" stroke="${depth}" stroke-width="5"/>
    <use href="#${id}" fill="${face}" stroke="#fff" stroke-width="2.5"/>
  </g>`;
}

// Profile picture and coin image: AI over WARS, big enough to read at 48 px, on a striped
// sunset sun. Everything sits inside the circle X and pump.fun crop to.
function avatar() {
  const S = 1024;
  const stripes = [0, 1, 2, 3, 4].map((i) => {
    const y = 560 + i * 34 + i * i * 3;
    return `<rect x="0" y="${y}" width="${S}" height="${8 + i * 4}" fill="black"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <defs>${gradients}
    <radialGradient id="night" cx=".5" cy=".42" r=".62">
      <stop stop-color="#3a1670"/><stop offset=".55" stop-color="#170b3c"/><stop offset="1" stop-color="${INK}"/>
    </radialGradient>
    <linearGradient id="sun" x2="0" y2="1">
      <stop stop-color="#fff6a0"/><stop offset=".35" stop-color="#ffcf3a"/><stop offset=".68" stop-color="#ff7438"/><stop offset="1" stop-color="#ff2f86"/>
    </linearGradient>
    <mask id="sun-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${S}" height="${S}">
      <rect width="${S}" height="${S}" fill="white"/>${stripes.join("")}
    </mask>
    <filter id="bloom" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"/></filter>
    <radialGradient id="edge" cx=".5" cy=".5" r=".5">
      <stop offset=".82" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".8"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#night)"/>
  <circle cx="512" cy="470" r="330" fill="#ff4f8b" opacity=".45" filter="url(#bloom)"/>
  <circle cx="512" cy="470" r="318" fill="url(#sun)" mask="url(#sun-cut)"/>
  ${sticker("m-ai", `<path d="${GLYPH.A}"/><path d="${GLYPH.I}"/>`, 218, 512, 172, 500, "url(#chrome)", "#1c3b75")}
  ${sticker(
    "m-wars",
    `<g transform="translate(-262 0)"><path d="${GLYPH.W}"/><path d="${GLYPH.A}" transform="translate(460 0)"/><path d="${GLYPH.R}"/><path d="${GLYPH.S}"/></g>`,
    678, 512, 600, 720, "url(#flare)", "#c92720",
  )}
  <rect width="${S}" height="${S}" fill="url(#edge)"/>
</svg>`;
}

// The slanted yellow plate with an ink drop shadow, right-aligned to x.
function tag(right, y, h, text, size) {
  const w = text.length * size * 0.5 + h * 0.9;
  const d = `M${h * 0.25} 0H${w}L${w - h * 0.25} ${h}H0Z`;
  return `
  <g transform="translate(${right - w} ${y})">
    <path d="${d}" fill="${INK}" transform="translate(6 7)"/>
    <path d="${d}" fill="${ACCENT}"/>
    <text x="${w / 2}" y="${h / 2 + size * 0.36}" font-family="Anton" font-size="${size}" letter-spacing="1.4" fill="${INK}" text-anchor="middle">${text}</text>
  </g>`;
}

// X header: the intro's race on the right, the title and one line on the left. The profile
// photo covers the bottom-left corner, so nothing sits below the tagline there.
async function banner() {
  const W = 1500;
  const H = 500;
  const race = await dataUri(path.join(__dirname, "assets", "race-frame.jpg"), 1600);
  const titleW = 590;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>${gradients}
    <linearGradient id="shade">
      <stop stop-color="${INK}" stop-opacity=".92"/><stop offset=".3" stop-color="${INK}" stop-opacity=".72"/>
      <stop offset=".52" stop-color="${INK}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="floor" x2="0" y2="1">
      <stop offset=".6" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".55"/>
    </linearGradient>
  </defs>
  <image href="${race}" x="-30" y="-205" width="1600" height="900" preserveAspectRatio="none"/>
  <rect width="${W}" height="${H}" fill="url(#shade)"/>
  <rect width="${W}" height="${H}" fill="url(#floor)"/>
  <g transform="translate(40 22) scale(${titleW / 1040})">${title()}</g>
  <g font-family="Anton" font-size="56" letter-spacing="1.2">
    <text x="70" y="330" fill="${INK}">WHICH AI LAB <tspan>WINS?</tspan></text>
    <text x="64" y="324" fill="#fff">WHICH AI LAB <tspan fill="${ACCENT}">WINS?</tspan></text>
  </g>
  <g transform="translate(${W - 48} 372)" font-family="Barlow Condensed" font-weight="700" font-size="25" letter-spacing="2.6" text-anchor="end">
    <path d="M-392 -30H8L0 8H-400Z" fill="${INK}" opacity=".88"/>
    <text x="-8" y="-3" fill="#fff">EVERY TRADE BURNS <tspan fill="${CYAN}">$AIWARS</tspan></text>
  </g>
  ${tag(W - 40, 398, 60, "AIWARS2027.FUN", 34)}
</svg>`;
}

async function main() {
  const fonts = fontFiles();
  const outDir = process.argv[2] ? path.resolve(process.argv[2]) : BRAND;
  fs.mkdirSync(outDir, { recursive: true });
  const write = (svg, name, width) => {
    const file = path.join(outDir, name);
    const png = new Resvg(svg, { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Anton" }, fitTo: { mode: "width", value: width } }).render().asPng();
    fs.writeFileSync(file, png);
    console.log(path.relative(ROOT, file));
  };
  const pfp = avatar();
  for (const w of [1024, 400]) write(pfp, `aiwars-pfp-${w}.png`, w);
  const header = await banner();
  for (const [w, h] of [[1500, 500], [1200, 400], [600, 200]]) write(header, `aiwars-banner-${w}x${h}.png`, w);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
