"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import {
  FaInstagram,
  FaFacebookF,
  FaLinkedinIn,
  FaGithub,
} from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { cn } from "@/lib/utils";

/** WhatsApp de la barra, con el mensaje de entrada prellenado. */
const WHATSAPP_HREF = `https://wa.me/525663012505?text=${encodeURIComponent("Hola, quiero mi página desde $2,000.")}`;

const social = [
  { Icon: FaInstagram, href: "https://www.instagram.com/bryanf_design/", label: "Instagram" },
  { Icon: FaFacebookF, href: "https://www.facebook.com/share/1R1rS2ToKf/", label: "Facebook" },
  { Icon: FaWhatsapp, href: "https://wa.me/525663012505", label: "WhatsApp" },
  { Icon: FaLinkedinIn, href: "https://www.linkedin.com/in/bryanfdesigner", label: "LinkedIn" },
  { Icon: FaGithub, href: "https://github.com/BryanF-Design", label: "GitHub" },
];

/**
 * Cabecera a todo lo ancho. Arriba de la página es transparente (la barra
 * lima del hero pasa por detrás); al bajar se vuelve blanca con una línea.
 * Por debajo de 1024 px la navegación vive en una hoja con los enlaces en
 * rótulo grande. En teléfono WhatsApp ya está en la barra inferior.
 */
export function SiteHeader({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const reducedMotion = useReducedMotionPreference();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement>(null);

  // Menú: Servicios (las 6 páginas) · Casos · Barberías · Conóceme · Precios.
  // El acceso de clientes vive en el pie.
  const services = [
    { label: t.footer.services.paginasNegocios, href: "/paginas-web-para-negocios" },
    { label: t.footer.services.disenoWeb, href: "/diseno-web-mexico" },
    { label: t.footer.services.desarrolloWeb, href: "/desarrollo-web-mexico" },
    { label: t.footer.services.uxUi, href: "/diseno-ux-ui-mexico" },
    { label: t.footer.services.softwareMedida, href: "/software-a-medida-mexico" },
    { label: t.footer.services.mantenimientoWeb, href: "/mantenimiento-web-mexico" },
  ];
  const links = [
    { label: t.v2.nav.casos, href: "/casos" },
    { label: t.v2.nav.barberias, href: "/sistema-para-barberias" },
    { label: t.v2.nav.conoceme, href: "/conoceme" },
    { label: t.nav.precios, href: "/#precios" },
  ];
  const [servicesOpen, setServicesOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 12);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // El menú se comporta como un diálogo: bloquea el scroll de fondo, atrapa
  // el foco, se cierra con Escape y aparta los botones flotantes.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("menu-open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        window.setTimeout(() => menuButtonRef.current?.focus());
        return;
      }
      if (e.key === "Tab") {
        const selector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const focusable = [headerRef.current, menuPanelRef.current]
          .flatMap((region) =>
            region ? Array.from(region.querySelectorAll<HTMLElement>(selector)) : []
          )
          .filter((element) => element.getClientRects().length > 0);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const onDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    const focusTimer = window.setTimeout(() => firstMenuLinkRef.current?.focus());
    window.addEventListener("keydown", onKey);
    desktopQuery.addEventListener("change", onDesktop);
    return () => {
      document.body.style.overflow = prev;
      document.documentElement.classList.remove("menu-open");
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      desktopQuery.removeEventListener("change", onDesktop);
    };
  }, [open]);

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "fixed inset-x-0 top-0 z-[100] border-b transition-colors duration-200 motion-reduce:transition-none",
          scrolled || open ? "border-ink/15 bg-white" : "border-transparent"
        )}
      >
        <div className="mx-auto flex h-[var(--header-h)] max-w-[1520px] items-center justify-between gap-3 px-[var(--gutter)]">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex h-11 shrink-0 items-center rounded-[6px]"
            aria-label="Inicio de BryanF Design"
          >
            <Image
              src="/img/brand/logo-dark.png"
              alt="BryanF Design"
              width={120}
              height={42}
              priority
              className="h-8 w-auto md:h-9"
            />
          </Link>

          <nav
            aria-label={t.nav.menu}
            className="hidden items-center gap-1 lg:flex"
            onMouseLeave={() => setServicesOpen(false)}
          >
            <div
              className="relative"
              onMouseEnter={() => setServicesOpen(true)}
              onKeyDown={(e) => {
                if (e.key !== "Escape" || !servicesOpen) return;
                setServicesOpen(false);
                e.currentTarget.querySelector("button")?.focus();
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setServicesOpen(false);
              }}
            >
              <button
                type="button"
                aria-expanded={servicesOpen}
                aria-controls="nav-services"
                onClick={() => setServicesOpen((v) => !v)}
                className="nav-underline relative inline-flex h-10 items-center gap-1 rounded-full px-4 text-base font-semibold text-ink xl:px-5"
              >
                {t.v2.nav.servicios}
                <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform duration-300", servicesOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {servicesOpen && (
                  <motion.ul
                    id="nav-services"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 top-full mt-2 w-72 rounded-card bg-white p-2 shadow-[0_18px_40px_-22px_hsl(var(--ink)/0.45)] ring-1 ring-ink/15"
                  >
                    {services.map((sv) => (
                      <li key={sv.href}>
                        <Link
                          href={sv.href}
                          onClick={() => setServicesOpen(false)}
                          className="block rounded-inner px-3 py-2.5 text-base font-medium text-ink transition-colors hover:bg-lime-soft"
                        >
                          {sv.label}
                        </Link>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="nav-underline relative inline-flex h-10 items-center rounded-full px-4 text-base font-semibold text-ink xl:px-5"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            {!spanishOnly && <LanguageSwitcher />}
            {/* En tinta: la acción principal de cada pantalla es la lima. */}
            <Button asChild variant="ink" className="h-11 gap-2 px-5 max-md:hidden">
              <TrackedWhatsAppLink href={WHATSAPP_HREF} service="header_whatsapp">
                <FaWhatsapp aria-hidden className="h-5 w-5 text-lime" />
                WhatsApp
              </TrackedWhatsAppLink>
            </Button>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? t.nav.closeMenu : t.nav.menu}
              aria-controls="mobile-site-menu"
              aria-expanded={open}
              className="grid size-11 place-items-center rounded-full bg-ink text-white transition-transform active:scale-95 lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuPanelRef}
            id="mobile-site-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "50% 0%" }}
            className="fixed inset-x-0 bottom-0 top-[var(--header-h)] z-[99] flex flex-col overflow-y-auto bg-white lg:hidden"
          >
            <nav aria-label={t.nav.menu} className="flex flex-1 flex-col px-[var(--gutter)] pb-6 pt-2">
              <ul className="flex flex-col">
                <li className="border-b border-ink/15 py-3">
                  <span className="display-title block text-[clamp(1.75rem,8vw,2.75rem)] text-ink">
                    {t.v2.nav.servicios}
                  </span>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {services.map((sv, i) => (
                      <li key={sv.href}>
                        <Link
                          ref={i === 0 ? firstMenuLinkRef : undefined}
                          href={sv.href}
                          onClick={() => setOpen(false)}
                          className="flex min-h-11 items-center text-lg font-medium text-ink"
                        >
                          {sv.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
                {links.map((l, i) => (
                  <motion.li
                    key={l.href}
                    initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: reducedMotion ? 0 : 0.04 + i * 0.04,
                      duration: 0.3,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="border-b border-ink/15"
                  >
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="group flex min-h-[4.25rem] items-center justify-between gap-4 py-2"
                    >
                      <span className="display-title text-[clamp(2rem,9vw,3.25rem)] text-ink">
                        {l.label}
                      </span>
                      <ArrowRight aria-hidden className="h-6 w-6 shrink-0 text-ink" />
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
                <Button asChild size="lg" className="w-full gap-2 bg-lime text-ink sm:flex-1">
                  <TrackedWhatsAppLink href={WHATSAPP_HREF} service="menu_whatsapp">
                    <FaWhatsapp aria-hidden className="h-5 w-5" />
                    {t.v2.hero.ctaWhatsapp}
                  </TrackedWhatsAppLink>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full sm:flex-1">
                  <Link href="/#precios" onClick={() => setOpen(false)}>
                    {t.v2.hero.ctaPrices}
                  </Link>
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span className="text-base font-medium text-ink/75">CDMX · México</span>
                <div className="flex gap-2">
                  {social.map(({ Icon, href, label }) => (
                    <Link
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="grid size-11 place-items-center rounded-full text-ink ring-1 ring-inset ring-ink/25 transition-colors hover:bg-lime"
                    >
                      <Icon className="h-4 w-4" />
                    </Link>
                  ))}
                </div>
              </div>
            </nav>
            {/* Con aria-modal el botón de la barra queda fuera del diálogo para
                los lectores de pantalla: este cierre lo repite por dentro. */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.setTimeout(() => menuButtonRef.current?.focus());
              }}
              className="sr-only focus:not-sr-only focus:mx-5 focus:mb-5 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
            >
              {t.nav.closeMenu}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
