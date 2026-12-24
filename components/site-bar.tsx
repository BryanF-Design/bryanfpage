"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calculator, LayoutGrid, Menu, MessageCircle } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { WHATSAPP_URL } from "@/lib/site-nav";

/** Páginas con su propia barra de acciones fija. */
const OWN_BAR = /^\/(cv|tarjeta)(\/|$)/;

/**
 * Barra inferior de teléfono y tableta. Reúne las cuatro cosas que más se
 * hacen en el sitio (ver trabajo, cotizar, escribir por WhatsApp y preguntar
 * a Lumina) y "Más", que abre el índice completo. Sustituye al menú de
 * hamburguesa y a los botones flotantes, que tapaban contenido.
 *
 * Se aparta mientras hay un campo de texto enfocado: con el teclado abierto
 * ese espacio es del campo, su error y el botón para avanzar.
 */
export function SiteBar() {
  const { t } = useLanguage();
  const pathname = usePathname() ?? "/";
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && el.matches("textarea, input:not([type=radio]):not([type=checkbox]):not([type=button])");
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => window.setTimeout(() => setTyping(isField(document.activeElement)), 60);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  if (OWN_BAR.test(pathname)) return null;

  return (
    <nav aria-label={t.bar.label} className="site-bar" data-hidden={typing}>
      <Link href="/#projects" className="site-bar__item">
        <LayoutGrid aria-hidden />
        <span>{t.bar.projects}</span>
      </Link>
      <Link href="/crear-web" className="site-bar__item" aria-current={pathname === "/crear-web" ? "page" : undefined}>
        <Calculator aria-hidden />
        <span>{t.bar.quote}</span>
      </Link>
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="site-bar__item">
        <FaWhatsapp aria-hidden />
        <span>WhatsApp</span>
      </a>
      <Link
        href="/lumina"
        className="site-bar__item"
        aria-current={pathname === "/lumina" ? "page" : undefined}
        onClick={(e) => {
          // Con el chat disponible se abre aquí mismo; sin JS, va a su página.
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("lumina:open", { detail: {} }));
        }}
      >
        <MessageCircle aria-hidden />
        <span>{t.bar.lumina}</span>
      </Link>
      <button
        type="button"
        className="site-bar__item"
        aria-haspopup="dialog"
        onClick={() => window.dispatchEvent(new Event("menu:open"))}
      >
        <Menu aria-hidden />
        <span>{t.bar.more}</span>
      </button>
    </nav>
  );
}
