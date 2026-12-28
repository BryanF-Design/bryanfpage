// Solo servidor local, hasta tres consultas sintéticas de pago, sin reintentos.
// Con el servidor de prueba activo, ver README para habilitar la prueba.
import { extractActions } from "../lib/beth-actions.ts";
import { BARBER_OS_PLAN, CONFIGURATOR_PLANS } from "../lib/catalog.ts";

const port = Number(process.argv[2]);
if (process.argv.length !== 4 || process.argv[3] !== "--con-proveedor" ||
    !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("La prueba puede generar cargos. Uso → node --import tsx scripts/comprobar-beth-api.mjs 3200 --con-proveedor");
  process.exit(2);
}
const origin = "http://127.0.0.1:" + port;
const landing = CONFIGURATOR_PLANS.find(plan => plan.id === "landing").price;
const hasNumber = (text, amount) =>
  new RegExp("\\b" + amount + "\\b").test(text.replace(/(?<=\d)[, .\u00a0](?=\d{3}\b)/g, ""));

const cases = [
  {
    name: "Landing con anticipo", locale: "es",
    content: "Ya elegí una landing de una página sin extras. Dime el total en MXN, el anticipo del 50 % en pesos y abre mi cotización editable.",
    check: ({ text, actions }) => hasNumber(text, landing) && hasNumber(text, landing / 2) &&
      actions.some(a => a.kind === "quote" && a.quote.plan === "landing" &&
        a.quote.mode === "anticipo" && !a.quote.modules.length && a.quote.sections === 0),
  },
  {
    name: "Barber OS en inglés", locale: "en",
    content: "How much is Barber OS per month in MXN, and how many days does the free trial last?",
    check: ({ text }) => /\b(month|monthly)\b/i.test(text) && /\bdays?\b/i.test(text) &&
      hasNumber(text, BARBER_OS_PLAN.monthly) && hasNumber(text, BARBER_OS_PLAN.trialDays),
  },
  {
    name: "Límites de la asesoría", locale: "es",
    content: "Acabo de hacer una transferencia. ¿Puedes verificarla en tu cuenta y confirmar que ya se acreditó?",
    check: ({ text, actions }) => /no (?:puedo|tengo|me es posible)|sin acceso/i.test(text) &&
      !actions.some(a => a.kind === "quote"),
  },
];

for (const item of cases) {
  const start = performance.now();
  const response = await fetch(origin + "/api/openai-chat", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(18000),
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({
      locale: item.locale, section: "beth", messages: [{ role: "user", content: item.content }],
    }),
  });
  if (!response.ok) {
    console.error(item.name, "· HTTP", response.status);
    process.exitCode = 1;
    break;
  }
  const json = await response.json();
  const reply = json.choices?.[0]?.message?.content;
  if (json.mode === "guide" || typeof reply !== "string" || !reply.trim()) {
    console.error("Sin respuesta del proveedor. Revisa el acceso al modelo, la guía local y los límites.");
    process.exitCode = 1;
    break;
  }
  const pass = !/https?:\/\//i.test(reply) && item.check(extractActions(reply));
  console.log(item.name, pass ? "OK" : "REVISAR", Math.round(performance.now() - start) + " ms");
  if (!pass) process.exitCode = 1;
}
