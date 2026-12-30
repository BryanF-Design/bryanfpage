import { decemberShot } from "./project-media";

export interface Project {
  /** Matches the screenshot filename (without .png) in /public/img/portafolio/* */
  slug: string;
  name: string;
  url: string;
  /** Short, human description taken from the site's own content. Empty when
   *  we don't have the site's copy yet — the UI shows the domain instead. */
  desc: string;
  /** False cuando el recorrido en video todavía no está publicado. */
  shots?: boolean;
  /** Cubierta de archivo si todavía no hay una captura verificada. */
  cover?: boolean;
  /** Participación en equipo acreditada para esta ficha. */
  participation?: "partum";
  /** Prioridad en el índice de proyectos de /casos. */
  featured?: boolean;
}

/**
 * Proyectos con ficha pública. Las capturas se conservan en:
 *   /public/img/portafolio/{escritorio,movil,tablet}/<slug>.png
 *   /public/img/portafolio/movil-top/<slug>.webp (recorte de la primera pantalla)
 * Se generan con `node scripts/capture-portfolio.mjs <slug>`.
 */
export const projects: Project[] = [
  { slug: "gemevi-vercel-app", participation: "partum", name: "Gemevi", url: "https://gemevi.vercel.app/", desc: "Sitio web de Gemevi", featured: true, shots: false, cover: true },
  { slug: "duraza-vercel-app", participation: "partum", name: "Duraza", url: "https://duraza.vercel.app/", desc: "Sitio web de Duraza", featured: true, shots: false, cover: true },
  { slug: "haften-lyart-vercel-app", name: "Haften", url: "https://haften-lyart.vercel.app/", desc: "Expertos en HVAC/R y BMS", featured: true },
  { slug: "mixteca-web-vercel-app", participation: "partum", name: "Mixteca Foods", url: "https://www.mixtecafoods.com.mx/", desc: "Hortalizas y aromáticas de Puebla" },
  { slug: "urban-flip-com", participation: "partum", name: "Urban Flip", url: "https://urban-flip.com/", desc: "Compra y venta de propiedades" },
  { slug: "ceahestructural-com-mx", participation: "partum", name: "CEAH Estructural", url: "https://www.ceahestructural.com.mx/", desc: "Soluciones estructurales FRP y PVC" },
  { slug: "bioslaboratorios-com", participation: "partum", name: "Bios Laboratorios", url: "https://www.bioslaboratorios.com/", desc: "Laboratorio de análisis clínicos" },
  { slug: "sermaqro-com", participation: "partum", name: "SERMAQ", url: "https://www.sermaqro.com/", desc: "Renta y venta de maquinaria ligera" },
  { slug: "goldenrepublic-com-mx", participation: "partum", name: "Golden Republic", url: "https://goldenrepublic.com.mx/", desc: "Bienes raíces" },
  { slug: "serviciosecem-com-mx", participation: "partum", name: "Servicios ECEM", url: "https://serviciosecem.com.mx/", desc: "Asesoría contable y fiscal" },
  { slug: "nkmohcafe-com", participation: "partum", name: "NKMOH Café", url: "https://nkmohcafe.com/", desc: "Café de especialidad" },
  { slug: "playerapublimax-com", participation: "partum", name: "Playera Publimax", url: "https://playerapublimax.com/", desc: "Playeras personalizadas" },
  { slug: "prefabricadosmx-com", participation: "partum", name: "Prefabricados Innova", url: "https://prefabricadosmx.com/", desc: "Prefabricados de concreto" },
  { slug: "efficientplasticolors-com", participation: "partum", name: "Efficient Plasticolors", url: "https://efficientplasticolors.com/", desc: "Concentrados de color para plástico" },
  { slug: "ndt360-com-mx", participation: "partum", name: "NDT 360", url: "https://ndt360.com.mx/", desc: "Pruebas no destructivas" },
  { slug: "mielyabejas-mx", participation: "partum", name: "Miel y Abejas", url: "https://mielyabejas.mx/", desc: "Miel artesanal, del campo a tu mesa" },
  { slug: "bravologix-com-mx", participation: "partum", name: "Bravologix", url: "https://bravologix.com.mx/", desc: "Logística y transporte" },
  { slug: "koi-arquitectura-vercel-app", participation: "partum", name: "Koi Arquitectura", url: "https://www.koiarquitectura.com/", desc: "Arquitectura" },
  { slug: "repissa-vercel-app", participation: "partum", name: "Repissa", url: "https://repissa.vercel.app/", desc: "Marca y sitio web" },
  { slug: "nezga-arquitectos-vercel-app", participation: "partum", name: "NEZGA Arquitectos", url: "https://www.nezgarquitectos.com.mx/", desc: "Arquitectura y construcción" },
  { slug: "epiko-vercel-app", participation: "partum", name: "Epiko", url: "https://epiko.vercel.app/", desc: "Producción de eventos" },
];

export const desktopShot = (slug: string) =>
  decemberShot(slug, "escritorio") ?? `/img/portafolio/escritorio/${slug}.png`;
/** Primera pantalla del teléfono (390×845, WebP): lo único que muestran las
 *  maquetas y miniaturas. La captura completa sigue en /movil/ por si hace falta. */
export const mobileShot = (slug: string) =>
  decemberShot(slug, "movil") ?? `/img/portafolio/movil-top/${slug}.webp`;
export const mobileShotFull = (slug: string) => `/img/portafolio/movil/${slug}.png`;
export const tabletShot = (slug: string) =>
  decemberShot(slug, "tablet") ?? `/img/portafolio/tablet/${slug}.png`;

/** Las portadas editoriales no son capturas ni tienen recorrido en video. */
export const projectCover = (project: Project) =>
  project.cover && !decemberShot(project.slug, "escritorio") ? `/img/portafolio/portadas/${project.slug}.webp` : desktopShot(project.slug);

export const projectCoverMobile = (project: Project) =>
  project.cover && !decemberShot(project.slug, "escritorio") ? `/img/portafolio/portadas/${project.slug}-movil.webp` : mobileShot(project.slug);
