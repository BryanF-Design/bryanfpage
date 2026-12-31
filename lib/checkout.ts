import { isCurrency, getUsdMxnRate } from "./currency";
import { normalizeSelection, quotePayableNow, quoteProjectTotal } from "./quote";

// Both providers must receive exactly the products in the quote. An amount,
// description, coupon or metadata supplied by a browser never sets the price.
export function checkout(body: Record<string, unknown>) {
  if (!body.selection || typeof body.selection !== "object" || Array.isArray(body.selection)) return null;
  const raw = body.selection as Record<string, unknown>;
  const selection = normalizeSelection(raw);
  if (
    raw.planId !== selection.planId ||
    !Array.isArray(raw.moduleIds) ||
    raw.moduleIds.length !== selection.moduleIds.length ||
    new Set(selection.moduleIds).size !== selection.moduleIds.length ||
    raw.sections !== selection.sections
  ) return null;
  const { modalidad, currency = "MXN" } = body;
  if ((modalidad !== "anticipo" && modalidad !== "liquidacion") || !isCurrency(currency)) return null;
  const projectTotal = quoteProjectTotal(selection, currency, getUsdMxnRate(process.env.NEXT_PUBLIC_USD_MXN_RATE));
  // Alert the client to a stale price instead of silently charging a different amount.
  if (body.monto !== undefined && body.monto !== projectTotal) return null;
  const names: Record<string, string> = {
    landing: "Landing page", full: "Sitio web", update: "Actualización web", maintenance: "Mantenimiento web",
  };
  const modules = new Map([["ecommerce", "Tienda en línea"], ["payments", "Pagos"], ["maintenance", "Mantenimiento"]]);
  const concepto = [names[selection.planId], ...selection.moduleIds.map(id => modules.get(id)),
    selection.sections ? "Secciones adicionales × " + selection.sections : undefined].filter(Boolean).join(" · ");
  return {
    concepto, selection, currency, modalidad, projectTotal,
    descripcion: `BryanF Design · ${names[selection.planId]} · ${modalidad === "anticipo" ? "Anticipo" : "Pago completo"}`,
    payable: quotePayableNow(projectTotal, modalidad),
  };
}
