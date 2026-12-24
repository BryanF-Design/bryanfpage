"use client";

import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { Configurator } from "@/components/sections/configurator";
import { Faq } from "@/components/sections/faq";
import { useLanguage } from "@/lib/i18n/context";
import { openLuminaChat } from "@/lib/open-lumina";

/** Las dudas que frenan un pago: costos, qué se necesita y qué se entrega. */
const BUYING_FAQ = [3, 4, 5] as const;

/**
 * Página propia del cotizador. También vive en el inicio (`/#precios`), pero
 * aquí tiene URL, encabezado y metadatos propios: es la que recomienda Lumina
 * y la que se comparte para cotizar y pagar. La entrada va sin imagen para que
 * el paso 1 se vea pronto en teléfono.
 */
export function CrearWebExperience() {
  const { t } = useLanguage();

  return (
    <SubPageShell>
      <PageIntro crumb={t.nav.armaTuWeb} title={t.configurator.title} lead={t.configurator.subtitle}>
        <button type="button" onClick={() => openLuminaChat()} className="link">
          {t.pages.crearWeb.help}
        </button>
      </PageIntro>
      <Configurator hideHeading />
      <Faq only={BUYING_FAQ} moreHref="/contacto#faq" />
    </SubPageShell>
  );
}
