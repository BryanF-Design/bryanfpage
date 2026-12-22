"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowUp, ArrowUpRight, Mail, Phone } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import {
  FaInstagram,
  FaFacebookF,
  FaLinkedinIn,
  FaGithub,
} from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";

import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { useReducedMotionPreference } from "@/lib/motion-preference";

const GOOGLE_MAPS_REVIEW = "https://maps.app.goo.gl/CWNcgPfAZt31K3ey6";
const WHATSAPP = "https://wa.me/525663012505";

const social = [
  {
    Icon: FaInstagram,
    href: "https://www.instagram.com/bryanf_design/",
    label: "Instagram",
  },
  {
    Icon: FaFacebookF,
    href: "https://www.facebook.com/share/1R1rS2ToKf/",
    label: "Facebook",
  },
  { Icon: FaWhatsapp, href: WHATSAPP, label: "WhatsApp" },
  {
    Icon: FaLinkedinIn,
    href: "https://www.linkedin.com/in/bryanfdesigner",
    label: "LinkedIn",
  },
  { Icon: FaGithub, href: "https://github.com/BryanF-Design", label: "GitHub" },
];

// "Acceso clientes" se quitó (auditoría P0-3): access.bryanfdesign.com y
// access.bryanfdesign.com.mx no tienen DNS configurado (no hay portal real).
// Vuelve cuando el portal exista en una URL que resuelva.

const headingClass = "mb-2 text-base font-bold text-white";

/**
 * Pie de página, sobre tinta y a todo lo ancho: marca y redes, navegación,
 * servicios y contacto. Mide lo que mide su contenido.
 * `spanishOnly` fuerza el diccionario en español (páginas SEO en español).
 */
export function SiteFooter({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const reducedMotion = useReducedMotionPreference();

  const nav = [
    { label: t.nav.inicio, href: "/" },
    { label: t.nav.proceso, href: "/#proceso" },
    { label: t.nav.casos, href: "/casos" },
    { label: t.nav.serviciosEntrada, href: "/#servicios-entrada" },
    { label: t.nav.precios, href: "/#precios" },
    { label: t.nav.faq, href: "/contacto#faq" },
    // Secciones que se mudaron del inicio a su propia página.
    { label: t.nav.conoceme, href: "/conoceme" },
    { label: t.nav.lumina, href: "/lumina" },
    { label: t.nav.contacto, href: "/contacto" },
  ];

  const services = [
    { label: t.footer.services.desarrolloWeb, href: "/desarrollo-web-mexico" },
    { label: t.footer.services.disenoWeb, href: "/diseno-web-mexico" },
    { label: t.footer.services.uxUi, href: "/diseno-ux-ui-mexico" },
    {
      label: t.footer.services.paginasNegocios,
      href: "/paginas-web-para-negocios",
    },
    {
      label: t.footer.services.softwareMedida,
      href: "/software-a-medida-mexico",
    },
    {
      label: t.footer.services.mantenimientoWeb,
      href: "/mantenimiento-web-mexico",
    },
    {
      label: t.footer.services.barberias,
      href: "/sistema-para-barberias",
    },
  ];

  const contact = [
    {
      Icon: Phone,
      label: "+52 56 6301 2505",
      href: "tel:+525663012505",
      external: false,
    },
    {
      Icon: Mail,
      // <wbr>: si la columna es angosta, el correo corta en la arroba.
      label: (
        <>
          bryanf@
          <wbr />
          bryanfdesign.com
        </>
      ),
      href: "mailto:bryanf@bryanfdesign.com",
      external: false,
    },
    {
      Icon: FaWhatsapp,
      label: t.closingCta.ctaSecondary,
      href: WHATSAPP,
      external: true,
    },
  ];

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  };

  return (
    <footer id="site-footer" aria-label={t.footer.legalLabel} className="panel-ink relative w-full overflow-hidden">
      <div className="mx-auto w-full max-w-[1520px] px-[var(--gutter)] pb-8 pt-14 lg:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:gap-x-10 lg:grid-cols-[1.5fr_1fr_1.1fr_1.3fr]">
          <div className="flex flex-col items-start gap-6 max-lg:col-span-2">
            <Link href="/" className="inline-flex min-h-11 items-center rounded-[6px]" aria-label="Inicio de BryanF Design">
              <Image src="/img/brand/logo-light.png" alt="BryanF Design" width={171} height={60} className="h-14 w-auto" />
            </Link>
            <p className="max-w-[22rem] text-pretty text-lg leading-snug text-white">
              {t.footer.tagline}
              {t.footer.taglineRest}
              <span className="mt-3 block font-semibold">{t.v2.footerPrice}</span>
            </p>
            <ul className="flex flex-wrap gap-2">
              {social.map(({ Icon, href, label }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-12 place-items-center rounded-full text-white ring-[1.5px] ring-inset ring-white/50 transition-colors hover:bg-lime hover:text-ink hover:ring-lime"
                  >
                    <Icon aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={GOOGLE_MAPS_REVIEW}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link inline-flex min-h-11 items-center gap-2.5 text-base font-semibold text-white"
            >
              <FcGoogle aria-hidden className="h-5 w-5" />
              {t.footer.reviewGoogle}
              <ArrowUpRight aria-hidden className="h-[1.125rem] w-[1.125rem]" />
            </a>
          </div>

          <nav aria-label={t.footer.navLabel}>
            <p className={headingClass}>{t.footer.navLabel}</p>
            <ul>
              {nav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="f-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t.footer.servicesLabel}>
            <p className={headingClass}>{t.footer.servicesLabel}</p>
            <ul>
              {services.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="f-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="max-lg:col-span-2">
            <p className={headingClass}>{t.footer.legalLabel}</p>
            <ul>
              {contact.map(({ Icon, label, href, external }) => (
                <li key={href}>
                  <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="f-link gap-3">
                    <Icon aria-hidden className="h-[1.125rem] w-[1.125rem] shrink-0 text-lime" />
                    <span className="min-w-0 break-words">{label}</span>
                  </a>
                </li>
              ))}
              <li>
                <Link href="/privacidad" prefetch={false} className="f-link">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href="/terminos" prefetch={false} className="f-link">
                  {t.footer.terms}
                </Link>
              </li>
            </ul>
            {/* Derechos ARCO: correo visible y clicable (con asunto). */}
            <p className="mt-4 text-base leading-snug text-white/85">
              <span className="font-semibold text-white">{t.v2.arcoLabel}.</span> {t.v2.arcoLine}{" "}
              <a href="mailto:bryanf@bryanfdesign.com?subject=Derechos%20ARCO" className="text-link font-semibold text-white">
                bryanf@bryanfdesign.com
              </a>
            </p>
          </div>
        </div>

        {/* El nombre con la barra de la marca: BryanF / Design. */}
        <p aria-hidden className="footer-name display-xl">
          BryanF
          <span className="slash" />
          Design
        </p>

        <div className="mt-8 flex flex-col gap-x-8 gap-y-4 border-t border-white/30 pt-5 text-base text-white/85 md:flex-row md:items-center md:justify-between">
          <span>{t.footer.copyright(new Date().getFullYear())}</span>
          {/* La intro es de escritorio y con movimiento: no se ofrece donde no corre. */}
          {!reducedMotion && (
            <a href="/?intro=1" className="text-link hidden min-h-11 items-center font-semibold text-white lg:inline-flex">
              {t.v2.home.intro3d}
            </a>
          )}
          <button
            type="button"
            onClick={backToTop}
            className="inline-flex h-12 w-fit shrink-0 items-center gap-2 rounded-full px-5 font-semibold text-white ring-[1.5px] ring-inset ring-white/50 transition-colors hover:bg-white hover:text-ink"
          >
            <ArrowUp aria-hidden className="h-[1.125rem] w-[1.125rem]" />
            {t.nav.backToTop}
          </button>
        </div>
      </div>
    </footer>
  );
}
