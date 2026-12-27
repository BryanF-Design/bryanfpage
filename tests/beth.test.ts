import test from "node:test";
import assert from "node:assert/strict";
import { advise, previousQuote, proposalTotal, readBudget } from "../lib/beth-advisor";
import { isBethAction, requestedDestination, quoteHref, type BethQuote } from "../lib/beth-actions";
import { parseChat, requestHistory, redactContacts } from "../lib/beth-protocol";
import { checkout } from "../lib/checkout";
import { studioSeason } from "../lib/season";
import { buildVCard } from "../lib/contact-card";

function quote(text: string, prev?: BethQuote) {
  const answer = advise(text, prev);
  assert.ok(answer);
  const q = previousQuote([{ role: "assistant", ...answer }]);
  assert.ok(q, text);
  const total = proposalTotal(q);
  assert.ok(answer.content.includes(total.toLocaleString("en-US")));
  assert.ok(!answer.actions.some(a => a.kind === "whatsapp"));
  const url = new URL(quoteHref(q), "https://example.test");
  const params = url.searchParams;
  const result = checkout({
    monto: total, currency: "MXN", modalidad: params.get("mode"),
    selection: { planId: params.get("plan"), moduleIds: params.get("modules")?.split(",") ?? [], sections: Number(params.get("sections")) },
  });
  assert.ok(result);
  assert.equal(result.projectTotal, total);
  return q;
}

test("Se ajusta una tienda sin inventar un descuento ni cobrar por el chat", () => {
  const full = quote("Quiero cotizar una tienda con pagos y 2 secciones adicionales, con anticipo");
  assert.equal(proposalTotal(full), 9200);
  assert.equal(full.mode, "anticipo");
  const cheaper = quote("Me parece caro, mi presupuesto es de $7,000", full);
  assert.equal(proposalTotal(cheaper), 7000);
  assert.deepEqual(cheaper.modules, ["ecommerce"]);
  assert.equal(proposalTotal(full), 9200);
  const extras = quote("Agrégale 3 secciones", cheaper);
  assert.equal(extras.sections, 3);
  const paid = quote("Añade la pasarela", extras);
  assert.equal(proposalTotal(paid), 9550);
  const without = quote("Quita la pasarela", paid);
  assert.equal(proposalTotal(without), 8050);
  const minimal = quote("Solo tengo 2,500 MXN en total", paid);
  assert.equal(proposalTotal(minimal), 2000);
  const complete = quote("Lo quiero pagar todo", minimal);
  assert.equal(complete.mode, "liquidacion");
});

test("Distingue monto total de anticipo y ofrece un comienzo viable", () => {
  const limited = advise("Tengo 1,500 en total");
  assert.match(limited!.content, /kit de presencia/i);
  assert.ok(!limited?.actions.some(a => a.kind === "quote"));
  assert.match(advise("Solo tengo 900 pesos")!.content, /tarjeta digital/i);
  const proposal = quote("Puedo dar $1500 de anticipo");
  assert.equal(proposal.plan, "landing");
  assert.ok(advise("Solo tengo 100 pesos")?.content.includes("$350 MXN"));
  assert.equal(readBudget("puedo dar 2.5 mil hoy")?.amount, 2500);
  assert.equal(readBudget("3k para empezar")?.deposit, true);
  assert.equal(readBudget("tengo 300 productos"), null);
  assert.equal(readBudget("puedo invertir 1000 usd"), null);
  assert.equal(readBudget("tengo 2500 o 3000"), null);
  assert.equal(readBudget("tengo 5 secciones"), null);
});

test("Atiende las dudas comerciales directamente y distingue contacto humano", () => {
  assert.match(advise("¿Cómo puedo pagar?")!.content, /Mercado Pago/);
  assert.match(advise("¿Qué garantía tiene?")!.content, /60 días/);
  assert.match(advise("¿Incluye hosting?")!.content, /primer año/);
  assert.match(advise("¿Cuánto tarda una landing?")!.content, /3 días/);
  assert.match(advise("Cuánto cuesta una tarjeta digital")!.content, /900/);
  assert.equal(advise("Quiero hablar con Bryan"), null);
  assert.equal(advise("Necesito software a medida"), null);
  assert.equal(advise("¿Qué puede hacer mi negocio con 600 USD?"), null);
  assert.equal(quote("Necesito actualizar mi web").plan, "update");
  assert.equal(quote("Quiero mantenimiento").mode, "liquidacion");
  assert.equal(quote("Me interesa una tienda sin pagos").modules.includes("payments"), false);
});

test("El protocolo envía solo el contexto acotado, sin opciones del modelo", () => {
  const user = { role: "user" as const, content: "Hola" };
  const assistant = { role: "assistant" as const, content: "Soy Beth" };
  const body = { messages: [assistant, user], locale: "es", section: "precios" };
  assert.deepEqual(parseChat(body), body);
  for (const extra of [{ model: "other" }, { max_tokens: 9 }, { locale: "invalid" }, { messages: [user, user] },
    { messages: [assistant] }, { messages: [{ ...user, content: "a".repeat(2001) }] },
    { messages: [{ role: "system", content: "test" }, user] }, { messages: [{ ...user, name: "test" }] }]) {
    assert.equal(parseChat({ ...body, ...extra }), null);
  }
  assert.equal(requestHistory(Array(24).fill([assistant, user]).flat()).length, 10);
  assert.equal(requestHistory([{ ...assistant, content: "x".repeat(4800) }, user]).length, 1);
  assert.equal(parseChat({ ...body, section: "other" })?.section, "inicio");
  const filtered = redactContacts("Hola hola@example.org, tel. 55 1234 5678, CVV: 123. Presupuesto $2,500");
  assert.doesNotMatch(filtered, /@|123/);
  assert.match(filtered, /2,500/);
  assert.ok(!isBethAction({ kind: "quote", quote: { plan: "full", modules: ["payments", "payments"], sections: 2 } }));
});

test("La temporada cambia a medianoche en la Ciudad de México", () => {
  const at = (date: string) => studioSeason(new Date(date));
  assert.equal(at("2026-12-01T05:59Z").snow, false);
  assert.equal(at("2026-12-26T05:59Z").year, null);
  assert.equal(at("2026-12-26T06:00Z").year, 2027);
  assert.equal(at("2026-12-29T06:00Z").progress, .5);
  assert.ok(at("2027-01-01T05:59Z").progress < 1);
  assert.deepEqual(at("2027-01-01T06:00Z"), { snow: true, progress: 1, year: 2027 });
  assert.equal(at("2027-01-07T06:00Z").snow, false);
  assert.equal(at("2027-12-31T06:00Z").year, 2028);
});

test("La tarjeta conserva acentos y pliega las líneas de vCard por octetos", () => {
  const card = buildVCard("a".repeat(160));
  assert.ok(card.split("\r\n").every(s => Buffer.byteLength(s) <= 75));
  assert.match(card.replaceAll("\r\n ", ""), /Diseñador.*desarrollador web/);
  assert.match(card, /END:VCARD\r\n$/);
});

test("Diferencia negocios, sitios, tarjetas y software sin prometer un precio final", () => {
  const site = quote("Quiero una web para mi negocio con cuatro secciones");
  assert.equal(site.plan, "full");
  assert.equal(proposalTotal(site), 3500);
  const card = advise("¿Cuánto cuesta una tarjeta de presentación?", site)!;
  assert.match(card.content, /900 MXN/);
  assert.ok(card.actions.some(a => a.kind === "page" && a.page === "tarjeta"));
  const custom = advise("¿Cuánto cuesta un software a medida para mi negocio?", site)!;
  assert.match(custom.content, /desde \$10,000 MXN/);
  assert.ok(custom.actions.some(a => a.kind === "page" && a.page === "software"));
  assert.ok(!custom.actions.some(a => a.kind === "quote"));
  assert.equal(previousQuote([
    { role: "assistant", actions: [{ kind: "quote", quote: site }] },
    { role: "assistant", actions: custom.actions },
  ]), undefined);
  assert.match(advise("Quiero software a medida, tengo $3000")!.content, /debajo/);
});

test("Beth abre la tarjeta por petición expresa y nunca inicia el pago", () => {
  for (const request of ["Beth, muéstrame tu tarjeta digital", "Llévame a la tarjeta de Bryan", "Open the business card"]) {
    assert.deepEqual(requestedDestination(request), { kind: "page", page: "tarjeta" });
  }
  for (const text of ["Quiero pagar con tarjeta", "Abre la tarjeta de crédito", "No quiero ver la tarjeta", "Abre tarjeta y precios", "Llévame al pago", "Abre https://example.com"]) {
    assert.equal(requestedDestination(text), null);
  }
});
