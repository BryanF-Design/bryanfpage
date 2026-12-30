// Las fechas de archivo documentan la incorporación de la imagen a Git. No datan el sitio externo.
type Media = { kind: "capture" | "cover" | "archive"; day: string; phone?: string };
const media: Record<string, Media> = {
  "gemevi-vercel-app": { kind: "capture", day: "2026-12-29", phone: "2026-12-29" },
  "duraza-vercel-app": { kind: "capture", day: "2026-12-30", phone: "2026-12-30" },
  "haften-lyart-vercel-app": { kind: "capture", day: "2026-12-29", phone: "2026-12-29" },
  "mixteca-web-vercel-app": { kind: "archive", day: "2026-10-09" },
  "urban-flip-com": { kind: "archive", day: "2026-10-09" },
  "ceahestructural-com-mx": { kind: "archive", day: "2026-10-08" },
  "bioslaboratorios-com": { kind: "archive", day: "2026-10-09" },
  "sermaqro-com": { kind: "archive", day: "2026-10-09" },
  "goldenrepublic-com-mx": { kind: "archive", day: "2026-06-23" },
  "serviciosecem-com-mx": { kind: "archive", day: "2026-06-23" },
  "nkmohcafe-com": { kind: "archive", day: "2026-06-23" },
  "playerapublimax-com": { kind: "archive", day: "2026-06-23" },
  "prefabricadosmx-com": { kind: "archive", day: "2026-06-23" },
  "efficientplasticolors-com": { kind: "archive", day: "2026-06-23" },
  "ndt360-com-mx": { kind: "archive", day: "2026-06-23" },
  "mielyabejas-mx": { kind: "archive", day: "2026-06-23" },
  "bravologix-com-mx": { kind: "archive", day: "2026-06-23" },
  "koi-arquitectura-vercel-app": { kind: "capture", day: "2026-12-29", phone: "2026-12-29" },
  "repissa-vercel-app": { kind: "archive", day: "2026-06-23" },
  "nezga-arquitectos-vercel-app": { kind: "archive", day: "2026-06-23" },
  "epiko-vercel-app": { kind: "archive", day: "2026-06-23" },
  "cortmart": { kind: "archive", day: "2026-11-05" },
};

export const projectMedia = (slug: string): Media | undefined =>
  Object.prototype.hasOwnProperty.call(media, slug) ? media[slug] : undefined;

// Las rutas históricas siguen disponibles. Las variantes nuevas llevan una URL propia.
export function decemberShot(slug: string, view: "escritorio" | "movil" | "tablet") {
  const item = projectMedia(slug);
  if (!item?.phone) return;
  if (view === "movil" && item.kind !== "capture") return;
  if (view === "tablet" && slug !== "koi-arquitectura-vercel-app") return;
  return "/img/portafolio/dic26/" + slug + "-" + view + ".webp";
}
