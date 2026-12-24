"use client";

import { ChevronDown } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import { LOCALES, LOCALE_META, isLocale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

/**
 * Selector de idioma. Es un `<select>` nativo: teclado, lector de pantalla y
 * la rueda del teléfono funcionan sin código propio. `compact` muestra solo
 * el código ("ES") con el control real encima, transparente.
 */
export function LanguageSwitcher({ compact = true, className }: { compact?: boolean; className?: string }) {
  const { locale, setLocale, t } = useLanguage();

  return (
    <span
      className={cn(
        "relative inline-flex min-h-11 items-center gap-1.5 rounded-inner has-[select:focus-visible]:outline has-[select:focus-visible]:outline-[3px] has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-[hsl(var(--ring))]",
        compact ? "min-w-11 justify-center px-2.5" : "border border-input px-3.5",
        className
      )}
    >
      <span aria-hidden className="text-[0.9375rem] font-semibold">
        {compact ? locale.toUpperCase() : LOCALE_META[locale].name}
      </span>
      <ChevronDown aria-hidden className="h-3.5 w-3.5" />
      <select
        aria-label={t.languageSwitcher.label}
        value={locale}
        onChange={(e) => {
          if (isLocale(e.target.value)) setLocale(e.target.value);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent text-base opacity-0"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code} lang={code} className="bg-white text-navy">
            {LOCALE_META[code].name}
          </option>
        ))}
      </select>
    </span>
  );
}
