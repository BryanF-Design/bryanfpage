"use client";

import dynamic from "next/dynamic";
import { DeviceIntro } from "@/components/intro/device-intro";
import { HeroPop } from "@/components/sections/hero-pop";
import { SiteHeader } from "@/components/sections/site-header";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { SITE_URL } from "@/lib/seo/service-pages";

// Below-the-fold sections: code-split so the initial hydration bundle stays
// small (main lever on mobile TBT). SSR stays on (default) for all of these
// so their text/links are still present in the server HTML for SEO/crawlers
// — only the client JS is deferred into separate chunks.
const ClosingCta = dynamic(() =>
  import("@/components/sections/closing-cta").then((m) => m.ClosingCta)
);
const ProcessSteps = dynamic(() =>
  import("@/components/home/process-steps").then((m) => m.ProcessSteps)
);
const SocialProof = dynamic(() =>
  import("@/components/home/social-proof").then((m) => m.SocialProof)
);
const HomePricing = dynamic(() =>
  import("@/components/home/home-pricing").then((m) => m.HomePricing)
);
const LuminaPanel = dynamic(() =>
  import("@/components/home/lumina-panel").then((m) => m.LuminaPanel)
);
const AboutPanel = dynamic(() =>
  import("@/components/home/about-panel").then((m) => m.AboutPanel)
);
const ClientLogos = dynamic(() =>
  import("@/components/sections/client-logos").then((m) => m.ClientLogos)
);
const EntryServices = dynamic(() =>
  import("@/components/sections/entry-services").then((m) => m.EntryServices)
);
const Configurator = dynamic(() =>
  import("@/components/sections/configurator").then((m) => m.Configurator)
);
const Faq = dynamic(() => import("@/components/sections/faq").then((m) => m.Faq));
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

/** Clientes con su sitio en línea (nombres reales) para la lista de casos. */
const CLIENT_NAMES = [
  "CortMart",
  "MC Spine",
  "Golden Muuse",
  "Koi Arquitectura",
  "Mixteca",
  "Efficient Plasticolors",
  "NKMOH Café",
  "Gecomex",
];

// Las preguntas frecuentes del home como FAQPage (solo las visibles). Se arman
// con el diccionario en español porque el HTML del servidor siempre sale en
// español: el marcado coincide palabra por palabra con lo que lee el rastreador.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${SITE_URL}/#faq`,
  url: `${SITE_URL}/`,
  inLanguage: "es-MX",
  // Las mismas 4 preguntas cortas que se ven en el inicio (Prompt 9).
  mainEntity: DICTIONARIES.es.v2.faq.items.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

// La intro 3D solo corre si alguien la pide (enlace del pie → /?intro=1): el
// hero y el precio van primero. En teléfono o con movimiento reducido, nunca.
const INTRO_BOOTSTRAP = `(function(){try{var d=document.documentElement;var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches||d.classList.contains("a11y-reduce-motion");var m=window.matchMedia("(max-width: 767px), (max-aspect-ratio: 3/4)").matches;var a=new URLSearchParams(location.search).has("intro");var p=a&&!r&&!m;if(!a)d.classList.add("intro-seen");d.dataset.intro=p?"pending":"off";if(p){d.classList.add("intro-lock");setTimeout(function(){if(!d.classList.contains("intro-live")){d.classList.remove("intro-lock");d.classList.add("intro-seen");d.dataset.intro="off"}},12000)}}catch(e){}})();`;

export default function HomePage() {
  const { t } = useLanguage();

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
      <SiteHeader />

      {/* Intro 3D, a petición (/?intro=1). Sin eso, ni se descarga. */}
      <DeviceIntro />

      <main id="main-content" tabIndex={-1} className="sheet-main">
        <HeroPop />

        {/* Primero el trabajo; luego qué hace Bryan y cuánto cuesta. */}
        <SocialProof names={CLIENT_NAMES} />

        <HomePricing />

        <Configurator />

        <EntryServices />

        <ProcessSteps />

        {/* Quién contesta: Bryan y, cuando él no está, Lumina. */}
        <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <AboutPanel />
          <LuminaPanel />
        </div>

        {/* Testimonios: pendientes hasta que Bryan pase los reales (nombre,
            negocio y foto). No se inventa ninguno. */}

        <ClientLogos />

        <Faq items={t.v2.faq.items.map((f) => ({ title: f.q, content: f.a }))} moreHref="/contacto#faq" />

        <ClosingCta />
      </main>

      <LuminaChat />
      <LegacyHashRedirect />
      <SiteFooter />
    </>
  );
}
