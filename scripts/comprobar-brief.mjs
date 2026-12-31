// node --import tsx scripts/comprobar-brief.mjs 3200
// El navegador solo obtiene recursos estáticos locales. Ejecutamos las rutas
// reales en este proceso con SDK, pagos y buzones aislados, incluso con .env.local.
import assert from "node:assert/strict";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { localTest } from "./navegador-local.mjs";

const port = Number(process.argv[2] ?? 3200);
const test = localTest(port);
const { origin } = test;
const captures = process.env.BFD_CAPTURES;
if (captures) for (const name of ["brief", "correos"]) await mkdir(join(captures, name), { recursive: true });

const owner = "bryan@example.test", beth = "beth@example.test", customer = "cliente@example.test";
const secret = "local-signing-key";
Object.assign(process.env, {
  VERCEL: "0", VERCEL_ENV: "development", TRUST_PROXY_IP: "1",
  STRIPE_SECRET: "test-fixture", STRIPE_WEBHOOK_SECRET: secret, MP_ACCESS_TOKEN: "test-fixture",
  MP_WEBHOOK_SECRET: "", BFD_TRANSFER_DETAILS: "", RESEND_API_KEY: "",
  GOOGLE_CLIENT_ID: "local-client", GOOGLE_CLIENT_SECRET: "local-fixture", GOOGLE_REFRESH_TOKEN: "local-test",
  GOOGLE_SENDER_EMAIL: "estudio@example.test", GOOGLE_NOTIFICATION_EMAIL: owner, BETH_NOTIFICATION_EMAIL: beth,
  SITE_URL: "https://www.bryanfdesign.com",
});

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const Stripe = require("stripe");
const { Payment, Preference } = require("mercadopago");
const stripe = new Stripe("test-fixture");
const session = {
  id: "cs_test_LocalFixtureDEMO0001", payment_status: "paid",
  payment_intent: "pi_DEMO_0001", customer_details: { name: "Lucía Ejemplo", email: customer, phone: "+52 55 0000 0000" },
};
const market = {
  id: 99000002, status: "approved",
  payment_type_id: "debit_card", payment_method_id: "visa", date_approved: "2026-12-31T18:05:00Z",
  payer: { email: customer, first_name: "Lucía", last_name: "Ejemplo", phone: { area_code: "55", number: "00000000" } },
};
// El proveedor simulado devuelve la misma moneda, importe, metadatos y URL
// de retorno que recibió de la aplicación. No hay un segundo cotizador.
let stripeReturn, marketReturn;
Object.getPrototypeOf(stripe.checkout.sessions).create = async params => {
  const price = params.line_items[0].price_data;
  Object.assign(session, { amount_total: price.unit_amount, currency: price.currency, metadata: params.metadata });
  stripeReturn = new URL(params.success_url.replace("{CHECKOUT_SESSION_ID}", session.id));
  return { id: session.id, url: "https://stripe.example.test/" };
};
Preference.prototype.create = async ({ body }) => {
  const { unit_price, currency_id } = body.items[0];
  Object.assign(market, { transaction_amount: unit_price, currency_id,
    external_reference: body.external_reference, metadata: body.metadata });
  marketReturn = new URL(body.back_urls.success);
  marketReturn.searchParams.set("external_reference", body.external_reference);
  marketReturn.searchParams.set("payment_id", String(market.id));
  return { id: "mock", init_point: "https://mp.example.test/" };
};
Object.getPrototypeOf(stripe.checkout.sessions).retrieve = async id => {
  if (id !== session.id) throw Error("Referencia desconocida");
  return session;
};
Payment.prototype.get = async ({ id }) => {
  assert.equal(String(id), String(market.id));
  return market;
};

const outbox = [], problems = [];
let failOnce;
globalThis.fetch = async (url, options) => {
  if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "local", expires_in: 3600 });
  if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
    const raw = Buffer.from(JSON.parse(options.body).raw, "base64url").toString();
    const to = raw.match(/^To: (.+)$/m)?.[1];
    assert([owner, beth, customer].includes(to));
    if (to === failOnce) {
      failOnce = null;
      return Response.json({ error: { message: "simulado" } }, { status: 503 });
    }
    const part = mime => Buffer.from(raw.split("Content-Type: " + mime + ";")[1]
      .split("\r\n\r\n")[1].split("\r\n--")[0], "base64").toString();
    outbox.push({ to, html: part("text/html"), text: part("text/plain"), raw });
    return Response.json({ id: "mock-" + outbox.length });
  }
  if (String(url).startsWith("https://api.mercadopago.com/v1/payments/search?")) {
    assert.equal(new URL(url).searchParams.get("external_reference"), market.external_reference);
    return Response.json({ results: [market] });
  }
  problems.push("Red inesperada");
  throw Error("Red bloqueada");
};

const routes = new Map(["stripe-checkout", "mercadopago", "stripe-webhook", "mercadopago-webhook",
  "transfer", "onboarding-submit", "payment-status"]
  .map(name => ["/api/" + name, require("../app/api/" + name + "/route.ts").POST]));
function post(path, body, extra = {}) {
  return routes.get(path)(new NextRequest(origin + path, {
    method: "POST", headers: { origin, host: new URL(origin).host, "content-type": "application/json",
      "x-real-ip": "192.0.2.206", ...extra }, body: JSON.stringify(body),
  }));
}

const browser = await test.launch();
const context = await browser.newContext({
  locale: "es-MX", timezoneId: "America/Mexico_City", viewport: { width: 390, height: 844 },
  reducedMotion: "reduce", serviceWorkers: "block", isMobile: true, hasTouch: true,
});
const submissions = [];
await context.route("**/*", async route => {
  const request = route.request();
  const url = new URL(request.url());
  if (url.origin !== origin) return route.fulfill({ status: 204 });
  if (request.method() === "GET" && !url.pathname.startsWith("/api/")) return test.asset(route);
  if (request.method() !== "POST" || !["/api/payment-status", "/api/onboarding-submit", "/api/transfer"].includes(url.pathname)) {
    problems.push(url.pathname);
    return route.fulfill({ status: 400 });
  }
  const data = request.postDataJSON();
  if (url.pathname === "/api/onboarding-submit") submissions.push(data);
  const res = await post(url.pathname, data);
  const json = await res.json();
  assert.doesNotMatch(JSON.stringify(json), /@example\.test|Lucía|clabe|cuenta|cs_test/i);
  return route.fulfill({ status: res.status, json });
});

const page = await context.newPage();
page.setDefaultTimeout(7000);
page.on("pageerror", error => problems.push(error.message));
page.on("popup", () => problems.push("Ventana inesperada"));
const form = page.locator("#graciasBriefForm");
const submit = page.locator("#graciasSubmitBtn");
const status = page.locator("#graciasStatus");
const method = page.locator("#gb-method");
const drafts = () => page.evaluate(() => Object.keys(localStorage)
  .filter(key => key.startsWith("bfd-brief-v1:")).map(key => JSON.parse(localStorage.getItem(key))));
const resume = page.getByRole("button", { name: "Retomar mi brief" });
const waitState = async value => page.locator("#graciasStatus[data-state=" + value + "]").waitFor();
const go = async params => {
  await page.goto(origin + "/gracias?" + params + "#briefing", { waitUntil: "load" });
  await form.waitFor();
  assert.equal(new URL(page.url()).search, "");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
};

async function capture(name, locator = form) {
  if (!captures) return;
  // En una captura vertical, el encabezado fijo no debe tapar las respuestas.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.evaluate(() => document.fonts.ready);
  const { x, y, width, height } = await locator.boundingBox();
  await page.screenshot({ path: join(captures, "brief", name + ".png"), animations: "disabled",
    fullPage: true, clip: { x: x - 10, y: y - 10, width: width + 20, height: height + 20 } });
}
const answers = {
  name: "Lucía Ejemplo", business: "Café Nube · DEMO", phone: "+52 55 0000 0000", email: customer,
  idea: "Vendemos café de Chiapas. Queremos que los clientes puedan elegir el molido y comprar en línea.",
  goal: "Recibir pedidos desde el celular", sections: "Inicio, tienda, nuestra historia y contacto",
  refs: "https://cafe.example.test", notes: "Incluir entrega local y recolección en tienda.",
};
async function fill() {
  for (const [key, text] of Object.entries(answers)) await page.locator("#gb-" + key).fill(text);
  for (const [key, value] of Object.entries({ type: "ecommerce", style: "light-clean", deadline: "1month", materials: "partial" })) {
    await page.locator("#gb-" + key).selectOption(value);
  }
}

async function verifyCopies(name, expected, receipt = false) {
  assert.deepEqual(outbox.map(m => m.to).sort(), [beth, owner, customer].sort());
  const team = outbox.find(m => m.to === owner);
  const copy = outbox.find(m => m.to === customer);
  assert.equal(outbox.find(m => m.to === beth).html, team.html);
  for (const m of outbox) {
    assert.equal(m.raw.includes('attachment; filename="brief-1.pdf"'), receipt && m !== copy);
    for (const text of expected) assert(m.html.includes(text) && m.text.includes(text), text);
    assert.doesNotMatch(m.html + m.text, /cs_test|bryan@|beth@/i);
  }
  assert.doesNotMatch(copy.raw + copy.html, /bryan@|beth@|Registra (este|el)|Actualiza el panel/i);
  for (const target of ["https://wa.me/525663012505", "bryanf@bryanfdesign.com", "Gracias, Lucía."]) {
    assert(copy.html.includes(target) && copy.text.includes(target), target);
  }
  assert.match(copy.html, /alt="BryanF Design"/);
  assert.match(team.html, /Para el equipo/);
  assert.match(team.raw, /^Reply-To: cliente@example.test$/m);
  assert.match(copy.raw, /^Reply-To: estudio@example.test$/m);
  if (captures) {
    const preview = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const assets = new Map();
    for (const file of ["logo-light.png", "firma/v03/orbita.png"]) {
      assets.set("https://www.bryanfdesign.com/img/brand/" + file, await readFile(new URL("../public/img/brand/" + file, import.meta.url)));
    }
    await preview.route("**/*", r => r.abort());
    for (const [role, mail] of [["equipo", team], ["cliente", copy]]) {
      const file = join(captures, "correos", name + "-" + role);
      // En los ejemplos el botón conserva su aspecto, sin abrir la página real.
      const html = mail.html.replace(/ href="[^"]*"/g, "");
      // Muestras autónomas, sin rastreadores ni imágenes solicitadas a producción.
      let offline = html;
      for (const [url, image] of assets) offline = offline.replace(url, "data:image/png;base64," + image.toString("base64"));
      await writeFile(file + ".html", offline);
      await writeFile(file + ".txt", mail.text.replace(/https:\/\/www\.bryanfdesign\.com\/gracias\S+/g, "[enlace desactivado]"));
      for (const width of [320, 600, 390]) {
        await preview.setViewportSize({ width, height: 844 });
        await preview.setContent(width === 320 ? html : offline);
        assert.equal(await preview.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        assert.equal(await preview.evaluate(() => [...document.images].every(img => img.naturalWidth > 0)), width !== 320);
        if (role === "cliente") assert.match(await preview.locator("body").innerText(), /bryanf@bryanfdesign.com/);
      }
      await preview.screenshot({ path: file + ".png", fullPage: true });
    }
    await preview.close();
  }
  console.log(name, "· 3 mensajes MIME, HTML y texto, copias privadas y adjuntos correctos.");
  outbox.length = 0;
  return copy.html;
}

try {
  const selection = { planId: "full", moduleIds: ["ecommerce"], sections: 0 };
  const order = await post("/api/stripe-checkout", { selection, modalidad: "anticipo", currency: "MXN" });
  assert.equal(order.status, 200);
  assert.equal(stripeReturn.pathname, "/gracias");
  const event = { type: "checkout.session.completed", id: "evt_fixture", created: 1798740000, data: { object: session } };
  const signature = stripe.webhooks.generateTestHeaderString({ payload: JSON.stringify(event), secret });
  assert.equal((await post("/api/stripe-webhook", event, { "stripe-signature": signature })).status, 200);
  const receipt = await verifyCopies("01-compra", ["Lucía Ejemplo", "$3,500.00 MXN", "$7,000.00 MXN", "Anticipo", "BF-DEMO0001"]);
  const link = new URL(receipt.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
  assert.equal(link.pathname + link.hash, "/gracias#briefing");
  await go(link.search.slice(1));
  await page.getByText("Folio indicado · BF-DEMO0001", { exact: true }).waitFor();
  assert.equal(await page.locator("#gb-payment").getAttribute("data-paid"), "false");

  stripeReturn.searchParams.set("value", "1");
  await page.goto(origin + stripeReturn.pathname + stripeReturn.search);
  await page.locator("#gb-payment[data-paid=true]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.match(await page.locator("h1").innerText(), /confiar en nosotros/i);
  await page.locator('.welcome-chat[href^="https://wa.me/525663012505"]').waitFor();
  if (captures) await page.screenshot({ path: join(captures, "brief", "00-gracias.png") });
  await page.getByRole("link", { name: /Ir al briefing/ }).click();
  assert.equal(page.url(), origin + "/gracias#briefing");
  await page.locator("#gb-details").filter({ hasText: "$3,500.00 MXN" }).waitFor();
  assert.equal(await method.isDisabled(), true);
  assert.equal(await page.locator("#paymentStep").innerText(), "✓\nPagado");
  await page.locator("#gb-name").fill(answers.name);
  await page.locator("#gb-business").fill(answers.business);
  await page.locator("#gb-idea").fill(answers.idea);
  await page.waitForFunction(() => document.getElementById("gb-progress").value === 3);
  await page.locator("#gb-idea").evaluate(el => el.setSelectionRange(12, 12));
  await page.reload();
  await page.locator("#gb-payment[data-paid=true]").waitFor();
  assert.equal((await drafts()).length, 1);
  assert.doesNotMatch(JSON.stringify(await drafts()), /cs_test|paymentRef|payment_status|amount|3,500|session_id|paid/i);
  await resume.waitFor();
  assert.equal(await page.locator("#gb-name").inputValue(), "", "El borrador no se revela hasta retomarlo");
  if (captures) {
    await page.locator("#briefing").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
    await page.screenshot({ path: join(captures, "brief", "06-retomar.png") });
  }
  await resume.press("Enter");
  assert.equal(await page.locator("#gb-idea").inputValue(), answers.idea);
  assert.equal(await page.locator("#gb-name").inputValue(), answers.name);
  assert.equal(await page.evaluate(() => document.activeElement.id), "gb-idea");
  assert.equal(await page.locator("#gb-idea").evaluate(el => el.selectionStart), 12);
  assert.equal(await page.locator("#gb-progress").evaluate(el => el.value), 3);
  if (captures) await page.screenshot({ path: join(captures, "brief", "07-recuperado.png") });
  await fill();
  await page.locator("#gb-email").fill("sin-arroba");
  await submit.click();
  assert.equal(await page.locator("#gb-email:invalid").count(), 1);
  assert.equal(submissions.length, 0);
  await page.locator("#gb-email").fill(customer);
  await capture("02-brief-completo", page.locator(".gracias-form-wrap"));
  await page.locator(".gf-chapter").first().evaluate(el => el.scrollIntoView({ behavior: "instant", block: "start" }));
  if (captures) await page.screenshot({ path: join(captures, "brief", "01-entrada.png") });
  await submit.click();
  await waitState("success");
  assert(await submit.isDisabled());
  assert.deepEqual(await drafts(), []);
  assert.equal(await page.locator("#reviewStep").getAttribute("aria-current"), "step");
  assert.match(await status.innerText(), /Enviamos una copia a cliente@example.test/);
  await capture("02-brief-enviado", status);
  const details = [...Object.values(answers), "Tienda en línea (e-commerce)", "Limpio y minimalista", "En 1 mes", "Tengo parte del material"];
  await verifyCopies("02-brief", [...details, "BF-DEMO0001", "Pago confirmado por la pasarela", "$3,500.00 MXN"]);

  // Playwright solo imprime PDF con Chromium. El formulario sigue en el motor elegido.
  const printer = browser.browserType().name() === "webkit" ? await test.launchChromium() : browser;
  const pdf = await printer.newPage();
  await pdf.setContent("<h1>Demostración sin valor</h1><p>Archivo de prueba. Sin transferencia ni datos bancarios.</p>");
  const buffer = await pdf.pdf();
  await pdf.close();
  if (printer !== browser) await printer.close();
  await page.setViewportSize({ width: 1280, height: 950 });
  await go("provider=transfer&plan=full&modules=ecommerce&sections=0&mode=liquidacion&value=1");
  await page.locator("#gb-details").filter({ hasText: "$7,000.00 MXN" }).waitFor();
  assert.equal(await method.inputValue(), "transfer");
  assert.equal(await page.locator("#gb-payment").getAttribute("data-paid"), "false");
  await fill();
  const file = page.locator("#gb-receipt");
  await file.setInputFiles({ name: "exceso.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(3 * 1024 * 1024 + 1) });
  await submit.click();
  await waitState("error");
  assert.match(await status.innerText(), /3 MB/);
  assert.equal(submissions.length, 1);
  assert.doesNotMatch(JSON.stringify(await drafts()), /exceso|pdf|base64|attachment|payable|clabe|7,000/i);
  // Cerrar la página y abrir /gracias sin la URL original de la transferencia.
  await go("");
  await resume.click();
  await page.locator("#gb-details").filter({ hasText: "$7,000.00 MXN" }).waitFor();
  assert.equal(await file.evaluate(input => input.files.length), 0);
  assert.equal(await method.inputValue(), "transfer");
  assert.match(await page.locator("#gb-saved").innerText(), /vuelve a adjuntarlo/);
  assert.equal(await page.locator("#gb-style").inputValue(), "light-clean");
  await file.setInputFiles({ name: "muestra-sin-valor.pdf", mimeType: "application/pdf", buffer });
  await submit.click();
  await waitState("success");
  assert.match(await status.innerText(), /SPEI queda pendiente/);
  await capture("03-spei-escritorio");
  await verifyCopies("03-spei", [...details, "Pendiente de verificación bancaria", "Pago completo", "$7,000.00 MXN", "brief-1.pdf"], true);

  const preference = await post("/api/mercadopago", {
    selection: { planId: "landing", moduleIds: [], sections: 0 }, modalidad: "liquidacion", currency: "MXN",
  });
  assert.equal(preference.status, 200);
  assert.equal(marketReturn.pathname, "/gracias");
  assert.equal((await post("/api/mercadopago-webhook", { type: "payment", data: { id: market.id } })).status, 200);
  await verifyCopies("04-mercadopago", ["$2,000.00 MXN", "Mercado Pago · Tarjeta de débito · VISA", "BF-99000002"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await go(marketReturn.search.slice(1));
  await page.locator("#gb-payment[data-paid=true]").waitFor();
  assert.match(await page.locator("#gb-details").innerText(), /2,000\.00 MXN/);
  assert.equal(outbox.length, 0);
  await go("provider=stripe&status=cancel");
  await page.locator("#gb-state").filter({ hasText: "Pago no completado" }).waitFor();
  await go("provider=stripe&status=success&value=20000");
  assert.equal(await page.locator("#gb-payment").getAttribute("data-paid"), "false");
  await method.selectOption("transfer");
  await fill();
  failOnce = customer;
  await submit.click();
  await waitState("pending");
  assert.match(await status.innerText(), /La copia para tu correo está pendiente/);
  assert.equal(await submit.isEnabled(), true);
  assert.equal(outbox.length, 2);
  await capture("05-copia-pendiente", status);
  await submit.click();
  await waitState("success");
  assert.deepEqual(submissions[2], submissions[3]);
  assert.deepEqual(outbox.map(m => m.to).sort(), [beth, owner, customer].sort());
  assert.deepEqual(await drafts(), []);
  await go("");
  await page.locator("#gb-name").fill(answers.name);
  await page.locator("#gb-remember").uncheck();
  await page.reload();
  assert.deepEqual(await drafts(), []);
  assert.equal(await page.locator("#gb-remember").isChecked(), false);
  await page.locator("#gb-remember").check();
  await page.locator("#gb-business").fill("Eliminar");
  await page.reload();
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#gb-delete").click();
  assert.deepEqual(await drafts(), []);
  await page.evaluate(() => {
    localStorage.setItem("bfd-brief-v1:vencido", JSON.stringify({ time: Date.now() - 7 * 86400000, answers: {fullName: "Vencido"} }));
    localStorage.setItem("bfd-brief-v1:incompleto", "{");
  });
  await page.reload();
  assert.equal(await resume.count(), 0);
  assert.deepEqual(await drafts(), []);
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw Error("Bloqueado"); } }));
  await page.reload();
  await page.locator("#gb-saved").filter({ hasText: /No pudimos guardar/ }).waitFor();
  await fill();
  assert.equal(await submit.isEnabled(), true);
  assert.equal(await page.locator("#gb-progress").evaluate(el => el.value), 5);
  console.log("Borrador por teclado, progreso, privacidad, SPEI sin adjunto guardado, caducidad, borrado y almacenamiento bloqueado correctos.");
  assert.deepEqual(problems, []);
  console.log("Compra, regreso, brief, SPEI, archivo, cancelación, importe falso y reintento de copia verificados. Cero envíos externos.");
} finally {
  await browser.close();
}
