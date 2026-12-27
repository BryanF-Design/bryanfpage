"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { isReducedMotionRequested, subscribeReducedMotionPreference } from "@/lib/motion-preference";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import { OrbitImage } from "@/components/three/project-ring";
import "./studio-intro.css";

function finish() {
  window.dispatchEvent(new Event("studio:finish"));
}

// La cinta que rodea la B acaba en la misma posición que la del teléfono.
// Se mide una vez, justo antes de salir, también si el móvil ha girado.
function dock(panel: HTMLElement, stage: HTMLElement) {
  const target = document.querySelector<HTMLElement>(".bf-orbit");
  const end = target?.getBoundingClientRect();
  const start = stage.getBoundingClientRect();
  if (target && end && end.top < innerHeight && end.bottom > 0 && end.width && start.width) {
    const x = end.left + end.width / 2 - start.left - start.width / 2;
    const y = end.top + end.height / 2 - start.top - start.height / 2;
    const scale = target.offsetWidth / start.width;
    stage.style.setProperty("--flight", `translate3d(${x}px,${y}px,0) scale(${scale}) rotate(-2.5deg)`);
    panel.dataset.dock = "";
  }
  panel.dataset.exit = "";
}

export function StudioIntro() {
  const { locale, t } = useLanguage();
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const el = panel.current, art = stage.current, surface = canvas.current;
    const running = () => root.classList.contains("studio-show") && !isReducedMotionRequested();
    if (!running() || !el || !surface || !art) {
      finish();
      setDone(true);
      return;
    }
    // La animación CSS comienza desde el HTML inicial y no vuelve a empezar
    // al hidratar. Su reloj da el progreso de la secuencia visual.
    const timeline = meter.current?.getAnimations?.()[0];
    let active = true, raf = 0, exitTimer = 0;
    const check = () => {
      if (!running()) {
        finish();
        setDone(true);
      }
    };
    const release = subscribeReducedMotionPreference(check);
    const exit = () => {
      if (!active || !running()) return;
      dock(el, art);
      exitTimer = window.setTimeout(finish, 620);
    };
    if (timeline) void timeline.finished.then(exit, () => { if (active) finish(); });
    else finish();

    // Solo la reproducción desde la firma carga el motor 3D. La primera
    // visita utiliza las piezas de Blender ya presentes en la portada.
    let scene: ReturnType<typeof import("./studio-orbit").createOrbit>;
    let x = 0, y = 0, aimX = 0, aimY = 0;
    const move = (event: PointerEvent) => {
      aimX = event.clientX / innerWidth - .5;
      aimY = event.clientY / innerHeight - .5;
    };
    const progress = () => timeline?.effect?.getComputedTiming().progress ?? 1;
    const draw = () => {
      if (!active || !scene || !running()) return;
      const amount = progress();
      x += (aimX - x) * .14;
      y += (aimY - y) * .14;
      scene.draw(amount, x, y);
      if (surface.dataset.ready === undefined) surface.dataset.ready = "";
      if (amount < 1) raf = requestAnimationFrame(draw);
    };
    if (root.classList.contains("studio-replay")) {
      window.addEventListener("pointermove", move, { passive: true });
      import("./studio-orbit").then(({ createOrbit }) => {
        if (active && running() && progress() < .74) {
          scene = createOrbit(surface);
          draw();
        }
      }).catch(() => { /* La imagen 3D permanece si no hay WebGL. */ });
    }
    return () => {
      active = false;
      release();
      cancelAnimationFrame(raf);
      clearTimeout(exitTimer);
      scene?.dispose();
      window.removeEventListener("pointermove", move);
      // StrictMode vuelve a montar el mismo nodo durante el desarrollo.
      queueMicrotask(() => { if (!el.isConnected) finish(); });
    };
  }, [done]);

  if (done) return null;
  return (
    <div ref={panel} className="studio-entry">
      <div className="studio-top">
        <div className="studio-name">BryanF <em>Design</em></div>
        <button type="button" className="studio-skip" onClick={finish}>
          {t.experience.skip} <ArrowUpRight aria-hidden size={17} />
        </button>
      </div>
      <div className="studio-stage" ref={stage} aria-hidden>
        <div className="studio-dial">
          <span /><span /><span /><span />
        </div>
        <div className="studio-rig">
          <div className="studio-loop"><OrbitImage /></div>
          <div className="studio-emblem">
            <canvas ref={canvas} />
          </div>
          <div className="studio-glint" />
        </div>
      </div>
      <div className="studio-bottom">
        <span className="studio-status" role="status"><i />{studioCopy[locale].loading}</span>
        <div className="studio-count" aria-hidden><sup>%</sup></div>
        <div className="studio-track" aria-hidden><span ref={meter} /></div>
      </div>
    </div>
  );
}
