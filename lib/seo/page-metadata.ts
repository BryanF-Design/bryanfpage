import type { Metadata } from "next";

import { CANONICAL_SITE_URL } from "@/lib/site-url";

export const BRAND_NAME = "BryanF Design";
export const STUDIO_THUMBNAIL = {
  "@type": "ImageObject",
  "@id": CANONICAL_SITE_URL + "/#studio-image",
  url: CANONICAL_SITE_URL + "/img/brand/bryanf-3d.jpg",
  width: 960,
  height: 960,
  caption: "Emblema tridimensional de BryanF Design",
};
export const STUDIO_IMAGE = {
  url: `${CANONICAL_SITE_URL}/img/brand/bryanf-design-web.jpg`,
  width: 1200,
  height: 630,
  alt: "BryanF Design · Diseño y desarrollo web",
};

// Capturas fechadas por ruta. Las vistas sociales usan JPG por compatibilidad con rastreadores.
const shareAlt: Record<string, string> = {
  "/": "BryanF Design · Diseño web para vender, con la portada y el teléfono del estudio",
  "/casos": "BryanF Design · Portafolio del estudio con la ficha de Sr. Maíz, proyecto de regalo",
  "/beth": "BryanF Design · La página de Beth y la bienvenida del asistente de BryanF Design",
  "/crear-web": "BryanF Design · Configurador de BryanF Design para cotizar una página web",
  "/conoceme": "BryanF Design · Perfil de Bryan López, diseñador y desarrollador de BryanF Design",
  "/contacto": "BryanF Design · Página de contacto del estudio para hablar de un proyecto web",
  "/suscripcion": "BryanF Design · Página de consulta de disponibilidad de Todo Digital",
  "/tarjeta": "BryanF Design · Tarjeta digital de Bryan F. y su invitación a trabajar juntos",
  "/sistema-para-barberias": "BryanF Design · Sistema para barberías con reservas, lealtad y caja",
  "/diseno-ux-ui-mexico": "BryanF Design · Diseño UX/UI y ejemplo de una interfaz adaptable a computadora y teléfono",
  "/desarrollo-web-mexico": "BryanF Design · Desarrollo web a medida en México, con el emblema del estudio",
  "/diseno-web-mexico": "BryanF Design · Diseño web en CDMX con una vista de Mixteca Foods en dos pantallas",
  "/mantenimiento-web-mexico": "BryanF Design · Mantenimiento web para sitios rápidos y actualizados",
  "/paginas-web-para-negocios": "BryanF Design · Páginas web para negocios que buscan nuevos contactos",
  "/software-a-medida-mexico": "BryanF Design · Software a medida para organizar procesos de negocio",
};

function socialPreview(path: string, fallback: typeof STUDIO_IMAGE): typeof STUDIO_IMAGE {
  const alt = shareAlt[path];
  if (!Object.prototype.hasOwnProperty.call(shareAlt, path) || !alt) return fallback;
  const file = path === "/" ? "inicio" : path.slice(1);
  const version = ["/", "/casos", "/diseno-web-mexico", "/diseno-ux-ui-mexico"].includes(path) ? "-30" : "";
  return { url: CANONICAL_SITE_URL + "/img/compartir/dic26/" + file + version + ".jpg", width: 1200, height: 630, alt };
}

/**
 * Next reemplaza openGraph y twitter por separado. Definir ambos desde
 * el mismo contenido evita heredar el título del inicio en otras rutas.
 * Las URL absolutas mantienen el dominio público al generar vistas previas.
 */
export function createPageMetadata({
  path,
  title,
  description,
  type = "website",
  image: fallback = STUDIO_IMAGE,
  card = "summary_large_image",
}: {
  path: string;
  title: string;
  description: string;
  type?: "website" | "profile";
  image?: typeof STUDIO_IMAGE;
  card?: "summary_large_image" | "summary";
}): Metadata {
  // La tarjeta de un PR debe poder cargarse antes de que el archivo llegue
  // al dominio principal. Las URL canónicas se mantienen en producción.
  const image = socialPreview(path, fallback);
  const host = process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_URL : undefined;
  const preview = host && host.endsWith(".vercel.app") && image.url.startsWith(CANONICAL_SITE_URL + "/")
    ? { ...image, url: image.url.replace(CANONICAL_SITE_URL, "https://" + host) }
    : image;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      locale: "es_MX",
      siteName: BRAND_NAME,
      url: path,
      title,
      description,
      images: [preview],
    },
    twitter: {
      card,
      title,
      description,
      images: [preview],
    },
  };
}
