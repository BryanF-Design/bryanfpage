import type { Metadata } from "next";

import { CrearWebExperience } from "@/components/crear-web-experience";

export const metadata: Metadata = {
  title: "Cotiza y paga tu web en línea | BryanF Design",
  description:
    "Elige una landing desde $2,000 MXN o un sitio completo desde $3,500 MXN. Agrega funciones, revisa el total y comparte tu cotización por WhatsApp.",
  alternates: { canonical: "/crear-web" },
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: "https://www.bryanfdesign.com/crear-web",
    siteName: "BryanF Design",
    title: "Cotiza y paga tu web en línea | BryanF Design",
    description:
      "Elige una landing desde $2,000 MXN o un sitio completo desde $3,500 MXN. Agrega funciones, revisa el total y comparte tu cotización por WhatsApp.",
    images: [
      {
        url: "/img/og-bryanf-apex.png",
        width: 1200,
        height: 630,
        alt: "BryanF Design. Haz que pase: precisión, ritmo y conexión.",
      },
    ],
  },
  robots: { index: true, follow: true },
};

export default function CrearWebPage() {
  return <CrearWebExperience />;
}
