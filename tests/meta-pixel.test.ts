import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { CHOICE_TTL, parseChoice, marketingAvailable, onConfirmedAction } from "../lib/meta-pixel";
import { MARKETING_PAGES, publicPage, safeQuery } from "../lib/marketing-pages";
import { GET } from "../app/medicion/[page]/route";
import { CANONICAL_SITE_URL } from "../lib/site-url";

test("Meta requiere un permiso explícito, válido y vigente", () => {
  const now = 1_798_480_000_000;
  for (const value of [null, "", "yes", "true", "yes:NaN", "yes:" + (now + 1), "yes:" + (now - CHOICE_TTL)]) {
    assert.equal(parseChoice(value, now), null);
  }
  assert.deepEqual(parseChoice("yes:" + now, now), { allowed: true, expires: now + CHOICE_TTL });
  assert.equal(parseChoice("no:" + now, now)?.allowed, false);
  assert.equal(marketingAvailable(), false);
  assert.equal(onConfirmedAction("Contact"), undefined);
  assert.equal(onConfirmedAction("Lead"), undefined);
});

test("Las rutas privadas, el pago y las consultas ajenas no son elegibles", () => {
  assert.equal(publicPage("/"), "inicio");
  assert.equal(publicPage("/contacto"), "contacto");
  for (const path of ["/gracias", "/gracias.html", "/clientes/ejemplo", "/api/quote-email", "/tarjeta",
    "/privacidad", "/terminos", "/contacto/extra", "/login", "/panel", "/pago", "/medicion/inicio"]) {
    assert.equal(publicPage(path), null);
  }
  for (const query of ["status=paid", "payment_id=1", "session_id=x", "email=ejemplo", "utm_source=x&tel=y"]) {
    assert.equal(safeQuery(new URLSearchParams(query)), false);
  }
  assert.equal(safeQuery(new URLSearchParams("?utm_medium=cpc&fbclid=ejemplo")), true);
});

test("La medición tiene una CSP propia, sin acceso al sitio ni carga automática", async () => {
  for (const path of MARKETING_PAGES) {
    const response = GET(new Request(CANONICAL_SITE_URL + "/medicion/" + publicPage(path)));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
    assert.equal(response.headers.get("X-Frame-Options"), "SAMEORIGIN");
    assert.match(response.headers.get("X-Robots-Tag")!, /noindex/);
    const csp = response.headers.get("Content-Security-Policy")!;
    assert.match(csp, /sandbox allow-scripts;/);
    assert.doesNotMatch(csp, /allow-same-origin|unsafe-inline|unsafe-eval/);
    const html = await response.text();
    const code = html.match(/<script>([\s\S]+)<\/script>/)?.[1];
    assert.ok(code);
    const hash = createHash("sha256").update(code).digest("base64");
    assert.ok(csp.includes("'sha256-" + hash + "'"));
    assert.ok(code.includes('q("set", "autoConfig", false, id)'));
    assert.ok(code.indexOf('q("set"') < code.indexOf('q("init"'));
    assert.doesNotMatch(html, /<noscript|<img|<script src=|document\.cookie|localStorage/);
  }
  for (const invalid of ["x", "contacto?session_id=1", "cliente/ejemplo", "gracias"]) {
    assert.equal(GET(new Request(CANONICAL_SITE_URL + "/medicion/" + invalid)).status, 404);
  }
});
