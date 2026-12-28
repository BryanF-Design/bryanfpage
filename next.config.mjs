/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  env: { NEXT_PUBLIC_BFD_PREVIEW: process.env.VERCEL_ENV === "preview" ? "1" : "0" },
  poweredByHeader: false,
  images: {
    // Nunca variantes de 3840 px: el máximo es 1600 (hero). Tarjetas a 800 y
    // miniaturas a 400 con los cargadores de lib/image-loaders.ts.
    deviceSizes: [400, 800, 1200, 1600],
    imageSizes: [32, 64, 128, 256],
    formats: ["image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lottie.host" },
    ],
  },
  // "Fundador" y "Conóceme" son la misma página. Las URLs .html vienen del
  // sitio estático anterior (siguen en /public y Google las vio como
  // duplicadas de su versión limpia): todas apuntan a una sola URL.
  async redirects() {
    return [
      // Miniaturas que todavía pueden solicitar los lectores de enlaces.
      ...["/img/og-bryanf-apex.png", "/img/og-bryanf-apex.svg", "/img/brand/estudio-social.jpg"].map(source => ({
        source, destination: "/img/brand/bryanf-design-web.jpg", permanent: true,
      })),
      { source: "/lumina", destination: "/beth", permanent: true },
      { source: "/img/lumina/:path*", destination: "/img/beth/:path*", permanent: true },
      { source: "/video/lumina-:name", destination: "/video/beth-:name", permanent: true },
      { source: "/fundador", destination: "/conoceme", permanent: true },
      { source: "/conoce-a-bryan", destination: "/conoceme", permanent: true },
      // Atajos solicitados que tienen destino en la navegación actual.
      // /cv se retiró sin sustituto y debe seguir respondiendo 404.
      { source: "/portafolio", destination: "/casos", permanent: true },
      { source: "/precios", destination: "/#precios", permanent: true },
      { source: "/proceso", destination: "/conoceme#proceso", permanent: true },
      { source: "/servicios", destination: "/crear-web#servicios-entrada", permanent: true },
      { source: "/desarrollo-software", destination: "/software-a-medida-mexico", permanent: true },
      ...["desarrollo-web", "diseno-web", "diseno-ux-ui", "mantenimiento-web"].map(slug => ({
        source: "/" + slug, destination: "/" + slug + "-mexico", permanent: true,
      })),
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/crear-web.html", destination: "/crear-web", permanent: true },
      { source: "/privacidad.html", destination: "/privacidad", permanent: true },
      { source: "/terminos.html", destination: "/terminos", permanent: true },
      { source: "/gracias.html", destination: "/gracias", permanent: true },
    ];
  },
  // Clean URLs for the legacy pages still served as static files from /public
  // (legal pages + post-payment briefing, pending migration to Next routes).
  // `/crear-web` ya NO se reescribe: ahora es una ruta React real
  // (app/crear-web) con el Configurador nuevo y el catálogo centralizado.
  async rewrites() {
    return [
      // Icono del sitio estático. La versión en minúsculas sigue en uso en Wallet.
      // Una redirección por mayúsculas se aplicaría también al destino en Next.
      { source: "/img/FAVICON.png", destination: "/img/favicon.png" },
      { source: "/privacidad", destination: "/privacidad.html" },
      { source: "/terminos", destination: "/terminos.html" },
      { source: "/gracias", destination: "/gracias.html" },
    ];
  },
  // Baseline security headers on every response.
  async headers() {
    // Las páginas estáticas de Next hidratan con scripts en línea. Los
    // atributos ejecutables y los orígenes ajenos al sitio y analítica
    // se bloquean también fuera de las rutas de pago.
    const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${devEval} https://*.googletagmanager.com https://*.clarity.ms`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com https://*.clarity.ms https://c.bing.com",
      "font-src 'self' data:",
      "connect-src 'self' https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://*.google.com https://*.clarity.ms https://c.bing.com",
      "script-src-attr 'none'",
      "frame-ancestors 'none'",
      // El único marco permitido es el documento aislado de medición. Los
      // scripts y solicitudes de Meta siguen bloqueados en el sitio principal.
      "frame-src https://www.bryanfdesign.com/medicion/",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=(), usb=(), serial=(), display-capture=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      // El controlador /medicion/[page] entrega una CSP de origen opaco,
      // sin acceso a los scripts ni a los datos de la página principal.
      {
        source: "/:path((?!medicion/[^/]+$).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
      ...["/api/:path*", "/tarjeta/google-wallet", "/gracias", "/gracias.html"].map(source => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, nosnippet" },
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      })),
    ];
  },
};

export default nextConfig;
