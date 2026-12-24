"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import { desktopShot, mobileShot, projects, type Project } from "@/lib/projects";
import { CASES, FEATURED, RECENT, hostname } from "@/lib/showcase";
import { cn } from "@/lib/utils";

/** Estilo de caja con proporción fija: `cut` calcula con ella el corte exacto. */
const ar = (v: number) => ({ "--ar": v }) as CSSProperties;
/** Filas visibles en teléfono antes de "Ver los N sitios". */
const FIRST_ROWS = 8;

/** Una pieza del collage: captura con corte, nombre y giro. Toda es enlace. */
function Piece({ project, phone, className, cut, sizes }: { project: Project; phone: boolean; className?: string; cut: string; sizes: string }) {
  const { t } = useLanguage();
  const ratio = phone ? 0.78 : 1.5;
  return (
    <a href={project.url} target="_blank" rel="noopener noreferrer" className={cn("group block", className)}>
      <div data-fx="cut" style={{ "--cut": `${(30.6 / ratio).toFixed(1)}%` } as CSSProperties}>
        <div className={cn("cut bg-electric", cut)} style={ar(ratio)}>
          <Image
            src={phone ? mobileShot(project.slug) : desktopShot(project.slug)}
            alt=""
            fill
            sizes={sizes}
            className="shot transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:scale-[1.03]"
          />
        </div>
      </div>
      <span className="mt-3.5 flex items-baseline justify-between gap-3">
        <span className="display-title t-h4 lg:text-[1.75rem]">{project.name}</span>
        <ArrowUpRight aria-hidden className="nudge h-5 w-5 shrink-0 self-center transition-transform duration-200" />
      </span>
      <span className="t-small block text-muted-foreground">{t.projects.descs[project.slug] || project.desc}</span>
    </a>
  );
}

/**
 * Proyectos. El corte central de la portada (Mixteca) se abre aquí a todo
 * color; siguen los recién publicados en un collage de dos escalas y, al
 * final, el índice de todos los sitios con su enlace real.
 */
export function Work() {
  const { t } = useLanguage();
  const p = t.projects;
  const [all, setAll] = useState(false);
  const [shown, setShown] = useState<Project>(projects[1]);
  const [gecomex, epiko, efficient, ceah] = RECENT;

  return (
    <section id="projects" aria-labelledby="projects-title" className="band on-ice">
      <span id="portafolio" aria-hidden className="absolute left-0 top-0" />

      <div className="wrap grid gap-y-8 lg:grid-cols-12 lg:gap-x-8">
        <div className="flex flex-col lg:col-span-5 lg:justify-between">
          <div>
            <h2 id="projects-title" className="display t-h2">
              {p.title}
            </h2>
            <p className="t-lead mt-5 max-w-[34rem] text-muted-foreground">{p.subtitle}</p>
          </div>
          <a href={FEATURED.url} target="_blank" rel="noopener noreferrer" className="group mt-8 hidden w-fit lg:block">
            <span className="display-title t-h3 block">{FEATURED.name}</span>
            <span className="block text-muted-foreground">{p.descs[FEATURED.slug]}</span>
            <span className="link mt-1">
              {p.open(hostname(FEATURED.url))}
              <ArrowUpRight aria-hidden className="h-4 w-4" />
            </span>
          </a>
        </div>
        <a
          href={FEATURED.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={p.open(FEATURED.name)}
          className="group -mr-[var(--page-x)] block max-lg:-ml-[var(--page-x)] lg:col-span-7 lg:mr-[calc((100vw-min(100vw,100rem))/-2-var(--page-x))]"
        >
          <div data-fx="cut" style={{ "--cut": "21.2%" } as CSSProperties}>
            <div className="cut cut-l bg-electric" style={ar(1.44)}>
              <Image src={desktopShot(FEATURED.slug)} alt="" fill sizes="(max-width: 1023px) 100vw, 62vw" className="shot scale-[1.035]" />
            </div>
          </div>
        </a>
        <a href={FEATURED.url} target="_blank" rel="noopener noreferrer" className="-mt-4 lg:hidden">
          <span className="display-title t-h3 flex items-center justify-between gap-3">
            {FEATURED.name}
            <ArrowUpRight aria-hidden className="h-5 w-5 shrink-0" />
          </span>
          <span className="block text-muted-foreground">{p.descs[FEATURED.slug]}</span>
        </a>
      </div>

      {/* Recién publicados: grande y chico, y al revés. */}
      <div className="wrap mt-[clamp(3.5rem,8vw,8rem)]">
        <h3 className="display t-h3">{p.recent}</h3>
        <div className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-10 lg:mt-8 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-16">
          <Piece {...gecomex} cut="cut-r" sizes="(max-width: 1023px) 100vw, 60vw" className="col-span-2 lg:col-span-8" />
          <Piece {...epiko} cut="cut-l" sizes="(max-width: 1023px) 48vw, 28vw" className="lg:col-span-4 lg:mt-28" />
          <Piece {...efficient} cut="cut-r" sizes="(max-width: 1023px) 48vw, 28vw" className="max-lg:mt-10 lg:col-span-4" />
          <Piece {...ceah} cut="cut-l" sizes="(max-width: 1023px) 100vw, 60vw" className="col-span-2 lg:col-span-8 lg:mt-20" />
        </div>
      </div>

      {/* Índice completo. */}
      <div className="wrap mt-[clamp(4rem,8vw,8rem)] grid gap-x-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h3 className="display t-h3">{p.directory(projects.length)}</h3>
          <p className="mt-2 hidden text-muted-foreground [@media(hover:hover)]:lg:block">{p.directoryNote}</p>
          <p className="mt-2 text-muted-foreground [@media(hover:hover)]:lg:hidden">{p.directoryNoteTouch}</p>
          <ul className="mt-6 border-t border-border sm:columns-2 sm:gap-x-10">
            {projects.map((site, i) => (
              <li key={site.slug} className={cn("break-inside-avoid border-b border-border", i >= FIRST_ROWS && !all && "max-sm:hidden")}>
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={() => setShown(site)}
                  onFocus={() => setShown(site)}
                  data-shown={shown.slug === site.slug}
                  className="dir-row"
                >
                  <span className="relative h-14 w-12 shrink-0 overflow-hidden bg-electric lg:hidden">
                    <Image src={mobileShot(site.slug)} alt="" fill sizes="48px" className="object-cover object-top" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="dir-name">{site.name}</span>
                    <span className="block text-[0.9375rem] leading-snug text-muted-foreground">{p.descs[site.slug] || site.desc}</span>
                  </span>
                  <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-electric-deep" />
                </a>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="btn btn-line btn-wide mt-5 sm:hidden">
            {all ? p.showLess : p.showAll(projects.length)}
          </button>
        </div>
        {/* Vista previa: decorativa y de tamaño fijo; acompaña al cursor o al foco. */}
        <div aria-hidden className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-[calc(var(--header-h)+2rem)] pt-24">
            <div className="cut cut-l -mr-[var(--page-x)] bg-electric" style={ar(0.86)}>
              <Image key={shown.slug} src={desktopShot(shown.slug)} alt="" fill sizes="34vw" className="shot dir-shot" />
            </div>
            <p className="mt-3 pl-2 font-semibold">{hostname(shown.url)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Casos de estudio en cuatro franjas con el mismo corte de la portada. */
export function CaseStrips() {
  const { t } = useLanguage();
  const p = t.projects;

  return (
    <section id="casos-de-estudio" aria-labelledby="cases-title" className="band on-navy seam-r">
      <div className="wrap">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <h2 id="cases-title" className="display t-h2 max-w-[18ch]">
              {p.casesHeading}
            </h2>
            <p className="t-lead mt-4 max-w-[38rem] text-muted-foreground">{p.casesSubtitle}</p>
          </div>
          <Link href="/casos" className="link shrink-0">
            {t.home.casesAll}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
        <ul className="strips mt-10 lg:mt-14">
          {CASES.map(({ slug, project }) => (
            <li key={slug}>
              <Link href={`/casos#${slug}`} className="strip group">
                <span aria-hidden className="strip__img">
                  <span>
                    <Image src={desktopShot(slug)} alt="" fill sizes="(max-width: 1023px) 100vw, 46vw" className="object-cover" style={{ objectPosition: slug === "koi-arquitectura-vercel-app" ? "42% 0" : "50% 0" }} />
                  </span>
                </span>
                <span className="strip__text">
                  <span className="display-title t-h4 block lg:text-[1.625rem]">{project.name}</span>
                  <span className="mt-1.5 block text-muted-foreground">{p.cases[slug].result}</span>
                  <span className="link mt-1">
                    {t.home.casesCta(project.name)}
                    <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
