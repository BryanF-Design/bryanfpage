"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Mark } from "@/components/sections/tinta/parts";
import { StatCounter } from "@/components/ui/stat-counter";
import { useLanguage } from "@/lib/i18n/context";
import { desktopShot, projects, tabletShot } from "@/lib/projects";

const bySlug = new Map(projects.map((p) => [p.slug, p]));

const FEATURED = "mixteca-web-vercel-app";
/** Koi abre en escritorio con una portada casi vacía: va su captura de tableta. */
const KOI = "koi-arquitectura-vercel-app";
/** Los que cuelgan en la composición; su clase fija tamaño y desfase. */
const HUNG = [
  { slug: "gecomex-web-vercel-app", className: "tn-w1" },
  { slug: KOI, className: "tn-w2" },
  { slug: "nkmohcafe-com", className: "tn-w3" },
  { slug: "ceahestructural-com-mx", className: "tn-w4" },
];
const shown = new Set([FEATURED, ...HUNG.map((h) => h.slug)]);
const REST = projects.filter((p) => !shown.has(p.slug));

const CASES = [
  KOI,
  "element-experiences-com",
  "efficientplasticolors-com",
  "nkmohcafe-com",
] as const;

/** Obra: cifras sobre la tinta, un proyecto grande y cuatro desfasados. */
export function TintaWork() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const featured = bySlug.get(FEATURED) ?? projects[0];
  const desc = (slug: string) => t.projects.descs[slug] ?? bySlug.get(slug)?.desc;

  // Al desplegar, el foco pasa al primer proyecto nuevo (el botón ya no está).
  useEffect(() => {
    if (open) firstRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <section id="projects" aria-label={t.projects.eyebrow} className="tn-s tn-spine tn-work">
      {/* Ancla heredada: los enlaces viejos a #portafolio caen aquí. */}
      <span id="portafolio" aria-hidden className="absolute left-0 top-0" />
      <div aria-hidden className="tn-mass" />
      <div className="tn-g">
        <div className="tn-hd">
          <Mark jp="作品" label={t.projects.eyebrow} />
          <div>
            <h2 className="tn-h2">{t.projects.title}</h2>
            <p className="tn-lead">{t.projects.subtitle}</p>
          </div>
        </div>

        <dl aria-label={t.experience.statsAria} className="tn-facts tn-on-ink">
          <div>
            <dt className="tn-num">
              <StatCounter value={6} prefix="+" />
            </dt>
            <dd>
              {t.trust.years} {t.trust.yearsCaption}
            </dd>
          </div>
          <div>
            <dt className="tn-num">
              <StatCounter value={100} prefix="+" />
            </dt>
            <dd>
              {t.trust.projects} {t.trust.projectsCaption}
            </dd>
          </div>
          <div>
            <dt className="tn-num">
              <small>{t.trust.deliveryPrefix}</small>
              <StatCounter value={3} />
            </dt>
            <dd>{t.trust.deliveryCaption}</dd>
          </div>
        </dl>

        {/* La captura y su pie llevan al mismo sitio: solo el pie se anuncia. */}
        <a href={featured.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden className="tn-feat">
          <span className="tn-shot">
            <Image
              src="/img/portafolio/destacado/mixteca.webp"
              alt=""
              fill
              sizes="(min-width: 901px) 64vw, 92vw"
            />
          </span>
        </a>
        <div className="tn-featcap">
          <h3 className="tn-h3">{featured.name}</h3>
          <p className="tn-mute">{desc(featured.slug)}</p>
          <a href={featured.url} target="_blank" rel="noopener noreferrer" className="tn-lnk">
            {t.projects.visitSite}
            <span className="sr-only">: {featured.name}</span>
          </a>
        </div>

        {HUNG.map(({ slug, className }) => {
          const project = bySlug.get(slug);
          if (!project) return null;
          return (
            <a key={slug} href={project.url} target="_blank" rel="noopener noreferrer" className={className}>
              <span className="tn-shot">
                <Image
                  src={slug === KOI ? tabletShot(slug) : desktopShot(slug)}
                  alt=""
                  fill
                  sizes="(min-width: 901px) 40vw, 80vw"
                />
              </span>
              <span className="tn-cap">
                <b className="tn-h3">{project.name}</b>
                <span>{desc(slug)}</span>
              </span>
            </a>
          );
        })}

        <div className="tn-all">
          {open ? (
            <ul role="list" className="tn-index">
              {REST.map((project, index) => (
                <li key={project.slug}>
                  <a
                    ref={index === 0 ? firstRef : undefined}
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>
                      <b>{project.name}</b>
                      <small>{desc(project.slug) || new URL(project.url).hostname.replace(/^www\./, "")}</small>
                    </span>
                    <ArrowUpRight aria-hidden className="h-5 w-5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className="tn-lnk">
              {t.projects.showMore} (+{REST.length})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Casos de estudio: una línea por caso; el relato completo vive en /casos. */
export function TintaCases() {
  const { t } = useLanguage();

  return (
    <section id="casos-de-estudio" aria-label={t.projects.casesTitle} className="tn-s tn-spine tn-cases">
      <div className="tn-g">
        <div className="tn-cases-hd">
          <h2 className="tn-h2">{t.projects.casesTitle}</h2>
          <p className="tn-lead">{t.projects.casesSubtitle}</p>
        </div>
        {CASES.map((slug) => (
          <article key={slug} className="tn-case">
            <Link href={`/casos#${slug}`}>
              <h3 className="tn-h3">{bySlug.get(slug)?.name}</h3>
              <p>{t.projects.cases[slug].result}</p>
              <ArrowUpRight aria-hidden className="h-5 w-5" />
            </Link>
          </article>
        ))}
        <Link href="/casos" className="tn-lnk">
          {t.home.casesAll}
        </Link>
      </div>
    </section>
  );
}
