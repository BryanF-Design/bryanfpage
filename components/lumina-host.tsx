"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const LuminaChat = dynamic(() => import("@/components/lumina-chat").then((m) => m.LuminaChat), { ssr: false });

/** Páginas con su propia Lumina (CV) o sin chat (tarjeta). */
const NO_CHAT = /^\/(cv|tarjeta)(\/|$)/;

/**
 * Carga el chat sin estorbar a la página: se descarga cuando el navegador
 * está libre, o de inmediato si alguien lo pide. Un `lumina:open` que llegue
 * antes de tiempo se guarda y se repite en cuanto el chat existe.
 */
export function LuminaHost() {
  const pathname = usePathname() ?? "/";
  const off = NO_CHAT.test(pathname);
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (off || load) return;
    let pending: CustomEvent | null = null;
    let replay = 0;
    const onOpen = (e: Event) => {
      pending = e as CustomEvent;
      setLoad(true);
      // Reintenta hasta que el chat esté montado (marca `data-lumina`).
      replay = window.setInterval(() => {
        if (!document.documentElement.dataset.lumina || !pending) return;
        window.clearInterval(replay);
        window.dispatchEvent(new CustomEvent("lumina:open", { detail: pending.detail }));
        pending = null;
      }, 60);
    };
    window.addEventListener("lumina:open", onOpen, { once: true });

    // Hay un lugar esperando el chat o una cotización por retomar.
    let urgent = !!document.getElementById("lumina-chat-inline");
    try {
      urgent = urgent || !!sessionStorage.getItem("bryanf_lumina_reopen");
    } catch {
      /* storage bloqueado */
    }
    const timer = window.setTimeout(() => setLoad(true), urgent ? 0 : 4500);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("lumina:open", onOpen);
    };
  }, [off, load, pathname]);

  return load && !off ? <LuminaChat /> : null;
}
