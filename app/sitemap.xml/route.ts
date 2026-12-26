import { projectCover, projects } from "@/lib/projects";

import { STUDIO_IMAGE, STUDIO_THUMBNAIL } from "@/lib/seo/page-metadata";
import { SITE_URL, servicePages } from "@/lib/seo/service-pages";

// El rediseño cambió los datos estructurados y los metadatos de todas las
// páginas públicas. Usar la fecha de ese cambio, no la de cada petición.
// /gracias y /suscripcion tienen noindex. Las URLs antiguas redirigen.
const STUDIO_PASS = new Date("2026-12-26T07:53:50Z");

const QUOTE_UPDATE = new Date("2026-12-26T08:22:25Z");

// Next 14 omite las etiquetas image:loc en el generador de MetadataRoute.
export const dynamic = "force-static";

type Page = {
  url: string;
  images?: string[];
  lastModified: Date;
  changeFrequency: "weekly" | "monthly" | "yearly";
  priority: number;
};

function entries(): Page[] {
  return [
    { url: SITE_URL, images: [STUDIO_THUMBNAIL.url, STUDIO_IMAGE.url], lastModified: QUOTE_UPDATE, changeFrequency: "weekly", priority: 1 },
    // Cotizador con URL propia: arma y paga tu web.
    {
      url: `${SITE_URL}/crear-web`,
      lastModified: QUOTE_UPDATE,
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
    { url: `${SITE_URL}/casos`,
      images: [...projects.map((project) => SITE_URL + projectCover(project)), SITE_URL + "/img/cv/shots/cortmart.webp"],
      lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/conoceme`,
      images: ["/img/brand/bryan-cutout.webp", "/img/me/about-photo.png", "/img/brand/globe.webp"].map(path => SITE_URL + path),
      lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/lumina`,
      images: [SITE_URL + "/img/lumina/v2/cutout/normal.webp"],
      lastModified: STUDIO_PASS, changeFrequency: "monthly", priority: 0.7 },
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

function loc(url: string) {
  return new URL(url).href.replaceAll("&", "&amp;").replaceAll("'", "&apos;");
}

export function GET() {
  const pages = entries().map(({ url, images = [], lastModified, changeFrequency, priority }) => `
  <url>
    <loc>${loc(url)}</loc>
    <lastmod>${lastModified.toISOString()}</lastmod>
    <changefreq>${changeFrequency}</changefreq>
    <priority>${priority}</priority>${images.map(image => `
    <image:image><image:loc>${loc(image)}</image:loc></image:image>`).join("")}
  </url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${pages.join("")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
