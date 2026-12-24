"use client";

import { Steps } from "@/components/sections/steps";
import { useLanguage } from "@/lib/i18n/context";

/** El proceso de trabajo, de la cotización al seguimiento. */
export function ProcessSteps() {
  const { t } = useLanguage();
  const p = t.process;

  return (
    <section id="proceso" aria-labelledby="process-title" className="band on-ice">
      <div className="wrap">
        <h2 id="process-title" className="display t-h2 max-w-[16ch]">
          {p.title}
        </h2>
        <p className="t-lead mt-4 max-w-[40rem] text-muted-foreground">{p.subtitle}</p>
        <div className="mt-10 lg:mt-12">
          <Steps label={p.stepsLabel} items={p.steps.map((s) => ({ title: s.title, body: s.content }))} />
        </div>
      </div>
    </section>
  );
}
