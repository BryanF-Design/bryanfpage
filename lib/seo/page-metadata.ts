import type { Metadata } from "next";

import { CANONICAL_SITE_URL } from "@/lib/site-url";

export const BRAND_NAME = "BryanF Design";
export const STUDIO_IMAGE = {
  url: `${CANONICAL_SITE_URL}/img/brand/estudio-social.jpg`,
  width: 1200,
  height: 630,
  alt: "BryanF Design · Diseño web a tu medida",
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
      images: [image],
    },
    twitter: {
      card,
      title,
      description,
      images: [image],
    },
  };
}
