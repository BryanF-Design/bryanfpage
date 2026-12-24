"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";

import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { ClosingCta } from "@/components/sections/closing-cta";
import { useLanguage } from "@/lib/i18n/context";
import { desktopShot, mobileShot } from "@/lib/projects";
import { CASES, hostname } from "@/lib/showcase";
import { cn } from "@/lib/utils";

/** /casos: los cuatro casos completos, uno tras otro y todos en el HTML.
 *  Cada uno conserva su ancla (/casos#slug), la que enlaza el inicio. */
export function CasosPage() {
  const { t } = useLanguage();
  const p = t.projects;

  return (
    <SubPageShell>
      <PageIntro
        id="casos-de-estudio"
        crumb={t.nav.casos}
        title={t.pages.casos.title}
        lead={t.pages.casos.subtitle}
        visual={
          <Image src={desktopShot("element-experiences-com")} alt="" fill priority sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover object-[50%_0]" />
        }
      >
        <ul className="flex flex-col items-start lg:flex-row lg:flex-wrap lg:gap-x-7">
          {CASES.map(({ slug, project }) => (
            <li key={slug}>
              <a href={`#${slug}`} className="link">
                {project.name}
                <ArrowDown aria-hidden className="h-4 w-4" />
              </a>
            </li>
          ))}
        </ul>
      </PageIntro>

      {CASES.map(({ slug, project }, i) => {
        const c = p.cases[slug];
        const right = i % 2 === 0;
        return (
          <article
            key={slug}
            id={slug}
            aria-labelledby={`${slug}-title`}
            className={cn("band overflow-x-clip", right ? "case--right on-ice" : "case--left on-navy", i > 0 && (right ? "seam-l" : "seam-r"))}
          >
            <div className="wrap">
              <div className="case__shots">
                <div data-fx="cut" style={{ "--cut": "18%" } as CSSProperties}>
                  <div className={cn("cut bg-electric", right ? "cut-l" : "cut-r")} style={{ "--ar": 1.7 } as CSSProperties}>
                    <Image src={desktopShot(slug)} alt="" fill sizes="(max-width: 1023px) 100vw, 74vw" className="shot" />
                  </div>
                </div>
                <div className="case__phone">
                  <Image src={mobileShot(slug)} alt="" fill sizes="(max-width: 1023px) 24vw, 15vw" className="shot" />
                </div>
              </div>

              <div className="mt-16 grid gap-y-8 lg:mt-24 lg:grid-cols-12 lg:gap-x-8">
                <div className="lg:col-span-4">
                  <h2 id={`${slug}-title`} className="display t-h2">
                    {project.name}
                  </h2>
                  <p className="mt-1 text-muted-foreground">{p.descs[slug] ?? project.desc}</p>
                  <a href={project.url} target="_blank" rel="noopener noreferrer" className="link mt-2">
                    {p.open(hostname(project.url))}
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </a>
                </div>
                <div className="lg:col-span-8">
                  <p className="display-title t-h3 max-w-[40rem] text-balance">{c.metric}</p>
                  <dl className="case__facts mt-8 border-t border-border pt-6">
                    {(["problem", "decision", "result"] as const).map((k) => (
                      <div key={k}>
                        <dt className="font-semibold">{p.caseLabels[k]}</dt>
                        <dd className="mt-1.5 text-muted-foreground">{c[k]}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </article>
        );
      })}
      <ClosingCta />
    </SubPageShell>
  );
}
