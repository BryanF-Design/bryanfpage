"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { useConfiguratorInView } from "@/lib/use-configurator-in-view";
import { WHATSAPP_URL } from "@/lib/site-nav";
import { useFooterInView } from "@/lib/use-footer-in-view";

/**
 * Dock de escritorio, a la izquierda del botón de Lumina: WhatsApp y "volver
 * arriba". Aparece después de la portada y se aparta cuando el pie (que repite
 * los contactos), el cotizador (botones de pago) o el chat ocupan la pantalla.
 * Por debajo de 1024 px no existe: ahí está la barra inferior.
 *
 * En pantallas táctiles anchas los flotantes se guardan al bajar y vuelven al
 * subir (`fab-tucked` en <html>), para no tapar lo que se está leyendo.
 */
export function FloatingDock() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const footerInView = useFooterInView();
  const configuratorInView = useConfiguratorInView();
  const [pastHero, setPastHero] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // ¿Ya quedó atrás el hero? En el home se observa #home; en las demás
  // páginas basta con haber bajado más de media pantalla.
  useEffect(() => {
    const hero = document.getElementById("home");
    if (hero) {
      const observer = new IntersectionObserver(([entry]) =>
        setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      );
      observer.observe(hero);
      return () => observer.disconnect();
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      setPastHero(window.scrollY > window.innerHeight * 0.6);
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
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    const phone = window.matchMedia("(pointer: coarse)");
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      if (Math.abs(delta) < 10) return;
      lastY = y;
      const tuck =
        phone.matches &&
        delta > 0 &&
        y > window.innerHeight * 0.5 &&
        !document.querySelector('.fab-slot [aria-expanded="true"]');
      root.classList.toggle("fab-tucked", tuck);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onPhoneChange = () => {
      if (!phone.matches) root.classList.remove("fab-tucked");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    phone.addEventListener("change", onPhoneChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      phone.removeEventListener("change", onPhoneChange);
      if (frame) cancelAnimationFrame(frame);
      root.classList.remove("fab-tucked");
    };
  }, []);

  useEffect(() => {
    function onChatVisibility(e: Event) {
      setChatOpen(!!(e as CustomEvent<{ open?: boolean }>).detail?.open);
    }
    window.addEventListener("lumina:visibility", onChatVisibility);
    return () => window.removeEventListener("lumina:visibility", onChatVisibility);
  }, []);

  // La tarjeta digital trae su propia barra de contacto fija y el CV tiene a
  // Lumina abajo con sus propios botones.
  const onCard = (pathname?.startsWith("/tarjeta") || pathname?.startsWith("/cv")) ?? false;
  const hidden = onCard || !pastHero || footerInView || configuratorInView || chatOpen;

  return (
    <div className="fab-slot fab-dock" data-hidden={hidden}>
      <button type="button" onClick={() => window.scrollTo({ top: 0 })} aria-label={t.nav.backToTop} className="fab fab--square">
        <ArrowUp aria-hidden className="h-5 w-5" />
      </button>
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fab fab--square">
        <FaWhatsapp aria-hidden className="h-6 w-6" />
      </a>
    </div>
  );
}
