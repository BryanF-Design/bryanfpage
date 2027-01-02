"use client";

import { useEffect } from "react";

import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import { onConfirmedAction } from "@/lib/meta-pixel";

/** Sección donde ocurrió el clic: el id más cercano o el landmark. */
function locationOf(el: Element) {
  const section = el.closest("[id]");
  if (section?.id) return section.id;
  const landmark = el.closest("header, footer, nav, main");
  return landmark ? landmark.tagName.toLowerCase() : "page";
}

function labelOf(el: HTMLElement) {
  return (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

/** Compartir la tarjeta, ejercer derechos ARCO y enviar un comprobante no son prospectos. */
function contactMethod(link: HTMLAnchorElement) {
  if (link.closest("#bank-transfer-details")) return;
  if (link.protocol === "tel:" && link.pathname === CARD.phone) return "phone";
  if (link.protocol === "mailto:" && link.pathname.toLowerCase() === CARD.email) {
    const subject = new URLSearchParams(link.search).get("subject");
    if (subject !== "Derechos ARCO") return "email";
  }
  if (link.origin + link.pathname.replace(/\/$/, "") === CARD.whatsapp) return "whatsapp";
}

/**
 * Un solo listener delegado mide la intención de contacto y otros clics, sin
 * tocar cada botón:
 *  - WhatsApp, correo y teléfono → `contact_click` (con `method`).
 *  - Enlaces al cotizador, a /contacto o cualquier elemento con
 *    `data-track-cta` → `cta_click`.
 * El envío del brief (`brief_submit`) y la compra (`purchase`) se miden en
 * public/gracias.html. Los clics salientes ya los mide la medición mejorada
 * de GA4.
 */
export function ClickTracking() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;

      // Botones (no enlaces) marcados como CTA.
      const marked = target?.closest<HTMLElement>("[data-track-cta]");
      if (marked && !marked.matches("a[href]")) {
        trackEvent("cta_click", {
          cta_text: marked.dataset.trackCta || labelOf(marked),
          location: locationOf(marked),
        });
        return;
      }

      const link = target?.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;

      const location = locationOf(link);
      const method = contactMethod(link);
      if (method) {
        if (event.isTrusted && event.button === 0 && event.detail <= 1 &&
            !link.closest("[data-no-marketing], #beth-chat-panel, [download]")) {
          const service = link.dataset.trackService;
          const contact = onConfirmedAction("Contact");
          // Comprobar la cancelación después de los demás handlers. Abrir un canal
          // no confirma el envío del mensaje ni una consulta recibida.
          window.setTimeout(() => {
            if (event.defaultPrevented) return;
            trackEvent("contact_click", { method, location, service });
            contact?.();
          }, 0);
        }
        return;
      }

      // Solo se envían rutas internas y anclas conocidas, sin los datos de la cotización.
      const internal = link.origin === window.location.origin;
      const section = link.hash === "#precios" || link.hash === "#configurador" ? link.hash : "";
      const isCta = internal && (section !== "" || /^\/(crear-web|contacto)\/?$/.test(link.pathname));
      if (isCta || link.hasAttribute("data-track-cta")) {
        trackEvent("cta_click", {
          cta_text: labelOf(link),
          cta_href: internal ? link.pathname + section : undefined,
          location,
        });
      }
    }

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
