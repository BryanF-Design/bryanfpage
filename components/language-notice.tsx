"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { useLanguage } from "@/lib/i18n/context";
import { useConfiguratorInView } from "@/lib/use-configurator-in-view";

const DISMISS_COOKIE = "bryanf_lang_notice_dismissed";
// El aviso es informativo, no un consentimiento: se cierra solo a los 10 s.
const AUTO_DISMISS_MS = 10_000;

function isDismissed() {
  return typeof document !== "undefined" && document.cookie.includes(`${DISMISS_COOKIE}=1`);
}

export function LanguageNotice() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const configuratorInView = useConfiguratorInView();
  const [chatOpen, setChatOpen] = useState(false);

  // The mobile Lumina chat is a full-screen sheet at the same bottom edge —
  // step aside while it's open instead of covering its input on top of it.
  useEffect(() => {
    function onChatVisibility(e: Event) {
      setChatOpen(!!(e as CustomEvent<{ open?: boolean }>).detail?.open);
    }
    window.addEventListener("lumina:visibility", onChatVisibility);
    return () => window.removeEventListener("lumina:visibility", onChatVisibility);
  }, []);

  useEffect(() => {
    // El CV anuncia el idioma detectado en el primer diálogo de Lumina.
    if (document.querySelector('main[data-language="es-only"]') || pathname?.startsWith("/cv")) {
      setVisible(false);
      return;
    }

    const showTimer = window.setTimeout(() => {
      if (!isDismissed()) setVisible(true);
    }, 1200);
    const hideTimer = window.setTimeout(() => {
      if (!isDismissed()) {
        setVisible(false);
        markDismissed();
      }
    }, 1200 + AUTO_DISMISS_MS);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [pathname]);

  function markDismissed() {
    document.cookie = `${DISMISS_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  }

  function dismiss() {
    setVisible(false);
    markDismissed();
  }

  if (!visible || configuratorInView || chatOpen) return null;

  return (
    <div className="notice on-ice">
      <p role="status" className="min-w-0 flex-1 text-[0.9375rem] leading-snug">
        {t.languageNotice.text}
      </p>
      <button type="button" onClick={dismiss} className="link shrink-0 px-1">
        {t.languageNotice.dismiss}
      </button>
    </div>
  );
}
