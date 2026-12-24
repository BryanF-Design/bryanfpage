"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import { LazyMount } from "@/components/three/lazy-mount";
import { useLanguage } from "@/lib/i18n/context";
import { useInteractive3dEnabled } from "@/lib/motion-preference";
import { cn } from "@/lib/utils";

// El globo (three.js) viaja en su propio chunk y solo se descarga/monta
// cuando la sección se acerca al viewport (LazyMount) — el bundle inicial
// no lo paga nunca.
const GlobeScene = dynamic(
  () => import("@/components/three/globe-scene").then((m) => m.GlobeScene),
  { ssr: false }
);

const ARCS: [number, number][] = [
  [0, 1],
  [0, 2],
];

/* ——— Globo estático ———————————————————————————————————————————————
   Proyección ortográfica centrada en el Atlántico, como arranca el globo 3D:
   México y Europa de frente. Caja de 400 × 400 con el planeta al 82 %, la
   misma proporción que ocupa la esfera en la escena de three.js. */
const BOX = 400;
const C = BOX / 2;
const R = 164;
const DEG = Math.PI / 180;
const VIEW = { lat: 26 * DEG, lng: -42 * DEG };

function project(lat: number, lng: number) {
  const phi = lat * DEG;
  const dl = lng * DEG - VIEW.lng;
  const x = Math.cos(phi) * Math.sin(dl);
  const y = Math.cos(VIEW.lat) * Math.sin(phi) - Math.sin(VIEW.lat) * Math.cos(phi) * Math.cos(dl);
  const depth =
    Math.sin(VIEW.lat) * Math.sin(phi) + Math.cos(VIEW.lat) * Math.cos(phi) * Math.cos(dl);
  // Redondeo a décimas: servidor y navegador deben pintar los mismos números.
  const round = (v: number) => Math.round(v * 10) / 10;
  return { x: round(C + x * R), y: round(C - y * R), depth };
}

/** Une los puntos visibles de una línea (paralelo o meridiano) en un trazo. */
function linePath(points: { x: number; y: number; depth: number }[]) {
  let d = "";
  let drawing = false;
  for (const p of points) {
    if (p.depth <= 0) {
      drawing = false;
      continue;
    }
    d += `${drawing ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    drawing = true;
  }
  return d;
}

// Retícula: paralelos cada 30° y meridianos cada 30°, calculados una vez.
const GRATICULE = [
  ...[-60, -30, 0, 30, 60].map((lat) =>
    linePath(Array.from({ length: 91 }, (_, i) => project(lat, -180 + i * 4)))
  ),
  ...Array.from({ length: 12 }, (_, m) =>
    linePath(Array.from({ length: 46 }, (_, i) => project(-90 + i * 4, -180 + m * 30)))
  ),
].join("");

/** Arco entre dos puntos, curvado hacia fuera del centro del planeta. */
function arcPath(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = mx - C;
  const dy = my - C;
  const len = Math.hypot(dx, dy) || 1;
  const lift = Math.hypot(b.x - a.x, b.y - a.y) * 0.42;
  const cx = mx + (dx / len) * lift;
  const cy = my + (dy / len) * lift;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** Continentes en puntos: el mismo muestreo que usa el globo 3D, cargado
 *  aparte y solo cuando el globo se acerca a la pantalla. */
function LandDots() {
  const [paths, setPaths] = useState<[string, string] | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/lib/three/land-dots").then(({ LAND_DOTS }) => {
      let near = "";
      let edge = "";
      for (let i = 0; i < LAND_DOTS.length; i += 2) {
        const p = project(LAND_DOTS[i] / 10, LAND_DOTS[i + 1] / 10);
        if (p.depth <= 0.04) continue;
        const dot = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}h0`;
        if (p.depth > 0.32) near += dot;
        else edge += dot;
      }
      if (alive) setPaths([near, edge]);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <svg
      viewBox={`0 0 ${BOX} ${BOX}`}
      className={cn(
        "absolute inset-0 size-full transition-opacity duration-700",
        paths ? "opacity-100" : "opacity-0"
      )}
    >
      {paths && (
        <g fill="none" strokeLinecap="round" stroke="hsl(var(--ice))">
          <path d={paths[1]} strokeWidth={2} strokeOpacity={0.26} />
          <path d={paths[0]} strokeWidth={2.3} strokeOpacity={0.66} />
        </g>
      )}
    </svg>
  );
}

interface StaticGlobeProps {
  locations: { lat: number; lng: number; label: string }[];
  /** Pinta los continentes (no hace falta cuando el 3D va a reemplazarlo). */
  land?: boolean;
}

/**
 * Versión sin WebGL del globo (navegadores sin WebGL y HTML del servidor): planeta de
 * tinta con halo lima, retícula fina, continentes en puntos y arcos desde
 * México. Los países que quedan detrás del planeta no se marcan.
 */
function StaticGlobe({ locations, land = false }: StaticGlobeProps) {
  const points = locations.map((l) => ({ ...l, ...project(l.lat, l.lng) }));
  const home = points[0];
  const visible = points
    .filter((p) => p.depth > 0.05)
    .sort((a, b) => a.y - b.y)
    // Si una etiqueta chocaría con la de arriba (Francia y España), baja.
    .map((p, i, list) => ({
      ...p,
      below: list.slice(0, i).some((q) => Math.abs(q.x - p.x) < 80 && Math.abs(q.y - p.y) < 36),
    }));

  return (
    <div aria-hidden className="absolute inset-0">
      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="absolute inset-0 size-full">
        <circle cx={C} cy={C} r={R} fill="hsl(223 48% 12%)" />
        <path d={GRATICULE} fill="none" stroke="white" strokeOpacity={0.07} strokeWidth={1} />
        <circle
          cx={C}
          cy={C}
          r={R}
          fill="none"
          stroke="hsl(var(--lime))"
          strokeWidth={2}
        />
      </svg>

      {land && (
        <LazyMount className="absolute inset-0" rootMargin="300px">
          <LandDots />
        </LazyMount>
      )}

      <svg viewBox={`0 0 ${BOX} ${BOX}`} className="absolute inset-0 size-full">
        {home &&
          visible
            .filter((p) => p !== home)
            .map((p) => (
              <path
                key={p.label}
                d={arcPath(home, p)}
                fill="none"
                stroke="hsl(var(--lime))"
                strokeOpacity={0.85}
                strokeWidth={1.6}
                strokeDasharray="1 5"
                strokeLinecap="round"
              />
            ))}
        {visible.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r={11} fill="hsl(var(--lime))" fillOpacity={0.22} />
            <circle cx={p.x} cy={p.y} r={4.5} fill="hsl(var(--lime))" />
          </g>
        ))}
      </svg>

      {visible.map((p) => (
        <span
          key={p.label}
          className="globe-label"
          style={{
            left: `${(p.x / BOX) * 100}%`,
            top: `${(p.y / BOX) * 100}%`,
            transform: p.below ? "translate(-50%, 55%)" : "translate(-50%, -150%)",
          }}
        >
          {p.label}
        </span>
      ))}
    </div>
  );
}

const TIME_ZONES = ["America/Mexico_City", "Europe/Madrid", "Europe/Paris"];

/** Hora local de cada sede. En el servidor (y antes de montar) va un guion:
 *  la hora real solo existe en el navegador. Se refresca cada 30 s. */
function useLocalTimes() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return TIME_ZONES.map((timeZone) => {
    if (!now) return { text: "--:--" };
    const text = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).format(now);
    return { text };
  });
}

export function WorldPresence() {
  const { t } = useLanguage();
  // El globo 3D va en escritorio y en teléfono; el SVG fijo queda solo para
  // navegadores sin WebGL (y para el HTML del servidor, antes de hidratar).
  const interactive = useInteractive3dEnabled();
  const times = useLocalTimes();
  const locations = [
    {
      lat: 19.4326,
      lng: -99.1332,
      label: t.world.locations.mexico,
      code: "MX",
    },
    {
      lat: 40.4168,
      lng: -3.7038,
      label: t.world.locations.spain,
      code: "ES",
    },
    {
      lat: 48.8566,
      lng: 2.3522,
      label: t.world.locations.france,
      code: "FR",
    },
  ];

  return (
    <section id="presencia" aria-labelledby="presence-title" className="band on-navy seam-r overflow-x-clip">
      <div className="wrap grid items-center gap-x-10 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="presence-title" className="display t-h2">
            {t.world.title}
          </h2>
          <p className="t-lead mt-4 max-w-[30rem] text-muted-foreground">{t.world.subtitle}</p>
          <ul className="mt-8 border-t border-border">
            {locations.map((l, i) => (
              <li key={l.code} className="flex items-baseline justify-between gap-4 border-b border-border py-4">
                <span className="display-title t-h3">{l.label}</span>
                <span className="text-right">
                  <span className="text-muted-foreground">{t.world.localTime} </span>
                  <span className="font-semibold">{times[i].text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div className="relative mx-auto aspect-square w-full max-w-[42rem] lg:-mr-[8%]">
            {interactive ? (
              <LazyMount className="absolute inset-0" fallback={<StaticGlobe locations={locations} />}>
                <GlobeScene locations={locations} arcs={ARCS} className="absolute inset-0" />
              </LazyMount>
            ) : (
              <StaticGlobe locations={locations} land />
            )}
          </div>
          {interactive && <p className="mt-2 text-center text-muted-foreground">{t.world.dragHint}</p>}
        </div>
      </div>
    </section>
  );
}
