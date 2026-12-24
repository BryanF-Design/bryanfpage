"use client";

import { useLanguage } from "@/lib/i18n/context";

export function SkipLink() {
  const { t } = useLanguage();

  return (
    <a
      href="#main-content"
      className="fixed left-4 top-3 z-[250] inline-flex min-h-11 -translate-y-24 items-center bg-lime px-5 py-3 text-base font-bold text-navy transition-transform focus:translate-y-0 print:hidden"
    >
      {t.nav.skipToContent}
    </a>
  );
}
