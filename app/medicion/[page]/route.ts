import { createHash } from "node:crypto";
import { MARKETING_PAGES, publicPage } from "@/lib/marketing-pages";
import { CANONICAL_SITE_URL } from "@/lib/site-url";

// Es un identificador público del conjunto web. No se usan credenciales de Meta aquí.
const pixel = "1182819710802263";
const sdk = "https://connect.facebook.net/en_US/fbevents.js";

// El documento vive en un origen opaco, sin acceso al DOM, al almacenamiento ni a la
// URL del visitante. Abrirlo directamente no descarga el SDK. Solo el padre autorizado
// puede iniciar la medición y el canal acepta tres nombres, sin parámetros.
const bootstrap = `
(function () {
  "use strict";
  if (window === parent || location.origin !== "${CANONICAL_SITE_URL}" || location.search || location.hash) return;
  var id = "${pixel}";
  var viewed = false;
  window.addEventListener("message", function (e) {
    if (e.origin !== "${CANONICAL_SITE_URL}" || e.source !== parent || e.data !== "bfd:consent" || e.ports.length !== 1) return;
    var channel = e.ports[0];
    if (window.fbq) return;
    var q = window.fbq = window._fbq = function () {
      q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments);
    };
    q.queue = [];
    q.push = q;
    q.loaded = true;
    q.version = "2.0";
    q.disablePushState = true;
    q("set", "autoConfig", false, id);
    q("init", id);
    channel.onmessage = function (message) {
      var event = message.data;
      if (event === "PageView" && !viewed) viewed = true;
      else if (event !== "Contact" && event !== "Lead") return;
      q("trackSingle", id, event);
    };
    var script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "${sdk}";
    document.head.appendChild(script);
  }, { once: true });
})();`;

const hash = createHash("sha256").update(bootstrap).digest("base64");
const endpoint = "https://www.facebook.com/tr https://www.facebook.com/tr/";
const policy = [
  "default-src 'none'", "sandbox allow-scripts", "base-uri 'none'", "form-action 'none'",
  "frame-ancestors 'self'", "script-src-attr 'none'",
  `script-src 'sha256-${hash}' ${sdk} https://connect.facebook.net/signals/config/${pixel}`,
  `connect-src ${endpoint}`, `img-src ${endpoint}`,
].join("; ");

export function GET(request: Request) {
  const url = new URL(request.url);
  if (url.search || !MARKETING_PAGES.some(path => url.pathname === "/medicion/" + publicPage(path))) {
    return new Response(null, { status: 404, headers: {
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    } });
  }

  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Medición opcional</title><script>${bootstrap}</script></head><body></body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": policy,
      "X-Frame-Options": "SAMEORIGIN",
      "X-Robots-Tag": "noindex, nofollow, nosnippet",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, no-store",
    },
  });
}
