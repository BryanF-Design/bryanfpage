import type { MetadataRoute } from "next";

import { SITE_URL, servicePages } from "@/lib/seo/service-pages";

/**
 * Sitemap del sitio tal como está publicado. `lastModified` es honesto: cada
 * URL lleva la fecha de su último cambio real de contenido (una fecha nueva
 * en cada petición haría creer a Google que todo cambió siempre).
 *
 * - 2026-12-24: rediseño completo, con textos nuevos en todas las páginas
 *   menos las legales (mismo texto, desde 2026-11-07) y el CV.
 * - /gracias no va: es la página posterior al pago y lleva noindex.
 * - Las URLs .html heredadas y /fundador redirigen (next.config.mjs).
 */
const REDESIGN = new Date("2026-12-24T00:00:00.000Z");
const LEGAL = new Date("2026-11-07T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: REDESIGN, changeFrequency: "weekly", priority: 1 },
    // Cotizador con URL propia: arma y paga tu web.
    {
      url: `${SITE_URL}/crear-web`,
      lastModified: REDESIGN,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // Landings de servicio (lib/seo/service-pages.ts).
    ...servicePages.map((page) => ({
      url: `${SITE_URL}/${page.slug}`,
      lastModified: REDESIGN,
      changeFrequency: "monthly" as const,
      priority: page.priority,
    })),
    // Barber OS: sistema de reservas y lealtad para barberías.
    {
      url: `${SITE_URL}/sistema-para-barberias`,
      lastModified: REDESIGN,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    // Páginas que salieron del inicio: contacto (con todas las preguntas
    // frecuentes), casos completos, Bryan y Lumina.
    { url: `${SITE_URL}/contacto`, lastModified: REDESIGN, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/casos`, lastModified: REDESIGN, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/conoceme`, lastModified: REDESIGN, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/lumina`, lastModified: REDESIGN, changeFrequency: "monthly", priority: 0.7 },
    // Tarjeta digital: se comparte por QR o enlace.
    {
      url: `${SITE_URL}/tarjeta`,
      lastModified: REDESIGN,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    // CV interactivo: carta de presentación en 7 idiomas, guiada por Lumina.
    {
      url: `${SITE_URL}/cv`,
      lastModified: new Date("2026-11-05T00:00:00.000Z"),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Legales.
    { url: `${SITE_URL}/privacidad`, lastModified: LEGAL, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terminos`, lastModified: LEGAL, changeFrequency: "yearly", priority: 0.3 },
  ];
}
