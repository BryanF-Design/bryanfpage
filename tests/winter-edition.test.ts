import test from "node:test";
import assert from "node:assert/strict";
import { COUNTDOWN_START, SNOW_MILLISECONDS, NEW_YEAR, WINTER_START, WINTER_END, nextWinterTick, timeLeft, winterAt } from "../lib/winter-edition";

test("El invierno 2026–27 tiene inicio, transición y corte exclusivos de CDMX", () => {
  assert.equal(winterAt(WINTER_START - 1), null);
  assert.equal(winterAt(WINTER_START)?.phase, "snow");
  assert.equal(winterAt(Date.parse("2026-12-26T05:59:59.999Z"))?.phase, "snow");
  assert.equal(winterAt(Date.parse("2026-12-26T06:00:00Z"))?.phase, "countdown");
  assert.equal(winterAt(NEW_YEAR - 1)?.seconds, 1);
  assert.equal(winterAt(NEW_YEAR)?.phase, "celebration");
  assert.equal(winterAt(NEW_YEAR)?.seconds, 0);
  assert.equal(winterAt(WINTER_END - 1)?.year, 2027);
  for (const date of [WINTER_END, Date.parse("2027-12-31T06:00Z"), Number.NaN]) {
    assert.equal(winterAt(date), null);
  }
  assert.equal(winterAt(NEW_YEAR, false), null);
});

test("El reloj salta al límite real, sin intervalos persistentes después de enero", () => {
  assert.equal(nextWinterTick(WINTER_START - 3, true), 3);
  assert.equal(nextWinterTick(NEW_YEAR - 60300, true), 300);
  assert.equal(nextWinterTick(NEW_YEAR - 30500, true), 500);
  assert.equal(nextWinterTick(NEW_YEAR - 30500, false), 30500);
  assert.equal(nextWinterTick(WINTER_END - 1, true), 1);
  assert.equal(nextWinterTick(WINTER_END, true), null);
  // La próxima actualización es la medianoche CDMX y no veinticuatro horas desde la carga.
  for (const elapsed of [0, 1, 19_630, 6 * 3600_000, 86_399_999]) {
    assert.equal(nextWinterTick(NEW_YEAR + elapsed, false), 86_400_000 - elapsed);
  }
});

test("La cuenta muestra minutos redondeados hacia arriba y segundos al final", () => {
  assert.equal(timeLeft(1), "1 s");
  assert.equal(timeLeft(60), "60 s");
  assert.equal(timeLeft(61), "02 min");
  assert.equal(timeLeft(6300), "01 h 45 min");
  assert.equal(timeLeft(233100), "2 d 16 h 45 min");
});

test("En la cabecera el seis permanece hasta la medianoche de Ciudad de México", () => {
  const day = 86_400_000;
  for (let i = 0; i <= 6; i++) {
    const now = COUNTDOWN_START + day * i;
    const marker = winterAt(now);
    assert(marker);
    assert.equal(marker.year, i === 6 ? 2027 : 2026);
    assert.equal(marker.progress, i / 6);
    assert.equal(marker.completedHours, i * 24);
    assert.equal(marker.totalHours, 144);
    assert.equal(marker.localDate, i === 6 ? "2027-01-01" : "2026-12-" + (26 + i));
  }
  assert.equal(winterAt(NEW_YEAR - 1)?.year, 2026);
  assert.equal(winterAt(NEW_YEAR)?.year, 2027);
  assert.equal(winterAt(NEW_YEAR - 1)?.completedHours, 143);
});

test("Cada hora y minuto mueve el avance de la fecha, sin adelantar el año", () => {
  let previous = -1;
  for (let h = 0; h < 144; h++) {
    const moment = COUNTDOWN_START + h * 3600_000;
    const a = winterAt(moment);
    const b = winterAt(moment + 60_000);
    assert(a && b);
    assert.equal(a.completedHours, h);
    assert.equal(a.year, 2026);
    assert(a.progress > previous && a.progress < b.progress && b.progress < 1);
    previous = b.progress;
  }
  assert.equal(winterAt(NEW_YEAR + 4800)?.progress, 1);
  assert(SNOW_MILLISECONDS < 5000);
});

test("El saludo conserva la fecha local cada noche y se retira antes de la siguiente temporada", () => {
  const noon = NEW_YEAR + 12 * 3600_000;
  assert.equal(nextWinterTick(noon, false), 12 * 3600_000);
  for (let d = 0; d < 6; d++) {
    const t = noon + d * 86_400_000;
    assert.equal(winterAt(t)?.localDate, "2027-01-0" + (d + 1));
    assert.equal(winterAt(t)?.year, 2027);
  }
  assert.equal(winterAt(WINTER_END), null);
});
