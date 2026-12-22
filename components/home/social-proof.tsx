"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { Button, ButtonArrow } from "@/components/ui/button";
import { HomeHeading } from "@/components/sections/section-heading";
import { useLanguage } from "@/lib/i18n/context";
import { LIVE_CASE } from "@/lib/barber-os";
import { cardLoader, thumbLoader } from "@/lib/image-loaders";
import { desktopShot, mobileShot, projects } from "@/lib/projects";

const bySlug = (slug: string) => projects.find((p) => p.slug === slug)!;

/** Otros sitios reales del portafolio, en miniatura. */
const MORE = ["nkmohcafe-com", "gecomex-web-vercel-app", "element-experiences-com", "ceahestructural-com-mx"].map(bySlug);

/**
 * Trabajo real. Dos casos con su captura de escritorio y de teléfono, qué
 * había que resolver y qué se decidió; las cifras del panel de CortMart, cada
 * una con su etiqueta; y más sitios que se pueden abrir. Todo a la vista: sin
 * modal ni texto que aparezca al pasar el puntero.
 */
export function SocialProof({ names }: { names: string[] }) {
  const { t } = useLanguage();
  const c = t.v2.cases;
  const labels = t.projects.caseLabels;

  const cases = [
    { project: bySlug("efficientplasticolors-com"), copy: t.projects.cases["efficientplasticolors-com"], fact: c.efficient },
    { project: bySlug("koi-arquitectura-vercel-app"), copy: t.projects.cases["koi-arquitectura-vercel-app"], fact: c.koi },
  ];

  return (
    <section id="casos" aria-labelledby="casos-title">
      <HomeHeading
        id="casos-title"
        title={t.v2.home.casesTitle}
        action={
          <Link href="/casos" className="text-link inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            {t.home.casesAll}
            <ArrowRight aria-hidden className="h-5 w-5" />
          </Link>
        }
      />

      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2 xl:gap-x-16">
        {cases.map(({ project, copy, fact }) => (
          <article key={project.slug} className="flex flex-col">
            <div className="relative pb-6 pr-6 sm:pb-8 sm:pr-10">
              <Image
                src={desktopShot(project.slug)}
                alt={`Sitio de ${project.name} en computadora`}
                width={1440}
                height={1000}
                loader={cardLoader}
                sizes="(min-width: 1024px) 44vw, 92vw"
                className="aspect-[144/100] w-full rounded-card object-cover object-top ring-1 ring-ink/15"
              />
              <span className="absolute bottom-0 right-0 block w-[25%] rounded-[clamp(0.8rem,1.6vw,1.4rem)] bg-ink p-[0.3rem] sm:p-1.5">
                <Image
                  src={mobileShot(project.slug)}
                  alt={`Sitio de ${project.name} en teléfono`}
                  width={390}
                  height={845}
                  loader={thumbLoader}
                  sizes="(min-width: 1024px) 11vw, 24vw"
                  className="h-auto w-full rounded-[clamp(0.6rem,1.3vw,1.1rem)]"
                />
              </span>
            </div>
            <h3 className="display-title mt-6 text-[2rem] md:text-[2.5rem]">{project.name}</h3>
            <dl className="mt-4 grid gap-x-8 gap-y-4 text-[1.0625rem] leading-relaxed sm:grid-cols-2">
              <div>
                <dt className="font-bold">{labels.problem}</dt>
                <dd className="mt-1 text-ink/80">{copy.problem}</dd>
              </div>
              <div>
                <dt className="font-bold">{labels.decision}</dt>
                <dd className="mt-1 text-ink/80">{copy.decision}</dd>
              </div>
            </dl>
            <p className="mt-6 flex items-center gap-4 border-t border-ink/20 pt-5">
              <span className="figure text-[3.5rem]">{fact.number}</span>
              <span className="max-w-[26rem] text-[1.0625rem] leading-snug">{fact.label}</span>
            </p>
            <p className="mt-4 flex flex-wrap gap-x-7">
              <Link href={`/casos#${project.slug}`} className="text-link inline-flex min-h-11 items-center gap-1.5 text-[1.0625rem] font-semibold">
                {c.viewCase}
                <span className="sr-only"> {project.name}</span>
                <ArrowRight aria-hidden className="h-[1.125rem] w-[1.125rem]" />
              </Link>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link inline-flex min-h-11 items-center gap-1.5 text-[1.0625rem] font-semibold"
              >
                {t.projects.visitSite}
                <span className="sr-only"> {project.name}</span>
                <ArrowUpRight aria-hidden className="h-[1.125rem] w-[1.125rem]" />
              </a>
            </p>
          </article>
        ))}
      </div>

      {/* CortMart: las cifras del panel, cada una con su etiqueta. */}
      <article className="panel panel-ink mt-14 grid gap-x-12 gap-y-9 p-6 sm:p-9 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:p-12">
        <div className="flex flex-col items-start">
          <p className="eyebrow">{c.cortmart.sector}</p>
          <h3 className="display-title mt-3 text-[2.25rem] text-white md:text-[3rem]">{LIVE_CASE.name}</h3>
          <p className="mt-3 text-lg leading-snug text-white/85">{c.cortmart.done}</p>
          <Button asChild size="lg" className="mt-7">
            <Link href="/sistema-para-barberias">
              {c.viewCase}
              <ButtonArrow />
            </Link>
          </Button>
        </div>
        <div className="flex flex-col justify-between gap-8">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 xl:grid-cols-4">
            {LIVE_CASE.stats.map((stat, i) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end gap-3 border-t border-white/30 pt-4">
                <dt className="text-[1.0625rem] leading-snug text-white">{c.cortmart.stats[i]}</dt>
                <dd className="figure text-[clamp(2.75rem,4vw,3.75rem)] text-lime">
                  {stat.value}
                  {stat.suffix}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-base leading-snug text-white/80">{c.cortmart.note}</p>
        </div>
      </article>

      {/* Más sitios en línea. */}
      <h3 className="mt-14 text-xl font-bold lg:mt-20">{t.v2.home.moreSites}</h3>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
        {MORE.map((p) => (
          <li key={p.slug}>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="group block">
              <Image
                src={desktopShot(p.slug)}
                alt=""
                width={1440}
                height={1000}
                loader={cardLoader}
                sizes="(min-width: 1024px) 23vw, 45vw"
                className="aspect-[4/3] w-full rounded-card object-cover object-top ring-1 ring-ink/15"
              />
              <span className="mt-3 flex items-start justify-between gap-2 text-[1.0625rem] font-semibold leading-snug">
                <span className="text-link">{p.name}</span>
                <ArrowUpRight aria-hidden className="mt-0.5 h-[1.125rem] w-[1.125rem] shrink-0" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <ul aria-label={c.marqueeLabel} className="slash-list mt-12">
        {names.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </section>
  );
}
