"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/context";
import { marketingCopy } from "@/lib/i18n/marketing";
import { publicPage, safeQuery } from "@/lib/marketing-pages";
import {
  CHOICE_KEY, SETTINGS_EVENT, marketingAvailable, measurePage, readChoice, stopMeasurement,
} from "@/lib/meta-pixel";

const changed = "bfd:marketing-changed";
let storageFailed = false;

function snapshot() {
  if (storageFailed || !marketingAvailable()) return "off";
  const choice = readChoice();
  return choice ? (choice.allowed ? "yes" : "no") : "pending";
}
function subscribe(refresh: () => void) {
  let timer: number | undefined;
  function sync() {
    window.clearTimeout(timer);
    if (snapshot() !== "yes") stopMeasurement();
    const choice = readChoice();
    if (choice) timer = window.setTimeout(sync, Math.min(2_147_483_647, Math.max(1, choice.expires - Date.now())));
    refresh();
  }
  function onStorage(e: StorageEvent) {
    if (e.key === CHOICE_KEY || e.key === "bfd-interno" || e.key === null) sync();
  }
  sync();
  window.addEventListener("storage", onStorage);
  window.addEventListener(changed, sync);
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changed, sync);
    window.removeEventListener("pageshow", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}

export function MarketingConsent({ children }: { children: ReactNode }) {
  const page = publicPage(usePathname());
  const safe = safeQuery(useSearchParams());
  const choice = useSyncExternalStore(subscribe, snapshot, () => "off");
  const { locale } = useLanguage();
  const [settings, explanation, privacy, reject, accept, withdraw, keep, unavailable, close] = marketingCopy[locale];
  const [open, setOpen] = useState(false);
  const viewed = useRef<string | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const notice = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const show = () => {
      trigger.current = document.activeElement as HTMLElement;
      setOpen(true);
    };
    window.addEventListener(SETTINGS_EVENT, show);
    return () => window.removeEventListener(SETTINGS_EVENT, show);
  }, []);
  useEffect(() => {
    if (open) notice.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => { viewed.current = null; }, [page]);
  useEffect(() => {
    if (page && safe && choice === "yes") return measurePage(page, viewed);
  }, [choice, page, safe]);

  function dismiss() {
    setOpen(false);
    if (open) trigger.current?.focus({ preventScroll: true });
  }
  function choose(allowed: boolean) {
    if (!allowed) stopMeasurement();
    try {
      localStorage.setItem(CHOICE_KEY, (allowed ? "yes:" : "no:") + Date.now());
    } catch {
      storageFailed = true;
      try { localStorage.removeItem(CHOICE_KEY); } catch { /* El navegador bloquea el acceso. */ }
    }
    window.dispatchEvent(new Event(changed));
    if (storageFailed) setOpen(true);
    else dismiss();
  }

  // Los dos avisos comparten el borde inferior. Mostramos solo uno a la vez.
  if (!open && (!page || !safe || choice !== "pending")) return children;
  const disabled = choice === "off";
  const button = "min-h-11 rounded-full border border-white/40 px-3 py-2 text-sm font-semibold transition-colors hover:border-lime hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime";
  return (
    <section ref={notice} aria-labelledby="marketing-title" tabIndex={-1}
      onKeyDown={(event) => { if (open && event.key === "Escape") dismiss(); }}
      className="fixed bottom-[calc(var(--fab-edge)+var(--fab-size)+var(--fab-gap))] left-1/2 z-[116] max-h-[60dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-y-auto rounded-3xl border border-white/20 bg-ink p-4 text-white shadow-2xl lg:bottom-[var(--fab-edge)]">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="marketing-title" className="text-sm font-bold text-lime">{settings}</h2>
        <a href="/privacidad#cookies" target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-2 hover:text-lime">{privacy}</a>
      </div>
      <p className="my-3 text-sm leading-snug text-white/85">{disabled ? unavailable : explanation}</p>
      {disabled ? <button type="button" className={button} onClick={dismiss}>{close}</button> : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={button} onClick={() => choose(false)}>{choice === "yes" ? withdraw : reject}</button>
          <button type="button" className={button} onClick={(e) => {
            if (choice === "yes") dismiss();
            else if (e.nativeEvent.isTrusted) choose(true);
          }}>{choice === "yes" ? keep : accept}</button>
        </div>
      )}
    </section>
  );
}
