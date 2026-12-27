// Prueba la entrada real desde HTML, la repetición y el acceso directo.
// Solo accede al servidor local. No envía preguntas a la API.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = Number(process.argv[2] ?? 3200);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const errors = [];
const makePage = async (width, height, options = {}) => {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: width < 860, isMobile: width < 860,
    locale: "es-MX", reducedMotion: "no-preference", ...options,
  });
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.fulfill({ status: 204 });
    if (req.method() !== "GET" || url.pathname.startsWith("/api/")) {
      errors.push(req.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  return page;
};

const visible = () => document.documentElement.classList.contains("studio-show");
const go = (page, path) => page.goto(origin + path, { waitUntil: "domcontentloaded" });
const skipped = async (page, path) => {
  await go(page, path);
  assert.equal(await page.evaluate(visible), false, path);
  assert.equal(await page.locator(".studio-entry").isVisible(), false);
};

async function firstVisit(width, height) {
  const page = await makePage(width, height);
  await go(page, "/");
  await page.locator(".studio-entry").waitFor();
  const fits = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    const art = bounds(".studio-loop img");
    const line = bounds(".studio-track");
    const skip = bounds(".studio-skip");
    return art.bottom < line.top && line.bottom <= innerHeight &&
      skip.right <= innerWidth && line.left >= 0 && skip.height >= 44 &&
      document.documentElement.scrollWidth === innerWidth;
  });
  assert(fits, "Composición de entrada a " + width);
  await page.locator(".studio-entry[data-exit]").waitFor();
  await page.locator(".studio-entry").waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(visible), false);
  await page.locator("#bf-title").waitFor();
  assert.equal(await page.evaluate(() => performance.getEntriesByType("resource")
    .filter(r => /\/brand\/orbita(-m)?\.webp$/.test(r.name)).length), 1);
  await skipped(page, "/");
  await go(page, "/?intro=1");
  await page.locator(".studio-skip").click();
  assert.equal(await page.evaluate(visible), false);
  await page.close();
}

try {
  for (const [width, height] of [[320, 568], [390, 844], [780, 360], [1440, 900]]) {
    await firstVisit(width, height);
  }
  const page = await makePage(390, 844);
  for (const path of ["/#precios", "/?intro=0", "/?plan=full", "/tarjeta", "/beth"]) {
    await skipped(page, path);
  }
  const input = page.locator("#beth-message");
  await input.fill("Beth, muéstrame la tarjeta digital de Bryan");
  await input.press("Enter");
  await page.locator("[data-last-reply]").filter({ hasText: "guardar su contacto" }).waitFor();
  await page.waitForURL(origin + "/tarjeta", { timeout: 12000 });
  await page.close();

  const reduce = await makePage(390, 844, { reducedMotion: "reduce" });
  await skipped(reduce, "/?intro=1");
  await reduce.close();
  const plain = await makePage(390, 844, { javaScriptEnabled: false });
  await skipped(plain, "/");
  await plain.locator("#bf-title").waitFor();
  await plain.close();

  const delayed = await makePage(390, 844);
  await delayed.route("**/*.js*", route => route.abort());
  await go(delayed, "/");
  await delayed.locator(".studio-skip").click();
  assert.equal(await delayed.evaluate(visible), false);
  await go(delayed, "/?intro=1");
  await delayed.locator(".studio-entry").waitFor();
  await delayed.locator(".studio-entry").waitFor({ state: "hidden", timeout: 5500 });
  await delayed.close();
  assert.deepEqual(errors, []);
  console.log("Entrada, salto, repetición, accesibilidad, accesos directos y tarjeta desde Beth verificados.");
} finally {
  await browser.close();
}
