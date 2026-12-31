// Ejecutar con next start en 127.0.0.1 y BFD_TEST_PORT. Ninguna solicitud sale al exterior.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { setTimeout as pause } from "node:timers/promises";

const port = Number(process.env.BFD_TEST_PORT ?? 37826);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const local = "http://127.0.0.1:" + port;
const site = "https://www.bryanfdesign.com";
const id = "1182819710802263";
const key = "bfd-marketing-v1";
const marker = "PRIVATE-TEST-MARKER";
const sdk = '(' + function () {
  const q = window.fbq;
  let parentReadable = false, storageReadable = false;
  try { parentReadable = !!parent.document.body; } catch { /* correcto */ }
  try { storageReadable = !!localStorage; } catch { /* correcto */ }
  console.log("isolation " + JSON.stringify([parentReadable, storageReadable, document.referrer, window.origin]));
  q.callMethod = (...args) => {
    console.log("pixel " + JSON.stringify(args));
    if (args[0] === "trackSingle") {
      const u = new URL("https://www.facebook.com/tr/");
      u.search = new URLSearchParams({ id: args[1], ev: args[2], dl: location.href }).toString();
      new Image().src = u.href;
    }
  };
  for (const args of q.queue) q.callMethod(...args);
} + ')()';

const browser = await chromium.launch({
  headless: true, ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: process.env.BFD_TEST_BROWSER || "chrome" }),
});
const context = await browser.newContext({ locale: "es-MX", reducedMotion: "reduce", serviceWorkers: "block" });
const events = [], calls = [], exposure = [], meta = [], problems = [];
let quotes = 0, outcome = "fail", resume;
await context.route("**/*", async route => {
  const req = route.request();
  const u = new URL(req.url());
  if (u.origin === site) {
    if (u.pathname === "/api/quote-email") {
      quotes++;
      if (outcome === "late") await new Promise(resolve => { resume = resolve; });
      return route.fulfill({ status: outcome === "fail" ? 503 : 200, json: { ok: outcome === "ok" || outcome === "late" } });
    }
    if (u.pathname.startsWith("/api/") || req.method() !== "GET") return route.fulfill({ status: 204 });
    const headers = { ...req.headers(), "accept-encoding": "identity" };
    delete headers["host"];
    const res = await context.request.get(local + u.pathname + u.search, { headers, maxRedirects: 0 });
    const rh = { ...res.headers() };
    for (const k of ["content-length", "content-encoding", "transfer-encoding"]) delete rh[k];
    return route.fulfill({ status: res.status(), headers: rh, body: await res.body() });
  }
  if (u.hostname === "connect.facebook.net" || u.hostname === "www.facebook.com") {
    meta.push([u.href, req.headers().referer, req.postData()]);
    if (u.pathname === "/en_US/fbevents.js") return route.fulfill({ contentType: "application/javascript", body: sdk });
    if (u.pathname === "/tr/") events.push([u.searchParams.get("ev"), u.searchParams.get("dl"), u.searchParams.get("id")]);
    return route.fulfill({ status: 204 });
  }
  return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
});

const getPage = async () => {
  const p = await context.newPage();
  p.setDefaultTimeout(7000);
  p.on("pageerror", err => problems.push(err.message.slice(0, 200)));
  p.on("console", msg => {
    const t = msg.text();
    if (t.startsWith("pixel ")) calls.push(JSON.parse(t.slice(6)));
    else if (t.startsWith("isolation ")) exposure.push(JSON.parse(t.slice(10)));
    else if (msg.type() === "error" && /Content Security Policy|facebook|sandbox/i.test(t)) problems.push(t.slice(0, 200));
  });
  return p;
};
const p = await getPage();
const button = (page, name) => page.getByRole("button", { name, exact: true });
const navigate = async (path, tab = p) => {
  const r = await tab.goto(site + path, { waitUntil: "domcontentloaded" });
  assert.equal(r.status(), 200, path);
  if (!path.startsWith("/medicion/")) assert.equal(r.headers()["x-frame-options"], "DENY");
};
const frame = 'iframe[title="Meta Pixel"]';
const settings = async () => {
  await button(p, "Marketing con Meta").first().click();
  await p.locator("#marketing-title").waitFor();
};
const waitFor = async (check, message) => {
  for (let i = 0; i < 80; i++) {
    if (check()) return;
    await pause(70);
  }
  assert.fail(message);
};
const expectEvent = async (n, name, page) => {
  await waitFor(() => events.length >= n, "Falta " + name + " en " + page);
  assert.deepEqual(events[n - 1], [name, site + "/medicion/" + page, id]);
};
try {
  await navigate("/medicion/inicio");
  await pause(200);
  assert.equal(meta.length, 0);
  await navigate("/contacto?utm_source=" + marker + "#" + marker);
  await p.locator("#marketing-title").waitFor();
  assert.equal(await p.locator(frame).count(), 0);
  assert.equal(meta.length, 0);
  await button(p, "Aceptar").evaluate(el => el.click());
  assert.equal(await p.evaluate(k => localStorage.getItem(k), key), null);
  await button(p, "Rechazar").click();
  await p.reload();
  await pause(300);
  assert.equal(await p.locator("#marketing-title").count(), 0);
  assert.equal(meta.length, 0);
  await settings();
  await button(p, "Aceptar").click();
  await expectEvent(1, "PageView", "contacto");
  assert.deepEqual(calls.slice(0, 3), [["set", "autoConfig", false, id], ["init", id], ["trackSingle", id, "PageView"]]);
  assert.deepEqual(exposure[0], [false, false, "", "null"]);
  assert.equal(await p.evaluate(() => typeof window.fbq), "undefined");
  console.log("OK Permiso explícito, rechazo, aislamiento, carga única y URL sin parámetros.");
  await p.evaluate(() => {
    location.hash = "otra";
    history.replaceState(history.state, "", "?utm_medium=ejemplo#otra");
  });
  const whatsapp = p.locator('footer a[href^="https://wa.me/"]').first();
  await whatsapp.evaluate(e => e.click());
  await whatsapp.evaluate(e => e.addEventListener("click", x => x.preventDefault(), { once: true }));
  await whatsapp.click();
  await pause(300);
  assert.equal(events.length, 1);
  await whatsapp.click();
  await expectEvent(2, "Contact", "contacto");
  await p.bringToFront();
  await settings();
  await button(p, "Retirar permiso").click();
  await p.locator(frame).waitFor({ state: "detached" });
  const before = meta.length;
  await p.reload();
  await pause(350);
  assert.equal(meta.length, before);
  await settings();
  await button(p, "Aceptar").click();
  await expectEvent(3, "PageView", "contacto");
  const second = await getPage();
  await navigate("/privacidad#cookies", second);
  await second.locator("#retirar-meta").click();
  await p.locator(frame).waitFor({ state: "detached" });
  await second.close();
  await p.bringToFront();
  await settings();
  await button(p, "Aceptar").click();
  await waitFor(() => exposure.length === 3, "No reinició el aislamiento");
  await pause(250);
  assert.equal(events.length, 3);
  console.log("OK Clic real, controles de doble conteo y retirada entre pestañas.");
  await navigate("/crear-web?plan=starter&utm_source=" + marker);
  await expectEvent(4, "PageView", "crear-web");
  const toggle = p.locator('[aria-controls="quote-email-form"]').first();
  await toggle.click();
  const form = p.locator("#quote-email-form");
  const input = form.locator("input[type=email]");
  const submit = form.locator("button[type=submit]");
  await input.fill("invalid");
  await submit.click();
  assert.equal(quotes, 0);
  await input.fill("example@invalid.example");
  await submit.click();
  await form.getByRole("alert").waitFor();
  assert.equal(quotes, 1);
  assert.equal(events.length, 4);
  outcome = "late";
  await submit.click();
  await waitFor(() => !!resume, "Falta simulación de respuesta tardía");
  await settings();
  await button(p, "Retirar permiso").click();
  resume();
  await input.waitFor({ state: "detached" });
  assert.equal(events.length, 4);
  await settings();
  await button(p, "Aceptar").click();
  await p.reload();
  await expectEvent(5, "PageView", "crear-web");
  await toggle.click();
  outcome = "ok";
  await input.fill("example@invalid.example");
  await submit.click();
  await expectEvent(6, "Lead", "crear-web");
  await input.waitFor({ state: "detached" });
  await pause(300);
  assert.equal(quotes, 3);
  assert.equal(events.length, 6);
  console.log("OK Formulario simulado, sin solicitudes al servidor, solo un Lead tras confirmación válida.");

  const unchanged = meta.length;
  for (const path of ["/contacto?session_id=prueba", "/contacto?email=ejemplo", "/privacidad", "/terminos", "/tarjeta", "/suscripcion", "/gracias"]) {
    await navigate(path);
    await pause(275);
    assert.equal(await p.locator(frame).count(), 0);
    assert.equal(meta.length, unchanged, path);
  }
  await p.evaluate(() => localStorage.setItem("bfd-interno", "1"));
  await navigate("/contacto");
  await pause(300);
  assert.equal(meta.length, unchanged);
  await p.evaluate(() => localStorage.removeItem("bfd-interno"));
  const gpc = await getPage();
  await gpc.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }));
  await navigate("/contacto", gpc);
  await pause(350);
  assert.equal(meta.length, unchanged);
  await gpc.close();
  const blocked = await getPage();
  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
  await navigate("/contacto", blocked);
  await pause(350);
  assert.equal(meta.length, unchanged);
  await blocked.close();
  await p.evaluate(k => localStorage.setItem(k, "yes:" + (Date.now() - 181 * 86400000)), key);
  await p.setViewportSize({ width: 375, height: 740 });
  await navigate("/contacto");
  await p.locator("#marketing-title").waitFor();
  assert.equal(meta.length, unchanged);
  const box = await p.locator('section[aria-labelledby="marketing-title"]').boundingBox();
  assert(box && box.x >= 0 && box.x + box.width <= 375 && box.y >= 0 && box.y + box.height < 680);
  if (process.env.BFD_TEST_SCREENSHOT) await p.screenshot({ path: "build/marketing-mobile.png" });
  await button(p, "Aceptar").click();
  await expectEvent(7, "PageView", "contacto");
  const internal = p.locator('footer a[href="/conoceme"]').first();
  await internal.click();
  await expectEvent(8, "PageView", "conoceme");
  await p.goBack();
  await expectEvent(9, "PageView", "contacto");
  await pause(300);
  assert.equal(events.length, 9);
  await p.setViewportSize({ width: 1366, height: 768 });
  await navigate("/");
  await expectEvent(10, "PageView", "inicio");
  await settings();
  await button(p, "Retirar permiso").click();
  await p.evaluate(k => localStorage.removeItem(k), key);
  await p.reload();
  await p.locator("#marketing-title").waitFor();
  if (process.env.BFD_TEST_SCREENSHOT) await p.screenshot({ path: "build/marketing-desktop.png" });
  assert.equal(events.length, 10);
  assert(exposure.every(([parent, storage, ref, origin]) => !parent && !storage && ref === "" && origin === "null"));
  assert(!JSON.stringify([meta, calls]).includes(marker));
  assert(!JSON.stringify([meta, calls]).includes("example@"));
  assert(meta.every(([, referrer, data]) => !referrer && !data));
  assert.equal(calls.filter(a => a[0] === "trackSingle").length, events.length);
  assert.deepEqual(problems, []);
  console.log("OK Exclusiones, GPC, caducidad, móvil, navegación interna, referencias y datos privados.");
} catch (err) {
  console.error({ events, exposure, problems, quotes, page: new URL(p.url()).pathname });
  throw err;
} finally {
  await browser.close();
}
