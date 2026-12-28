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
  let sent = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "mock", expires_in: 3600 });
    if (url.includes("gmail.googleapis.com")) { sent++; return Response.json({ id: "test" }); }
    throw Error("sin red");
  });
  const quote = await email(post({ ...body, email: "customer@example.test" }));
  assert.equal(quote.status, 200);
  assert.equal(sent, 2);
  const form = { fullName: "Demo", businessName: "Demo", contactPhone: "000-000" };
  assert.equal((await brief(post({ form }))).status, 200);
  assert.equal(sent, 3);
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
  let emails = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(url, "https://api.resend.com/emails");
    emails++;
    return Response.json({ id: "fixture" });
  });
  const stripe = new Stripe("test-fixture");
  const deliver = async (id: string, payment_status: string, flow = "fast-track") => {
    const event = { id, type: "checkout.session.completed", data: { object: {
      id: "cs_test_example", payment_status, amount_total: 100000, currency: "mxn",
      customer_details: { email: "customer@example.test" }, metadata: { flow, modalidad: "anticipo" },
    } } };
    const header = stripe.webhooks.generateTestHeaderString({ payload: JSON.stringify(event), secret });
    return webhook(post(event, { "stripe-signature": header }));
  };
  assert.equal((await webhook(post({}))).status, 400);
  await deliver("order-1", "unpaid");
  await deliver("order-2", "paid", "other");
  assert.equal(emails, 0);
  assert.equal((await deliver("order-3", "paid")).status, 200);
  assert.equal(emails, 2);
  assert.equal((await (await deliver("order-3", "paid")).json()).duplicate, true);
  assert.equal(emails, 2);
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
