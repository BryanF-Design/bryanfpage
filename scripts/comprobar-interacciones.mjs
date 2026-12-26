// Prueba de integración con Playwright y Chromium. Arranca Next primero y usa
// node scripts/comprobar-interacciones.mjs 3200. No envía mensajes ni cobros.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const port = Number(process.argv[2] ?? 3000);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const errors = [];

async function visit(width, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    locale: "es-MX",
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.fulfill({ status: 204 });
    if (url.pathname === "/api/openai-chat") {
      return route.fulfill({ json: { mode: "guide" } });
    }
    if (req.method() === "GET" && !url.pathname.startsWith("/api/")) return route.continue();
    errors.push(req.method() + " " + url.pathname);
    return route.abort();
  });
  await page.goto(origin + "/?intro=0", { waitUntil: "networkidle" });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  return page;
}

async function checkCarousel() {
  const page = await visit(390, "no-preference");
  const active = page.locator('.bf-glass img[data-active="true"]');
  const first = await active.getAttribute("src");
  await page.waitForFunction((src) =>
    document.querySelector('.bf-glass img[data-active="true"]').getAttribute("src") !== src,
    first
  );
  await page.locator(".bf-pause").click();
  await page.locator(".bf-tabs button").last().click();
  const selected = await active.getAttribute("src");
  assert.match(selected, /koi-arquitectura/);
  await page.waitForTimeout(5300);
  assert.equal(await active.getAttribute("src"), selected);
  await page.locator(".bf-pause").click();
  await page.locator(".bf-stage:not(.bf-still)").waitFor();
  await page.close();
}

async function checkNavigation(width) {
  const page = await visit(width, "reduce");
  assert.equal(await page.locator(".bf-pause").count(), 0);
  const drawer = page.locator("#bf-nav");
  const trigger = page.locator(".bf-actions .bf-menu");
  const services = page.locator(".studio-services button");
  if (width < 1024) {
    await trigger.click();
    await drawer.waitFor();
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
    assert(await trigger.evaluate((el) => el === document.activeElement));
    await trigger.click();
    await drawer.locator("summary").click();
    await drawer.locator('a[href="#precios"]').click();
    await drawer.waitFor({ state: "hidden" });
  } else {
    await services.click();
    await page.keyboard.press("Escape");
    assert.equal(await services.getAttribute("aria-expanded"), "false");
    await services.click();
    await page.locator('#studio-links a[href="#precios"]').click();
  }
  await page.waitForURL((url) => url.hash === "#precios");
  const prices = await page.locator("#precios").boundingBox();
  const header = await page.locator(".bf-head").boundingBox();
  assert(prices.y >= header.height && prices.y < 160);
  await page.locator(".studio-prompts button").nth(1).click();
  const chat = page.locator("#lumina-chat-panel");
  await chat.getByRole("log").getByText(/2,000/).first().waitFor();
  await page.keyboard.press("Escape");
  await chat.waitFor({ state: "hidden" });
  await page.locator('.bf-plan a[href*="plan=landing"]').click();
  await page.locator('input[name="configurator-plan"][value="landing"]:checked').waitFor({ state: "attached" });
  await page.locator('label:has(input[value="anticipo"])').click();
  const summary = page.locator("#cotizador-resumen");
  await summary.getByText(/1,000/).first().waitFor();
  const href = await summary.locator('a[href^="https://wa.me/"]').first().getAttribute("href");
  assert.match(new URL(href).searchParams.get("text"), /1,000/);
  await page.close();
}

try {
  await Promise.all([checkCarousel(), checkNavigation(320), checkNavigation(1440)]);
  assert.deepEqual(errors, []);
  console.log("Teléfono, menú, teclado, guía de Lumina y cotización verificados.");
} finally {
  await browser.close();
}
