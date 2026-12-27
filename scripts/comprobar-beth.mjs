// Recorrido comercial sin solicitudes externas, incluso si hay claves locales.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = Number(process.argv[2] ?? 3200);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({
  locale: "es-MX", timezoneId: "America/Mexico_City", viewport: { width: 390, height: 844 },
  isMobile: true, hasTouch: true, reducedMotion: "reduce",
});
page.setDefaultTimeout(12000);
const errors = [];
const calls = [];
page.on("pageerror", error => errors.push(error.message));
await page.route("**/*", route => {
  const request = route.request();
  const url = new URL(request.url());
  if (url.origin !== origin) return route.fulfill({ status: 204 });
  if (request.method() === "GET" && !url.pathname.startsWith("/api/")) return route.continue();
  calls.push(url.pathname);
  return route.fulfill({ status: 503, json: { mode: "guide" } });
});

try {
  await page.goto(origin + "/lumina", { waitUntil: "domcontentloaded" });
  assert.equal(new URL(page.url()).pathname, "/beth");
  const chat = page.locator("#beth-chat-panel");
  const input = chat.locator("#beth-message");
  const ask = async (message, answer) => {
    await input.fill(message);
    await input.press("Enter");
    await chat.locator("[data-last-reply]").filter({ hasText: answer }).waitFor();
  };
  await ask("Necesito una tienda con pagos y dos productos", /8,500 MXN/);
  await ask("Agrega 2 secciones", /9,200 MXN/);
  await ask("Solo puedo pagar $7,000 en total", /7,000 MXN/);
  const reply = chat.locator("[data-last-reply]");
  assert.match(await reply.innerText(), /ahorras.*2,200/);
  assert.match(await reply.innerText(), /3,500 MXN/);
  await ask("Me interesa, quiero pagar todo", /Un solo pago/);
  assert.deepEqual(calls, [], "Esta negociación no necesita la API de IA");
  await reply.getByRole("button", { name: /Ver mi cotización/ }).click();
  await page.waitForURL(url => url.pathname === "/crear-web" && url.hash === "#configurador");
  const url = new URL(page.url());
  assert.equal(url.searchParams.get("plan"), "full");
  assert.equal(url.searchParams.get("mode"), "liquidacion");
  assert.equal(url.searchParams.get("modules"), "ecommerce");
  const summary = page.locator("#cotizador-resumen");
  await summary.getByText(/7,000/).first().waitFor();
  await summary.getByRole("button", { name: /SPEI/ }).click();
  const instructions = page.locator("#bank-transfer-details");
  await instructions.getByText(/Pide los datos de transferencia/).waitFor();
  assert.deepEqual(calls, ["/api/transfer"]);
  const fallback = new URL(await instructions.getByRole("link", { name: /WhatsApp/ }).getAttribute("href"));
  assert.equal(fallback.hostname, "wa.me");
  assert.match(fallback.searchParams.get("text"), /7,000/);
  await page.goto(origin + "/beth");
  await reply.getByText(/Un solo pago/).waitFor();
  page.once("dialog", dialog => dialog.accept());
  await chat.getByRole("button", { name: "Borrar conversación" }).click();
  await chat.getByRole("link", { name: "Privacidad del chat" }).waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("bryanf_beth_chat_v1")), null);
  await page.reload();
  await input.waitFor();
  assert.equal(await chat.getByText(/Un solo pago/).count(), 0);
  assert.deepEqual(errors, []);
  console.log("Beth ajustó el alcance sin usar la API. Cotización, SPEI sin datos y borrado de chat verificados.");
} finally {
  await browser.close();
}
