"use client";

import { useSyncExternalStore } from "react";

const formatter = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "America/Mexico_City" });
const currentYear = () => Number(formatter.format(new Date()));

// Next prerenderiza estas páginas. El HTML de diciembre puede seguir servido en
// enero. React necesita el mismo año del HTML durante la primera hidratación.
function renderedYear() {
  if (typeof document !== "undefined") {
    const initial = document.querySelector("[data-studio-year]")?.getAttribute("data-studio-year");
    if (initial && /^\d{4}$/.test(initial)) return Number(initial);
  }
  return currentYear();
}

function subscribe(listener: () => void) {
  let timer = 0;
  function refresh() {
    window.clearTimeout(timer);
    if (document.hidden) return;
    listener();
    // Solo se necesita un aviso diario y en la medianoche local de Año Nuevo.
    const midnight = Date.UTC(currentYear() + 1, 0, 1, 6);
    timer = window.setTimeout(refresh, Math.max(1000, Math.min(86_400_000, midnight - Date.now())));
  }
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  refresh();
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

export function useStudioYear() {
  return useSyncExternalStore(subscribe, currentYear, renderedYear);
}
