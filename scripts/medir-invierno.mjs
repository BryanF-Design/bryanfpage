// Medición local con reloj de animación real. El dispositivo y la lentitud de CPU son emulados.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const port = Number(process.argv[2] ?? 3200);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true,
    hasTouch: true, timezoneId: "America/Mexico_City", locale: "es-MX", serviceWorkers: "block",
  });
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || url.pathname.startsWith("/api/") || route.request().method() !== "GET") {
      return route.fulfill({ status: 204 });
    }
    return route.continue();
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
    const original = CanvasRenderingContext2D.prototype.clearRect;
    window.samples = [];
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.className === "bf-snow") window.samples.push(performance.now());
      return original.apply(this, args);
    };
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.clock.setFixedTime(new Date("2027-01-01T00:00:01-06:00"));
  await page.goto(origin + "/?intro=0");
  await page.waitForFunction(() => document.querySelector(".bf-winter-orbit")?.width > 300 && window.samples.length >= 3);
  const pixels = await page.evaluate(() => Array.from(document.querySelectorAll(".bf-snow, .bf-winter-orbit"),
    canvas => [canvas.className, canvas.width, canvas.height]));
  assert.equal(pixels.length, 2);
  for (const [name, w, h] of pixels) assert(w * h <= (name === "bf-snow" ? 145000 : 240000));
  async function measure(ms) {
    return page.evaluate(async duration => {
      const tasks = [];
      const observer = new PerformanceObserver(list => tasks.push(...list.getEntries().map(e => e.duration)));
      observer.observe({ type: "longtask" });
      window.samples = [];
      await new Promise(resolve => setTimeout(resolve, duration));
      tasks.push(...observer.takeRecords().map(e => e.duration));
      observer.disconnect();
      const times = window.samples;
      const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
      const round = n => Math.round(n * 10) / 10;
      return {
        cuadros: times.length, fps: round(1000 * gaps.length / (times.at(-1) - times[0])),
        p95_ms: round(gaps[Math.floor(gaps.length * .95)]), max_ms: round(gaps.at(-1)),
        tareas_largas: tasks.length, mayor_tarea_ms: Math.max(0, ...tasks),
      };
    }, ms);
  }
  const burst = await measure(2600);
  await page.locator(".bf-winter-orbit").waitFor({ state: "detached" });
  const snow = await measure(2500);
  assert(burst.cuadros && snow.cuadros);
  await page.locator(".bf-head").evaluate(el => { el.style.transform = "translateY(-150%)"; });
  await page.waitForTimeout(350);
  const hidden = await measure(800);
  assert.equal(hidden.cuadros, 0);
  await page.locator(".bf-head").evaluate(el => { el.style.transform = ""; });
  await page.waitForFunction(() => window.samples.length > 2);
  await page.locator('button[aria-controls="accessibility-panel"]').click();
  const motion = page.getByRole("button", { name: "Reducir movimiento" });
  await motion.press("Space");
  await page.locator(".bf-snow").waitFor({ state: "detached" });
  assert.equal(await page.locator(".bf-spark, .bf-snow-play").count(), 0);
  assert.equal((await measure(500)).cuadros, 0);
  await motion.press("Space");
  await page.locator(".bf-snow").waitFor();
  await page.getByRole("button", { name: /contraste/i }).press("Space");
  await page.locator(".bf-snow").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chromium: browser.version(), viewport: "390×844", DPR: 3, nucleos: 4, CPU: "×4",
    lienzos: pixels, destellos: burst, nieve: snow, cuadros_fuera_de_vista: hidden.cuadros,
    panel: "Pausa, reanudación y contraste por teclado correctos" }, null, 2));
} finally {
  await browser.close();
}
