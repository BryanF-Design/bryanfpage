import { PageIntro } from "@/components/pages/page-intro";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import type { LegalDoc } from "@/lib/legal";

const anchor = (i: number) => `apartado-${i + 1}`;

/** Aviso de privacidad y términos: índice, texto a una medida cómoda y nada más. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <>
      <SpanishPageLanguage />
      <SiteHeader spanishOnly />
      <main id="main-content" tabIndex={-1} data-language="es-only">
        <PageIntro spanishOnly crumb={doc.title} title={doc.title} lead={doc.lead} />
        <div className="band on-paper">
          <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
            <nav aria-label="Apartados" className="lg:col-span-4">
              <ul className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
                {doc.sections.map((s, i) => (
                  <li key={s.title}>
                    <a href={`#${anchor(i)}`} className="link">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="legal lg:col-span-8">
              {doc.sections.map((s, i) => (
                <section key={s.title} id={anchor(i)} aria-labelledby={`${anchor(i)}-title`}>
                  <h2 id={`${anchor(i)}-title`} className="display-title t-h3">
                    {s.title}
                  </h2>
                  {s.body}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter spanishOnly />
    </>
  );
}
