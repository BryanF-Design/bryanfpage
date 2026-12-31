// Recorrido comercial sin solicitudes externas, incluso si hay claves locales.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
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
const turns = [];
page.on("pageerror", error => errors.push(error.message));
await page.route("**/*", route => {
  const request = route.request();
  const url = new URL(request.url());
  if (url.origin !== origin) return route.fulfill({ status: 204 });
  if (request.method() === "GET" && url.pathname === "/api/enero") return route.fulfill({ json: null });
  if (request.method() === "GET" && !url.pathname.startsWith("/api/")) return route.continue();
  calls.push(url.pathname);
  if (url.pathname === "/api/transfer" && request.postDataJSON()?.summaryOnly === true) {
    assert.deepEqual(request.postDataJSON().selection, { planId: "full", moduleIds: ["ecommerce"], sections: 0 });
    return route.fulfill({ json: { modalidad: "liquidacion", payable: 7000, concepto: "Sitio web · Tienda en línea" } });
  }
  if (url.pathname === "/api/openai-chat") {
    turns.push(request.postDataJSON());
    if (turns.length === 1) {
      const content = "Agrupa las fotos por temporada. [[cotizar:landing||0|anticipo]]";
      return route.fulfill({ json: { choices: [{ message: { content } }] } });
    }
    return route.fulfill({ json: { mode: "guide" } });
  }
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
  if (process.env.BFD_CAPTURES) {
    await mkdir(process.env.BFD_CAPTURES, { recursive: true });
    await summary.locator("[data-pay-option=mercadopago]").first().evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(process.env.BFD_CAPTURES, "08-metodos.png") });
  }
  await summary.getByRole("button", { name: /SPEI/ }).click();
  const instructions = page.locator("#bank-transfer-details");
  await instructions.getByText(/Pide los datos de transferencia/).waitFor();
  assert.deepEqual(calls, ["/api/transfer"]);
  const brief = new URL(await instructions.getByRole("link", { name: /Llenar brief con SPEI/ }).getAttribute("href"), origin);
  assert.equal(brief.origin + brief.pathname + brief.hash, origin + "/gracias#briefing");
  assert.deepEqual(Object.fromEntries(brief.searchParams), {
    provider: "transfer", plan: "full", modules: "ecommerce", sections: "0", mode: "liquidacion",
  }, "El enlace lleva la selección, sin datos bancarios, personales ni precios");
  const fallback = new URL(await instructions.getByRole("link", { name: /WhatsApp/ }).getAttribute("href"));
  assert.equal(fallback.hostname, "wa.me");
  assert.match(fallback.searchParams.get("text"), /7,000/);
  if (process.env.BFD_CAPTURES) {
    await mkdir(process.env.BFD_CAPTURES, { recursive: true });
    await instructions.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.screenshot({ path: join(process.env.BFD_CAPTURES, "03-entrada-spei.png") });
  }
  await instructions.getByRole("link", { name: /Llenar brief con SPEI/ }).click();
  await page.locator("#gb-details").filter({ hasText: "$7,000.00 MXN" }).waitFor();
  assert.equal(await page.locator("#gb-method").inputValue(), "transfer");
  assert.equal(await page.locator("#gb-payment").getAttribute("data-paid"), "false");
  assert.equal(page.url(), origin + "/gracias#briefing");
  await page.locator("#gb-idea").fill("Una tienda de café · borrador privado");
  await page.locator("#gb-saved").filter({ hasText: /Avance guardado/ }).waitFor();
  await page.goto(origin + "/crear-web#configurador");
  const resume = summary.getByRole("link", { name: "Retomar mi brief" });
  await resume.waitFor();
  assert.equal(await resume.getAttribute("href"), "/gracias#briefing");
  assert.doesNotMatch(await summary.innerText(), /borrador privado/);
  await resume.click();
  await page.getByRole("button", { name: "Retomar mi brief" }).click();
  await page.locator("#gb-details").filter({ hasText: "$7,000.00 MXN" }).waitFor();
  assert.equal(await page.locator("#gb-idea").inputValue(), "Una tienda de café · borrador privado");
  assert.equal(await page.locator("#gb-payment").getAttribute("data-paid"), "false");
  await page.goto(origin + "/beth");
  await reply.getByText(/Un solo pago/).waitFor();
  page.once("dialog", dialog => dialog.accept());
  await chat.getByRole("button", { name: "Borrar conversación" }).click();
  await chat.getByRole("link", { name: "Privacidad del chat" }).waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("bryanf_beth_chat_v1")), null);
  await page.reload();
  await input.waitFor();
  assert.equal(await chat.getByText(/Un solo pago/).count(), 0);

  // El servidor oculta el proveedor. El cliente solo recibe texto y acciones
  // o la indicación de continuar con el catálogo local.
  await ask("¿Cómo organizarías las fotos de una floristería? demo@example.org", /Agrupa las fotos/);
  assert.deepEqual(Object.keys(turns[0]).sort(), ["locale", "messages", "section"]);
  assert.match(turns[0].messages.at(-1).content, /\[correo\]/);
  assert.doesNotMatch(JSON.stringify(turns[0]), /demo@example/);
  assert.match(await reply.innerText(), /2,000 MXN/);
  assert.doesNotMatch(await reply.innerText(), /\[\[cotizar/);
  await reply.getByRole("button", { name: /Ver mi cotización/ }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/beth");
  await ask("¿Qué tonos elegirías para el catálogo floral?", /Puedo ayudarte a definir el alcance/);
  await ask("¿Qué tipografía usarías en el encabezado?", /Puedo ayudarte a definir el alcance/);
  assert.deepEqual(calls, ["/api/transfer", "/api/transfer", "/api/transfer", "/api/openai-chat", "/api/openai-chat"]);
  assert.deepEqual(errors, []);
  console.log("Beth ajustó el alcance, protegió los datos y pasó del chat simulado a la guía. Cotización, SPEI, acceso al borrador y borrado verificados.");
} finally {
  await browser.close();
}
