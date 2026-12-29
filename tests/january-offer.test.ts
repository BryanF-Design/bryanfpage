import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET, POST } from "../app/api/enero/route";
import { januaryWindow, januaryQuote, discountCents } from "../lib/january-offer";
import { CONFIGURATOR_PLANS } from "../lib/catalog";

// Tarifa de prueba independiente del valor de producción.
const sampleRate = 13;
test.beforeEach(() => { process.env.BFD_JAN27_OPENING_RATE = String(sampleRate); });
test.afterEach(() => { delete process.env.BFD_JAN27_OPENING_RATE; });
const t = Date.parse("2027-01-01T06:00:00Z");
const hour = 3_600_000;
const end = Date.parse("2027-01-08T06:00:00Z");
const origin = "https://studio.invalid";
const get = (query = "") => new NextRequest(origin + "/api/enero" + query);
const post = (body: unknown, from = origin, type = "application/json") =>
  new NextRequest(origin + "/api/enero", {
    method: "POST", body: JSON.stringify(body), headers: { host: "studio.invalid", "content-type": type, origin: from },
  });

test("Una tarifa ausente o inválida nunca anuncia la apertura", () => {
  delete process.env.BFD_JAN27_OPENING_RATE;
  assert.equal(januaryWindow(t-1000), null);
  assert.equal(januaryQuote("full", t), null);
  for (const invalid of ["", "0", "10", "21", "109", "11.5", " 12", "17%", "10e1"]) {
    process.env.BFD_JAN27_OPENING_RATE = invalid;
    assert.equal(januaryWindow(t),null);
    assert.equal(januaryQuote("landing",t + hour - 1),null);
    assert.equal(januaryQuote("full",t + hour)?.total,315000);
  }
});

test("CDMX. El primer segundo y el límite de la hora son exclusivos del servidor", () => {
  assert.equal(januaryWindow(t - 3 * 24 * hour - 1), null);
  assert.equal(januaryWindow(t - 1)?.active, false);
  assert.deepEqual(januaryWindow(t - 1), {active:false,now:t - 1,until:t});
  assert.deepEqual(januaryWindow(t - 5 * hour), {active:false, now:t - 5 * hour,until:t});
  assert.equal(januaryWindow(t - 1)?.until, t);
  assert.equal(januaryQuote("full", t - 1), null);
  for (const stamp of [t, t + 1, t + hour - 1]) {
    const live = januaryWindow(stamp);
    assert.ok(live?.active);
    assert.equal(live.percent, sampleRate);
    assert.equal(januaryWindow(stamp)?.until, t + hour);
    assert.equal(live.end, end);
  }
  for (const stamp of [t + hour, t + hour + 1, end - 1]) {
    const live = januaryWindow(stamp);
    assert.ok(live?.active);
    assert.equal(live.percent, 10);
    assert.equal(januaryWindow(stamp)?.until, end);
  }
  for (const stamp of [end, end + 1, NaN, Infinity, Date.parse("2028-01-01T06:00:00Z")]) {
    assert.equal(januaryWindow(stamp), null);
    assert.equal(januaryQuote("landing", stamp), null);
  }
});

test("Totales en centavos, planes autorizados y una sola tarifa, sin modificar catálogo", () => {
  const before = JSON.stringify(CONFIGURATOR_PLANS);
  for (const [id, full, standard, early] of [["landing",200000,180000,174000],["full",350000,315000,304500],["update",180000,162000,156600]] as const) {
    for (const [at, amount] of [[t,early],[t + hour,standard],[end - 1,standard]] as const) {
      const q = januaryQuote(id, at)!;
      assert.equal(q.total, amount);
      assert.match(q.claimId, /^BF27-[A-F0-9]{20}$/);
      assert.ok(new URL(q.contact).searchParams.get("text")?.includes(q.claimId));
      assert.equal(q.base, full);
      assert.equal(q.saving + q.total, full);
      assert.equal(new URL(q.contact).origin, "https://wa.me");
      assert.doesNotMatch(new URL(q.contact).searchParams.get("text")!, /\d+%|\$|código/i);
      assert.equal(januaryQuote(id, at + (at === end - 1 ? 0 : 1))!.total, amount);
    }
  }
  for (const value of ["maintenance","software","ecommerce","payments","__proto__","constructor",null,{},123, ["full"]]) {
    assert.equal(januaryQuote(value, t), null);
  }
  assert.equal(JSON.stringify(CONFIGURATOR_PLANS), before);
  assert.equal(discountCents(5,10),1);
  assert.equal(discountCents(3,sampleRate),0);
  assert.equal(discountCents(12,sampleRate),2);
  assert.throws(() => discountCents(-1,10));
  assert.throws(() => discountCents(25.1,10));
  assert.throws(() => discountCents(Number.MAX_SAFE_INTEGER,10));
  assert.throws(() => discountCents(400,101));
});

test("Una recarga no inicia una hora personal. Respuesta privada y sin fecha de cliente", async ctx => {
  ctx.mock.method(Date, "now", () => t - 1);
  const early = GET(get());
  assert.match(early.headers.get("Cache-Control")!, /no-store/);
  assert.deepEqual(Object.keys(await early.json()).sort(), ["active","now","until"]);
  assert.equal(GET(get("?now=1")).status,400);
  ctx.mock.restoreAll();
  ctx.mock.method(Date, "now", () => t + hour - 1);
  assert.equal((await GET(get()).json()).until, t + hour);
  ctx.mock.restoreAll();
  ctx.mock.method(Date, "now", () => t + hour);
  assert.equal((await GET(get()).json()).percent,10);
  assert.equal((await GET(get()).json()).until,end);
});

test("La cotización solo admite el plan, exige el origen correcto y nunca realiza el pago", async ctx => {
  const preview = process.env.VERCEL_ENV === "preview";
  ctx.mock.method(Date,"now",()=>t - 1000);
  if(!preview) assert.equal((await POST(post({plan:"full"}))).status,410);
  ctx.mock.restoreAll();
  ctx.mock.method(Date,"now",()=>t);
  assert.equal((await POST(post({plan:"landing"},"https://example.invalid"))).status,403);
  if (preview) {
    assert.equal((await POST(post({plan:"landing"}))).status,403);
    return;
  }
  for (const payload of [{plan:"full",price:1},{plan:"update",date:t},{plan:"full",percent:99},{plan:"full",claimId:"BF27-00000000000000000000"},{plan:"maintenance"},{plan:["landing"]},{}]) {
    assert.equal((await POST(post(payload))).status,400);
  }
  assert.equal((await POST(post({plan:"landing"}, origin,"text/plain"))).status,415);
  assert.equal((await POST(post({plan:"x".repeat(180)}))).status,413);
  const q = await POST(post({plan:"full"}));
  assert.equal(q.status,200);
  const first = await q.json();
  assert.equal(first.total,304500);
  assert.match(first.claimId,/^BF27-[A-F0-9]{20}$/);
  ctx.mock.restoreAll();
  ctx.mock.method(Date,"now",()=>t + hour);
  const next = await (await POST(post({plan:"full"}))).json();
  assert.equal(next.total,315000);
  assert.notEqual(first.claimId,next.claimId);
  assert.equal(first.total,304500);
  ctx.mock.restoreAll();
  ctx.mock.method(Date,"now",()=>end);
  assert.equal((await POST(post({plan:"full"}))).status,410);
  for(let n=0;n<11;n++) await POST(post({plan:"full"}));
  assert.equal((await POST(post({plan:"full"}))).status,429);
});
