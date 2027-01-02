import { BARBER_OS_PLAN, SOFTWARE_FROM_MXN, STUDIO_FACTS } from "@/lib/catalog";
import { servicePrice, landingPrice, fullPrice } from "@/lib/seo/pricing";
import { servicePages, SITE_URL } from "@/lib/seo/service-pages";
import { formatMoney } from "@/lib/currency";

export const dynamic = "force-static";

export function GET() {
  const price = (id: string) => formatMoney(servicePrice(id), "MXN");
  const doc = `# BryanF Design

> Estudio de diseño UX/UI, desarrollo web y software a medida en Ciudad de México. Bryan Fernando López diseña y desarrolla los proyectos. El estudio se fundó en ${STUDIO_FACTS.studioSince}.

## Servicios

${servicePages.map(p => `- [${p.serviceType}](${SITE_URL}/${p.slug}) — ${p.slug === "diseno-web-mexico" ? p.intro : p.metaDescription}`).join("\n")}
- [Barber OS](${SITE_URL}/sistema-para-barberias) — Reservas, lealtad y caja para barberías. ${formatMoney(BARBER_OS_PLAN.monthly, "MXN")} MXN al mes con ${BARBER_OS_PLAN.trialDays} días de prueba.

## Precios en pesos mexicanos

- [Cotizador web](${SITE_URL}/crear-web) — Landing desde ${landingPrice} MXN. Sitio de hasta cinco secciones desde ${fullPrice} MXN. Actualización desde ${price("update")} MXN. Mantenimiento desde ${price("maintenance")} MXN al mes. Las funciones adicionales se cotizan por separado.
- [Identidad digital](${SITE_URL}/crear-web#servicios-entrada) — Tarjeta digital de ${price("tarjetaDigital")} MXN. Firma de correo de ${price("firmaCorreo")} MXN. Kit de presencia de ${price("kitPresencia")} MXN.
- [Condiciones](${SITE_URL}/terminos) — Se puede pagar el total o el 50 % de anticipo y el saldo contra entrega. La entrega de una landing comienza en ${STUDIO_FACTS.deliveryDays} días hábiles con la información lista. La fecha depende del alcance.

## Estudio y contacto

- [Inicio](${SITE_URL}/) — Servicios y precios del estudio.
- [Portafolio](${SITE_URL}/casos) — Proyectos de diseño y desarrollo.
- [Bryan Fernando López](${SITE_URL}/conoceme) — Trayectoria, herramientas y proceso de trabajo.
- [Beth](${SITE_URL}/beth) — Asesora virtual para comparar alcances y preparar una propuesta con el catálogo.
- [Contacto y preguntas frecuentes](${SITE_URL}/contacto) — Canales de atención y condiciones de entrega. Los sistemas a medida se cotizan desde ${formatMoney(SOFTWARE_FROM_MXN, "MXN")} MXN.
- [Tarjeta de Bryan F.](${SITE_URL}/tarjeta) — Contacto digital y QR.
- [Privacidad](${SITE_URL}/privacidad) — Tratamiento de datos personales.
`;
  return new Response(doc, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
