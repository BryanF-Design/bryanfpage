import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { MicrosoftClarity } from "@/components/analytics/microsoft-clarity";
import { ClickTracking } from "@/components/analytics/click-tracking";
import { LanguageProvider } from "@/lib/i18n/context";
import { MotionPreferenceProvider } from "@/components/motion-preference-provider";
import { SkipLink } from "@/components/skip-link";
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
const FloatingDock = dynamic(
  () => import("@/components/floating-dock").then((m) => m.FloatingDock),
  { ssr: false }
);

// Identidad BryanF: Inter para texto e interfaz y Fraunces para titulares y
// acentos en itálica. Fuentes variables, solo el subconjunto latino (cubre
// español, acentos y ñ), con font-display: swap.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
});

const SITE_DESCRIPTION =
  "Diseño y programo páginas para negocios en México. Compara proyectos, revisa precios desde $2,000 MXN y arma tu cotización en línea.";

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
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/img/og-bryanf-apex.png",
        width: 1200,
        height: 630,
        alt: "BryanF Design. Haz que pase: precisión, ritmo y conexión.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Diseño y desarrollo web en México | BryanF Design",
    description: SITE_DESCRIPTION,
    images: ["/img/og-bryanf-apex.png"],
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
  // El lienzo claro del sitio: la barra del navegador continúa el fondo.
  themeColor: "#f5f5f4",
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
      image: `${SITE_URL}/img/og-bryanf-apex.png`,
      email: "bryanf@bryanfdesign.com",
      telephone: "+525663012505",
      priceRange: "Desde $2,000 MXN",
      currenciesAccepted: "MXN, USD",
      paymentAccepted: "Tarjeta de crédito, Tarjeta de débito, Mercado Pago, Transferencia bancaria",
      foundingDate: "2020",
      founder: { "@type": "Person", name: "Bryan F." },
      // Servicio en línea y en el domicilio del cliente. No marcar el
      // centro de la CDMX como una oficina con atención al público.
      hasMap: "https://maps.app.goo.gl/CWNcgPfAZt31K3ey6",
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
      var lang = document.cookie.match(/(?:^|; )bryanf_lang=([^;]+)/);
      if (replay === "1" || ((!lang || lang[1] === "es") && !played && replay !== "0")) {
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
      className={`${inter.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <head>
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
            <FloatingDock />
          </LanguageProvider>
          <AccessibilityPanel />
        </MotionPreferenceProvider>
      </body>
    </html>
  );
}
