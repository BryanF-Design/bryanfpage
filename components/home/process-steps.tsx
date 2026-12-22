"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { HomeHeading } from "@/components/sections/section-heading";
import { useLanguage } from "@/lib/i18n/context";

/**
 * El proceso en 4 pasos. Aquí el número sí dice algo: es el orden en que pasan
 * las cosas. Los cuatro se leen completos, sin esperar al scroll. El detalle
 * vive en /conoceme.
 */
export function ProcessSteps() {
  const { t } = useLanguage();
  const p = t.v2.process;

  return (
    <section id="proceso" aria-labelledby="proceso-title">
      <HomeHeading
        id="proceso-title"
        title={p.title}
        action={
          <Link href="/conoceme#proceso" className="text-link inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            {p.more}
            <ArrowRight aria-hidden className="h-5 w-5" />
          </Link>
        }
      />
      <ol className="grid border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-4">
        {p.steps.map((step, i) => (
          <li key={step.title} className="flex gap-5 border-b border-ink/20 py-6 pr-6 sm:flex-col sm:gap-6 lg:border-b-0 lg:pt-8">
            <span aria-hidden className="flex w-20 shrink-0 items-center gap-3 sm:w-auto">
              <span className="figure text-[3.5rem] lg:text-[5rem]">{i + 1}</span>
              <span className="slash h-12 w-[0.7rem] rounded-[1px] lg:h-[4.25rem] lg:w-4" />
            </span>
            <div>
              <h3 className="display-title text-[1.625rem] lg:text-[1.875rem]">
                <span className="sr-only">{i + 1}. </span>
                {step.title}
              </h3>
              <p className="mt-2 text-[1.0625rem] leading-snug text-ink/80">{step.line}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
