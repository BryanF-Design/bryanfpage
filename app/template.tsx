"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { thumbLoader } from "@/lib/image-loaders";
import { isReducedMotionRequested } from "@/lib/motion-preference";

// La marca de transición ocupa como máximo 112 px CSS, también a doble densidad.
const curtainMark = thumbLoader({ src: "/img/brand/monograma.webp", width: 256 });

// La primera carga ya tiene su telón (el preloader del layout); la transición
// solo corre en las navegaciones dentro del sitio. Con la bandera a nivel de
// módulo, el HTML del servidor y la hidratación pintan lo mismo (sin telón) y
// cada página nueva que monta el cliente después sí lo trae.
let hydrated = false;
let restoredPath: string | null = null;

/**
 * Next.js vuelve a montar este template en cada cambio de página: aquí vive la
 * transición. Un telón de tinta con la marca B oficial se desliza y descubre la
 * página nueva (CSS en globals.css, .page-curtain). Es fijo y sin clics, así
 * que no mueve el contenido ni el header, y con movimiento reducido no sale.
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const showCurtain =
    hydrated && typeof window !== "undefined" && !isReducedMotionRequested();

  // Next conserva el scroll si el principio del nuevo main alcanza a verse,
  // incluso si lo tapa la cabecera fija. Al abrir otra página empezamos en
  // cero. Atrás, adelante y las recargas conservan la posición del navegador.
  useEffect(() => {
    const restored = restoredPath === pathname;
    restoredPath = null;
    const rememberHistory = () => {
      restoredPath = location.pathname !== pathname ? location.pathname : null;
    };
    window.addEventListener("popstate", rememberHistory);
    if (hydrated && !restored && !location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    return () => window.removeEventListener("popstate", rememberHistory);
  }, [pathname]);

  // Al navegar a otra ruta, el contenido diferido (p. ej. el cotizador)
  // puede desplazar el destino después del salto inicial de Next. Solo se
  // corrige durante el montaje y hasta la primera interacción del usuario.
  useEffect(() => {
    const hash = location.hash;
    if (!hash || hash.startsWith("#proyecto-")) return;
    const controller = new AbortController();
    const { signal } = controller;
    let positioned = false;
    function align() {
      if (signal.aborted || hash !== location.hash) return;
      const section = document.getElementById(hash.slice(1));
      if (!section) return;
      section.scrollIntoView({ behavior: "instant", block: "start" });
      if (!positioned && (document.activeElement === document.body || document.activeElement?.id === "main-content")) {
        if (!section.hasAttribute("tabindex")) {
          section.tabIndex = -1;
          section.addEventListener("blur", () => section.removeAttribute("tabindex"), { once: true });
        }
        section.focus({ preventScroll: true });
      }
      positioned = true;
    }
    const frame = requestAnimationFrame(align);
    const observer = new ResizeObserver(align);
    observer.observe(document.querySelector("main") ?? document.body);
    const timeout = window.setTimeout(stop, 2500);
    function stop() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    }
    for (const name of ["wheel", "pointerdown", "touchstart", "keydown", "hashchange"]) {
      window.addEventListener(name, stop, { passive: true, signal });
    }
    return stop;
  }, [pathname]);

  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    // El navegador ya siguió un enlace antes de hidratar. Si el enrutador
    // quitó solo el fragmento, conserva la dirección que se puede compartir.
    if (location.pathname === "/" && !location.search && !location.hash) {
      const section = document.querySelector("#configurador:target, #precios:target");
      if (section) history.replaceState(history.state, "", "#" + section.id);
    }
    window.dispatchEvent(new Event("studio:ready"));
    // La preferencia de movimiento también se respeta al descargar los adornos.
    const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (isReducedMotionRequested() || network?.saveData) return;
    const mark = new window.Image();
    mark.fetchPriority = "low";
    mark.src = curtainMark;
  }, []);

  return (
    <>
      {showCurtain && (
        <div aria-hidden className="page-curtain">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={curtainMark} alt="" width={256} height={256} className="page-curtain__mark" />
        </div>
      )}
      {children}
    </>
  );
}
