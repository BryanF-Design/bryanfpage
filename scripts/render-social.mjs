// Tarjetas sociales de marca. Solo lee tipografías y piezas del propio proyecto.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/render-social.mjs
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = new URL("../public/img/brand/", import.meta.url);
function inline(path) {
  const mime = path.endsWith(".woff2") ? "font/woff2" : path.endsWith(".webp") ? "image/webp" : "image/png";
  return "data:" + mime + ";base64," + readFileSync(new URL(path, dir)).toString("base64");
}
const style = `
@font-face { font-family: Archivo; font-weight: 100 900; src:url(${inline("../../fonts/archivo-variable-latin.woff2")}); }
@font-face { font-family: Instrument; font-style: italic; src:url(${inline("../../fonts/instrument-serif-italic.woff2")}); }
@font-face { font-family: Sans; font-weight: 400 700; src:url(${inline("../../fonts/instrument-sans-latin.woff2")}); }
body { margin:0; background:radial-gradient(ellipse 45% 72% at 86% 84%,#723bfa29,transparent),
  radial-gradient(ellipse 35% 57% at 82% 16%,#bbfa3612,transparent),#0e0d12; color:#faf9f6; }
img { position:absolute; }
.logo { left:72px; top:67px; width:195px; }
.title { font:775 125px/.97 Archivo; letter-spacing:-.046em; word-spacing:.05em; margin:0; position:absolute; top:188px; left:69px; }
em { display:block; margin-top:-.02em; font:italic 400 1em/1 Instrument; letter-spacing:-.038em; word-spacing:-.015em; color:#bafb36; }
p { position:absolute; left:74px; bottom:66px; font:500 32px/1.35 Sans; letter-spacing:-.02em; margin:0; }
.orbit { width:580px; right:15px; top:74px; }
.monogram { width:350px; top:136px; right:120px; transform:rotate(14deg); filter:drop-shadow(0 15px 18px #100a2599); }
.badge .orbit { width:95%; top:10.5%; right:2.5%; }
.badge .monogram { width:55%; top:22.6%; right:22%; }
.contact .title { font-size:170px; top:180px; }
.contact em { display:inline; margin-left:.045em; }
.contact p { font-size:46px; max-width:435px; bottom:113px; line-height:1.06; text-wrap:balance; }
.contact .orbit { width:730px; top:25px; right:-80px; }
.person { width:495px; right:46px; top:26px; filter:drop-shadow(-20px 10px 15px #15151d45); }
`;
const orbit = '<img class="orbit" src="' + inline("orbita.webp") + '">';
const badge = orbit + '<img class="monogram" src="' + inline("monograma.webp") + '">';
const logo = '<img class="logo" src="' + inline("logo-light.png") + '">';
const contact = orbit + '<img class="person" src="' + inline("bryan-hero.webp") + '">';
const designs = [
  ["bryanf-3d", "badge", badge],
  ["bryanf-design-web", "site", badge + logo + '<div class="title">Diseño web<em>para vender.</em></div><p>bryanfdesign.com</p>'],
  ["bryan-tarjeta", "contact", contact + logo + '<div class="title">Bryan<em>F.</em></div><p>Diseñador y desarrollador web</p>'],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [file, variant, design] of designs) {
    const page = await browser.newPage({ viewport: variant === "badge" ? { width: 960, height: 960 } : { width: 1200, height: 630 } });
    await page.setContent('<!doctype html><meta charset="UTF-8"><style>' + style + '</style><body class="' + variant + '">' + design);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ type: "jpeg", quality: 93, path: fileURLToPath(new URL(file + ".jpg", dir)) });
    await page.close();
  }
} finally { await browser.close(); }
