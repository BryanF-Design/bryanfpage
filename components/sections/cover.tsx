"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { desktopShot } from "@/lib/projects";
import { WHATSAPP_URL } from "@/lib/site-nav";

/** Los cortes de atrás: sitios reales, elegidos porque su primera pantalla
 *  aguanta el bitono. El primero es el que abre la sección de proyectos. */
const SLICES = [
  { slug: "ceahestructural-com-mx", x: "62%" },
  { slug: "mixteca-web-vercel-app", x: "18%" },
  { slug: "gecomex-web-vercel-app", x: "24%" },
  { slug: "element-experiences-com", x: "50%" },
];

/**
 * Mide el logo y la costura ya acomodados y deja las distancias que la intro
 * necesita. Corre justo después de la portada, antes de pintarla. En
 * escritorio el logo nace al centro; en teléfono y tableta se queda en el
 * encabezado y solo viaja la barra.
 */
const MEASURE = `
  (function () {
    try {
      var d = document.documentElement;
      if (!d.classList.contains("opening")) return;
      d.classList.remove("opening");
      var logo = document.querySelector(".brand-logo").getBoundingClientRect();
      var seamEl = document.querySelector(".cover__seam"), seam = seamEl.getBoundingClientRect();
      var W = innerWidth, H = innerHeight, small = W < 1024;
      var w = small ? logo.width : Math.min(W * 0.66, 440), s = w / logo.width, h = logo.height * s;
      var x0 = small ? logo.left : (W - w) / 2, y0 = small ? logo.top : (H - h) / 2;
      var set = function (k, v) { d.style.setProperty(k, v); };
      set("--ils", s);
      set("--ilx", x0 - logo.left + "px");
      set("--ily", y0 - logo.top + "px");
      set("--ibx", x0 + w * 0.1128 - (seam.left + seam.width / 2) + "px");
      set("--iby", y0 + h * 0.5652 - (seam.top + seam.height / 2) + "px");
      set("--ibw", (w * 0.0236) / seamEl.offsetWidth);
      set("--ibh", (h * 0.4743) / seamEl.offsetHeight);
      d.classList.add("opening");
    } catch (_) {}
  })();
`;

export function Cover() {
  const { t } = useLanguage();
  const c = t.cover;

  return (
    <>
      <section id="home" aria-labelledby="cover-title" className="cover on-navy">
        <div className="wrap cover__text">
          <h1 id="cover-title" className="display-xl cover__title">
            {c.lines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p className="t-lead cover__lead">{c.lead}</p>
          <div className="cover__actions">
            <Link href="#precios" className="btn btn-lg">
              {t.nav.armaTuWeb}
            </Link>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="link text-[1.0625rem]">
              <FaWhatsapp aria-hidden className="h-5 w-5" />
              {c.whatsapp}
            </a>
          </div>
        </div>

        <div className="cover__art">
          <div aria-hidden className="cover__slices">
            {SLICES.map((s, i) => (
              <div key={s.slug} className="cover__slice duo" style={{ "--i": i } as CSSProperties}>
                <span>
                  <Image
                    src={desktopShot(s.slug)}
                    alt=""
                    fill
                    sizes="(max-width: 1023px) 80vw, 70vw"
                    quality={60}
                    className="object-cover"
                    style={{ objectPosition: `${s.x} 0` }}
                  />
                </span>
              </div>
            ))}
          </div>
          <span aria-hidden className="cover__seam" />
          <div className="cover__photo">
            <Image
              src="/img/brand/bryan-hero.webp"
              alt={c.photoAlt}
              width={704}
              height={1184}
              priority
              sizes="(max-width: 1023px) 78vw, 56vw"
            />
          </div>
          <Link href="#projects" className="cover__more">
            {c.behind}
            <ArrowDown aria-hidden className="h-4 w-4 text-lime" />
          </Link>
        </div>

        <div className="wrap cover__facts">
          <ul aria-label={c.factsLabel} className="slash-list">
            {c.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
            <li>
              <Link href="/contacto#presencia" className="underline decoration-lime/60 decoration-2 underline-offset-4 hover:decoration-lime">
                {c.presence}
              </Link>
            </li>
          </ul>
        </div>
      </section>
      <script dangerouslySetInnerHTML={{ __html: MEASURE }} />
    </>
  );
}
