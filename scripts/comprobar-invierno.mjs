// Solo la portada local. El reloj se mueve en el navegador, sin cambiar la hora del servidor.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { localTest } from "./navegador-local.mjs";

const port = Number(process.argv[2] ?? 3200);
const test = localTest(port);
const { origin } = test;
const folder = process.env.BFD_CAPTURES;
if (folder) await mkdir(folder, { recursive: true });
const midnight = Date.parse("2027-01-01T00:00:00-06:00");
const browser = await test.launch();
const errors = [];
const capture = (page, name) => folder && page.screenshot({ path: join(folder, name + ".png"), scale: "css" });

async function open(width, height, at, options = {}) {
  const { saveData, lowPower, ...context } = options;
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: width < 800, hasTouch: width < 800,
    locale: "es-MX", timezoneId: "America/Mexico_City", serviceWorkers: "block", ...context,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.fulfill({ status: 204 });
    if (route.request().method() === "GET") {
      if (url.pathname === "/api/enero") return route.fulfill({ json: null });
      if (!url.pathname.startsWith("/api/")) return test.asset(route);
    }
    errors.push(url.pathname);
    return route.abort();
  });
  await page.addInitScript(({ saveData, lowPower }) => {
    if (saveData) Object.defineProperty(navigator, "connection", { value: Object.assign(new EventTarget(), { saveData }) });
    if (lowPower) Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
    // Medir dibujo real, además de la presencia de los lienzos.
    const original = CanvasRenderingContext2D.prototype.clearRect;
    window.framesDrawn = { header: 0, orbit: 0 };
    window.yearTransitions = [];
    document.addEventListener("transitionrun", event => {
      if (event.target.closest(".bf-year")) window.yearTransitions.push(event.propertyName);
    });
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.className === "bf-snow") window.framesDrawn.header++;
      if (this.canvas.className === "bf-winter-orbit") window.framesDrawn.orbit++;
      return original.apply(this, args);
    };
  }, { saveData, lowPower });
  await page.clock.install({ time: new Date(at - 60000) });
  await page.clock.pauseAt(new Date(at));
  await page.goto(origin + "/?intro=0");
  await page.locator(".bf-moment").waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function checkDigit(page, width) {
  // Pausar Web Animations aparte del reloj de JS. El texto en el DOM puede ser correcto
  // aunque el recorte del fondo vuelva invisible el glifo durante la transición.
  const digit = page.locator(".bf-year b");
  await digit.evaluate(el => {
    const animation = el.getAnimations()[0];
    if (!animation) throw Error("Falta el cambio de dígito");
    animation.pause();
    animation.currentTime = 220;
  });
  const box = await digit.boundingBox();
  const png = await page.screenshot({ clip: box, scale: "css" });
  const count = await page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    let green = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 1] > 140 && pixels[i + 1] > pixels[i + 2] + 80) green++;
    }
    return green;
  }, png.toString("base64"));
  if (folder) await page.screenshot({ path: join(folder, width + "-220ms.png"), clip: { x: 0, y: 0, width, height: 120 }, scale: "css" });
  assert(count > 8, "El 7 está en el DOM pero no se ve en la cabecera de " + width);
  await digit.evaluate(el => el.getAnimations()[0].finish());
  return count;
}

const drawn = page => page.evaluate(() => window.framesDrawn);
const clockText = page => page.locator(".bf-moment time").textContent();
async function cross(width, height, timezoneId) {
  const page = await open(width, height, midnight - 61000, { timezoneId, deviceScaleFactor: width < 800 ? 3 : 1, lowPower: width < 800 });
  const stamp = page.locator(".bf-calendar");
  assert.equal(await clockText(page), "02 min");
  await page.clock.runFor(1000);
  assert.equal(await clockText(page), "60 s");
  // ResizeObserver asigna las dimensiones tras el primer diseño. En WebKit
  // puede demorarse respecto al reloj virtual y el tamaño inicial es 300 × 150.
  await page.locator(".bf-snow[width][height]").waitFor();
  await page.clock.runFor(1000);
  assert.equal(await clockText(page), "59 s");
  await page.clock.fastForward(54000);
  await page.clock.runFor(1000);
  assert.equal(await clockText(page), "4 s");
  assert.equal(await page.locator(".bf-winter-orbit").count(), 0);
  const snow = page.locator(".bf-snow");
  assert.equal(await snow.getAttribute("aria-hidden"), "true");
  assert(await snow.evaluate(c => c.width * c.height <= 240000 && getComputedStyle(c).pointerEvents === "none"));
  if (width < 800) assert.equal(await snow.evaluate(c => c.width), width);
  const previous = await drawn(page);
  await page.clock.runFor(3000);
  assert((await drawn(page)).header > previous.header, "La nieve de cabecera se detuvo tras el primer destello");
  assert.equal(await clockText(page), "1 s");
  assert.equal(await page.getByRole("timer").getAttribute("aria-live"), "off");
  assert.equal(await stamp.getAttribute("datetime"), "2026-12-31");
  assert.equal(await stamp.getAttribute("data-year"), "2026");
  assert.equal(await stamp.getAttribute("data-hours"), "143");
  assert(await stamp.isVisible());
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const top = (await page.locator("#bf-title").boundingBox()).y;
  await capture(page, width + "-235959");
  await page.clock.runFor(999);
  assert.equal(await clockText(page), "1 s");
  await page.clock.runFor(1);
  await page.locator('.bf-calendar[data-year="2027"]').waitFor();
  assert.equal(await stamp.getAttribute("datetime"), "2027-01-01");
  assert.equal(await stamp.getAttribute("data-hours"), "144");
  assert.match(await stamp.locator(".sr-only").textContent(), /2027 .*CDMX .*144\/144/);
  assert.equal(await page.locator(".bf-moment strong").textContent(), "¡Feliz 2027!");
  assert.equal(await page.locator(".bf-moment time").count(), 0);
  assert.equal((await page.locator("#bf-title").boundingBox()).y, top);
  const green = await checkDigit(page, width);
  const orbit = page.locator(".bf-winter-orbit");
  await orbit.waitFor();
  await page.locator(".bf-winter-orbit[width][height]").waitFor();
  await page.clock.runFor(520);
  assert.equal(await orbit.getAttribute("aria-hidden"), "true");
  assert(await orbit.evaluate(c => c.width * c.height <= 481000 && c.getContext("2d")
    .getImageData(0, 0, c.width, c.height).data.some((value, i) => i % 4 === 3 && value > 50)));
  await capture(page, width + "-000000");
  await page.clock.runFor(3681);
  assert.equal(await orbit.count(), 0);
  const spark = page.getByRole("button", { name: /Lanzar destellos/ });
  assert((await spark.boundingBox()).height >= 44);
  await spark.press("Enter");
  await orbit.waitFor();
  await page.clock.runFor(1000);
  await capture(page, width + "-teclado");
  await page.clock.runFor(3201);
  assert.equal(await orbit.count(), 0);
  if (width >= 1024) {
    const buttons = page.getByRole("button", { name: /Lanzar una bola de nieve/ });
    assert.equal(await buttons.count(), 2);
    await buttons.first().press("Space");
    await orbit.waitFor();
  }
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.locator(".bf-snow[data-resting]").waitFor({ state: "attached" });
  const hidden = await drawn(page);
  await page.clock.runFor(1200);
  assert.deepEqual(await drawn(page), hidden);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
  await page.clock.runFor(500);
  assert((await drawn(page)).header > hidden.header);
  assert.equal(await orbit.count(), 0);
  await page.clock.fastForward(6 * 86400000);
  assert.equal(await page.locator(".bf-calendar, .bf-moment, .bf-snow, .bf-snow-play, .bf-winter-orbit").count(), 0);
  const final = await drawn(page);
  await page.clock.runFor(500);
  assert.deepEqual(await drawn(page), final);
  console.log(width, timezoneId, "· 02 min → 60 s → 59 s → 1 s → 2027 · píxeles del 7", green, "· teclado, suspensión y cierre del 7 de enero correctos");
  await page.close();
}

async function simultaneous() {
  // Una ráfaga manual a las 23:59:59 no debe consumir la automática de Año Nuevo.
  const page = await open(390, 844, midnight - 6000, { lowPower: true });
  await page.clock.runFor(5000);
  const orbit = page.locator(".bf-winter-orbit");
  assert.equal(await orbit.count(), 0);
  await page.getByRole("button", { name: /Lanzar destellos/ }).press("Space");
  await orbit.waitFor();
  const manual = await orbit.elementHandle();
  const top = (await page.locator("#bf-title").boundingBox()).y;
  await page.clock.runFor(1000);
  await page.locator('.bf-moment[data-phase="celebration"]').waitFor();
  await orbit.waitFor();
  assert.equal(await manual.evaluate(c => c.isConnected), false);
  // La oferta viene de un reloj independiente. El porcentaje es ficticio.
  await page.route("**/api/enero", route => route.fulfill({ json: {
    active: true, now: midnight, until: midnight + 3600000, end: midnight + 7 * 86400000, percent: 17,
  } }));
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  const link = page.locator("[data-january-link]");
  await link.waitFor();
  assert.equal((await page.locator("#bf-title").boundingBox()).y, top);
  const greeting = await page.locator(".bf-moment").boundingBox();
  assert((await link.boundingBox()).x >= greeting.x + greeting.width - 1);
  await page.clock.runFor(3500);
  assert.equal(await orbit.count(), 1);
  await page.clock.runFor(701);
  assert.equal(await orbit.count(), 0);
  await page.close();

  const hidden = await open(390, 844, midnight - 1600);
  await hidden.clock.runFor(650);
  await hidden.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await hidden.clock.fastForward(4000);
  await hidden.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
  await hidden.locator('.bf-calendar[data-year="2027"]').waitFor();
  assert.equal(await hidden.locator(".bf-moment strong").textContent(), "¡Feliz 2027!");
  assert.equal(await hidden.getByRole("timer").count(), 0);
  await hidden.close();
  console.log("Ráfaga previa, anuncio de enero y pestaña reactivada tras medianoche correctos.");
}

try {
  for (const device of [[390, 844, "America/Mexico_City"], [320, 568, "Asia/Tokyo"], [1440, 900, "America/Los_Angeles"]]) {
    await cross(...device);
  }
  await simultaneous();
  for (const options of [{ reducedMotion: "reduce" }, { forcedColors: "active" }, { saveData: true }]) {
    const page = await open(390, 844, midnight - 2000, options);
    await page.clock.runFor(1500);
    const decorations = page.locator(".bf-spark, .bf-snow, .bf-snow-play, .bf-winter-orbit, .bf-moment time");
    assert.equal(await decorations.count(), 0);
    assert.equal(await page.locator(".bf-moment strong").textContent(), "Fin de año");
    await page.clock.runFor(500);
    await page.locator('.bf-calendar[data-year="2027"]').waitFor();
    assert.equal(await page.locator(".bf-moment strong").textContent(), "¡Feliz 2027!");
    assert.equal(await decorations.count(), 0);
    assert.equal(await page.locator(".bf-year b").evaluate(el => getComputedStyle(el).transitionProperty), "none");
    assert.equal(await page.locator(".bf-year b").evaluate(el => el.getAnimations().length), 0);
    assert.deepEqual(await page.evaluate(() => window.yearTransitions), []);
    assert.deepEqual(await drawn(page), { header: 0, orbit: 0 });
    await capture(page, Object.keys(options)[0]);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Movimiento reducido, colores forzados y ahorro de datos conservan el saludo sin animación.");
} finally {
  await browser.close();
}
