// Solo enlaces públicos verificados sin ficha audiovisual. Las fichas están en projects.ts.
export const participationLinks = [
  { name: "ADH Laboratorio de Uruapan", url: "https://www.adhlaboratorios.com/" },
  { name: "Brasa Privé", url: "https://brasa-prive-site.vercel.app/" },
  { name: "Comercializadora RO. MA", url: "https://limpieza-roma.vercel.app/" },
  { name: "EM Herrajes", url: "https://www.emherrajes.com/" },
  { name: "Enterprise Value Lab", url: "https://www.evlabs.com.mx/" },
  { name: "Grupo AD Plásticos", url: "https://grupoadplasticos.com.mx/" },
  { name: "Grupo Alze", url: "https://www.grupoalze.com.mx/" },
  { name: "INDUSECC", url: "https://www.indusecc.com.mx/" },
  { name: "JMA Precision Cut", url: "https://jma-precision-cut.vercel.app/" },
  { name: "Kulcan", url: "https://kulcan.com.mx/" },
  { name: "Laboratorios LAD", url: "https://www-lad.com/" },
  { name: "OpEx Institute", url: "https://opexinstitute.com.mx/" },
  { name: "Partum Design", url: "https://www.partumdesign.com.mx/" },
  { name: "Plus Secure", url: "https://plusecure.com.mx/" },
  { name: "Urban Arquitectos", url: "https://www.urbanarquitectos.mx/" },
] as const;

export const GALLERY_SIZE = 5;

// Se distribuyen los enlaces sin captura entre las fichas, también después de filtrar.
// La primera posición de cada página queda para una imagen siempre que sea posible.
export function galleryOrder<T extends { image?: string }>(items: readonly T[]): T[] {
  const pictured = items.filter((item) => item.image);
  const links = items.filter((item) => !item.image);
  if (!links.length || !pictured.length) return [...items];
  const ordered: T[] = [];
  let image = 0, link = 0;
  while (ordered.length < items.length) {
    const size = Math.min(GALLERY_SIZE, items.length - ordered.length);
    const end = ordered.length + size;
    const pagesAfter = Math.ceil((items.length - end) / GALLERY_SIZE);
    const imagesLeft = pictured.length - image;
    // Reservar una portada incluso si la última página tiene una sola ficha.
    const target = Math.ceil(end * pictured.length / items.length) - image;
    const photos = imagesLeft ? Math.max(1, Math.min(target, imagesLeft - pagesAfter)) : 0;
    const count = size - photos;
    const slots = [2, 3, 1, 4, 0].filter((slot) => slot < size).slice(0, count);
    for (let i = 0; i < size; i++) {
      ordered.push(slots.includes(i) ? links[link++] : pictured[image++]);
    }
  }
  return ordered;
}
