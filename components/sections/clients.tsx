"use client";

import Image from "next/image";

import { useLanguage } from "@/lib/i18n/context";

/** `h` = alto en rem: los logotipos anchos van bajos y las insignias altas,
 *  para que todos pesen lo mismo. `crop` corrige un viewBox que corta el dibujo. */
const LOGOS: { src: string; alt: string; w: number; h: number; size: number; crop?: { id: string; viewBox: string } }[] = [
  { src: "/img/clients/Cartoon_Network_2010_logo.svg", alt: "Cartoon Network", w: 1241, h: 86, size: 0.8, crop: { id: "Cartoon_Network", viewBox: "17 680 1241 86" } },
  { src: "/img/clients/Citibanamex_logo.svg", alt: "Citibanamex", w: 438, h: 68, size: 1.5 },
  { src: "/img/clients/Warner_Bros_logo.svg", alt: "Warner Bros", w: 355, h: 370, size: 3.6 },
  { src: "/img/clients/MillerKnoll_Logo_2021.svg", alt: "MillerKnoll", w: 1320, h: 226, size: 1.7 },
  { src: "/img/clients/herman-miller-1.svg", alt: "Herman Miller", w: 1002, h: 1007, size: 3 },
  { src: "/img/clients/brand-ufc-svgrepo-com.svg", alt: "UFC", w: 800, h: 800, size: 5 },
  { src: "/img/clients/hyundai-svgrepo-com.svg", alt: "Hyundai", w: 800, h: 800, size: 5 },
  { src: "/img/clients/mercado-libre-svgrepo-com.svg", alt: "Mercado Libre", w: 800, h: 800, size: 4.6 },
  { src: "/img/clients/logo-indusecc.png", alt: "Indusecc", w: 3354, h: 1312, size: 2.6 },
  { src: "/img/clients/partum-design.png", alt: "Partum Design", w: 3978, h: 1200, size: 2.3 },
];

/** Clientes: quietos y en una tinta. Un muro para reconocer, no una cinta. */
export function Clients() {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="clients-title" className="on-ice relative py-[clamp(3.5rem,7vw,7rem)]">
      <div className="wrap">
        <h2 id="clients-title" className="display t-h3">
          {t.clients.label}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:mt-8 lg:grid-cols-5">
          {LOGOS.map((l) => (
            <li key={l.alt} className="flex h-24 items-center lg:h-28">
              {l.crop ? (
                <svg role="img" aria-label={l.alt} viewBox={l.crop.viewBox} className="client-logo" style={{ height: `${l.size}rem`, aspectRatio: `${l.w} / ${l.h}` }}>
                  <use href={`${l.src}#${l.crop.id}`} />
                </svg>
              ) : (
                <Image src={l.src} alt={l.alt} width={l.w} height={l.h} sizes="200px" unoptimized={l.src.endsWith(".svg")} className="client-logo" style={{ height: `${l.size}rem`, width: "auto" }} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
