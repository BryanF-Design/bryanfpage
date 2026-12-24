import type { Metadata, Viewport } from "next";
import { Saira, Schibsted_Grotesk } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import "./shell.css";
import "./home.css";
import "./pages.css";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { MicrosoftClarity } from "@/components/analytics/microsoft-clarity";
import { ClickTracking } from "@/components/analytics/click-tracking";
import { LanguageProvider } from "@/lib/i18n/context";
import { MotionPreferenceProvider } from "@/components/motion-preference-provider";
import { LuminaHost } from "@/components/lumina-host";
import { SiteBar } from "@/components/site-bar";
import { SkipLink } from "@/components/skip-link";
import { OG_IMAGE, SITE_URL } from "@/lib/seo/service-pages";

// Client-only widget, no SEO content: skip SSR entirely to shave initial payload.
const AccessibilityPanel = dynamic(
  () => import("@/components/accessibility-panel").then((m) => m.AccessibilityPanel),
  { ssr: false }
);
const LanguageNotice = dynamic(
  () => import("@/components/language-notice").then((m) => m.LanguageNotice),
  { ssr: false }
);
const FloatingDock = dynamic(
  () => import("@/components/floating-dock").then((m) => m.FloatingDock),
  { ssr: false }
);

// Lectura e interfaz: Schibsted Grotesk, abierta y clara en tamaños chicos.
// Solo se precarga "latin", que cubre los idiomas del sitio; el resto de los
// caracteres se descarga si alguna vez hacen falta.
const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Rótulos: Saira con eje de ancho. Sus curvas cuadradas son las mismas del
// rótulo "DESIGN" del logotipo; condensada cabe grande en tres líneas.
const display = Saira({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  axes: ["wdth"],
  // El respaldo automático se calcula con Saira normal y sale muy ancho para
  // un rótulo condensado; "Rotulo" (globals.css) ya trae el ancho correcto.
  adjustFontFallback: false,
  fallback: ["Rotulo", "Arial Narrow", "sans-serif"],
});

const SITE_DESCRIPTION =
  "Diseño y desarrollo web en México, desde la CDMX. Hago páginas web rápidas, claras y a tu medida para negocios de todo el país. Entregas desde 3 días hábiles.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Diseño y desarrollo web en México | BryanF Design",
    // Service metadata already owns its complete title. A global suffix
    // duplicated the brand and pushed several titles past the useful SERP width.
    template: "%s",
  },
  description: SITE_DESCRIPTION,
  applicationName: "BryanF Design",
  authors: [{ name: "Bryan F.", url: SITE_URL }],
  creator: "BryanF Design",
  publisher: "BryanF Design",
  category: "Diseño y desarrollo web",
  keywords: [
    "diseño y desarrollo web México",
    "diseño web CDMX",
    "diseño web DF",
    "desarrollo de sitios web",
    "crear una página web",
    "crear pagina web",
    "diseño web",
    "diseño web México",
    "desarrollo web",
    "desarrollo web México",
    "página web para mi negocio",
    "páginas web para negocios",
    "diseño UX/UI",
    "landing page",
    "tienda en línea",
    "e-commerce",
    "SEO técnico",
    "mantenimiento web",
    "BryanF Design",
  ],
  alternates: { canonical: "/" },
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: SITE_URL,
    siteName: "BryanF Design",
    title: "Diseño y desarrollo web en México | BryanF Design",
    description:
      "Páginas web a la medida de tu negocio, rápidas y claras, hechas desde la CDMX para todo México. Arma tu web y arrancamos.",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Diseño y desarrollo web en México | BryanF Design",
    description:
      "Páginas web a la medida de tu negocio, rápidas y claras, hechas desde la CDMX para todo México.",
    images: [OG_IMAGE.url],
  },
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
  // La barra del navegador continúa el marino del encabezado.
  themeColor: "#192440",
  viewportFit: "cover",
};

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// Un solo grafo: el estudio (negocio local de servicios), el sitio y el
// catálogo con los precios reales de lib/catalog.ts.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["ProfessionalService", "Organization"],
      "@id": ORG_ID,
      name: "BryanF Design",
      alternateName: "BryanF Design Studio",
      description:
        "Estudio de diseño y desarrollo web en México. Creamos páginas web rápidas, animadas y orientadas a conversión para negocios que quieren vender más en línea.",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/img/logotipo-blanco.png`,
        width: 2904,
        height: 1016,
      },
      image: `${SITE_URL}${OG_IMAGE.url}`,
      email: "bryanf@bryanfdesign.com",
      telephone: "+525663012505",
      priceRange: "Desde $3,500 MXN",
      currenciesAccepted: "MXN, USD",
      paymentAccepted: "Tarjeta de crédito, Tarjeta de débito, Mercado Pago, Transferencia bancaria",
      foundingDate: "2020",
      founder: { "@type": "Person", name: "Bryan F." },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Ciudad de México",
        addressRegion: "CDMX",
        addressCountry: "MX",
      },
      geo: { "@type": "GeoCoordinates", latitude: 19.4326, longitude: -99.1332 },
      areaServed: [
        { "@type": "Country", name: "México" },
        { "@type": "Country", name: "España" },
        { "@type": "Country", name: "Francia" },
      ],
      knowsLanguage: ["es", "en"],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: "+525663012505",
        email: "bryanf@bryanfdesign.com",
        availableLanguage: ["Spanish", "English"],
        areaServed: "MX",
      },
      sameAs: [
        "https://www.instagram.com/bryanf_design/",
        "https://www.facebook.com/share/1R1rS2ToKf/",
        "https://www.linkedin.com/in/bryanfdesigner",
        "https://github.com/BryanF-Design",
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Servicios de diseño y desarrollo web",
        itemListElement: [
          { name: "Desarrollo web a medida", price: 3500, url: `${SITE_URL}/desarrollo-web-mexico` },
          { name: "Actualización de sitio web", price: 1800, url: `${SITE_URL}/crear-web` },
          { name: "Mantenimiento web", price: 1000, url: `${SITE_URL}/mantenimiento-web-mexico` },
          { name: "Landing page esencial", price: 2000, url: `${SITE_URL}/paginas-web-para-negocios` },
          { name: "Kit de presencia digital", price: 1500, url: SITE_URL },
          { name: "Tarjeta de presentación digital", price: 900, url: SITE_URL },
          { name: "Tarjeta de presentación imprimible", price: 650, url: SITE_URL },
          { name: "Firma de correo profesional", price: 350, url: SITE_URL },
        ].map((service) => ({
          "@type": "Offer",
          url: service.url,
          priceCurrency: "MXN",
          price: service.price,
          itemOffered: { "@type": "Service", name: service.name, provider: { "@id": ORG_ID } },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_URL,
      name: "BryanF Design",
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
// el resto. Vive fuera de React a propósito: no depende de la hidratación, no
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
      d.classList.add("fx-on");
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
      var watch = function (root) {
        if (root.nodeType !== 1) return;
        if (root.hasAttribute("data-fx") && !root.hasAttribute("data-fx-in")) io.observe(root);
        var list = root.querySelectorAll("[data-fx]:not([data-fx-in])");
        for (var j = 0; j < list.length; j++) io.observe(list[j]);
      };
      var boot = function () {
        watch(document.body);
        new MutationObserver(function (records) {
          for (var r = 0; r < records.length; r++) {
            var added = records[r].addedNodes;
            for (var k = 0; k < added.length; k++) watch(added[k]);
          }
        }).observe(document.body, { childList: true, subtree: true });
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
      else boot();
    } catch (_) {
      document.documentElement.classList.remove("fx-on");
    }
  })();
`;

// Intro de marca: decide en el <head>, antes de pintar, si esta visita la
// lleva. Solo la primera entrada al inicio de la sesión; nunca al volver
// atrás, con ancla, desde otra página del sitio o con movimiento reducido.
// La animación es CSS (app/shell.css) y no tapa nada: cualquier toque, tecla
// o giro de rueda la termina en su estado final sin consumir esa acción. Si
// este script falla, la clase no existe y la página se ve completa.
const introBootstrap = `
  (function () {
    try {
      var d = document.documentElement;
      if (location.pathname !== "/") return;
      var seen = true;
      try { seen = sessionStorage.getItem("bfd-intro") === "1"; sessionStorage.setItem("bfd-intro", "1"); } catch (_) {}
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (seen || location.hash || (nav && nav.type !== "navigate") ||
        (document.referrer && document.referrer.indexOf(location.origin) === 0) ||
        d.classList.contains("a11y-reduce-motion") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      d.classList.add("opening");
      var types = ["pointerdown", "touchstart", "keydown", "wheel"];
      var end = function () {
        d.classList.remove("opening");
        for (var i = 0; i < types.length; i++) removeEventListener(types[i], end, true);
      };
      for (var i = 0; i < types.length; i++) addEventListener(types[i], end, { capture: true, passive: true });
      addEventListener("animationend", function (e) { if (e.animationName === "intro-seam") setTimeout(end, 90); });
      setTimeout(end, 4000);
    } catch (_) {
      document.documentElement.classList.remove("opening");
    }
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${sans.variable} ${display.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: a11yBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: fxBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
        {/* Google tag (gtag.js) */}
        <GoogleAnalytics />
        <MicrosoftClarity />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans">
        <ClickTracking />
        <MotionPreferenceProvider>
          <LanguageProvider>
            <SkipLink />
            {children}
            <SiteBar />
            <LanguageNotice />
            <FloatingDock />
            <LuminaHost />
          </LanguageProvider>
          <AccessibilityPanel />
        </MotionPreferenceProvider>
      </body>
    </html>
  );
}
