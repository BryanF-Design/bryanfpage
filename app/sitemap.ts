import type { MetadataRoute } from "next";

import { SITE_URL, servicePages } from "@/lib/seo/service-pages";

// El rediseño cambió los datos estructurados y los metadatos de todas las
// páginas públicas. Usar la fecha de ese cambio, no la de cada petición.
// /gracias y /suscripcion tienen noindex. Las URLs antiguas redirigen.
const STUDIO_PASS = new Date("2026-12-26T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: STUDIO_PASS, changeFrequency: "weekly", priority: 1 },
    // Cotizador con URL propia: arma y paga tu web.
    {
      url: `${SITE_URL}/crear-web`,
      lastModified: STUDIO_PASS,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // Landings de servicio (lib/seo/service-pages.ts).
    ...servicePages.map((page) => ({
      url: `${SITE_URL}/${page.slug}`,
      lastModified: STUDIO_PASS,
      changeFrequency: "monthly" as const,
      priority: page.priority,
    })),
    // Barber OS: sistema de reservas y lealtad para barberías.
    {
      url: `${SITE_URL}/sistema-para-barberias`,
      lastModified: STUDIO_PASS,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    // Páginas que salieron del inicio: contacto (con todas las preguntas
    // frecuentes), casos completos, Bryan y Lumina.
    { url: `${SITE_URL}/contacto`, lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/casos`, lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/conoceme`, lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/lumina`, lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
    // Tarjeta digital: fuera de la navegación, se comparte por QR o enlace.
    {
      url: `${SITE_URL}/tarjeta`,
      lastModified: STUDIO_PASS,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    // CV interactivo: carta de presentación en 7 idiomas, guiada por Lumina.
    {
      url: `${SITE_URL}/cv`,
      lastModified: STUDIO_PASS,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Legales (HTML estático servido en /privacidad y /terminos).
    { url: `${SITE_URL}/privacidad`, lastModified: STUDIO_PASS, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terminos`, lastModified: STUDIO_PASS, changeFrequency: "yearly", priority: 0.3 },
  ];
}
