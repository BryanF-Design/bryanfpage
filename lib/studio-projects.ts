import type { Locale } from "./i18n/locales";

// Solo trabajos públicos de BryanF aprobados para el portafolio. Nunca se importan contactos o borradores.
type StudioProject = {
  id: string;
  name: string;
  url: `https://${string}`;
  credit: string;
  captured: string;
  description: Record<Locale, string>;
};

export const studioProjects: readonly StudioProject[] = [
  {
    id: "rojita-be-like",
    name: "Rojita Be Like",
    url: "https://rojita-be-like.vercel.app/",
    credit: "BryanF Design",
    captured: "2026-12-30",
    description: {
      es: "Psicología, sexología y talleres de educación sexual.",
      en: "Psychology, sexology and sex education workshops.",
      fr: "Psychologie, sexologie et ateliers d’éducation à la sexualité.",
      de: "Psychologie, Sexualwissenschaft und Workshops zur Sexualaufklärung.",
      pt: "Psicologia, sexologia e oficinas de educação sexual.",
      ja: "心理学、性科学、性教育のワークショップを紹介するサイト。",
      zh: "心理学、性学与性教育工作坊。",
    },
  },
];

export function studioShot(project: StudioProject, view: "escritorio" | "movil") {
  return `/img/portafolio/estudio/${project.id}-${view}.webp`;
}
