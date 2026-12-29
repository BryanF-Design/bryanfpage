import "server-only";
import { randomBytes } from "node:crypto";
import { CONFIGURATOR_PLANS, STUDIO_FACTS } from "./catalog";

// La campaña se limita a cotizaciones manuales. Nunca modifica el cálculo del checkout.
const offer = {
  announce: Date.parse("2026-12-29T00:00:00-06:00"),
  start: Date.parse("2027-01-01T00:00:00-06:00"),
  firstHourEnd: Date.parse("2027-01-01T01:00:00-06:00"),
  end: Date.parse("2027-01-08T00:00:00-06:00"),
  normal: 10,
  plans: { landing: "landing", full: "sitio completo", update: "renovación web" },
} as const;

export type JanuaryPlan = keyof typeof offer.plans;

export function eligiblePlan(value: unknown): value is JanuaryPlan {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(offer.plans, value);
}

export function januaryWindow(now: number) {
  if (!Number.isSafeInteger(now) || now < offer.announce || now >= offer.end) return null;
  // La tarifa de apertura se configura solo en servidor. No se anticipa en el repositorio público.
  const setting = process.env.BFD_JAN27_OPENING_RATE;
  const first = now < offer.firstHourEnd;
  if (first && (!setting || !/^(?:1[1-9]|20)$/.test(setting))) return null;
  // Antes de medianoche solo se indica cuándo volver a preguntar. No hay oferta ni porcentaje.
  if (now < offer.start) return { active: false as const, now, until: offer.start };
  return {
    now,
    active: true as const,
    percent: first ? Number(setting) : offer.normal,
    until: first ? offer.firstHourEnd : offer.end,
    end: offer.end,
  };
}

// Redondeo comercial a un centavo sobre el ahorro, solo una vez y sobre el plan base.
export function discountCents(base: number, percent: number) {
  if (!Number.isSafeInteger(base) || base < 0 || !Number.isSafeInteger(percent) ||
      percent < 1 || percent > 100 || !Number.isSafeInteger(base * percent + 50)) {
    throw new RangeError("Importe interno no válido");
  }
  return Math.floor((base * percent + 50) / 100);
}

export function januaryQuote(plan: unknown, now: number) {
  const current = januaryWindow(now);
  if (!current?.active || !eligiblePlan(plan)) return null;
  const product = CONFIGURATOR_PLANS.find(item => item.id === plan);
  if (!product || !Number.isSafeInteger(product.price * 100) || product.price <= 0) return null;
  const base = product.price * 100;
  const saving = discountCents(base, current.percent);
  // Es una referencia de conversación. No autentica descuentos ni contiene información del visitante.
  // El registro que cuenta es el mensaje original recibido por el estudio dentro de la ventana.
  const claimId = "BF27-" + randomBytes(10).toString("hex").toUpperCase();
  const request = "Hola, quiero cotizar " + offer.plans[plan] + " con la promoción de Año Nuevo 2027. " +
    "Mi referencia es " + claimId + ". ¿Me confirman la oferta correspondiente a la recepción de este mensaje?";
  return {
    ...current, plan, claimId, base, saving, total: base - saving,
    contact: "https://wa.me/" + STUDIO_FACTS.whatsapp + "?text=" + encodeURIComponent(request),
  };
}
