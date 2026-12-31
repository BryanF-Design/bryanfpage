import test from "node:test";
import assert from "node:assert/strict";
import { winterFrameBudget, winterFade, winterLowPower, winterScale } from "../lib/winter-motion";

test("La nieve sigue cada refresco y acota saltos tras suspensión", () => {
  const step = winterFrameBudget();
  assert.equal(step(-1).dt, 0);
  for (const frequency of [30, 60, 90, 120]) {
    let distance = 0;
    for (let i = 0; i < frequency; i++) distance += step(1000 / frequency).dt;
    assert.ok(Math.abs(1 - distance) < .000001);
  }
  assert.equal(step(5000).dt, .042);
});

test("El presupuesto protege DPR alto y recupera el detalle sin saltar cuadros", () => {
  assert(winterLowPower({ hardwareConcurrency: 4 }));
  assert(winterLowPower({ hardwareConcurrency: 8, deviceMemory: 4 }));
  assert(!winterLowPower({ hardwareConcurrency: 8 }));
  assert.equal(winterScale(390, 72, 3, 240000), 1.35);
  assert.equal(winterScale(1440, 84, 1, 240000), 1);
  assert.ok(winterScale(2000, 1200, 4, 500000) ** 2 * 2400000 < 500001);
  const step = winterFrameBudget();
  assert.equal(step(40).detail, 1);
  let detail = 1;
  for (let i = 0; i < 24; i++) detail = step(34).detail;
  assert.ok(detail >= .45 && detail < .5);
  for (let i = 0; i < 120; i++) detail = step(16).detail;
  assert.ok(detail > .96 && detail <= 1);
});

test("La nieve se disuelve antes del cierre, sin congelar copos", () => {
  assert.equal(winterFade(4200), 1);
  assert.equal(winterFade(745), 1);
  assert.equal(winterFade(405), .5);
  assert.equal(winterFade(65), 0);
  assert.equal(winterFade(-2000), 0);
  let previous = 1;
  for (let ms = 800; ms >= 0; ms--) {
    const value = winterFade(ms);
    assert.ok(value <= previous && value >= 0);
    previous = value;
  }
});
