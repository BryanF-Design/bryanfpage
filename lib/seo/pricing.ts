import { CONFIGURATOR_PLANS, ENTRY_SERVICE_PRICES } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";

// Sólo se anuncian los precios que ya están disponibles en el sitio.
const services = [...CONFIGURATOR_PLANS, ...ENTRY_SERVICE_PRICES];

export function servicePrice(id: string) {
  const service = services.find((item) => item.id === id);
  if (!service) throw new Error(`Servicio fuera de catálogo en los metadatos: ${id}`);
  return service.price;
}

export const landingPrice = formatMoney(servicePrice("landing"), "MXN");
export const fullPrice = formatMoney(servicePrice("full"), "MXN");
