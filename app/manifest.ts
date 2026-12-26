import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BryanF Design · Diseño y desarrollo web en México",
    short_name: "BryanF Design",
    description:
      "Páginas web rápidas, claras y a tu medida. Arma tu web y paga en línea.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "es-MX",
    background_color: "#101111",
    theme_color: "#101111",
    categories: ["business", "design", "productivity"],
    icons: [
      { src: "/img/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/img/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/img/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
