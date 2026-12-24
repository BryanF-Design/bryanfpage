import type { Dictionary } from "@/lib/i18n/dictionaries";

export const WHATSAPP_URL = "https://wa.me/525663012505";
export const CLIENT_PORTAL_URL = "https://access.bryanfdesign.com.mx/";
export const PHONE = { label: "+52 56 6301 2505", href: "tel:+525663012505" };
export const EMAIL = { label: "bryanf@bryanfdesign.com", href: "mailto:bryanf@bryanfdesign.com" };
export const GOOGLE_REVIEW_URL = "https://maps.app.goo.gl/CWNcgPfAZt31K3ey6";

export interface NavItem {
  key: string;
  href: string;
  label: string;
  /** Una línea que dice qué hay ahí; sale en el menú completo. */
  line?: string;
  /** Vista previa real del destino (960 × 720). */
  preview: string;
}

/** Destinos principales, en el orden en que suelen necesitarse. */
export function mainNav(t: Dictionary): NavItem[] {
  const l = t.menu.lines;
  return [
    { key: "projects", href: "/#projects", label: t.nav.proyectos, line: l.projects, preview: "/img/menu/proyectos.webp" },
    { key: "cases", href: "/casos", label: t.nav.casos, line: l.cases, preview: "/img/menu/casos.webp" },
    { key: "quote", href: "/#precios", label: t.nav.armaTuWeb, line: l.quote, preview: "/img/menu/cotizar.webp" },
    { key: "entry", href: "/#servicios-entrada", label: t.nav.serviciosEntrada, line: l.entry, preview: "/img/menu/entrada.webp" },
    { key: "process", href: "/#proceso", label: t.nav.proceso, line: l.process, preview: "/img/menu/proceso.webp" },
    { key: "about", href: "/conoceme", label: t.nav.conoceme, line: l.about, preview: "/img/menu/conoceme.webp" },
    { key: "lumina", href: "/lumina", label: t.nav.lumina, line: l.lumina, preview: "/img/menu/lumina.webp" },
    { key: "contact", href: "/contacto", label: t.nav.contacto, line: l.contact, preview: "/img/menu/contacto.webp" },
  ];
}

export function serviceNav(t: Dictionary): NavItem[] {
  const s = t.footer.services;
  return [
    { key: "desarrollo", href: "/desarrollo-web-mexico", label: s.desarrolloWeb, preview: "/img/menu/desarrollo.webp" },
    { key: "diseno", href: "/diseno-web-mexico", label: s.disenoWeb, preview: "/img/menu/diseno.webp" },
    { key: "uxui", href: "/diseno-ux-ui-mexico", label: s.uxUi, preview: "/img/menu/uxui.webp" },
    { key: "negocios", href: "/paginas-web-para-negocios", label: s.paginasNegocios, preview: "/img/menu/negocios.webp" },
    { key: "software", href: "/software-a-medida-mexico", label: s.softwareMedida, preview: "/img/menu/software.webp" },
    { key: "mantenimiento", href: "/mantenimiento-web-mexico", label: s.mantenimientoWeb, preview: "/img/menu/mantenimiento.webp" },
    { key: "barberias", href: "/sistema-para-barberias", label: s.barberias, preview: "/img/menu/barberias.webp" },
  ];
}

export function moreNav(t: Dictionary): NavItem[] {
  const l = t.menu.lines;
  return [
    { key: "cv", href: "/cv", label: t.menu.cv, line: l.cv, preview: "/img/menu/cv.webp" },
    { key: "card", href: "/tarjeta", label: t.menu.card, line: l.card, preview: "/img/menu/tarjeta.webp" },
  ];
}
