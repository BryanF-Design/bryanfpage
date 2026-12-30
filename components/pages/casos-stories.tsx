"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { heroLoader } from "@/lib/image-loaders";
import { portfolioCredits } from "@/lib/portfolio-credits";
import { projects, projectCover, tabletShot, type Project } from "@/lib/projects";
import styles from "./portfolio.module.css";

export const CASE_SLUGS = [
  "koi-arquitectura-vercel-app",
  "efficientplasticolors-com",
  "nkmohcafe-com",
] as const;

export type CaseSlug = (typeof CASE_SLUGS)[number];

export const stories = CASE_SLUGS.map((slug) => ({
  slug,
  project: projects.find((p) => p.slug === slug)!,
}));

// La casa de la portada de Koi se ve completa en el encuadre de tableta.
export function galleryImage(project: Project) {
  return project.slug === "koi-arquitectura-vercel-app" ? tabletShot(project.slug) : projectCover(project);
}

export function CasosStories({ current }: { current: number }) {
  const { t, locale } = useLanguage();
  const labels = t.projects.caseLabels;
  return (
    <div className={styles.stories}>
      {stories.map(({ slug, project }, index) => {
        const copy = t.projects.cases[slug];
        return (
          <article
            key={slug}
            id={slug}
            role="tabpanel"
            aria-labelledby={`case-tab-${slug}`}
            hidden={current !== index}
            tabIndex={0}
            className={styles.story}
          >
            <div className={styles.storyVisual}>
              <div className={styles.storyImage}>
                <Image
                  src={galleryImage(project)}
                  alt={project.name + " · " + (t.projects.descs[slug] ?? project.desc)}
                  fill
                  loader={heroLoader}
                  sizes="(min-width: 940px) 42vw, 90vw"
                  className={styles.art}
                />
              </div>
              <p className={styles.stat}>
                <span>{labels.metric}</span>
                {copy.metric}
              </p>
            </div>
            <div className={styles.narrative}>
              <h2>{project.name}</h2>
              {project.participation && <span className={styles.byline}>{portfolioCredits[locale].credit}</span>}
              <p>{t.projects.descs[slug] ?? project.desc}</p>
              <dl>
                {(["problem", "decision", "result"] as const).map((key, i) => (
                  <div key={key}>
                    <dt><span aria-hidden>0{i + 1}</span>{labels[key]}</dt>
                    <dd>{copy[key]}</dd>
                  </div>
                ))}
              </dl>
              <a className={styles.cta} href={project.url} target="_blank" rel="noopener noreferrer">
                {t.projects.visitSite}
                <ArrowUpRight size={19} aria-hidden />
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
