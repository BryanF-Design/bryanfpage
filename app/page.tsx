import dynamic from "next/dynamic";

import { LegacyHashRedirect } from "@/components/legacy-hash-redirect";
import { Clients } from "@/components/sections/clients";
import { ClosingCta } from "@/components/sections/closing-cta";
import { Cover } from "@/components/sections/cover";
import { Duel } from "@/components/sections/duel";
import { EntryServices } from "@/components/sections/entry-services";
import { Faq } from "@/components/sections/faq";
import { ProcessSteps } from "@/components/sections/process-steps";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { CaseStrips, Work } from "@/components/sections/work";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { SITE_URL } from "@/lib/seo/service-pages";

// El cotizador trae toda la lógica de pago: va en su propio archivo de JS,
// pero su texto sale en el HTML del servidor.
const Configurator = dynamic(() => import("@/components/sections/configurator").then((m) => m.Configurator));

/**
 * Preguntas clave que se quedan en el inicio (índices del diccionario):
 * tiempos, costos, qué se necesita para empezar y qué se entrega. Todas las
 * demás viven en /contacto.
 */
const KEY_FAQ = [0, 3, 4, 5] as const;

// Las preguntas del inicio como FAQPage (solo las visibles). Salen del
// diccionario en español porque el HTML del servidor siempre va en español:
// el marcado coincide palabra por palabra con lo que lee el rastreador.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${SITE_URL}/#faq`,
  url: `${SITE_URL}/`,
  inLanguage: "es-MX",
  mainEntity: KEY_FAQ.map((i) => DICTIONARIES.es.faq.items[i]).map((item) => ({
    "@type": "Question",
    name: item.title,
    acceptedAnswer: { "@type": "Answer", text: item.content },
  })),
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <SiteHeader overCover />
      <main id="main-content" tabIndex={-1}>
        <Cover />
        <Work />
        <CaseStrips />
        <Duel />
        <ProcessSteps />
        <EntryServices />
        <Configurator />
        <Clients />
        <Faq only={KEY_FAQ} moreHref="/contacto#faq" />
        <ClosingCta />
      </main>
      <LegacyHashRedirect />
      <SiteFooter />
    </>
  );
}
