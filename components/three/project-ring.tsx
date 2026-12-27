"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type RingControl = {
  tilt(x: number, y: number): void;
  advance(direction: number): void;
};

// Mismo srcset y sizes en el preloader y en el escenario. Una sola descarga.
export const OrbitImage = forwardRef<HTMLImageElement>(function OrbitImage(_, ref) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src="/img/brand/orbita.webp" srcSet="/img/brand/orbita-m.webp 820w, /img/brand/orbita.webp 1380w" sizes="(max-width: 820px) 100vw, (max-width: 1540px) 54vw, 780px" width="1380" height="1159" alt="" fetchPriority="high" draggable={false} />;
});

// La escultura se renderiza en Cycles al preparar el sitio. En el teléfono
// sólo movemos dos capas con el compositor, sin cargar un motor WebGL.
export const ProjectRing = forwardRef<RingControl, { enabled: boolean }>(
  function ProjectRing({ enabled }, ref) {
    const plate = useRef<HTMLSpanElement>(null);
    const arc = useRef<HTMLImageElement>(null);
    const spin = useRef<Animation | null>(null);
    useImperativeHandle(ref, () => ({
      tilt(x, y) {
        const el = plate.current;
        if (!el || !enabled) return;
        el.style.transform = `perspective(900px) translate(${-x*4}%,${y*4}%) rotateY(${-x*17}deg) rotateX(${-y*14}deg)`;
      },
      advance(direction) {
        if (!enabled || !arc.current?.animate) return;
        spin.current?.cancel();
        spin.current = arc.current.animate([
          { transform: "scale(1) rotate(0)" },
          { transform: `scale(1.035) rotate(${direction*6}deg)`, offset: .36 },
          { transform: "scale(1) rotate(0)" },
        ], { duration: 830, easing: "ease-in-out" });
      },
    }), [enabled]);
    useEffect(() => {
      if (!enabled && plate.current) {
        plate.current.style.transform = "";
        spin.current?.cancel();
      }
      return () => spin.current?.cancel();
    }, [enabled]);
    return (
      <span ref={plate} className="project-ring" aria-hidden>
        <OrbitImage ref={arc} />
      </span>
    );
  }
);
