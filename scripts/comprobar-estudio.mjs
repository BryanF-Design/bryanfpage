// Node.js 20+. Desde otra terminal, con la vista local activa:
// node scripts/comprobar-estudio.mjs 3000
// Solo GET a 127.0.0.1. No sigue redirecciones, no ejecuta JS ni envía formularios.
import { get } from "node:http";

const port = Number(process.argv[2] ?? 3000);
if (process.argv.length > 3 || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Uso correcto → node scripts/comprobar-estudio.mjs 3000");
  process.exit(2);
}

const site = "https://www.bryanfdesign.com";
const services = [
  "/desarrollo-web-mexico", "/diseno-web-mexico", "/diseno-ux-ui-mexico",
  "/paginas-web-para-negocios", "/software-a-medida-mexico", "/mantenimiento-web-mexico",
];
const pages = [
  "/", "/crear-web", ...services, "/sistema-para-barberias", "/contacto", "/casos",
  "/conoceme", "/lumina", "/tarjeta", "/cv", "/privacidad", "/terminos",
];
const redirects = {
  "/fundador": "/conoceme", "/conoce-a-bryan": "/conoceme", "/index.html": "/",
  "/crear-web.html": "/crear-web", "/privacidad.html": "/privacidad",
  "/terminos.html": "/terminos", "/gracias.html": "/gracias",
};
const cases = ["koi-arquitectura-vercel-app", "element-experiences-com", "efficientplasticolors-com", "nkmohcafe-com"];
const findings = [];
const check = (pass, context, message) => {
  if (!pass) findings.push(context + " → " + message);
};
const read = (path) => new Promise((resolve, reject) => {
  const req = get({
    hostname: "127.0.0.1", port, path, agent: false, signal: AbortSignal.timeout(20000),
    headers: { "Accept-Encoding": "identity", "Accept-Language": "es-MX" },
  }, (res) => {
    let text = "";
    res.setEncoding("utf8");
    res.on("data", (part) => {
      text += part;
      if (text.length > 10000000) req.destroy(new Error("Respuesta mayor de 10 MB"));
    });
    res.on("error", reject);
    res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on("error", reject);
});

// Extracción orientada al HTML que genera este sitio. No evalúa scripts del documento.
const attr = (tag, name) => tag.match(new RegExp('(?:^|\\s)' + name + '\\s*=\\s*["\']([^"\']*)["\']', "i"))?.[1]?.trim() ?? "";
const norm = (s) => s.trim().normalize("NFC").toLowerCase().replace(/\s+/g, " ");
const plain = (s) => norm(s.replace(/<[^>]+>/g, " ").replace(/&(?:amp|nbsp|quot|#39);/gi, " "));
const titles = new Map(), descriptions = new Map();
const duplicate = (value, map, path, name) => {
  if (!value) return;
  check(!map.has(value), path, name + " igual a " + map.get(value));
  map.set(value, path);
};
const location = (path) => new URL(path, site).href;

async function run() {
  const robots = await read("/robots.txt");
  const rules = robots.text.split(/\r?\n/).map((s) => s.split("#")[0].trim());
  check(robots.status === 200 && rules.some((s) => /^User-agent:\s*\*$/i.test(s)), "/robots.txt", "falta regla general");
  check(!rules.some((s) => /^Disallow:\s*\/(?:\*|\$)?$/i.test(s)), "/robots.txt", "revisar bloqueo global");
  check(rules.includes("Sitemap: " + site + "/sitemap.xml"), "/robots.txt", "falta referencia al sitemap público");

  const map = await read("/sitemap.xml");
  const urls = Array.from(map.text.matchAll(/<loc>\s*(.*?)\s*<\/loc>/gi), m => m[1]);
  check(map.status === 200 && urls.length, "/sitemap.xml", "falta listado de URLs");
  const listed = new Set();
  for (const loc of urls) {
    let parsed;
    try { parsed = new URL(loc); } catch { check(false, "/sitemap.xml", "URL mal formada"); continue; }
    check(parsed.origin === site && !parsed.search && !parsed.hash, loc, "origen o parámetros inesperados");
    check(!listed.has(parsed.href), loc, "entrada repetida");
    check(!/^\/(?:gracias(?:\/|$)|api(?:\/|$))/.test(parsed.pathname) && !Object.hasOwn(redirects, parsed.pathname), loc, "URL excluida o antigua");
    listed.add(parsed.href);
  }

  for (const path of [...pages, "/gracias", "/suscripcion"]) {
    const { status, headers, text } = await read(path);
    check(status === 200 && headers["content-type"]?.includes("text/html"), path, "se esperaba HTML 200 y se recibió " + status);
    const html = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const metas = head.match(/<meta\b[^>]*>/gi) ?? [];
    const directives = metas.filter((m) => /^(robots|googlebot)$/i.test(attr(m, "name"))).map((m) => attr(m, "content"));
    const blocked = /\b(noindex|none)\b/i.test([...directives, headers["x-robots-tag"]].join(","));
    if (path === "/suscripcion") {
      check(blocked && !listed.has(location(path)),path,"la consulta temporal debe quedar fuera del índice");
      check(html.includes("https://wa.me/525663012505?text=") && html.includes("/crear-web#configurador"),path,"faltan contactos para Todo Digital");
      check(!/7,000|7000 MXN/.test(plain(html)),path,"revisar oferta desactualizada");
      continue;
    }
    if (path === "/gracias") {
      check(blocked, path, "falta noindex");
      continue;
    }
    check(listed.has(location(path)), path, "falta en sitemap");
    check(!blocked, path, "la ruta pública tiene noindex");
    const canonicals = (head.match(/<link\b[^>]*>/gi) ?? []).filter((m) => attr(m, "rel") === "canonical");
    check(canonicals.length === 1 && [location(path), ...(path === "/" ? [site] : [])].includes(attr(canonicals[0], "href")), path, "revisar canonical");
    const ts = [...head.matchAll(/<title\b[^>]*>(.*?)<\/title>/gis)].map(m => norm(m[1]));
    const ds = metas.filter(m => attr(m, "name") === "description").map(m => norm(attr(m, "content")));
    check(ts.length === 1 && ts[0], path, "se espera un título");
    check(ds.length === 1 && ds[0], path, "se espera una descripción");
    duplicate(ts[0], titles, path, "título");
    duplicate(ds[0], descriptions, path, "descripción");
    const h1 = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gis)];
    check(h1.length === 1 && plain(h1[0][1]), path, "se espera un H1 con texto en el HTML inicial");
    const links = (html.match(/<a\b[^>]*>/gi) ?? []).map(a => attr(a, "href"));
    if (services.includes(path)) {
      check(links.includes("/crear-web#configurador"), path, "falta enlace directo al cotizador");
      check(links.some(href => href.startsWith("https://wa.me/525663012505?text=")), path, "falta contacto con mensaje");
    }
    if (path === "/") {
      for (const id of ["home","casos","precios","configurador","proceso","faq","contacto","nosotros","servicios-entrada","lumina","pago"]) {
        check(html.includes('id="' + id + '"'),path,"falta el destino #" + id);
      }
      for (const plan of ["landing", "full"]) {
        check(links.some(h=>h.includes("/crear-web?plan="+plan) && h.endsWith("#configurador")),path,"falta el plan "+plan);
      }
      check(html.includes('class="studio-entry"') && html.includes('class="studio-skip"'), path, "faltan la intro o el botón para saltarla");
      check(html.includes("/img/brand/orbita.webp"), path, "no se recibió el diseño de fase 1");
      check(text.includes("openingHoursSpecification") && text.includes("19:30"),path,"falta el horario de Maps");
    }
    if(path==="/contacto") check(plain(html).includes("24 horas de lunes a viernes") && plain(html).includes("19:30"),path,"horario distinto al de Maps");
    if (path === "/crear-web") check(html.includes('id="configurador"'), path, "falta el destino #configurador");
    if (path === "/casos") {
      for (const slug of cases) check(html.includes('id="' + slug + '"'), path, "falta el caso #" + slug);
    }
    const types = new Set();
    for (const match of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (attr(match[1], "type") !== "application/ld+json") continue;
      let obj;
      try { obj = JSON.parse(match[2]); } catch { check(false, path, "JSON-LD inválido"); continue; }
      for (const item of [obj].flat()) {
        for (const node of item?.["@graph"] ?? [item]) {
          for (const kind of [node?.["@type"]].flat()) types.add(kind);
        }
      }
    }
    if (path === "/") check(types.has("WebSite") && types.has("Organization"), path, "falta WebSite u Organization");
    if (services.includes(path)) check(types.has("BreadcrumbList") && types.has("Service"), path, "faltan datos del servicio o migas de pan");
    if (path === "/" || path === "/contacto") {
      check(types.has("FAQPage"), path, "falta el marcado FAQPage previsto en este diseño");
      check((html.match(/<summary\b/gi) ?? []).length >= 4, path, "revisar preguntas disponibles sin JavaScript");
    }
  }
  for (const [from, to] of Object.entries(redirects)) {
    const { status, headers } = await read(from);
    const dest = new URL(headers.location ?? "/sin-destino", "http://127.0.0.1:" + port);
    const allowed = from === "/fundador" ? [301, 302, 307, 308] : [301, 308];
    check(allowed.includes(status) && dest.pathname === to && (dest.origin === site || dest.origin === "http://127.0.0.1:" + port), from, "revisar redirección a " + to);
  }
  console.log(pages.length + " rutas públicas, /suscripcion, /gracias, robots, sitemap y " + Object.keys(redirects).length + " redirecciones revisadas.");
  for (const item of findings) console.error("• " + item);
  if (findings.length) process.exitCode = 1;
  else console.log("Sin incidencias en estas comprobaciones locales.");
}
run().catch((e) => {
  console.error("No se completó la prueba local en el puerto " + port + ". " + e.message);
  process.exitCode = 2;
});
