"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import { isReducedMotionRequested, subscribeReducedMotionPreference } from "@/lib/motion-preference";
import { mobileShot, projects } from "@/lib/projects";
import { cn } from "@/lib/utils";

/**
 * P2 · Showreel de /casos: cada proyecto con un video corto, silenciado y en
 * bucle que recorre su página real (generado de la captura completa del
 * sitio en el celular, public/video/showreel/<slug>.mp4). Un solo botón
 * global Pausa / Reproducir detiene o reanuda todos a la vez (también el
 * del modal). Ligeros y perezosos: preload="none" y solo se reproducen
 * mientras están en pantalla. Con movimiento reducido, quietos (póster).
 * Nada de esto está en la home: allí no hay video.
 */

// ——— Estado global de pausa (compartido por todos los videos) ———
const KEY = "bfd-showreel-paused";
const listeners = new Set<() => void>();
let paused: boolean | null = null;
let release: (() => void) | undefined;
const connection = () => (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
const prefersStill = () => isReducedMotionRequested() || Boolean(connection()?.saveData);

function read() {
  if (paused === null) {
    try {
      paused = window.sessionStorage.getItem(KEY) === "1" || prefersStill();
    } catch {
      paused = prefersStill();
    }
  }
  return paused;
}
export function setShowreelPaused(value: boolean) {
  paused = value;
  try {
    window.sessionStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    /* sin almacenamiento: solo en memoria */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  if (listeners.size === 1) {
    // Si cambia la preferencia durante la sesión, se detiene la reproducción.
    // La persona puede solicitarla manualmente desde el control existente.
    let limited = prefersStill();
    if (limited) paused = true;
    const update = () => {
      const next = prefersStill();
      if (next && !limited) {
        paused = true;
        listeners.forEach(listener => listener());
      }
      limited = next;
    };
    const stop = subscribeReducedMotionPreference(update);
    const net = connection();
    net?.addEventListener("change", update);
    release = () => { stop(); net?.removeEventListener("change", update); };
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) release?.();
  };
}
export function useShowreelPaused() {
  return useSyncExternalStore(subscribe, read, () => true);
}

/** Proyectos con recorrido en video (todos los que tienen captura móvil). */
export const SHOWREEL_SLUGS = new Set(projects.filter((p) => p.shots !== false).map((p) => p.slug));
export const showreelSrc = (slug: string) => `/video/showreel/${slug}.mp4`;

/** Un video del showreel: se reproduce solo en pantalla y sin pausa global. */
export function ShowreelVideo({ slug, className, active = true }: { slug: string; className?: string; active?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const isPaused = useShowreelPaused();
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!active || isPaused || typeof IntersectionObserver === "undefined") {
      v.pause();
      return;
    }
    let visible = false;
    const update = () => {
      if (visible && !document.hidden) v.play().catch(() => {});
      else v.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      update();
    }, { threshold: 0.35 });
    document.addEventListener("visibilitychange", update);
    observer.observe(v);
    return () => {
      document.removeEventListener("visibilitychange", update);
      observer.disconnect();
      v.pause();
    };
  }, [isPaused, active]);

  return (
    <video
      ref={ref}
      src={active ? showreelSrc(slug) : undefined}
      poster={active ? mobileShot(slug) : undefined}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      className={cn("h-full w-full object-cover object-top", className)}
    />
  );
}

/** Botón global Pausa / Reproducir (aria-pressed = en pausa). */
export function ShowreelToggle({ className }: { className?: string }) {
  const { t } = useLanguage();
  const s = t.v2.showreel;
  const isPaused = useShowreelPaused();
  const Icon = isPaused ? Play : Pause;
  return (
    <button
      type="button"
      aria-pressed={isPaused}
      aria-label={isPaused ? s.play : s.pause}
      onClick={() => setShowreelPaused(!isPaused)}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97]",
        className
      )}
    >
      <Icon aria-hidden className="h-4 w-4 fill-current text-lime" />
      {isPaused ? s.playShort : s.pauseShort}
    </button>
  );
}
