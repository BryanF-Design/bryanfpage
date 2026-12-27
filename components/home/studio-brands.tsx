"use client";

import React, { useState } from "react";
import { Pause, Play } from "lucide-react";
import { projects } from "../../lib/projects";

const cv = (id: string) => `/img/cv/logos/${id}.webp`;
const featured = [
  { id: "koi-arquitectura-vercel-app", name: "Koi Arquitectura", src: cv("koi") },
  { id: "gecomex-web-vercel-app", name: "Gecomex", src: cv("gecomex") },
  { id: "mcspine", name: "MC Spine", src: cv("mcspine") },
  { id: "cortmart", name: "CortMart", src: cv("cortmart") },
  { id: "efficientplasticolors-com", name: "Efficient Plasticolors", src: cv("efficient-plastic-colors") },
  { id: "partum", name: "Partum Design", src: cv("partum") },
  { id: "indusecc", name: "Indusecc", src: cv("indusecc") },
];

// El resto de la cinta sigue el catálogo de /casos.
const logoFiles: Record<string, string> = {
  "gemevi-vercel-app": "/img/portafolio/marcas/gemevi-vercel-app.webp",
  "duraza-vercel-app": "/img/portafolio/marcas/duraza-vercel-app.svg",
  "haften-lyart-vercel-app": cv("haften"),
  "bioslaboratorios-com": cv("laboratorio-bios"),
};
const portfolio = projects
  .filter(({ slug }) => !featured.some(({ id }) => id === slug))
  .map(({ slug: id, name }) => ({
    id, name, src: logoFiles[id] ?? `/img/portafolio/marcas/${id}.png`,
  }));

const brands = [
  ...featured, ...portfolio,
  { id: "grupo-ad", name: "Grupo AD", src: cv("grupo-ad") },
  { id: "brasa-prive", name: "Brasa Privé", src: "/img/portfolio/brasaprivelogo.png" },
];
// Las tintas oscuras necesitan un fondo claro al recuperar su color.
const light = new Set([
  "koi-arquitectura-vercel-app", "mcspine", "efficientplasticolors-com", "bioslaboratorios-com",
  "goldenrepublic-com-mx", "gruposum-com", "kafi-com-mx", "mielyabejas-mx", "ndt360-com-mx",
  "prefabricadosmx-com", "proshieldmexico-com", "repissa-vercel-app", "distribuidorajemar-com",
  "verticlean-com-mx", "grupo-ad", "gemevi-vercel-app",
]);

interface Props {
  label: string;
  controls: { pause: string; play: string };
}

export function StudioBrands({ label, controls }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;

  return (
    <div className="bf-clients bf-width" role="group" aria-label={label}>
      <span className="bf-over">{label}</span>
      <div className="bf-brands-window">
        <div className="bf-brands-track">
          {[false, true].map((copy) => (
            <div key={String(copy)} className="bf-brands-list" aria-hidden={copy || undefined}>
              {brands.map(({ id, name, src }) => (
                <button
                  key={id}
                  type="button"
                  data-logo={id}
                  data-light={light.has(id) || undefined}
                  tabIndex={copy ? -1 : undefined}
                  aria-pressed={selected === id}
                  onClick={() => setSelected((active) => active === id ? null : id)}
                  onFocus={({ currentTarget }) => {
                    if (currentTarget.matches(":focus-visible")) {
                      currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
                    }
                  }}
                >
                  <img src={src} alt={name} loading="lazy" draggable={false} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="bf-brands-pause"
        aria-pressed={paused}
        aria-label={controls.pause}
        title={paused ? controls.play : controls.pause}
        onClick={() => setPaused((value) => !value)}
      >
        <Icon aria-hidden size={14} fill="currentColor" />
      </button>
    </div>
  );
}
