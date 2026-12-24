"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { SiteHeader } from "@/components/sections/site-header";
import { useLanguage } from "@/lib/i18n/context";

const REDIRECT_SECONDS = 10;
/** Interacciones que pausan la redirección (WCAG 2.2.1: tiempo ajustable). */
const PAUSE_EVENTS = ["keydown", "pointerdown", "touchstart", "wheel", "focusin"] as const;

/**
 * 404: el código a toda página y Lumina aburrida de buscar. La cuenta regresiva
 * devuelve al inicio a los diez segundos, pero se detiene en cuanto el visitante
 * hace algo (bajar, tocar, teclear) o pulsa "Quedarme aquí".
 */
export function NotFoundContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.notFound;
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const tick = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    const redirect = window.setTimeout(() => router.push("/"), REDIRECT_SECONDS * 1000);

    // El scroll cuenta solo si es real (el salto al tope de una navegación no).
    const pause = () => setPaused(true);
    const onScroll = () => {
      if (window.scrollY > 24) pause();
    };
    PAUSE_EVENTS.forEach((type) => window.addEventListener(type, pause, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(redirect);
      PAUSE_EVENTS.forEach((type) => window.removeEventListener(type, pause));
      window.removeEventListener("scroll", onScroll);
    };
  }, [router, paused]);

  const shortcuts = [
    { label: t.nav.proyectos, href: "/#projects" },
    { label: t.nav.servicios, href: "/#servicios-entrada" },
    { label: t.nav.precios, href: "/#precios" },
    { label: t.nav.faq, href: "/contacto#faq" },
  ];

  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="lost on-navy outline-none">
        <p aria-hidden className="display-hit lost__code">
          404
        </p>
        <div className="wrap relative z-[1] self-center pb-8 lg:pb-16">
          <div className="lg:max-w-[46%]">
            <p className="font-semibold">{copy.badge}</p>
            <h1 className="display t-h1 mt-2">
              {copy.titleLead} {copy.titleWord}
            </h1>
            <p className="t-lead mt-4 max-w-[30rem]">{copy.body}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/" className="btn btn-lg">
                {copy.homeNow}
              </Link>
              <span className="flex min-h-11 flex-wrap items-center gap-x-4">
                <span role="timer" className="sm:min-w-[10.5rem]">
                  {paused ? copy.paused : copy.redirecting(secondsLeft)}
                </span>
                {/* Siempre montado: al pausar no se pierde el foco del teclado. */}
                <button type="button" onClick={() => setPaused(true)} aria-pressed={paused} className="link aria-pressed:opacity-0">
                  {copy.stay}
                </button>
              </span>
            </div>
            <nav aria-label={copy.shortcutsAria} className="mt-8">
              <p className="text-muted-foreground">{copy.shortcutsLabel}</p>
              <ul className="flex flex-wrap gap-x-7">
                {shortcuts.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="link">
                      {item.label}
                      <ArrowRight aria-hidden className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <Image src="/img/lumina/v2/cutout/aburrida.webp" alt="" width={1039} height={1100} priority sizes="(max-width: 1023px) 84vw, 42vw" className="lost__fig" />
      </main>
    </>
  );
}
