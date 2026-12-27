"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowUpRight, ChevronDown, Globe2, Menu, X } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { STUDIO_FACTS } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { LOCALES, LOCALE_META, isLocale } from "@/lib/i18n/locales";
import { studioCopy } from "@/lib/i18n/studio";
import { HeaderSnow } from "./header-snow";
import "./site-header.css";

// Los anclajes conservan el desplazamiento nativo y los enlaces entre
// páginas usan la transición compartida sin recargar el documento.
function NavLink({ href, ...props }: React.ComponentProps<"a"> & { href: string }) {
  const pathname = usePathname();
  if (href === pathname) {
    return <a href={href} aria-current="page" {...props} onClick={(e) => {
      props.onClick?.(e);
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (window.location.hash || window.location.search) history.replaceState(history.state, "", href);
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }} />;
  }
  if (href.startsWith("#")) return <a href={href} {...props} />;
  return <Link href={href} prefetch={false} {...props} />;
}

export function SiteHeader({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const language = useLanguage();
  const locale = spanishOnly ? "es" : language.locale;
  const t = DICTIONARIES[locale];
  const copy = studioCopy[locale];
  const pathname = usePathname();
  const home = pathname === "/";
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdown = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const quoteTarget = home || pathname === "/crear-web" ? "#configurador" : "/crear-web";
  const services = [
    [t.nav.precios, home ? "#precios" : "/#precios"],
    [t.nav.armaTuWeb, quoteTarget],
    [t.nav.serviciosEntrada, "/crear-web#servicios-entrada"],
    [t.footer.services.paginasNegocios, "/paginas-web-para-negocios"],
    [t.footer.services.disenoWeb, "/diseno-web-mexico"],
    [t.footer.services.desarrolloWeb, "/desarrollo-web-mexico"],
    [t.footer.services.uxUi, "/diseno-ux-ui-mexico"],
    [t.footer.services.softwareMedida, "/software-a-medida-mexico"],
    [t.footer.services.mantenimientoWeb, "/mantenimiento-web-mexico"],
    [t.footer.services.barberias, "/sistema-para-barberias"],
  ];
  const contact = "https://wa.me/" + STUDIO_FACTS.whatsapp + "?text=" +
    encodeURIComponent(locale === "es" ? "Hola, Bryan. Me gustaría platicarte de mi proyecto." : t.v2.hero.whatsappMsg);

  useEffect(() => {
    if (!expanded) return;
    const closeOutside = (e: Event) => {
      if (!dropdown.current?.contains(e.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [expanded]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const reset = () => {
      dialog.current?.close();
      setExpanded(false);
      document.documentElement.classList.remove("menu-open");
    };
    desktop.addEventListener("change", reset);
    window.addEventListener("pageshow", reset);
    return () => {
      desktop.removeEventListener("change", reset);
      window.removeEventListener("pageshow", reset);
      document.documentElement.classList.remove("menu-open");
    };
  }, []);

  const logo = (
    <NavLink href={home ? "#inicio" : "/"} aria-label={"BryanF Design · " + t.nav.inicio}>
      <img className="bf-logo" width="720" height="253" alt="BryanF Design" src="/img/brand/logo-light.png" />
    </NavLink>
  );
  const serviceLinks = services.map(([label, url]) => (
    <NavLink key={url} href={url} onClick={() => setExpanded(false)}>
      {label}{url.startsWith("#") ? <ArrowDown aria-hidden size={16} /> : <ArrowUpRight aria-hidden size={16} />}
    </NavLink>
  ));
  const links = (drawer = false) => (
    <>
      <NavLink href="/conoceme">{t.nav.conoceme}{drawer && <ArrowUpRight aria-hidden />}</NavLink>
      <NavLink href="/beth">Beth{drawer && <ArrowUpRight aria-hidden />}</NavLink>
      <NavLink href="/contacto">{t.nav.contacto}{drawer && <ArrowUpRight aria-hidden />}</NavLink>
    </>
  );

  return (
    <header className="bf-head" lang={locale}>
      <HeaderSnow locale={locale} />
      <div className="studio-header-inner">
        {logo}
        <nav aria-label={t.footer.navLabel} className="studio-desktop">
          <NavLink href="/casos">{t.nav.proyectos}</NavLink>
          <div className="studio-services" ref={dropdown} onKeyDown={(e) => {
            if (e.key === "Escape") {
              setExpanded(false);
              toggle.current?.focus();
            }
          }}>
            <button ref={toggle} aria-expanded={expanded} aria-controls="studio-links" onClick={() => setExpanded(!expanded)}>
              {t.nav.servicios} <ChevronDown size={15} aria-hidden />
            </button>
            <div id="studio-links" hidden={!expanded}>{serviceLinks}</div>
          </div>
          {links()}
        </nav>
        <div className="bf-actions">
          {!spanishOnly && (
            <label className="bf-lang">
              <Globe2 size={17} aria-hidden />{locale.toUpperCase()}
              <select aria-label={t.languageSwitcher.label} value={locale} onChange={({ target }) => {
                if (isLocale(target.value)) language.setLocale(target.value);
              }}>
                {LOCALES.map((lang) => <option key={lang} value={lang}>{LOCALE_META[lang].name}</option>)}
              </select>
            </label>
          )}
          <TrackedWhatsAppLink href={contact} className="studio-contact" service="estudio_header">
            <FaWhatsapp width={18} height={18} /> <span>{copy.talk}</span>
          </TrackedWhatsAppLink>
          {pathname !== "/beth" && <span className="studio-beth-space" aria-hidden />}
          <button className="bf-menu" aria-controls="bf-nav" aria-label={t.nav.menu} aria-expanded={open}
            onClick={() => {
              setExpanded(false);
              dialog.current?.querySelector("details")?.removeAttribute("open");
              dialog.current?.showModal();
              dialog.current?.scrollTo(0, 0);
              document.documentElement.classList.add("menu-open");
              setOpen(true);
            }}>
            <Menu />
          </button>
        </div>
      </div>
      <dialog id="bf-nav" ref={dialog} aria-label={t.footer.navLabel}
        onClose={() => {
          document.documentElement.classList.remove("menu-open");
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).closest("a")) dialog.current?.close();
        }}>
        <div className="studio-drawer">
          <div className="studio-header-inner">
            {logo}
            <button className="bf-menu" aria-label={t.nav.closeMenu} onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          <nav aria-label={t.footer.navLabel}>
            <NavLink href="/casos">{t.nav.proyectos}<ArrowUpRight aria-hidden /></NavLink>
            <details>
              <summary>{t.nav.servicios}<ChevronDown aria-hidden /></summary>
              <div>{serviceLinks}</div>
            </details>
            {links(true)}
          </nav>
          <div className="studio-secondary">
            <NavLink href={quoteTarget}>
              {copy.quote}
              {quoteTarget.startsWith("#") ? <ArrowDown aria-hidden size={16} /> : <ArrowUpRight aria-hidden size={16} />}
            </NavLink>
            <NavLink href="/tarjeta">{t.entryServices.items[0].name}</NavLink>
            <NavLink href="/conoceme#presencia">{t.world.title}</NavLink>
            <NavLink href="/contacto#faq">{t.v2.faq.title}</NavLink>
          </div>
        </div>
      </dialog>
    </header>
  );
}
