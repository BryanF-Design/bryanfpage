"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

type Scene = ReturnType<typeof import("@/components/intro/studio-orbit").createSelectorRing>;
export type RingControl = Pick<NonNullable<Scene>, "tilt" | "advance">;

// La imagen permanece visible durante la descarga del módulo, si falla
// WebGL o si el visitante prefiere una página sin movimiento.
export const ProjectRing = forwardRef<RingControl, { enabled: boolean }>(
  function ProjectRing({ enabled }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const scene = useRef<Scene>();
    useImperativeHandle(ref, () => ({
      tilt: (dx, dy) => scene.current?.tilt(dx, dy),
      advance: (direction) => scene.current?.advance(direction),
    }), []);
    useEffect(() => {
      const el = canvas.current;
      if (!el || !enabled) return;
      let live = true;
      function release() {
        scene.current?.dispose();
        scene.current = undefined;
      }
      el.addEventListener("webglcontextlost", release);
      import("@/components/intro/studio-orbit")
        .then(({ createSelectorRing }) => {
          if (live) scene.current = createSelectorRing(el);
        })
        .catch(release);
      return () => {
        live = false;
        el.removeEventListener("webglcontextlost", release);
        release();
      };
    }, [enabled]);
    return (
      <span className="project-ring" aria-hidden>
        <canvas ref={canvas} />
        <img src="/img/brand/orbita.webp" width="1000" height="800" alt="" draggable={false} />
      </span>
    );
  }
);
