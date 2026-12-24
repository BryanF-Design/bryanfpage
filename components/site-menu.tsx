"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Accessibility, ChevronDown, LogIn, X } from "lucide-react";
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";

import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { CLIENT_PORTAL_URL, WHATSAPP_URL, mainNav, moreNav, serviceNav, type NavItem } from "@/lib/site-nav";
import { cn } from "@/lib/utils";

export const SOCIAL = [
  { Icon: FaInstagram, href: "https://www.instagram.com/bryanf_design/", label: "Instagram" },
  { Icon: FaFacebookF, href: "https://www.facebook.com/share/1R1rS2ToKf/", label: "Facebook" },
  { Icon: FaWhatsapp, href: WHATSAPP_URL, label: "WhatsApp" },
  { Icon: FaLinkedinIn, href: "https://www.linkedin.com/in/bryanfdesigner", label: "LinkedIn" },
  { Icon: FaGithub, href: "https://github.com/BryanF-Design", label: "GitHub" },
];

/**
 * Menú completo: un índice con todos los destinos. Es un `<dialog>` nativo,
 * así que el navegador pone el fondo inerte, atiende Escape y devuelve el
 * foco al botón que lo abrió.
 *
 * El botón Atrás lo cierra: al abrir se agrega una entrada al historial, y
 * los enlaces la reemplazan (`replace`) para que "Atrás" desde la página
 * nueva regrese a donde estaba la persona, sin un paso de más.
 */
export function SiteMenu({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  const [preview, setPreview] = useState<NavItem | null>(null);
  const pushed = useRef(false);

  const main = mainNav(t);
  const services = serviceNav(t);
  const more: NavItem[] = [{ key: "home", href: "/", label: t.nav.inicio, preview: "/img/menu/inicio.webp" }, ...moreNav(t)];
  const all = [...main, ...services, ...more];
  const current = all.find((i) => i.href === pathname);
  const shown = preview ?? current ?? main[0];

  const shut = useCallback(() => {
    const dialog = ref.current;
    document.documentElement.classList.remove("menu-open");
    if (dialog?.open) dialog.close();
  }, []);

  /** Cierre con botón o Escape: retira la entrada del historial. */
  const dismiss = useCallback(() => {
    shut();
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, [shut]);

  useEffect(() => {
    const open = () => {
      const dialog = ref.current;
      if (!dialog || dialog.open) return;
      setMounted(true);
      setPreview(null);
      dialog.showModal();
      document.documentElement.classList.add("menu-open");
      window.history.pushState({ ...window.history.state, bfdMenu: true }, "");
      pushed.current = true;
    };
    const onPop = () => {
      if (!ref.current?.open) return;
      pushed.current = false;
      shut();
    };
    window.addEventListener("menu:open", open);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("menu:open", open);
      window.removeEventListener("popstate", onPop);
      document.documentElement.classList.remove("menu-open");
    };
  }, [shut]);

  // Los enlaces reemplazan la entrada del menú; el diálogo se cierra ya.
  const follow = () => {
    pushed.current = false;
    shut();
  };

  const item = (i: NavItem, big: boolean) => (
    <li key={i.key}>
      <Link
        href={i.href}
        replace
        onClick={follow}
        onMouseEnter={() => setPreview(i)}
        onFocus={() => setPreview(i)}
        aria-current={i.href === pathname ? "page" : undefined}
        data-shown={shown.key === i.key}
        className={big ? "menu-link" : "menu-sub"}
      >
        <span>{i.label}</span>
        {i.href === pathname && <span className="menu-here">{t.menu.here}</span>}
      </Link>
    </li>
  );

  return (
    <dialog
      ref={ref}
      id="site-menu"
      aria-label={t.menu.title}
      className="site-menu on-navy"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
    >
      <div className="site-menu__grid">
        <button type="button" onClick={dismiss} className="site-menu__close">
          <X aria-hidden className="h-5 w-5" />
          {t.lumina.close}
        </button>

        <nav aria-label={t.menu.title} className="site-menu__main">
          <ul>{main.map((i) => item(i, true))}</ul>
        </nav>

        <div className="site-menu__side">
          {/* En teléfono los servicios se pliegan; en escritorio van abiertos. */}
          <details className="site-menu__services" open>
            <summary>
              {t.menu.services}
              <ChevronDown aria-hidden className="h-5 w-5" />
            </summary>
            <ul>{services.map((i) => item(i, false))}</ul>
          </details>
          <ul>{more.map((i) => item(i, false))}</ul>
          <div className="site-menu__tools">
            {!spanishOnly && <LanguageSwitcher compact={false} />}
            <button
              type="button"
              className="tool tool-line"
              onClick={() => {
                dismiss();
                window.setTimeout(() => window.dispatchEvent(new Event("a11y:open")), 60);
              }}
            >
              <Accessibility aria-hidden className="h-5 w-5" />
              {t.a11y.title}
            </button>
          </div>
          <a href={CLIENT_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="link">
            <LogIn aria-hidden className="h-4 w-4" />
            {t.menu.client}
          </a>
          <ul className="site-menu__social">
            {SOCIAL.map(({ Icon, href, label }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="tool">
                  <Icon aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Vista previa: decorativa (cada enlace ya dice a dónde va). Su caja
            tiene medidas fijas, así que la lista no se mueve al cambiar. */}
        <div aria-hidden className="site-menu__preview">
          <div className="site-menu__frame">
            {mounted &&
              all.map((i) => (
                <Image
                  key={i.key}
                  src={i.preview}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 1px, 36vw"
                  className={cn("shot menu-shot", shown.key === i.key && "is-on")}
                />
              ))}
          </div>
          <p>{shown.line ?? shown.label}</p>
        </div>
      </div>
    </dialog>
  );
}
