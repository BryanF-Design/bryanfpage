"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";

import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/locales";

const STORAGE_KEY = "bfd-a11y";
/** Cualquier botón del sitio (menú, footer…) puede abrir el panel con
 *  `window.dispatchEvent(new Event("a11y:open"))`. */
const OPEN_EVENT = "a11y:open";
const FONT_STEPS = [87.5, 100, 112.5, 125, 137.5];

interface A11ySettings {
  fontStep: number;
  contrast: boolean;
  reduceMotion: boolean;
  underlineLinks: boolean;
  readableSpacing: boolean;
  visibleFocus: boolean;
}

const DEFAULT_SETTINGS: A11ySettings = {
  fontStep: 1,
  contrast: false,
  reduceMotion: false,
  underlineLinks: false,
  readableSpacing: false,
  visibleFocus: false,
};

function applySettings(s: A11ySettings) {
  const root = document.documentElement;
  root.style.fontSize = `${FONT_STEPS[s.fontStep]}%`;
  root.classList.toggle("a11y-contrast", s.contrast);
  root.classList.toggle("a11y-reduce-motion", s.reduceMotion);
  root.classList.toggle("a11y-underline-links", s.underlineLinks);
  root.classList.toggle("a11y-readable", s.readableSpacing);
  root.classList.toggle("a11y-visible-focus", s.visibleFocus);
}

/**
 * El panel se monta fuera de <LanguageProvider> (layout), así que sigue al
 * atributo `lang` de <html>, que el proveedor mantiene al día (y que las
 * landings solo-en-español fijan en "es").
 */
function useDocumentLocale(): Locale {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLocale(isLocale(root.lang) ? root.lang : DEFAULT_LOCALE);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);

  return locale;
}

export function AccessibilityPanel() {
  const t = DICTIONARIES[useDocumentLocale()].a11y;
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<A11ySettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // Lo abren el botón del encabezado, el menú y el pie con este evento.
  useEffect(() => {
    const onOpen = () => {
      openerRef.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  /** Cierra y devuelve el foco al botón que lo abrió. */
  const close = useCallback(() => {
    setOpen(false);
    const opener = openerRef.current;
    window.setTimeout(() => opener?.isConnected && opener.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
      setSettings(parsed);
      applySettings(parsed);
    } catch {
      applySettings(DEFAULT_SETTINGS);
    }
    setHydrated(true);
  }, []);

  function update(patch: Partial<A11ySettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      applySettings(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // localStorage unavailable (private mode) — setting still applies for this session
      }
      return next;
    });
  }

  function reset() {
    update(DEFAULT_SETTINGS);
  }

  if (!hydrated) return null;

  if (!open) return null;

  const toggles: Array<{ key: keyof A11ySettings; label: string }> = [
    { key: "contrast", label: t.contrast },
    { key: "reduceMotion", label: t.reduceMotion },
    { key: "underlineLinks", label: t.underlineLinks },
    { key: "readableSpacing", label: t.readableSpacing },
    { key: "visibleFocus", label: t.visibleFocus },
  ];

  return (
    <>
      <div aria-hidden onClick={close} className="fixed inset-0 z-[140] bg-navy/60" />
      <div role="dialog" aria-modal="true" aria-labelledby="accessibility-panel-title" id="accessibility-panel" className="sheet-panel on-ice">
        <div className="flex items-center justify-between gap-3">
          <h2 id="accessibility-panel-title" className="display-title t-h3">
            {t.title}
          </h2>
          <button ref={closeRef} type="button" onClick={close} aria-label={t.closePanel} className="icon-box -mr-2 hover:bg-navy/10">
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>

        <div className="mt-2 border-t border-border">
          <div className="flex min-h-16 items-center justify-between gap-3 border-b border-border py-2">
            <span className="font-semibold">{t.textSize}</span>
            <span className="flex items-center">
              <button
                type="button"
                onClick={() => update({ fontStep: Math.max(0, settings.fontStep - 1) })}
                disabled={settings.fontStep === 0}
                aria-label={t.decrease}
                className="count-btn"
              >
                <Minus aria-hidden className="h-5 w-5" />
              </button>
              <span className="w-16 text-center font-semibold" aria-live="polite">
                {Math.round(FONT_STEPS[settings.fontStep])}%
              </span>
              <button
                type="button"
                onClick={() => update({ fontStep: Math.min(FONT_STEPS.length - 1, settings.fontStep + 1) })}
                disabled={settings.fontStep === FONT_STEPS.length - 1}
                aria-label={t.increase}
                className="count-btn"
              >
                <Plus aria-hidden className="h-5 w-5" />
              </button>
            </span>
          </div>
          {toggles.map(({ key, label }) => (
            <label key={key} className="mod-row cursor-pointer pr-2">
              <span className="min-w-0 flex-1 font-semibold leading-snug">{label}</span>
              <input
                type="checkbox"
                role="switch"
                checked={settings[key] as boolean}
                onChange={(e) => update({ [key]: e.target.checked } as Partial<A11ySettings>)}
                className="sr-only"
              />
              <span aria-hidden className="switch">
                <span />
              </span>
            </label>
          ))}
        </div>

        <button type="button" onClick={reset} className="link mt-3">
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t.reset}
        </button>
      </div>
    </>
  );
}
