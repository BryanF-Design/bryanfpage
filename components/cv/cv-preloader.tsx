"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { cvStyles as s } from "./cv-parts";

const SEEN_KEY = "cv-preloaded";

/**
 * Intro corta (~0.9 s): logo, Lumina y una barra por segmentos, sin porcentaje
 * porque no mide ninguna carga. Llega en el HTML y se desvanece sola con CSS,
 * así que nunca bloquea aunque el JavaScript tarde. Cualquier toque o tecla la
 * termina y en la misma sesión ya no vuelve a salir.
 */
export function CvPreloader({ label }: { label: string }) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SEEN_KEY) === "1") {
        setDone(true);
        return;
      }
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage bloqueado */
    }
    const end = () => setDone(true);
    const id = window.setTimeout(end, 1300);
    const types = ["pointerdown", "keydown", "wheel"] as const;
    types.forEach((type) => window.addEventListener(type, end, { passive: true, once: true }));
    return () => {
      window.clearTimeout(id);
      types.forEach((type) => window.removeEventListener(type, end));
    };
  }, []);

  return (
    <div aria-hidden className={cn(s.preloader, done && s.preloaderDone, "print:hidden")}>
      <div className="flex w-[min(22rem,80vw)] flex-col items-center">
        <Image
          src="/img/lumina/v2/cutout/normal.webp"
          alt=""
          width={1058}
          height={1100}
          priority
          sizes="110px"
          className={cn(s.preloaderLumina, "h-auto w-[92px] drop-shadow-[0_12px_20px_rgb(0_0_0/0.6)]")}
        />
        <Image
          src="/img/brand/logo-light.png"
          alt=""
          width={720}
          height={253}
          priority
          sizes="150px"
          className="mt-4 h-auto w-[140px]"
        />
        <div className={cn(s.loadBar, "mt-6 w-full")}>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
        <div className={cn(s.pixel, "mt-3 flex w-full justify-between text-[0.7rem] uppercase text-[var(--cv-lime)]")}>
          <span>
            {label}
            <span className={s.blink}>_</span>
          </span>
        </div>
      </div>
    </div>
  );
}
