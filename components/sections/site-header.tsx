"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Accessibility, Menu } from "lucide-react";

import { LanguageSwitcher } from "@/components/language-switcher";
import { SiteMenu } from "@/components/site-menu";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

/** Secciones del inicio que tienen enlace propio en la barra. */
const SPY = ["projects", "precios"] as const;

/** Qué sección del inicio ocupa la pantalla (para marcar su enlace). */
function useSectionSpy(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const mid = window.innerHeight * 0.4;
      const hit = SPY.find((id) => {
        const r = document.getElementById(id)?.getBoundingClientRect();
        return r ? r.top <= mid && r.bottom > mid : false;
      });
      setActive(hit ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);
  return active;
}

/**
 * Encabezado. Marino y fijo en todo el sitio; todas las páginas abren en
 * marino, así que se funde con ellas. Sobre la portada del inicio
 * (`overCover`) va sin fondo y sus herramientas viven en una pestaña marina
 * recortada con el corte del logo. En teléfono y tableta la navegación está
 * en la barra inferior; aquí quedan marca, accesibilidad e idioma.
 */
export function SiteHeader({
  spanishOnly = false,
  overCover = false,
}: {
  spanishOnly?: boolean;
  overCover?: boolean;
}) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const pathname = usePathname();
  const [clear, setClear] = useState(overCover);
  const section = useSectionSpy(pathname === "/");

  useEffect(() => {
    if (!overCover) return;
    const update = () => setClear(window.scrollY < 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [overCover]);

  const links = [
    { label: t.nav.proyectos, href: "/#projects", active: section === "projects" },
    { label: t.nav.precios, href: "/#precios", active: section === "precios" },
    { label: t.nav.casos, href: "/casos", active: pathname === "/casos" },
    { label: t.nav.conoceme, href: "/conoceme", active: pathname === "/conoceme" },
    { label: t.nav.contacto, href: "/contacto", active: pathname === "/contacto" },
  ];

  return (
    <>
      <header className="site-header" data-clear={clear}>
        <div className="wrap site-header__row">
          <Link href="/" className="site-header__brand" aria-label="BryanF Design" aria-current={pathname === "/" ? "page" : undefined}>
            <Image
              src="/img/brand/logo-light.png"
              alt=""
              width={720}
              height={253}
              priority
              sizes="(max-width: 1023px) 320px, 420px"
              className="brand-logo"
            />
          </Link>

          <nav aria-label={t.bar.label} className="site-header__nav">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="nav-link"
                data-active={l.active}
                aria-current={l.active ? (l.href.startsWith("/#") ? "location" : "page") : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="site-header__tools">
            <button
              type="button"
              className="tool"
              aria-label={t.a11y.open}
              onClick={() => window.dispatchEvent(new Event("a11y:open"))}
            >
              <Accessibility aria-hidden className="h-5 w-5" />
            </button>
            {!spanishOnly && <LanguageSwitcher className="tool-lang" />}
            <button
              type="button"
              className="tool tool-menu"
              aria-haspopup="dialog"
              onClick={() => window.dispatchEvent(new Event("menu:open"))}
            >
              <Menu aria-hidden className="h-5 w-5" />
              {t.menu.open}
            </button>
            <Link href="/#precios" className={cn("btn btn-sm site-header__cta")}>
              {t.nav.armaTuWeb}
            </Link>
          </div>
        </div>
      </header>
      <SiteMenu spanishOnly={spanishOnly} />
    </>
  );
}
