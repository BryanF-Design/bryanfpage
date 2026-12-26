import { ContactoPage } from "@/components/pages/contacto-page";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { SITE_URL } from "@/lib/seo/service-pages";

export const metadata = createPageMetadata({
  path: "/contacto",
  title: "Contacto y preguntas frecuentes | BryanF Design",
  description:
    "Escríbeme por WhatsApp o correo. Consulta horarios, entregas y pagos. Podemos trabajar en línea o coordinar una visita a tu negocio."
});

// Todas las preguntas frecuentes viven aquí; el HTML del servidor sale en
// español, así que el marcado coincide con lo que lee el rastreador.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${SITE_URL}/contacto#faq`,
  url: `${SITE_URL}/contacto`,
  inLanguage: "es-MX",
  isPartOf: { "@id": `${SITE_URL}/#website` },
  about: { "@id": `${SITE_URL}/#organization` },
  mainEntity: DICTIONARIES.es.faq.items.map((item) => ({
    "@type": "Question",
    name: item.title,
    acceptedAnswer: { "@type": "Answer", text: item.content },
  })),
};

export default function Page() {
  return <ContactoPage faqJsonLd={faqJsonLd} />;
}
