"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";

interface ClientLogo {
  src: string;
  alt: string;
  /** Proporción real del archivo (next/image la necesita para no saltar). */
  w: number;
  h: number;
  /** Tamaño del logo dentro de su ficha: los logotipos anchos se miden por
   *  ancho y las insignias por alto, para que todos pesen lo mismo. */
  size: string;
  /** Recorte propio cuando el viewBox del archivo corta el dibujo: se pinta
   *  con <use> sobre el grupo del SVG original. */
  crop?: { id: string; viewBox: string };
}

const WIDE = "h-auto";
const TALL = "w-auto";

const logos: ClientLogo[] = [
  {
    src: "/img/clients/Cartoon_Network_2010_logo.svg",
    alt: "Cartoon Network",
    w: 1241,
    h: 86,
    size: `w-[88%] ${WIDE}`,
    // El viewBox del archivo empieza en x=60 y se come la "C".
    crop: { id: "Cartoon_Network", viewBox: "17 680 1241 86" },
  },
  {
    src: "/img/clients/Citibanamex_logo.svg",
    alt: "Citibanamex",
    w: 438,
    h: 68,
    size: `w-[80%] ${WIDE}`,
  },
  {
    src: "/img/clients/Warner_Bros_logo.svg",
    alt: "Warner Bros",
    w: 355,
    h: 370,
    size: `h-[58%] ${TALL}`,
  },
  {
    src: "/img/clients/MillerKnoll_Logo_2021.svg",
    alt: "MillerKnoll",
    w: 1320,
    h: 226,
    size: `w-[74%] ${WIDE}`,
  },
  {
    src: "/img/clients/herman-miller-1.svg",
    alt: "Herman Miller",
    w: 1002,
    h: 1007,
    size: `h-[52%] ${TALL}`,
  },
  {
    src: "/img/clients/brand-ufc-svgrepo-com.svg",
    alt: "UFC",
    w: 800,
    h: 800,
    size: `h-[86%] ${TALL}`,
  },
  {
    src: "/img/clients/hyundai-svgrepo-com.svg",
    alt: "Hyundai",
    w: 800,
    h: 800,
    size: `h-[84%] ${TALL}`,
  },
  {
    src: "/img/clients/mercado-libre-svgrepo-com.svg",
    alt: "Mercado Libre",
    w: 800,
    h: 800,
    size: `h-[80%] ${TALL}`,
  },
  {
    src: "/img/clients/logo-indusecc.png",
    alt: "Indusecc",
    w: 3354,
    h: 1312,
    size: `h-[50%] ${TALL}`,
  },
  {
    src: "/img/clients/partum-design.png",
    alt: "Partum Design",
    w: 3978,
    h: 1200,
    size: `h-[44%] ${TALL}`,
  },
];

/** El logo siempre en tinta sobre claro: los originales traen blancos y colores. */
const LOGO_INK = "[filter:brightness(0)]";
const LOGO_CLASS = cn(
  "max-h-full max-w-full object-contain",
  LOGO_INK
);

function LogoTile({ logo }: { logo: ClientLogo }) {
  return (
    <li className="flex h-24 items-center justify-center bg-white px-5 sm:h-28 lg:h-36">
      <span className="relative flex h-[62%] w-full items-center justify-center">
        {logo.crop ? (
          <svg
            role="img"
            aria-label={logo.alt}
            viewBox={logo.crop.viewBox}
            width={logo.w}
            height={logo.h}
            className={cn(LOGO_CLASS, logo.size)}
          >
            <use href={`${logo.src}#${logo.crop.id}`} />
          </svg>
        ) : (
          <Image
            src={logo.src}
            alt={logo.alt}
            width={190}
            height={Math.round((190 * logo.h) / logo.w)}
            className={cn(LOGO_CLASS, logo.size)}
          />
        )}
      </span>
    </li>
  );
}

/**
 * Marcas con las que Bryan ha trabajado. Quietas y completas: diez logos se
 * leen más rápido en una retícula que esperando a que den la vuelta. La nota
 * aclara cuáles llegaron a través de otros estudios.
 */
export function ClientLogos() {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="marcas-title">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-12">
        <h2 id="marcas-title" className="display-title max-w-[16ch] text-[clamp(2rem,4vw,3.25rem)]">
          {t.clients.label}
        </h2>
        <p className="max-w-xl text-pretty text-lg leading-snug text-ink/80 lg:pb-1.5">{t.clients.subtitle}</p>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden bg-ink/15 py-px sm:grid-cols-5">
        {logos.map((logo) => (
          <LogoTile key={logo.alt} logo={logo} />
        ))}
      </ul>
    </section>
  );
}
