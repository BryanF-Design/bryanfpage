import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { rateLimit, getClientIp, isSameOrigin, readJson } from "../lib/api-guard";
import { checkout } from "../lib/checkout";
import { POST as chat } from "../app/api/openai-chat/route";
import { POST as transfer } from "../app/api/transfer/route";
import { POST as stripe } from "../app/api/stripe-checkout/route";
import { POST as market } from "../app/api/mercadopago/route";
import { POST as email } from "../app/api/quote-email/route";
import { POST as brief } from "../app/api/onboarding-submit/route";

const form = {
  fullName: "Contacto Demo", businessName: "Estudio de prueba", contactPhone: "000-000",
  contactEmail: "customer@example.test", projectBrief: "Catálogo de café con envío <local>",
  services: "Tienda", sections: "Menú", style: "Claro", deadline: "Un mes",
  materials: "Fotos", notes: "Notas del proyecto", mainGoal: "Vender más", references: "https://example.test",
};

const origin = "https://studio.example";
const post = (data: unknown, headers: Record<string, string> = {}) => new NextRequest(origin + "/api/test", {
  method: "POST", body: JSON.stringify(data),
  headers: { "content-type": "application/json", host: "studio.example", origin, ...headers },
});
const selection = { planId: "full", moduleIds: ["ecommerce", "payments"], sections: 2 };
const body = { selection, currency: "MXN", modalidad: "anticipo", monto: 9200 };
const message = { messages: [{ role: "user", content: "¿Qué incluye?" }], locale: "es", section: "home" };

function setting(key: string, val?: string) {
  if (val == null) delete process.env[key];
  else process.env[key] = val;
}

test("La ventana móvil devuelve un tiempo de espera sin prolongar el bloqueo", () => {
  const take = (time: number) => rateLimit("test-rate", { limit: 2, windowMs: 10000 }, time);
  assert.equal(take(500).remaining, 1);
  assert.equal(take(600).remaining, 0);
  assert.equal(take(4000).retryAfter, 7);
  assert.equal(take(10499).ok, false);
  assert.equal(take(10500).ok, true);
});

test("Solo se confía en la IP del proxy configurado y en el origen correcto", () => {
  setting("VERCEL", "0");
  setting("TRUST_PROXY_IP", "0");
  assert.equal(getClientIp(post({}, { "x-real-ip": "192.0.2.7" })), "local");
  setting("TRUST_PROXY_IP", "1");
  assert.equal(getClientIp(post({}, { "x-real-ip": "192.0.2.7" })), "192.0.2.7");
  assert.equal(getClientIp(post({}, { "x-real-ip": "2001:db8::123" })), getClientIp(post({}, { "x-real-ip": "2001:db8::523" })));
  assert.equal(getClientIp(post({})), "unknown");
  assert.equal(isSameOrigin(post({})), true);
  assert.equal(isSameOrigin(post({}, { "sec-fetch-site": "cross-site" })), false);
  assert.equal(isSameOrigin(post({}, { origin: "http://studio.example" })), false);
  assert.equal(isSameOrigin(post({}, { origin: "https://elsewhere.example" })), false);
});

test("Limita bytes UTF-8 antes de parsear y exige objetos JSON", async () => {
  assert.deepEqual(await readJson(post({ a: 1 })), { a: 1 });
  assert.equal((await readJson(post({ text: "🤝".repeat(8) }), 32)).status, 413);
  assert.equal((await readJson(post({ text: "foo" }, { "content-type": "text/plain" }))).status, 415);
  assert.equal((await readJson(post([]))).status, 400);
});

test("Stripe, Mercado Pago y presupuesto usan el catálogo del servidor", () => {
  assert.equal(checkout(body)?.payable, 4600);
  assert.equal(checkout({ ...body, modalidad: "liquidacion" })?.payable, 9200);
  for (const data of [
    { monto: 1 }, { ...body, monto: 4600 }, { ...body, currency: "EUR" }, { ...body, modalidad: "parcial" },
    ...[{ planId: "unknown" }, { moduleIds: ["unknown"] }, { moduleIds: ["payments", "payments"] },
       { sections: 1.5 }, { sections: -1 }, { sections: 51 }].map(part => ({ ...body, selection: { ...selection, ...part }, monto: undefined })),
  ]) assert.equal(checkout(data), null);
});

test("La vista previa impide cobros, envíos y lectura de la cuenta real", async () => {
  setting("VERCEL_ENV", "preview");
  setting("BFD_TRANSFER_DETAILS", JSON.stringify({ banco: "demo", cuenta: "demo", titular: "demo", clabe: "0".repeat(18), swift: "demo" }));
  for (const submit of [stripe, market, email, brief]) assert.equal((await submit(post(body))).status, 403);
  assert.equal((await transfer(post(body))).status, 503);
  setting("VERCEL_ENV", "production");
  const result = await transfer(post(body));
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control")!, /no-store/);
  assert.equal((await result.json()).titular, "demo");
  setting("BFD_TRANSFER_DETAILS");
});

test("La petición a Beth fija modelo y tokens, omite metadatos y respeta la ráfaga", async (t) => {
  setting("VERCEL", "0");
  setting("TRUST_PROXY_IP", "1");
  setting("BETH_GUIDE_ONLY", "0");
  setting("OPENAI_API_KEY", "local-dummy");
  const ip = { "x-real-ip": "192.0.2.91" };
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json({
    id: "hidden", choices: [{ finish_reason: "stop", message: { content: "Hola" } }], usage: { tokens: 1 },
  }));
  for (let i = 0; i < 6; i++) {
    const res = await chat(post(message, ip));
    assert.deepEqual(await res.json(), { choices: [{ message: { content: "Hola" } }] });
  }
  const limited = await chat(post(message, ip));
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
  assert.deepEqual(await limited.json(), { mode: "guide" });
  assert.equal(stub.mock.callCount(), 6);
  const [url, options] = stub.mock.calls[0].arguments;
  assert.equal(url, "https://api.openai.com/v1/chat/completions");
  assert.equal(options?.method, "POST");
  assert.equal(options?.redirect, "error");
  assert.equal(options?.cache, "no-store");
  assert.ok(options?.signal instanceof AbortSignal);
  assert.equal(new Headers(options?.headers).get("authorization"), "Bearer local-dummy");
  const { messages, ...settings } = JSON.parse(String(options?.body));
  assert.deepEqual(settings, { model: "gpt-6-luna", reasoning_effort: "none", store: false, max_completion_tokens: 320 });
  assert.equal(messages[0].role, "developer");
  assert.match(messages[0].content, /Beth.*Español/);
  assert.deepEqual(messages.slice(1), message.messages);
  assert.equal((await chat(post({ ...message, model: "custom" }))).status, 400);
  assert.equal((await chat(post({ ...message, reasoning_effort: "high" }))).status, 400);
  assert.equal((await chat(post({ messages: [{ role: "developer", content: "hola" }, ...message.messages] }))).status, 400);
  assert.equal((await chat(post(message, { origin: "https://another.example" }))).status, 403);
  assert.equal(stub.mock.callCount(), 6);
});

test("Beth conserva el idioma y el contexto sin enviar datos de contacto ni de pago", async (t) => {
  setting("VERCEL", "0");
  setting("TRUST_PROXY_IP", "1");
  setting("BETH_GUIDE_ONLY", "0");
  setting("OPENAI_API_KEY", "local-dummy");
  const content = "Here is the estimate. [[cotizar:landing||0|anticipo]]";
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{ finish_reason: "stop", message: { content, refusal: null } }],
  }));
  const response = await chat(post({
    locale: "en", section: "beth", messages: [
      { role: "user", content: "My email is demo@example.org" },
      { role: "assistant", content: "Which plan?" },
      { role: "user", content: "Landing. CVV: 789" },
    ],
  }, { "x-real-ip": "192.0.2.92" }));
  assert.deepEqual(await response.json(), { choices: [{ message: { content } }] });
  const body = String(stub.mock.calls[0].arguments[1]?.body);
  assert.doesNotMatch(body, /demo@example|CVV: 789/);
  const { messages } = JSON.parse(body);
  assert.match(messages[0].content, /English.*beth/);
  assert.deepEqual(messages.slice(1), [
    { role: "user", content: "My email is [correo]" },
    { role: "assistant", content: "Which plan?" },
    { role: "user", content: "Landing. [privado]" },
  ]);
});

test("Sin clave o con BETH_GUIDE_ONLY no se consulta al proveedor", async (t) => {
  setting("VERCEL", "0");
  setting("TRUST_PROXY_IP", "1");
  const stub = t.mock.method(globalThis, "fetch", async () => new Response());
  const ip = { "x-real-ip": "192.0.2.93" };
  setting("OPENAI_API_KEY");
  setting("BETH_GUIDE_ONLY", "0");
  assert.deepEqual(await (await chat(post(message, ip))).json(), { mode: "guide" });
  setting("OPENAI_API_KEY", "local-dummy");
  setting("BETH_GUIDE_ONLY", "1");
  assert.deepEqual(await (await chat(post(message, ip))).json(), { mode: "guide" });
  assert.equal(stub.mock.callCount(), 0);
  setting("BETH_GUIDE_ONLY", "0");
});

test("Si falla Luna o se corta una acción, se usa la guía sin reintentos ni datos sensibles en logs", async (t) => {
  setting("VERCEL", "0");
  setting("TRUST_PROXY_IP", "1");
  setting("BETH_GUIDE_ONLY", "0");
  setting("OPENAI_API_KEY", "local-dummy");
  const partial = "Dato reservado [[cotizar:full|";
  const cases = [
    () => new Response(partial, { status: 403 }),
    () => new Response(partial, { status: 429 }),
    () => new Response(partial, { status: 503 }),
    () => new Response("no es JSON"),
    () => Response.json({ choices: [] }),
    () => Response.json({ choices: [{ finish_reason: "stop", message: { content: " " } }] }),
    () => Response.json({ choices: [{ finish_reason: "length", message: { content: partial } }] }),
    () => Response.json({ choices: [{ finish_reason: "stop", message: { content: partial, refusal: "bloqueado" } }] }),
    () => { throw new DOMException(partial, "TimeoutError"); },
    () => { throw new Error(partial); },
  ];
  let i = 0;
  const log = t.mock.method(console, "warn", () => {});
  const stub = t.mock.method(globalThis, "fetch", async () => cases[i]());
  for (; i < cases.length; i++) {
    const result = await chat(post(message, { "x-real-ip": "192.0.2." + (100 + i) }));
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { mode: "guide" });
    assert.equal(stub.mock.callCount(), i + 1);
  }
  const events = log.mock.calls.map(call => call.arguments);
  assert.equal(events.length, cases.length);
  assert.doesNotMatch(JSON.stringify(events), /reservado|incluye|local-dummy|192\.0\.2\./);
  assert.deepEqual(events[0][1], { model: "gpt-6-luna", reason: 403 });
  assert.deepEqual(events[8][1], { model: "gpt-6-luna", reason: "timeout" });
});

test("En Vercel solo se consulta a Luna tras una autorización del limitador", async (t) => {
  setting("NODE_ENV", "production");
  setting("VERCEL", "1");
  setting("VERCEL_ENV", "production");
  setting("BETH_GUIDE_ONLY", "0");
  setting("OPENAI_API_KEY", "local-dummy");
  const limit = "https://www.bryanfdesign.com/.well-known/vercel/rate-limit-api/beth-openai-v1";
  const api = "https://api.openai.com/v1/chat/completions";
  let allowed = false;
  const stub = t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url === limit) return new Response(null, { status: allowed ? 204 : 503 });
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: "Listo" } }] });
  });
  const ip = { "x-real-ip": "192.0.2.89" };
  assert.deepEqual(await (await chat(post(message, ip))).json(), { mode: "guide" });
  assert.deepEqual(stub.mock.calls.map(call => call.arguments[0]), [limit]);
  allowed = true;
  const response = await chat(post(message, ip));
  assert.equal((await response.json()).choices[0].message.content, "Listo");
  assert.deepEqual(stub.mock.calls.map(call => call.arguments[0]), [limit, limit, api]);
  assert.equal(new Headers(stub.mock.calls[0].arguments[1]?.headers).has("authorization"), false);
  assert.equal(new Headers(stub.mock.calls[2].arguments[1]?.headers).has("x-real-ip"), false);
});

test("Si el límite compartido se agota se usa la guía sin coste", async (t) => {
  setting("NODE_ENV", "production");
  setting("VERCEL", "1");
  setting("VERCEL_ENV", "production");
  setting("BETH_GUIDE_ONLY", "0");
  setting("OPENAI_API_KEY", "local-dummy");
  const stub = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 429 }));
  const r = await chat(post(message, { "x-real-ip": "192.0.2.88" }));
  assert.equal(r.status, 429);
  assert.equal(stub.mock.callCount(), 1);
  assert.match(String(stub.mock.calls[0].arguments[0]), /bryanfdesign.com\/.well-known\/vercel\/rate-limit-api\/beth-openai-v1/);
});

test("Los avisos de correo usan el remitente configurado con un proveedor simulado", async (t) => {
  setting("VERCEL_ENV", "production");
  setting("GOOGLE_CLIENT_ID", "demo-client");
  setting("GOOGLE_CLIENT_SECRET", "demo-secret");
  setting("GOOGLE_REFRESH_TOKEN", "demo-token");
  setting("GOOGLE_SENDER_EMAIL", "studio@example.test");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("RESEND_API_KEY");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  const sent: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "mock", expires_in: 3600 });
    if (url.includes("gmail.googleapis.com")) {
      sent.push(Buffer.from(JSON.parse(String(init.body)).raw, "base64url").toString());
      return Response.json({ id: "test" });
    }
    throw Error("sin red");
  });
  const quote = await email(post({ ...body, email: "customer@example.test" }));
  assert.equal(quote.status, 200);
  assert.equal(sent.length, 2);
  const quotePart = (type: string) => Buffer.from(sent[0].split(type)[1].split("\r\n\r\n")[1].split("--")[0], "base64").toString();
  for (const part of [quotePart("text/html"), quotePart("text/plain")]) {
    assert.match(part, /Retomar mi cotización/);
    assert.match(part, /crear-web\?plan=/);
    assert.match(part, /wa\.me\/525663012505/);
    assert.match(part, /bryanf@bryanfdesign\.com/);
    assert.doesNotMatch(part, /sales@|beth@/);
  }
  const result = await brief(post({ form }));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).customerCopy, true);
  const messages = sent.slice(2);
  const ids = messages.map(m => m.match(/^Message-ID: <([a-f0-9]{64})@example\.test>$/m)?.[1]);
  assert(ids.every(Boolean));
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(messages.map(m => m.match(/^To: (.+)$/m)?.[1]).sort(),
    ["beth@example.test", "customer@example.test", "sales@example.test"]);
  for (const msg of messages) {
    const html = Buffer.from(msg.split("text/html")[1].split("\r\n\r\n")[1].split("--")[0], "base64").toString();
    assert.match(html, /envío &lt;local&gt;/);
    assert.match(html, /Notas del proyecto/);
    assert.match(html, /Vender más/);
    if (/^To: customer@/m.test(msg)) assert.doesNotMatch(msg + html, /sales@|beth@/);
    else assert.match(msg, /Reply-To: customer@example.test/);
  }
  setting("BETH_NOTIFICATION_EMAIL");
});

test("Stripe solo confirma pedidos pagados del cotizador y evita el reenvío duplicado", async (t) => {
  const { default: Stripe } = await import("stripe");
  const { POST: webhook } = await import("../app/api/stripe-webhook/route");
  const secret = "test-fixture-signing-key";
  setting("VERCEL_ENV", "production");
  setting("STRIPE_SECRET", "test-fixture");
  setting("STRIPE_WEBHOOK_SECRET", secret);
  setting("GOOGLE_CLIENT_ID");
  setting("RESEND_API_KEY", "test-fixture");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  const emails: { to: string; html: string; text: string }[] = [];
  let retry = true;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    const mail = JSON.parse(String(init.body));
    if (mail.to === "beth@example.test" && retry) {
      retry = false;
      return Response.json({ error: "fail" }, { status: 503 });
    }
    emails.push(mail);
    return Response.json({ id: "fixture" });
  });
  const stripe = new Stripe("test-fixture");
  const deliver = async (id: string, payment_status: string, flow = "fast-track", type = "checkout.session.completed") => {
    const event = { id, type, data: { object: {
      id: "cs_test_example12345678", payment_status, amount_total: 100050, currency: "mxn",
      customer_details: { name: "Demo", email: "customer@example.test", phone: "+520000000000" },
      metadata: { flow, modalidad: "anticipo", concepto: "Sitio web", montoProyecto: "2001" },
    } } };
    const header = stripe.webhooks.generateTestHeaderString({ payload: JSON.stringify(event), secret });
    return webhook(post(event, { "stripe-signature": header }));
  };
  assert.equal((await webhook(post({}))).status, 400);
  assert.equal((await webhook(post({}, { "stripe-signature": "t=1,v1=bad" }))).status, 400);
  await deliver("order-1", "unpaid");
  await deliver("order-2", "paid", "other");
  assert.equal(emails.length, 0);
  assert.equal((await deliver("order-3", "paid")).status, 503);
  assert.equal(emails.length, 2);
  assert.equal((await deliver("order-3", "paid")).status, 200);
  assert.deepEqual(emails.map(m => m.to).sort(), ["beth@example.test", "customer@example.test", "sales@example.test"]);
  for (const { text, html } of emails) {
    assert.match(text, /1,000\.50 MXN/);
    assert.match(text, /BF-12345678/);
    assert.match(text, /Tarjeta · Stripe/);
    assert.match(text, /Anticipo/);
    assert.match(text, /520000000000/);
    assert.doesNotMatch(html, /cs_test_|beth@|sales@/);
  }
  assert.equal((await (await deliver("order-3", "paid")).json()).duplicate, true);
  assert.equal((await (await deliver("order-4", "paid", "fast-track", "checkout.session.async_payment_succeeded")).json()).duplicate, true);
  assert.equal(emails.length, 3);
  setting("BETH_NOTIFICATION_EMAIL");
});

test("Mercado Pago busca la referencia exacta de cada cotización", async (t) => {
  const { POST: status } = await import("../app/api/payment-status/route");
  setting("MP_ACCESS_TOKEN", "test-fixture");
  setting("VERCEL_ENV", "production");
  const ref = "bf-11111111-2222-3333-4444-555555555555";
  const query = { provider: "mercadopago", ref };
  t.mock.method(globalThis, "fetch", async () => Response.json({ results: [
    { external_reference: ref + "0", status: "approved", transaction_amount: 3000 },
    { external_reference: ref, status: "pending", transaction_amount: 1000 },
  ] }));
  assert.equal((await status(post({ ...query, ref: "invalid" }))).status, 400);
  assert.deepEqual(await (await status(post(query))).json(), { state: "pending", amount: 1000 });
});

test("SPEI conserva el brief, recalcula el importe y reintenta solo la copia fallida", async t => {
  setting("VERCEL_ENV", "production");
  setting("TRUST_PROXY_IP", "1");
  setting("GOOGLE_CLIENT_ID");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  setting("RESEND_API_KEY", "test-fixture");
  const sent: { to: string; text: string; attachments?: unknown[] }[] = [];
  let reject = true;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    const mail = JSON.parse(String(init.body));
    if (reject && mail.to === form.contactEmail) return Response.json({ error: "mail" }, { status: 503 });
    sent.push(mail);
    return Response.json({ id: "test" });
  });
  const request = {
    form, submissionId: "12345678-1111-2222-3333-444444444444",
    payment: { method: "transfer", status: "paid", amount: 1 },
    totals: { projectTotal: 1, payableNow: 1 }, quote: { ...body, monto: 1 },
    attachments: [{ base64: Buffer.from("%PDF-1.4 DEMO").toString("base64") }],
  };
  const send = () => brief(post(request, { "x-real-ip": "192.0.2.207" })).then(r => r.json());
  const first = await send();
  assert(first.ok && !first.customerCopy && first.pendingCopies);
  assert.match(first.folio, /^BF-SPEI-/);
  reject = false;
  const replies = await Promise.all([send(), send()]);
  assert(replies.every(r => r.ok && r.customerCopy && !r.pendingCopies && r.folio === first.folio));
  assert.equal(sent.length, 3);
  for (const msg of sent) {
    assert.match(msg.text, /Pendiente de verificación bancaria/);
    assert.doesNotMatch(msg.text, /Pago confirmado|\bpaid\b|\$1\.00/);
    assert.match(msg.text, /4,600\.00 MXN/);
    assert.match(msg.text, /9,200\.00 MXN/);
    assert(msg.text.includes(first.folio));
    assert.equal(msg.attachments?.length ?? 0, msg.to === form.contactEmail ? 0 : 1);
  }
  setting("BETH_NOTIFICATION_EMAIL");
});

test("Se rechazan briefs incompletos, correos inválidos y comprobantes falsos antes del envío", async t => {
  setting("VERCEL_ENV", "production");
  setting("TRUST_PROXY_IP", "1");
  const stub = t.mock.method(globalThis, "fetch", () => { throw Error("Sin red"); });
  const ip = { "x-real-ip": "192.0.2.210" };
  for (const fields of [{ contactEmail: "" }, { contactEmail: "a@example.test,b@example.test" },
    { projectBrief: "  " }, { notes: "l".repeat(4001) }]) {
    assert.equal((await brief(post({ form: { ...form, ...fields } }, ip))).status, 400);
  }
  assert.equal((await brief(post({ form, attachments: [{ base64: "YWJj" }] }, ip))).status, 400);
  assert.equal((await brief(post({ form }, ip))).status, 429);
  assert.equal(stub.mock.callCount(), 0);
});

test("Mercado Pago reconsulta el pago, separa los datos privados y rechaza estados no aprobados", async t => {
  const { Payment } = await import("mercadopago");
  const { POST: webhook } = await import("../app/api/mercadopago-webhook/route");
  const { POST: status } = await import("../app/api/payment-status/route");
  setting("MP_ACCESS_TOKEN", "test-fixture");
  setting("MP_WEBHOOK_SECRET");
  setting("VERCEL_ENV", "production");
  setting("GOOGLE_CLIENT_ID");
  setting("RESEND_API_KEY", "test-fixture");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  const ref = "bf-11111111-2222-3333-4444-555555555555";
  const event = { type: "payment", data: { id: 98765432 }, status: "approved" };
  const record = {
    id: 98765432, external_reference: ref, status: "pending", currency_id: "USD",
    transaction_amount: 125.75, payment_type_id: "credit_card", payment_method_id: "visa",
    payer: { first_name: "Ana", last_name: "Demo", phone: { area_code: "55", number: "12345678" }, email: form.contactEmail },
    metadata: { modalidad: "liquidacion" },
  };
  const sent: { to: string; text: string }[] = [];
  t.mock.method(Payment.prototype, "get", async () => record);
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://api.mercadopago.com/v1/payments/search")) return Response.json({ results: [record] });
    assert.equal(url, "https://api.resend.com/emails");
    sent.push(JSON.parse(String(init.body)));
    return Response.json({ id: "test" });
  });
  await webhook(post(event));
  record.status = "approved";
  record.external_reference = "otro";
  await webhook(post(event));
  record.external_reference = ref;
  record.transaction_amount = 0;
  await webhook(post(event));
  assert.equal(sent.length, 0);
  record.transaction_amount = 125.75;
  const summary = await status(post({ provider: "mercadopago", ref }));
  assert.deepEqual(await summary.json(), {
    state: "paid", currency: "USD", amount: 125.75, paymentId: "98765432", folio: "BF-98765432",
  });
  assert.equal(sent.length, 0);
  const results = await Promise.all([webhook(post(event)), webhook(post(event))]);
  assert(results.every(r => r.status === 200));
  assert.equal(sent.length, 3);
  assert(sent.every(m => m.text.includes("125.75 USD") && m.text.includes("Mercado Pago · Tarjeta de crédito · VISA") &&
    m.text.includes("55 12345678") && m.text.includes("Ana Demo") && m.text.includes("Pago completo")));
  setting("BETH_NOTIFICATION_EMAIL");
});

test("El brief de otro contacto solo deja el folio del pagador en la revisión interna", async t => {
  const ref = "bf-33333333-1111-2222-3333-555555555555";
  setting("MP_ACCESS_TOKEN", "test-fixture");
  setting("VERCEL_ENV", "production");
  setting("GOOGLE_CLIENT_ID");
  setting("RESEND_API_KEY", "test-fixture");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  const sent: { to: string; text: string }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://api.mercadopago.com/v1/payments/search")) return Response.json({ results: [{
      id: 56781234, external_reference: ref, transaction_amount: 925, currency_id: "MXN", status: "approved",
      metadata: { concepto: "Catálogo privado" },
      payer: { email: "payer@example.test", phone: { number: "5555500001" }, first_name: "Pagador privado" },
    }] });
    assert.equal(url, "https://api.resend.com/emails");
    sent.push(JSON.parse(String(init.body)));
    return Response.json({ id: "test" });
  });
  const response = await brief(post({ form, payment: { method: "mercadopago", status: "paid" }, paymentRef: ref },
    { "x-real-ip": "192.0.2.211" }));
  assert.equal(response.status, 200);
  assert.equal(sent.length, 3);
  for (const { to, text } of sent) {
    assert.match(text, /Revisar el pago por separado/);
    assert.doesNotMatch(text, /925|Pagador privado|5555500001|cs_test|payer@|Pago confirmado|Catálogo privado/);
    assert.equal(text.includes("BF-56781234"), to !== form.contactEmail);
  }
  setting("BETH_NOTIFICATION_EMAIL");
});

test("Si el buzón principal falla, se conserva la posibilidad de reenvío sin dar por recibido el brief", async t => {
  setting("GOOGLE_CLIENT_ID");
  setting("GOOGLE_NOTIFICATION_EMAIL", "sales@example.test");
  setting("BETH_NOTIFICATION_EMAIL", "beth@example.test");
  setting("VERCEL_ENV", "production");
  setting("RESEND_API_KEY", "test-fixture");
  const attempts: string[] = [], keys: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    attempts.push(JSON.parse(String(init.body)).to);
    keys.push(new Headers(init.headers).get("Idempotency-Key") || "");
    return attempts.length === 1 ? Response.json({ error: "test" }, { status: 503 }) : Response.json({ id: "test" });
  });
  const send = () => brief(post({ submissionId: "11111111-2222-3333-4444-555555555556", form },
    { "x-real-ip": "192.0.2.212" }));
  assert.equal((await send()).status, 502);
  assert.deepEqual(attempts, ["sales@example.test"]);
  const ok = await (await send()).json();
  assert.equal(ok.customerCopy, true);
  assert.equal(ok.pendingCopies, false);
  assert.equal(attempts.length, 4);
  assert.equal(keys[0], keys[1]);
  assert.match(keys[0], /^[a-f0-9]{64}$/);
  assert.equal(new Set(keys).size, 3);
  setting("BETH_NOTIFICATION_EMAIL");
});

test("Buzones individuales, direcciones de respuesta y archivo limitado incluso con varios adjuntos", async () => {
  const { notificationEmails, validEmail } = await import("../lib/mailer");
  const { parseBrief } = await import("../lib/brief");
  setting("GOOGLE_SENDER_EMAIL", "studio@example.test");
  setting("GOOGLE_NOTIFICATION_EMAIL", "  ");
  setting("BETH_NOTIFICATION_EMAIL", "STUDIO@example.test ");
  assert.deepEqual(notificationEmails(), ["studio@example.test"]);
  assert(validEmail("contacto+ventas@example.test"));
  for (const email of ["a@a.test, b@b.test", "a@a.test\r\nBcc: b@b.test", "a@..test", "a@[ejemplo].test", "a@-a.test", "a@@a.test"]) {
    assert(!validEmail(email));
  }
  const base64 = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(1572864)]).toString("base64");
  assert.ok(parseBrief({ form, attachments: [{ base64 }, { base64 }] }).error);
  assert.ok(parseBrief({ form, payment: { method: { toString: false } } }).brief);
  setting("BETH_NOTIFICATION_EMAIL");
});
