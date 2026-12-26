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
  image = STUDIO_IMAGE,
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
