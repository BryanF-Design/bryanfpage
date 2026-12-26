"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Pause } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import styles from "./not-found-content.module.css";

const REDIRECT_SECONDS = 10;
/** Interacciones que pausan la redirección (WCAG 2.2.1: tiempo ajustable). */
const PAUSE_EVENTS = ["keydown", "pointerdown", "touchstart", "wheel", "focusin"] as const;

export function NotFoundContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.notFound;
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const tick = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    const redirect = window.setTimeout(() => {
      router.push("/");
    }, REDIRECT_SECONDS * 1000);

    // Cualquier gesto del visitante detiene la cuenta: quien baja a elegir
    // un atajo no debe salir disparado al inicio a medio gesto. El scroll
    // cuenta solo si es real (el salto al tope de una navegación no).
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

  const progress = ((REDIRECT_SECONDS - secondsLeft) / REDIRECT_SECONDS) * 100;

  /** Atajos por si el visitante prefiere elegir antes de que corra la cuenta. */
  const shortcuts = [
    { label: t.nav.proyectos, href: "/casos" },
    { label: t.nav.servicios, href: "/crear-web#servicios-entrada" },
    { label: t.nav.precios, href: "/#precios" },
    { label: t.nav.faq, href: "/contacto#faq" },
  ];

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <header className={styles.header}>
        <Link href="/" aria-label={`${t.nav.inicio} · BryanF Design`}>
          <Image src="/img/brand/logo-light.png" alt="" width={720} height={253} priority />
        </Link>
        <span>{copy.badge}</span>
      </header>

      <div className={styles.content}>
        <div className={styles.copy} data-fx="stagger">
          <h1>{copy.titleLead} <em>{copy.titleWord}</em></h1>
          <p>{copy.body}</p>
          <Link href="/" className={styles.home}>
            {copy.homeNow}
            <ArrowUpRight aria-hidden size={20} />
          </Link>
          <div className={styles.status}>
            <span aria-live="polite">{paused ? copy.paused : copy.redirecting(secondsLeft)}</span>
            <button type="button" onClick={() => setPaused(true)} aria-pressed={paused}>
              {paused ? <Check aria-hidden size={16} /> : <Pause aria-hidden size={16} />}
              {copy.stay}
            </button>
            <div className={styles.progress} aria-hidden>
              <div style={{ transform: `scaleX(${progress / 100})` }} />
            </div>
          </div>
        </div>
        <div className={styles.scene} aria-hidden>
          <span>404</span>
          <Image
            src="/img/lumina/v2/cutout/aburrida.webp"
            alt=""
            width={1039}
            height={1100}
            priority
            sizes="(min-width: 900px) 36vw, 72vw"
          />
        </div>
      </div>

      <nav aria-label={copy.shortcutsAria} className={styles.shortcuts}>
        <p>{copy.shortcutsLabel}</p>
        <ul>
          {shortcuts.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                {item.label}
                <ArrowUpRight aria-hidden size={17} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
