"use client";

import dynamic from "next/dynamic";
import { DeviceIntro } from "@/components/intro/device-intro";
import { TintaHero } from "@/components/sections/tinta/hero";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { SiteHeader } from "@/components/sections/site-header";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { SITE_URL } from "@/lib/seo/service-pages";

// Below-the-fold sections: code-split so the initial hydration bundle stays
// small (main lever on mobile TBT). SSR stays on (default) for all of these
// so their text/links are still present in the server HTML for SEO/crawlers
// — only the client JS is deferred into separate chunks.
const TintaWork = dynamic(() => import("@/components/sections/tinta/work").then((m) => m.TintaWork));
const TintaCases = dynamic(() => import("@/components/sections/tinta/work").then((m) => m.TintaCases));
const TintaPeople = dynamic(() =>
  import("@/components/sections/tinta/studio").then((m) => m.TintaPeople)
);
const TintaProcess = dynamic(() =>
  import("@/components/sections/tinta/studio").then((m) => m.TintaProcess)
);
const TintaEntry = dynamic(() =>
  import("@/components/sections/tinta/studio").then((m) => m.TintaEntry)
);
const TintaClients = dynamic(() =>
  import("@/components/sections/tinta/studio").then((m) => m.TintaClients)
);
const Configurator = dynamic(() =>
  import("@/components/sections/configurator").then((m) => m.Configurator)
);
const TintaFaq = dynamic(() => import("@/components/sections/tinta/closing").then((m) => m.TintaFaq));
const TintaClosing = dynamic(() =>
  import("@/components/sections/tinta/closing").then((m) => m.TintaClosing)
);
const SiteFooter = dynamic(() =>
  import("@/components/sections/site-footer").then((m) => m.SiteFooter)
);
// Client-only widgets, no SEO content: skip SSR entirely to shave initial payload.
const LegacyHashRedirect = dynamic(
  () => import("@/components/legacy-hash-redirect").then((m) => m.LegacyHashRedirect),
  { ssr: false }
);
const LuminaChat = dynamic(
  () => import("@/components/lumina-chat").then((m) => m.LuminaChat),
  { ssr: false }
);

/**
 * Preguntas clave que se quedan en el inicio (índices del diccionario):
 * tiempos, costos, qué se necesita para empezar y qué se entrega. Todas las
 * demás viven en /contacto.
 */
const KEY_FAQ = [0, 3, 4, 5] as const;

// Las preguntas frecuentes del home como FAQPage (solo las visibles). Se arman
// con el diccionario en español porque el HTML del servidor siempre sale en
// español: el marcado coincide palabra por palabra con lo que lee el rastreador.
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

const INTRO_BOOTSTRAP = `(function(){try{var d=document.documentElement;var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches||d.classList.contains("a11y-reduce-motion");d.dataset.intro=r?"off":"pending"}catch(e){}})();`;

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {/* Antes de pintar el hero: si la intro va a correr, su entrada espera a
          que la cámara entre a la pantalla (`html[data-intro="pending"]`). */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_BOOTSTRAP }} />
      <noscript>
        <style>{`.device-intro{display:none!important}`}</style>
      </noscript>
      <ScrollProgress />
      <SiteHeader />

      {/* Intro: laptop (o teléfono) que se enciende con el preloader en
          pantalla; al deslizar, la cámara entra y aparece la web. */}
      <DeviceIntro />

      <main id="main-content" tabIndex={-1} className="tinta">
        <TintaHero />
        <TintaWork />
        <TintaCases />
        <TintaPeople />
        <TintaProcess />
        <TintaEntry />
        {/* El resumen del cotizador se apoya en la masa de tinta. */}
        <div className="tn-s tn-spine tn-conf">
          <div aria-hidden className="tn-mass" />
          <Configurator />
        </div>
        <TintaClients />
        <TintaFaq only={KEY_FAQ} />
        <TintaClosing />
      </main>

      <LuminaChat />
      <LegacyHashRedirect />
      <SiteFooter />
    </>
  );
}
