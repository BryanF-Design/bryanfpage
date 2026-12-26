"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// Los fragmentos no llegan al servidor. Conservamos los enlaces publicados
// y los parámetros de una cotización que se hubiera guardado en la portada.
const moved: Record<string, string> = {
  bryan: "/conoceme#bryan",
  nosotros: "/conoceme#bryan",
  proceso: "/conoceme#proceso",
  stack: "/conoceme#stack",
  presencia: "/conoceme#presencia",
  contacto: "/contacto",
  faq: "/contacto#faq",
  lumina: "/lumina",
  "lumina-journey": "/lumina",
  projects: "/casos#indice",
  proyectos: "/casos#indice",
  casos: "/casos#indice",
  "casos-de-estudio": "/casos#casos-de-estudio",
  "servicios-entrada": "/crear-web#servicios-entrada",
  configurador: "/crear-web#configurador",
  pago: "/crear-web#pago",
};

export function LegacyHashRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const follow = () => {
      const hash = location.hash.slice(1);
      const target = pathname === "/" ? moved[hash] :
        pathname === "/contacto" && hash === "presencia" ? moved.presencia : null;
      if (!target || typeof target !== "string") return;
      const url = new URL(target, location.origin);
      if (url.pathname === "/crear-web") url.search = location.search;
      router.replace(url.pathname + url.search + url.hash);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [pathname, router]);
  return null;
}
