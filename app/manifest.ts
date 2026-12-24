import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BryanF Design · Diseño y desarrollo web en México",
    short_name: "BryanF Design",
    description:
      "Páginas web diseñadas y programadas por la misma persona. Arma la tuya y paga en línea.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "es-MX",
    background_color: "#192440",
    theme_color: "#192440",
    categories: ["business", "design", "productivity"],
    icons: [
      { src: "/img/favicon.png", sizes: "256x256", type: "image/png", purpose: "any" },
    ],
  };
}
