import { projects, type Project } from "@/lib/projects";

const bySlug = new Map(projects.map((p) => [p.slug, p]));
const pick = (slug: string) => bySlug.get(slug) as Project;

/** Abre la sección de proyectos: es el corte central de la portada. */
export const FEATURED = pick("mixteca-web-vercel-app");

/** Recién publicados, en el orden del collage. `phone` usa la captura móvil. */
export const RECENT: { project: Project; phone: boolean }[] = [
  { project: pick("gecomex-web-vercel-app"), phone: false },
  { project: pick("epiko-vercel-app"), phone: true },
  { project: pick("efficientplasticolors-com"), phone: true },
  { project: pick("ceahestructural-com-mx"), phone: false },
];

/** Los casos con problema, decisión y resultado en el diccionario. */
export const CASE_SLUGS = [
  "koi-arquitectura-vercel-app",
  "element-experiences-com",
  "efficientplasticolors-com",
  "nkmohcafe-com",
] as const;
export type CaseSlug = (typeof CASE_SLUGS)[number];
export const CASES = CASE_SLUGS.map((slug) => ({ slug, project: pick(slug) }));

export const hostname = (url: string) => new URL(url).hostname.replace(/^www\./, "");
