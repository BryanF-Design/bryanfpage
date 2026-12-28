import { CANONICAL_SITE_URL } from "./site-url";
import { publicPage, safeQuery } from "./marketing-pages";

export const CHOICE_KEY = "bfd-marketing-v1";
export const SETTINGS_EVENT = "bfd:marketing-settings";
export const CHOICE_TTL = 180 * 24 * 60 * 60 * 1000;

export function parseChoice(raw: string | null, now = Date.now()) {
  const match = /^(yes|no):(\d{13})$/.exec(raw ?? "");
  if (!match) return null;
  const age = now - Number(match[2]);
  if (age < 0 || age >= CHOICE_TTL) return null;
  return { allowed: match[1] === "yes", expires: Number(match[2]) + CHOICE_TTL };
}

export function readChoice() {
  try {
    return parseChoice(localStorage.getItem(CHOICE_KEY));
  } catch {
    return null;
  }
}

export function marketingAvailable() {
  if (typeof window === "undefined" || window.top !== window ||
      location.origin !== CANONICAL_SITE_URL || process.env.NEXT_PUBLIC_BFD_PREVIEW === "1" ||
      (window as Window & { __bfdNoTrack?: boolean }).__bfdNoTrack ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  try {
    return localStorage.getItem("bfd-interno") !== "1";
  } catch {
    return false;
  }
}

function eligible(page: string) {
  return marketingAvailable() && readChoice()?.allowed === true &&
    publicPage(location.pathname) === page && safeQuery(new URLSearchParams(location.search));
}

let current: { page: string; channel: MessageChannel; frame: HTMLIFrameElement } | null = null;

export function stopMeasurement() {
  const session = current;
  current = null;
  if (!session) return;
  session.channel.port1.close();
  session.frame.remove(); // Elimina también el SDK y cualquier cola pendiente.
}

export function measurePage(page: string, viewed: { current: string | null }) {
  if (!eligible(page) || typeof MessageChannel === "undefined") return;
  stopMeasurement();
  const frame = document.createElement("iframe");
  const session = { page, channel: new MessageChannel(), frame };
  current = session;
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.referrerPolicy = "no-referrer";
  frame.title = "Meta Pixel";
  frame.src = "/medicion/" + page;
  frame.addEventListener("load", () => {
    if (current !== session || !eligible(page) || !frame.contentWindow) return;
    // Un iframe sin allow-same-origin tiene origen opaco. Su CSP solo admite
    // este documento y el receptor comprueba el origen y la ventana del padre.
    frame.contentWindow.postMessage("bfd:consent", "*", [session.channel.port2]);
    if (viewed.current !== page) {
      viewed.current = page;
      session.channel.port1.postMessage("PageView");
    }
  }, { once: true });
  document.body.appendChild(frame);
  return () => {
    if (current === session) stopMeasurement();
  };
}

// Nunca enviamos el destino, texto, canal de contacto, correo ni importes.
// Una respuesta que llegue tras retirar o volver a otorgar el permiso se descarta.
export function onConfirmedAction(event: "Contact" | "Lead") {
  const session = current;
  if (!session || !eligible(session.page)) return;
  let sent = false;
  return () => {
    if (sent || session !== current || !eligible(session.page)) return;
    sent = true;
    session.channel.port1.postMessage(event);
  };
}
