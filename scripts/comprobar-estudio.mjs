// Node.js 20+. Desde otra terminal, con la vista local activa:
// node scripts/comprobar-estudio.mjs 3000
// Solo GET a 127.0.0.1. No sigue redirecciones, no ejecuta JS ni envía formularios.
import { get } from "node:http";
import { tsImport } from "tsx/esm/api";
import { readFileSync } from "node:fs";

const port = Number(process.argv[2] ?? 3000);
if (process.argv.length > 3 || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Uso correcto → node scripts/comprobar-estudio.mjs 3000");
  process.exit(2);
}

const site = "https://www.bryanfdesign.com";
const auditPages = JSON.parse(readFileSync(new URL("../seo-automation/url-map.json", import.meta.url), "utf8"));
const services = [
  "/desarrollo-web-mexico", "/diseno-web-mexico", "/diseno-ux-ui-mexico",
  "/paginas-web-para-negocios", "/software-a-medida-mexico", "/mantenimiento-web-mexico",
];
const pages = [
  "/", "/crear-web", ...services, "/sistema-para-barberias", "/contacto", "/casos",
  "/conoceme", "/beth", "/tarjeta", "/privacidad", "/terminos",
];
const redirects = {
  "/lumina": "/beth",
  "/img/og-bryanf-apex.png": "/img/brand/bryanf-design-web.jpg",
  "/img/og-bryanf-apex.svg": "/img/brand/bryanf-design-web.jpg",
  "/img/brand/estudio-social.jpg": "/img/brand/bryanf-design-web.jpg",
  "/fundador": "/conoceme", "/conoce-a-bryan": "/conoceme", "/index.html": "/",
  "/precios": "/#precios", "/servicios": "/crear-web#servicios-entrada",
  "/portafolio": "/casos", "/proceso": "/conoceme#proceso",
  "/desarrollo-web": "/desarrollo-web-mexico", "/diseno-web": "/diseno-web-mexico",
  "/diseno-ux-ui": "/diseno-ux-ui-mexico", "/mantenimiento-web": "/mantenimiento-web-mexico",
  "/desarrollo-software": "/software-a-medida-mexico",
  "/crear-web.html": "/crear-web", "/privacidad.html": "/privacidad",
  "/terminos.html": "/terminos", "/gracias.html": "/gracias",
};
const cases = ["koi-arquitectura-vercel-app", "efficientplasticolors-com", "nkmohcafe-com"];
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

  const directory = await read("/llms.txt");
  check(directory.status === 200 && directory.headers["content-type"]?.startsWith("text/plain"), "/llms.txt", "falta guía de consulta");
  for (const page of ["/tarjeta", "/beth", "/crear-web", ...services]) {
    check(directory.text.includes("(" + location(page) + ")"), "/llms.txt", "falta el enlace a " + page);
  }
  for (const agent of ["Googlebot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"]) {
    check(rules.some(rule => rule.toLowerCase() === "user-agent: " + agent.toLowerCase()), "/robots.txt", "revisar agente " + agent);
  }
  check(!directory.text.includes("/lumina") && !directory.text.includes("/api/"), "/llms.txt", "ruta antigua o privada");
  check(rules.some(rule => rule.toLowerCase() === "disallow: /api/"), "/robots.txt", "revisar rutas de servidor");
  const excluded = rules.filter(rule => /^disallow:/i.test(rule)).map(rule => rule.split(":")[1].trim()).filter(Boolean);
  check(excluded.includes("/cdn-cgi/l/email-protection"), "/robots.txt", "falta excluir la ruta de correo de Cloudflare");
  for (const path of [...pages, "/cv", "/suscripcion", "/gracias", "/cdn-cgi/scripts/", "/cdn-cgi/image/"]) {
    check(!excluded.some(prefix => path.startsWith(prefix)), "/robots.txt", "bloqueo inesperado de " + path);
  }
  const map = await read("/sitemap.xml");
  const urls = Array.from(map.text.matchAll(/<loc>\s*(.*?)\s*<\/loc>/gi), m => m[1]);
  check(map.status === 200 && urls.length, "/sitemap.xml", "falta listado de URLs");
  const modified = Array.from(map.text.matchAll(/<lastmod>(.*?)<\/lastmod>/g), m => Date.parse(m[1]));
  check(modified.length === urls.length && modified.every(t => t <= Date.now()), "/sitemap.xml", "revisar fechas ausentes, inválidas o futuras");
  const listed = new Set();
  const images = new Set();
  const square = "/img/brand/bryanf-3d.jpg";
  const share = "/img/brand/bryanf-design-web.jpg";
  const sitemapImages = Array.from(map.text.matchAll(/<image:loc>(.*?)<\/image:loc>/gi), m => m[1]);
  for (const image of sitemapImages) {
    check(image.startsWith(site + "/img/"), image, "imagen del sitemap fuera del dominio");
    images.add(new URL(image).pathname);
  }
  check(images.has(square) && images.has(share), "/sitemap.xml", "faltan imágenes del estudio");
  // El portafolio unificado tiene una imagen por ficha, incluso para los proyectos del estudio.
  const { projects, projectCover } = await tsImport("../lib/projects.ts", import.meta.url);
  const { studioProjects, studioShot } = await tsImport("../lib/studio-projects.ts", import.meta.url);
  const covers = [...projects.map(projectCover), ...studioProjects.map(p => studioShot(p, "escritorio"))];
  for (const cover of covers) check(images.has(cover), "/sitemap.xml", "falta en el portafolio " + cover);
  for (const loc of urls) {
    let parsed;
    try { parsed = new URL(loc); } catch { check(false, "/sitemap.xml", "URL mal formada"); continue; }
    check(parsed.origin === site && !parsed.search && !parsed.hash, loc, "origen o parámetros inesperados");
    check(!listed.has(parsed.href), loc, "entrada repetida");
    check(!/^\/(?:cv|gracias|suscripcion|api)(?:\/|$)/.test(parsed.pathname) && !Object.hasOwn(redirects, parsed.pathname), loc, "URL excluida o antigua");
    listed.add(parsed.href);
  }

  check(auditPages.length === listed.size && auditPages.every(page => listed.has(location(page.url))),
    "/sitemap.xml", "las rutas de la auditoría de Google no coinciden con las del sitemap");
  const targets = new Map();
  const internal = new Map();
  for (const path of [...pages, "/gracias", "/suscripcion"]) {
    const { status, headers, text } = await read(path);
    check(status === 200 && headers["content-type"]?.includes("text/html"), path, "se esperaba HTML 200 y se recibió " + status);
    const html = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    targets.set(path, new Set(Array.from(html.matchAll(/\sid=["']([^"']+)["']/gi), m => m[1])));
    const links = (html.match(/<a\b[^>]*>/gi) ?? []).map(a => attr(a, "href").replaceAll("&amp;", "&"));
    for (const href of links) {
      const link = new URL(href, location(path));
      if (link.origin === site && !link.pathname.startsWith("/api/") && link.pathname !== "/tarjeta/google-wallet") {
        if (!internal.has(link.href)) internal.set(link.href, path);
      }
    }
    check(!/href=["'](?:https?:\/\/(?:www\.)?bryanfdesign\.com)?\/cv[/?#'"]/i.test(html), path, "queda un enlace al CV retirado");
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const metas = head.match(/<meta\b[^>]*>/gi) ?? [];
    const directives = metas.filter((m) => /^(robots|googlebot)$/i.test(attr(m, "name"))).map((m) => attr(m, "content"));
    const blocked = /\b(noindex|none)\b/i.test([...directives, headers["x-robots-tag"]].join(","));
    const rawHead = text.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const tags = (rawHead.match(/<script\b[^>]*>/gi) ?? []).map(tag => attr(tag, "src")).filter(src => src.includes("googletagmanager.com"));
    check(tags.length === 1 && tags[0] === "https://www.googletagmanager.com/gtag/js?id=G-4GLGP6X573",
      path, "se esperaba una sola etiqueta de Google con el ID de producción");
    check(rawHead.includes("ga-disable-G-4GLGP6X573") && rawHead.includes("bfd-interno") &&
      (rawHead.match(/gtag\(['"]config['"],\s*['"]G-4GLGP6X573['"]/g) ?? []).length === 1,
      path, "revisar inicialización de GA4 o exclusión de visitas internas");
    if (["/privacidad", "/terminos", "/gracias"].includes(path)) {
      check(html.includes('id="bf-nav"') && html.includes('id="site-footer"'), path, "falta la navegación del estudio");
      for (const href of ["/casos", "/contacto", "/conoceme", "/beth", "/crear-web"]) {
        check(html.includes('href="' + href + '"'), path, "falta el enlace a " + href);
      }
    }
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
    check(/^es(?:-MX)?$/i.test(attr(html.match(/<html\b[^>]*>/i)?.[0] ?? "", "lang")), path, "revisar idioma del HTML del servidor");
    check(!blocked, path, "la ruta pública tiene noindex");
    const canonicals = (head.match(/<link\b[^>]*>/gi) ?? []).filter((m) => attr(m, "rel") === "canonical");
    check(canonicals.length === 1 && [location(path), ...(path === "/" ? [site] : [])].includes(attr(canonicals[0], "href")), path, "revisar canonical");
    const ts = [...head.matchAll(/<title\b[^>]*>(.*?)<\/title>/gis)].map(m => norm(m[1]));
    const ds = metas.filter(m => attr(m, "name") === "description").map(m => norm(attr(m, "content")));
    check(ts.length === 1 && ts[0], path, "se espera un título");
    check(ds.length === 1 && ds[0], path, "se espera una descripción");
    duplicate(ts[0], titles, path, "título");
    duplicate(ds[0], descriptions, path, "descripción");
    // Título, descripción e imagen del enlace compartido, sin heredar la portada.
    const meta = (key) => {
      const tags = metas.filter(m => (attr(m, "property") || attr(m, "name")) === key);
      check(tags.length === 1 && attr(tags[0], "content"), path, "revisar " + key);
      return attr(tags[0] ?? "", "content");
    };
    check(meta("og:url") === attr(canonicals[0] ?? "", "href"), path, "og:url distinto de canonical");
    check(meta("og:locale") === "es_MX", path, "revisar idioma de Open Graph");
    for (const prefix of ["og", "twitter"]) {
      check(norm(meta(prefix + ":title")) === ts[0], path, "título desactualizado en " + prefix);
      check(norm(meta(prefix + ":description")) === ds[0], path, "descripción desactualizada en " + prefix);
    }
    const image = meta("og:image");
    check(image === meta("twitter:image"), path, "revisar imágenes al compartir");
    check(meta("og:image:alt") === meta("twitter:image:alt"), path, "revisar texto alternativo al compartir");
    check(image.startsWith(site + "/img/"), path, "se esperaba una imagen del dominio público");
    if (image.startsWith(site + "/img/")) images.add(new URL(image).pathname);

    const h1 = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gis)];
    check(h1.length === 1 && plain(h1[0][1]), path, "se espera un H1 con texto en el HTML inicial");
    if (services.includes(path)) {
      check(links.includes("/crear-web#configurador"), path, "falta enlace directo al cotizador");
      check(links.some(href => href.startsWith("https://wa.me/525663012505?text=")), path, "falta contacto con mensaje");
    }
    if (path === "/" || path === "/crear-web") {
      for (const id of ["configurador", "pago", "cotizador-resumen"]) {
        check(html.split('id="' + id + '"').length === 2, path, "se esperaba un único #" + id);
      }
      const inputs = html.match(/<input\b[^>]*>/gi) ?? [];
      for (const [name, values] of [
        ["configurator-plan", ["landing", "full", "update", "maintenance"]],
        ["payment-mode", ["liquidacion", "anticipo"]],
      ]) {
        const options = inputs.filter(i => attr(i, "name") === name && attr(i, "type") === "radio");
        for (const value of values) check(options.some(i => attr(i, "value") === value), path, "falta la opción " + value);
      }
    }
    if (path === "/") {
      for (const id of ["proceso","faq","contacto","nosotros","servicios-entrada","beth","presencia"]) {
        check(!html.includes('id="' + id + '"'),path,"sección duplicada #" + id);
      }
      for (const url of ["/conoceme#bryan","/contacto","/casos","/tarjeta","/beth", ...services]) {
        check(links.includes(url),path,"falta destino " + url);
      }
      check(image === location("/img/compartir/dic26/inicio-30.jpg") && meta("og:image:width") === "1200" && meta("og:image:height") === "630", path, "revisar tarjeta social");
      for (const url of ["/favicon.ico", "/icon.png", "/apple-icon.png"]) {
        check(head.includes('href="' + url), path, "falta icono " + url);
        images.add(url);
      }
      let previous = -1;
      for (const id of ["home", "precios", "configurador", "pago", "cotizador-resumen", "estudio"]) {
        const index = html.indexOf('id="' + id + '"');
        check(index > previous, path, "destino ausente o fuera de orden #" + id);
        previous = index;
      }
      const hero = html.match(/<section\b[^>]*id="home"[^>]*>([\s\S]*?)<\/section>/i)?.[1] ?? "";
      check(hero.includes('href="#configurador"'), path, "el botón de portada debe llevar al cotizador en la misma página");
      for (const plan of ["landing", "full"]) {
        check(links.includes("/?plan=" + plan + "&currency=MXN#configurador"), path, "falta el enlace local del plan " + plan);
      }
      check(hero.includes('class="bf3-gate"') && links.includes("/?intro=1"), path, "faltan la entrada o su repetición");
      check(hero.includes("/bf3/a-768.webp") && hero.includes("/bf3/a-1440.webp"), path, "faltan las placas de Estela A");
      for (const logo of ["koi", "haften", "mcspine", "cortmart", "efficient-plastic-colors", "partum", "indusecc"]) {
        const src = "/img/cv/logos/" + logo + ".webp";
        check(html.includes('src="' + src + '"'), path, "falta marca " + logo);
        images.add(src);
      }
    }
    if(path==="/contacto") check(plain(html).includes("24 horas de lunes a viernes") && plain(html).includes("19:30"),path,"horario distinto al de Maps");
    if (path === "/crear-web" || path === "/conoceme") {
      const ids = path === "/crear-web" ? ["servicios-entrada"] : ["bryan","historia","proceso","stack","presencia"];
      for (const id of ids) check(html.includes('id="' + id + '"'), path, "falta el destino #" + id);
    }
    if (path === "/casos") {
      for (const slug of cases) check(html.includes('id="' + slug + '"'), path, "falta el caso #" + slug);
    }
    const types = new Set();
    const nodes = [];
    for (const match of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (attr(match[1], "type") !== "application/ld+json") continue;
      let obj;
      try { obj = JSON.parse(match[2]); } catch { check(false, path, "JSON-LD inválido"); continue; }
      for (const item of [obj].flat()) {
        for (const node of item?.["@graph"] ?? [item]) {
          nodes.push(node);
          for (const kind of [node?.["@type"]].flat()) types.add(kind);
        }
      }
    }
    if (path === "/") {
      const org = nodes.find(n => n["@id"] === site + "/#organization");
      check(types.has("WebSite") && org?.["@type"] === "Organization" && org.url === site &&
        org.areaServed?.some(area => area["@type"] === "City" && area.name === "Ciudad de México"),
        path, "revisar el estudio y el área de servicio en los datos estructurados");
      const hours = org?.contactPoint?.hoursAvailable;
      check(hours?.length === 3 && hours.some(row => row.dayOfWeek.includes("Sunday") && row.closes === "19:30"),
        path, "faltan los horarios de contacto o difieren de los publicados");
    }
    if (["/privacidad", "/terminos"].includes(path)) {
      check(nodes.some(n => n["@type"] === "WebPage" && n.url === location(path)), path, "revisar la URL de WebPage");
    }
    if (path === "/casos") {
      const entries = nodes.find(n => n?.["@type"] === "CollectionPage")?.mainEntity?.itemListElement ?? [];
      for (const brand of ["Gemevi", "Duraza", "Haften", "Rojita Be Like"]) {
        const entry = entries.find(e => e.name === brand);
        check(entry?.url.startsWith(location("/casos#proyecto-")) && html.includes('id="' + entry.url.split("#")[1] + '"'), path, "falta la ficha de " + brand);
        check(entry?.description?.trim() && sitemapImages.includes(entry.image), path, "revisar descripción e imagen de " + brand);
        if (entry?.image?.startsWith(site + "/img/")) images.add(new URL(entry.image).pathname);
      }
      for (const slug of cases) {
        check(entries.some(e => e.name && e.url === location(path + "#" + slug)), path, "falta caso en JSON-LD " + slug);
      }
    }
    if (path === "/conoceme") {
      const person = nodes.find(n => n?.["@type"] === "ProfilePage")?.mainEntity;
      check(person?.["@id"] === location("/conoceme#bryan"), path, "revisar perfil de Bryan en JSON-LD");
    }
    if (services.includes(path)) check(types.has("BreadcrumbList") && types.has("Service"), path, "faltan datos del servicio o migas de pan");
    if (path === "/") {
      check(!types.has("FAQPage"), path, "las preguntas deben estar solo en Contacto");
      const page = nodes.find(n => n?.["@type"] === "WebPage");
      check(page?.primaryImageOfPage?.url === location(square) && page?.thumbnailUrl === location(square), path, "miniatura del buscador desactualizada");
    }
    if (path === "/contacto") {
      const faqs = nodes.filter(n => n?.["@type"] === "FAQPage");
      check(faqs.length === 1 && faqs[0].url === location(path), path, "revisar FAQPage y su URL");
      const questions = faqs[0]?.mainEntity ?? [];
      const section = html.match(/<section\b[^>]*id="faq"[^>]*>([\s\S]*?)<\/section>/i)?.[1] ?? "";
      const rows = [...section.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)];
      check(rows.length >= 7 && rows.length === questions.length, path, "revisar número de preguntas disponibles sin JavaScript");
      check(new Set(questions.map(q => norm(q.name))).size === questions.length, path, "preguntas repetidas");
      for (const [i, question] of questions.entries()) {
        const row = plain(rows[i]?.[1] ?? "");
        check(row === plain(question.name + " " + question.acceptedAnswer?.text), path, "HTML y JSON-LD difieren en la pregunta " + (i + 1));
      }
    }
  }
  // Seguir solo los enlaces del dominio en el servidor local. Los fragmentos
  // se resuelven en el HTML, nunca se envían como parte de la petición.
  const checked = new Set(targets.keys());
  for (const [href, from] of internal) {
    const { pathname, search, hash } = new URL(href);
    const route = pathname + search;
    if (!checked.has(route)) {
      const { status } = await read(route);
      check(status === 200, from, "enlace interno " + route + " devuelve " + status);
      checked.add(route);
    }
    if (hash) check(targets.get(pathname)?.has(decodeURIComponent(hash.slice(1))), from, "falta el destino " + href);
  }
  for (const path of ["/cv", "/prueba-estudio-ruta-inexistente"]) {
    const missing = await read(path);
    const missingHead = missing.text.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    check(missing.status === 404 && !missing.headers.location && missingHead.includes("noindex") && !missingHead.includes('rel="canonical"'), path, "se esperaba 404 sin redirección, con noindex y sin canonical");
  }

  images.add("/img/FAVICON.png");
  images.add("/img/favicon.png");
  for (const image of images) {
    const { status, headers } = await read(image);
    check(status === 200 && headers["content-type"]?.startsWith("image/"), image, "no se puede descargar la imagen");
  }
  for (const [from, to] of Object.entries(redirects)) {
    const { status, headers } = await read(from + "?utm_source=prueba");
    const dest = new URL(headers.location ?? "/sin-destino", "http://127.0.0.1:" + port);
    const allowed = [301, 308];
    check(allowed.includes(status) && dest.pathname + dest.hash === to &&
      dest.searchParams.get("utm_source") === "prueba" &&
      (dest.origin === site || dest.origin === "http://127.0.0.1:" + port), from, "revisar redirección a " + to);
    check(targets.has(dest.pathname) || images.has(dest.pathname), from, "destino final sin verificar");
    if (dest.hash) check(targets.get(dest.pathname)?.has(dest.hash.slice(1)), from, "ancla ausente en " + to);
  }
  console.log(pages.length + " rutas públicas, /suscripcion, /gracias, 404, " + internal.size + " enlaces internos, imágenes, robots, llms.txt, sitemap y " + Object.keys(redirects).length + " redirecciones revisadas.");
  for (const item of findings) console.error("• " + item);
  if (findings.length) process.exitCode = 1;
  else console.log("Sin incidencias en estas comprobaciones locales.");
}
run().catch((e) => {
  console.error("No se completó la prueba local en el puerto " + port + ". " + e.message);
  process.exitCode = 2;
});
