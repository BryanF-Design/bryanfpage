import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import "./globals.css";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { MicrosoftClarity } from "@/components/analytics/microsoft-clarity";
import { ClickTracking } from "@/components/analytics/click-tracking";
import { LanguageProvider } from "@/lib/i18n/context";
import { MotionPreferenceProvider } from "@/components/motion-preference-provider";
import { SkipLink } from "@/components/skip-link";
import { STUDIO_FACTS } from "@/lib/catalog";
import { CARD } from "@/lib/contact-card";
import { BRAND_NAME, STUDIO_IMAGE, STUDIO_THUMBNAIL, createPageMetadata } from "@/lib/seo/page-metadata";
import { landingPrice, servicePrice } from "@/lib/seo/pricing";
import { SITE_URL } from "@/lib/seo/service-pages";

// Client-only widget, no SEO content: skip SSR entirely to shave initial payload.
const AccessibilityPanel = dynamic(
  () => import("@/components/accessibility-panel").then((m) => m.AccessibilityPanel),
  { ssr: false }
);
const LanguageNotice = dynamic(
  () => import("@/components/language-notice").then((m) => m.LanguageNotice),
  { ssr: false }
);
const SITE_DESCRIPTION =
  `Diseño sitios web, tiendas en línea y software a medida para negocios en México. Explora el portafolio de BryanF Design y cotiza desde ${landingPrice} MXN.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...createPageMetadata({
    path: "/",
    title: "BryanF Design | Diseño web y software a medida en México",
    description: SITE_DESCRIPTION,
  }),
  applicationName: BRAND_NAME,
  authors: [{ name: CARD.fullName, url: `${SITE_URL}/conoceme` }],
  creator: BRAND_NAME,
  publisher: BRAND_NAME,
  category: "Diseño y desarrollo web",
  formatDetection: { telephone: false, address: false, email: false },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#101111",
};

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// Horario habitual de atención en hora local de Ciudad de México.
// En el marcado para buscadores, 00:00–23:59 indica un día de 24 horas.
const serviceHours = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "00:00",
    closes: "23:59",
  },
  { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "08:00", closes: "21:00" },
  { "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "08:00", closes: "19:30" },
];

// Un solo grafo: el estudio (negocio local de servicios), el sitio y el
// catálogo con los precios reales de lib/catalog.ts.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["ProfessionalService", "Organization"],
      "@id": ORG_ID,
      name: BRAND_NAME,
      alternateName: "BryanF Design Studio",
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/img/brand/icon-512.png`,
        width: 512,
        height: 512,
      },
      image: [STUDIO_THUMBNAIL, STUDIO_IMAGE.url],
      email: CARD.email,
      telephone: CARD.phone,
      priceRange: `Desde ${landingPrice} MXN`,
      currenciesAccepted: "MXN, USD",
      paymentAccepted: "Tarjeta de crédito, Tarjeta de débito, Mercado Pago, Transferencia bancaria",
      foundingDate: String(STUDIO_FACTS.studioSince),
      founder: {
        "@type": "Person",
        "@id": `${SITE_URL}/conoceme#bryan`,
        name: CARD.fullName,
        url: `${SITE_URL}/conoceme`,
      },
      // Servicio en línea y en el domicilio del cliente. No marcar el
      // centro de la CDMX como una oficina con atención al público.
      hasMap: CARD.reviewUrl,
      areaServed: [
        { "@type": "Country", name: "México" },
        { "@type": "Country", name: "España" },
        { "@type": "Country", name: "Francia" },
      ],
      knowsLanguage: ["es", "en"],
      openingHoursSpecification: serviceHours,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        hoursAvailable: serviceHours,
        telephone: CARD.phone,
        email: CARD.email,
        availableLanguage: ["Spanish", "English"],
        areaServed: "MX",
      },
      sameAs: Object.values(CARD.social),
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Servicios de diseño y desarrollo web",
        itemListElement: [
          { name: "Desarrollo web a medida", id: "full", url: `${SITE_URL}/desarrollo-web-mexico` },
          { name: "Actualización de sitio web", id: "update", url: `${SITE_URL}/crear-web` },
          { name: "Mantenimiento web", id: "maintenance", url: `${SITE_URL}/mantenimiento-web-mexico` },
          { name: "Landing page esencial", id: "landing", url: `${SITE_URL}/paginas-web-para-negocios` },
          { name: "Kit de presencia digital", id: "kitPresencia", url: SITE_URL + "/crear-web#servicios-entrada" },
          { name: "Tarjeta de presentación digital", id: "tarjetaDigital", url: SITE_URL + "/crear-web#servicios-entrada" },
          { name: "Tarjeta de presentación imprimible", id: "tarjetaImprimible", url: SITE_URL + "/crear-web#servicios-entrada" },
          { name: "Firma de correo profesional", id: "firmaCorreo", url: SITE_URL + "/crear-web#servicios-entrada" },
        ].map((service) => ({
          "@type": "Offer",
          url: service.url,
          priceCurrency: "MXN",
          price: servicePrice(service.id),
          itemOffered: { "@type": "Service", name: service.name, provider: { "@id": ORG_ID } },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_URL,
      name: BRAND_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "es-MX",
      publisher: { "@id": ORG_ID },
    },
  ],
};

// El panel completo se hidrata de forma diferida, pero la preferencia de
// movimiento debe existir antes del primer frame para evitar animaciones
// iniciales en visitas posteriores.
const a11yBootstrap = `
  try {
    var saved = JSON.parse(localStorage.getItem("bfd-a11y") || "{}");
    if (saved.reduceMotion === true) {
      document.documentElement.classList.add("a11y-reduce-motion");
    }
  } catch (_) {}
`;

// Entradas de escena. Un solo IntersectionObserver para todo el sitio marca
// con `data-fx-in` cada elemento `[data-fx]` que entra en pantalla; el CSS hace
// el resto. Vive fuera de React a propósito: espera al montaje inicial, no
// re-renderiza nada y, si el script no corre, `fx-on` nunca se activa y todo
// el contenido queda visible desde el HTML inicial.
// El envoltorio observado nunca se desplaza (viajan sus hijos, ver
// globals.css); `data-fx-done` retira la transición de entrada al terminar.
const fxBootstrap = `
  (function () {
    try {
      var d = document.documentElement;
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        d.classList.contains("a11y-reduce-motion");
      if (reduce || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          if (e.isIntersecting) {
            var el = e.target;
            el.setAttribute("data-fx-in", "");
            io.unobserve(el);
            var delay = parseFloat(getComputedStyle(el).getPropertyValue("--fx-delay")) || 0;
            setTimeout(function (node) { node.setAttribute("data-fx-done", ""); }, delay + 900, el);
          }
        }
      }, { rootMargin: "0px 0px -4% 0px", threshold: 0.01 });
      // Reveals .reveal (CSS con animation-timeline: view()): al completar su
      // entrada quedan fijos, una sola vez. Sin scroll-timeline, este mismo
      // observador dispara la transición de 350 ms.
      var ro = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("reveal-done");
            ro.unobserve(entries[i].target);
          }
        }
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
      var watch = function (root) {
        if (root.nodeType !== 1) return;
        if (root.hasAttribute("data-fx") && !root.hasAttribute("data-fx-in")) io.observe(root);
        var list = root.querySelectorAll("[data-fx]:not([data-fx-in])");
        for (var j = 0; j < list.length; j++) io.observe(list[j]);
        if (root.classList.contains("reveal") && !root.classList.contains("reveal-done")) ro.observe(root);
        var rl = root.querySelectorAll(".reveal:not(.reveal-done)");
        for (var k = 0; k < rl.length; k++) ro.observe(rl[k]);
      };
      var boot = function () {
        // No alterar los atributos del HTML durante la hidratación. La primera
        // pantalla ya se ve al montar, así que animamos solo lo que va entrando.
        var visible = document.querySelectorAll("[data-fx]");
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].getBoundingClientRect().top < window.innerHeight) {
            visible[i].setAttribute("data-fx-in", "");
            visible[i].setAttribute("data-fx-done", "");
          }
        }
        d.classList.add("fx-on");
        watch(document.body);
        new MutationObserver(function (records) {
          for (var r = 0; r < records.length; r++) {
            var added = records[r].addedNodes;
            for (var k = 0; k < added.length; k++) watch(added[k]);
          }
        }).observe(document.body, { childList: true, subtree: true });
      };
      window.addEventListener("studio:ready", boot, { once: true });
    } catch (_) {
      document.documentElement.classList.remove("fx-on");
    }
  })();
`;

// Preloader de entrada: solo en escritorio y solo la primera vista de la
// sesión, con un máximo de 1 segundo y botón "Saltar". Corre en el <head>,
// antes de pintar: en móvil, en el inicio (el hero con precio y WhatsApp va
// primero), en el CV (trae su propia intro), con movimiento reducido o si ya
// se vio, el telón ni aparece. Vive en el HTML y se retira solo con CSS, así
// que nunca bloquea aunque el JS tarde, y nunca recibe clics (salvo Saltar).
const preloaderBootstrap = `
  try {
    var d = document.documentElement;
    var seen = false;
    try { seen = sessionStorage.getItem("bfd-preloaded") === "1"; sessionStorage.setItem("bfd-preloaded", "1"); } catch (_) {}
    var home = location.pathname === "/";
    // La entrada 3D del estudio tiene su propio límite antes de hidratar.
    if (home && !location.hash && !d.classList.contains("a11y-reduce-motion") &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var replay = new URLSearchParams(location.search).get("intro");
      var played = false;
      try { played = sessionStorage.getItem("bfd-intro-seen") === "1"; } catch (_) {}
      if (replay === "1" || (!played && replay !== "0")) {
        d.classList.add("studio-show");
        var closeStudio = function() {
          d.classList.remove("studio-show");
          document.removeEventListener("click", skipStudio);
        };
        var skipStudio = function(e) {
          if (e.target.closest && e.target.closest(".studio-skip")) closeStudio();
        };
        document.addEventListener("click", skipStudio);
        setTimeout(closeStudio, 5200);
      }
    }
    var mobile = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    if (seen || home || mobile || location.pathname.indexOf("/cv") === 0 || d.classList.contains("a11y-reduce-motion") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.classList.add("pl-skip");
    } else {
      document.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest(".site-preloader__skip")) d.classList.add("pl-skip");
      });
    }
  } catch (_) {}
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
    >
      <head>
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/anton-latin.woff2" />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/archivo-variable-latin.woff2" />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/instrument-sans-latin.woff2" />
        <script dangerouslySetInnerHTML={{ __html: a11yBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: fxBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: preloaderBootstrap }} />
        {/* Google tag (gtag.js) */}
        <GoogleAnalytics />
        <MicrosoftClarity />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans">
        {/* Telón de entrada con el logotipo oficial (blanco sobre tinta). */}
        <div aria-hidden className="site-preloader">
          <div className="site-preloader__inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/brand/logo-light.png"
              alt=""
              width={720}
              height={253}
              decoding="async"
              loading="lazy"
              className="site-preloader__logo"
            />
            <span className="site-preloader__bar" />
          </div>
          <button type="button" tabIndex={-1} className="site-preloader__skip">
            Saltar
          </button>
        </div>
        <ClickTracking />
        <MotionPreferenceProvider>
          <LanguageProvider>
            <SkipLink />
            {children}
            <LanguageNotice />
          </LanguageProvider>
          <AccessibilityPanel />
        </MotionPreferenceProvider>
      </body>
    </html>
  );
}
