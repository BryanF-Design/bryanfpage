"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, LogIn, Mail, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { SOCIAL } from "@/components/site-menu";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import {
  CLIENT_PORTAL_URL,
  EMAIL,
  GOOGLE_REVIEW_URL,
  PHONE,
  WHATSAPP_URL,
  mainNav,
  moreNav,
  serviceNav,
} from "@/lib/site-nav";

/**
 * Pie: el índice completo del sitio en marino. Repite los contactos, enlaza
 * todas las páginas (también /cv y /tarjeta, que antes no tenían enlace) y
 * cierra con lo legal. `spanishOnly` lo fija en español para las landings.
 */
export function SiteFooter({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const pathname = usePathname();

  const nav = [
    { key: "home", label: t.nav.inicio, href: "/" },
    ...mainNav(t),
    { key: "faq", label: t.nav.faq, href: "/#faq" },
    ...moreNav(t),
  ];

  const backToTop = () => {
    window.scrollTo({ top: 0 });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  };

  const heading = "mb-2 text-[1.0625rem] font-bold";

  return (
    <footer id="site-footer" aria-label={t.footer.legalLabel} className="site-footer on-navy">
      <div className="wrap pt-[clamp(3.5rem,7vw,6.5rem)]">
        <div className="grid gap-x-8 gap-y-10 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-6 lg:col-span-4">
            <Link href="/" aria-label="BryanF Design" className="inline-flex min-h-11 items-center">
              <Image src="/img/brand/logo-light.png" alt="" width={720} height={253} sizes="220px" className="h-14 w-auto lg:h-[4.5rem]" />
            </Link>
            <p className="t-lead max-w-[22rem]">{t.footer.tagline}</p>
            <a href={CLIENT_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-sm">
              <LogIn aria-hidden className="h-4 w-4" />
              {t.footer.clientQuestion}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_minmax(0,5.5fr)] lg:col-span-8">
            <nav aria-label={t.footer.navLabel}>
              <p className={heading}>{t.footer.navLabel}</p>
              <ul>
                {nav.map((l) => (
                  <li key={l.key}>
                    <Link href={l.href} aria-current={l.href === pathname ? "page" : undefined}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label={t.footer.servicesLabel}>
              <p className={heading}>{t.footer.servicesLabel}</p>
              <ul>
                {serviceNav(t).map((l) => (
                  <li key={l.key}>
                    <Link href={l.href} aria-current={l.href === pathname ? "page" : undefined}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="col-span-2 md:col-span-1">
              <p className={heading}>{t.footer.legalLabel}</p>
              <ul>
                <li>
                  <a href={PHONE.href}>
                    <Phone aria-hidden className="h-4 w-4 text-lime" />
                    {PHONE.label}
                  </a>
                </li>
                <li>
                  <a href={EMAIL.href}>
                    <Mail aria-hidden className="h-4 w-4 text-lime" />
                    <span>
                      bryanf@
                      <wbr />
                      bryanfdesign.com
                    </span>
                  </a>
                </li>
                <li>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    <FaWhatsapp aria-hidden className="h-4 w-4 text-lime" />
                    {t.closingCta.ctaSecondary}
                  </a>
                </li>
                <li>
                  <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">
                    <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-lime" />
                    {t.footer.reviewGoogle}
                  </a>
                </li>
                <li>
                  <Link href="/privacidad">{t.footer.privacy}</Link>
                </li>
                <li>
                  <Link href="/terminos">{t.footer.terms}</Link>
                </li>
                <li>
                  <button type="button" onClick={() => window.dispatchEvent(new Event("a11y:open"))}>
                    {t.footer.accessibility}
                  </button>
                </li>
              </ul>
              <ul className="-ml-3 mt-3 flex">
                {SOCIAL.map(({ Icon, href, label }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="min-w-11 justify-center">
                      <Icon aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-5 text-[0.9375rem] text-muted-foreground md:flex-row md:items-center md:justify-between">
          <span>{t.footer.copyright(new Date().getFullYear())}</span>
          <span>
            {t.footer.acceptPrefix}{" "}
            <Link href="/privacidad" className="underline underline-offset-4 hover:text-lime">
              {t.footer.privacy}
            </Link>{" "}
            {t.footer.and}{" "}
            <Link href="/terminos" className="underline underline-offset-4 hover:text-lime">
              {t.footer.terms}
            </Link>
            .
          </span>
          <button type="button" onClick={backToTop} className="link self-start text-foreground md:self-auto">
            {t.nav.backToTop}
            <ArrowUp aria-hidden className="h-4 w-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
