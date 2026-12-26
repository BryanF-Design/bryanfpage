"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { isReducedMotionRequested, subscribeReducedMotionPreference } from "@/lib/motion-preference";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import "./studio-intro.css";

// Tiempo de la secuencia visual, no de descarga de la página.
const SEQUENCE_MS = 2300;

export function StudioIntro() {
  const { locale, t } = useLanguage();
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const el = panel.current;
    const surface = canvas.current;
    if (!root.classList.contains("studio-show") || !el || !surface || isReducedMotionRequested()) {
      root.classList.toggle("studio-show", false);
      setDone(true);
      return;
    }
    let alive = true;
    let frame = 0;
    let exitTimer = 0;
    let scene: ReturnType<typeof import("./studio-orbit").createOrbit>;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    const start = performance.now();
    const close = () => {
      if (!alive) return;
      alive = false;
      root.classList.toggle("studio-show", false);
      setDone(true);
    };
    // Espera al primer cuadro antes de marcar la visita. En desarrollo
    // React ensaya el montaje y la limpieza de cada efecto dos veces.
    let started = false;
    const draw = (now: number) => {
      if (!alive) return;
      if (!root.classList.contains("studio-show")) return close();
      if (!started) {
        started = true;
        try { sessionStorage.setItem("bfd-intro-seen", "1"); } catch { /* navegación privada */ }
      }
      const t = Math.max(0, Math.min(1, (now - start) / SEQUENCE_MS));
      const progress = 1 - Math.pow(1 - t, 1.35);
      el.style.setProperty("--fraction", String(progress));
      if (count.current) count.current.textContent = String(Math.floor(progress * 100)).padStart(2, "0");
      if (scene) {
        x += (targetX - x) * .13;
        y += (targetY - y) * .13;
        scene.draw(t, x, y);
        if (surface.dataset.ready === undefined) surface.dataset.ready = "";
      }
      if (t < 1) frame = requestAnimationFrame(draw);
      else {
        el.dataset.exit = "";
        exitTimer = window.setTimeout(close, 460);
      }
    };
    const move = (event: PointerEvent) => {
      targetX = event.clientX / window.innerWidth - .5;
      targetY = event.clientY / window.innerHeight - .5;
    };
    const key = (event: KeyboardEvent) => {
      if (["Escape", "Enter", " ", "ArrowDown", "PageDown", "Tab"].includes(event.key)) {
        if (event.key !== "Tab") event.preventDefault();
        close();
      }
    };
    const release = subscribeReducedMotionPreference(() => {
      if (isReducedMotionRequested() || !root.classList.contains("studio-show")) close();
    });
    window.addEventListener("pointermove", move);
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("touchmove", close, { passive: true });
    frame = requestAnimationFrame(draw);
    // La imagen previa se renderizó con la misma escena. Si el módulo tarda
    // o WebGL no está disponible, se conserva y la salida no se retrasa.
    import("./studio-orbit").then(({ createOrbit }) => {
      if (alive && performance.now() - start < SEQUENCE_MS * .75) scene = createOrbit(surface);
    }).catch(() => { /* mantiene la imagen de respaldo */ });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(exitTimer);
      scene?.dispose();
      release();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchmove", close);
      if (started) root.classList.toggle("studio-show", false);
    };
  }, [done]);

  if (done) return null;
  return (
    <div ref={panel} className="studio-entry">
      <div className="studio-top">
        <div className="studio-name"><span className="studio-star" />BryanF<span>Design</span></div>
        <button type="button" className="studio-skip" onClick={() => setDone(true)}>
          {t.experience.skip} <ArrowUpRight aria-hidden size={17} />
        </button>
      </div>
      <div aria-hidden className="studio-sculpture">
        <div className="studio-dial" />
        <div className="studio-scene">
          <canvas ref={canvas} />
        </div>
      </div>
      <div className="studio-bottom">
        <div className="studio-status" role="status"><i />{studioCopy[locale].loading}</div>
        <div aria-hidden className="studio-number"><span ref={count}>00</span><sup>%</sup></div>
        <div className="studio-track" aria-hidden><span /></div>
      </div>
    </div>
  );
}
