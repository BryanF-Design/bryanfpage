import { CARD } from "@/lib/contact-card";
import { studioProjects, studioShot } from "@/lib/studio-projects";
import { projectCover, projects } from "@/lib/projects";

import { STUDIO_IMAGE, STUDIO_THUMBNAIL } from "@/lib/seo/page-metadata";
import { SITE_URL, servicePages } from "@/lib/seo/service-pages";

// Fechas de cambios de contenido, independientes de la fecha de la petición.
// Solo páginas canónicas e indexables. /gracias y /suscripcion tienen noindex.
// Actualización de los datos estructurados del sitio y de las páginas legales.
const SCHEMA_UPDATE = new Date("2026-12-27T20:35:00Z");
const PORTFOLIO_UPDATE = new Date("2026-12-30T09:27:00Z");
const STUDIO_RELEASE = new Date("2026-12-27T21:07:00Z");

// XML explícito para conservar las imágenes de cada caso de estudio.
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
    { url: SITE_URL, images: [STUDIO_THUMBNAIL.url, STUDIO_IMAGE.url, SITE_URL + "/img/brand/monograma.webp", SITE_URL + "/img/brand/orbita.webp"], lastModified: PORTFOLIO_UPDATE, changeFrequency: "weekly", priority: 1 },
    // Cotizador con URL propia: arma y paga tu web.
    {
      url: `${SITE_URL}/crear-web`,
      lastModified: SCHEMA_UPDATE,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // Landings de servicio (lib/seo/service-pages.ts).
    ...servicePages.map((page) => ({
      url: `${SITE_URL}/${page.slug}`,
      lastModified: PORTFOLIO_UPDATE,
      changeFrequency: "monthly" as const,
      priority: page.priority,
    })),
    // Barber OS: sistema de reservas y lealtad para barberías.
    {
      url: `${SITE_URL}/sistema-para-barberias`,
      lastModified: PORTFOLIO_UPDATE,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    // Páginas que salieron del inicio: contacto (con todas las preguntas
    // frecuentes), casos completos, Bryan y Beth.
    { url: `${SITE_URL}/contacto`, lastModified: SCHEMA_UPDATE, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/casos`,
      images: [
        ...studioProjects.map((project) => SITE_URL + studioShot(project, "escritorio")),
        ...projects.map((project) => SITE_URL + projectCover(project)),
        SITE_URL + "/img/cv/shots/cortmart.webp",
      ],
      lastModified: new Date("2026-12-30T16:10:00Z"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/conoceme`,
      images: ["/img/brand/bryan-cutout.webp", "/img/me/about-photo.png", "/img/brand/globe.webp"].map(path => SITE_URL + path),
      lastModified: PORTFOLIO_UPDATE, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/beth`,
      images: [SITE_URL + "/img/beth/v2/cutout/normal.webp"],
      lastModified: STUDIO_RELEASE, changeFrequency: "monthly", priority: 0.7 },
    // La vista previa se comparte también por mensajería.
    {
      url: `${SITE_URL}/tarjeta`,
      images: [SITE_URL + "/img/brand/bryan-tarjeta.jpg", SITE_URL + CARD.photo.src],
      lastModified: SCHEMA_UPDATE,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    // Legales (HTML estático servido en /privacidad y /terminos).
    { url: `${SITE_URL}/privacidad`, lastModified: SCHEMA_UPDATE, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terminos`, lastModified: SCHEMA_UPDATE, changeFrequency: "yearly", priority: 0.3 },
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
    <priority>${priority}</priority>${Array.from(new Set(images)).map(image => `
    <image:image><image:loc>${loc(image)}</image:loc></image:image>`).join("")}
  </url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${pages.join("")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
