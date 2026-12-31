// Prueba de integración con Playwright y Chromium. Arranca Next primero y usa
// node scripts/comprobar-interacciones.mjs 3200. No envía mensajes ni cobros.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const port = Number(process.argv[2] ?? 3000);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const errors = [];

async function visit(width, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    locale: "es-MX",
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion,
  });
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.fulfill({ status: 204 });
    if (req.method() === "GET" && url.pathname === "/api/enero") return route.fulfill({ json: null });
    if (url.pathname === "/api/openai-chat") {
      return route.fulfill({ json: { mode: "guide" } });
    }
    if (req.method() === "GET" && !url.pathname.startsWith("/api/")) return route.continue();
    errors.push(req.method() + " " + url.pathname);
    return route.abort();
  });
  await page.goto(origin + "/?intro=0", { waitUntil: "domcontentloaded" });
  await page.locator(".fab-slot-beth button").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  return page;
}

async function checkCarousel() {
  const page = await visit(390, "no-preference");
  const stage = page.locator(".bf-stage");
  const link = page.locator(".bf-current a");
  const active = page.locator('.bf3-glass img[data-active="true"]');
  const first = await active.getAttribute("src");
  await stage.scrollIntoViewIfNeeded();
  await page.waitForFunction((src) =>
    document.querySelector('.bf3-glass img[data-active="true"]').getAttribute("src") !== src,
    first
  );
  const pause = page.locator(".bf-pause");
  await pause.click();
  await page.locator(".bf-stage.bf-still").waitFor();
  const selected = await active.getAttribute("src");
  const href = await link.getAttribute("href");
  assert.match(href, /^\/casos#proyecto-/);
  assert(selected.includes(href.split("#proyecto-")[1]));
  // Un ciclo completo para distinguir una pausa real de un cambio visual.
  await page.waitForTimeout(7500);
  assert.equal(await active.getAttribute("src"), selected);
  await stage.tap();
  assert.notEqual(await active.getAttribute("src"), selected);
  await stage.press("ArrowLeft");
  assert.equal(await active.getAttribute("src"), selected);
  await page.getByRole("button", { name: "Proyecto anterior" }).click();
  assert.notEqual(await link.getAttribute("href"), href);
  await page.getByRole("button", { name: "Siguiente proyecto" }).click();
  assert.equal(await link.getAttribute("href"), href);
  await pause.click();
  await page.locator(".bf-stage:not(.bf-still)").waitFor();
  await pause.click();
  const project = await link.locator("span").evaluate(el => el.firstChild.textContent.trim());
  assert(project.length > 0);
  await link.click();
  await page.waitForURL(origin + href);
  const dialog = page.getByRole("dialog", { name: project });
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.close();
}

async function checkAnchor(page, href) {
  await page.waitForURL((url) => url.pathname + url.hash === href);
  await page.waitForFunction((id) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    const header = document.querySelector(".bf-head");
    return header && top >= header.offsetHeight - 1 && top < 160;
  }, href.split("#")[1]);
}

async function openHomeQuote(page, link, plan) {
  const href = plan ? "/?plan=" + plan + "&currency=MXN#configurador" : "#configurador";
  assert.equal(await link.getAttribute("href"), href);
  const start = await page.evaluate(() => performance.timeOrigin);
  await link.click();
  if (plan) await page.waitForURL(origin + href);
  await checkAnchor(page, "/#configurador");
  assert.equal(await page.evaluate(() => performance.timeOrigin), start, "La cotización recargó la portada");
  // Al seguir un enlace con el ratón, evita un marco de foco alrededor de
  // toda la sección o de la opción preseleccionada. El teclado sí lo necesita.
  const outlined = await page.locator("main:focus, #configurador:focus, #configurador :focus, #configurador label:focus-within")
    .evaluateAll((nodes) => nodes.some((el) => {
      const style = getComputedStyle(el);
      return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    }));
  assert(!outlined, "Contorno de foco al abrir el cotizador con el ratón desde " + href);
}

async function checkQuoteControls(page) {
  const quote = page.locator("#configurador");
  assert.equal(await quote.getByRole("radio", { name: /\S/ }).count(), 6, "Cuatro planes y dos formas de pago");
  assert.equal(await quote.getByRole("switch", { name: /\S/ }).count(), 3, "Módulos con nombre accesible");
  await quote.getByRole("button", { name: "Agregar sección" }).waitFor();
  await quote.getByRole("button", { name: "Quitar sección" }).waitFor();
  await quote.getByRole("button", { name: "MXN", pressed: true }).waitFor();
  await quote.getByRole("button", { name: "USD", pressed: false }).waitFor();
  const summary = quote.locator("#cotizador-resumen");
  for (const name of [/Stripe/, /Mercado Pago/, /SPEI/]) {
    // Verifica que se puede interactuar sin iniciar un cobro.
    const button = summary.getByRole("button", { name });
    await button.click({ trial: true });
    assert((await button.boundingBox()).height >= 44);
    assert(await button.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1));
    if (name.source !== "SPEI") {
      const logo = button.locator("img");
      await logo.evaluate(el => el.decode());
      assert(await logo.evaluate(el => el.naturalWidth > 0 && el.getBoundingClientRect().width >= 40));
    }
  }
}

async function checkPlans(page) {
  const quote = page.locator("#configurador");
  const summary = quote.locator("#cotizador-resumen");
  for (const [plan, price] of [["landing", /2,000/], ["full", /3,500/]]) {
    await openHomeQuote(page, page.locator('.bf-plan a[href*="plan=' + plan + '"]'), plan);
    await quote.locator('input[name="configurator-plan"][value="' + plan + '"]:checked').waitFor({ state: "attached" });
    await summary.getByText(price).first().waitFor();
  }
  const full = quote.getByRole("radio", { name: /Desarrollo Web/ });
  await full.press("ArrowLeft");
  const landing = quote.getByRole("radio", { name: /Landing/, checked: true });
  assert(await landing.evaluate((input) => {
    const label = getComputedStyle(input.closest("label"));
    return input.matches(":focus-visible") && label.outlineStyle !== "none" && parseFloat(label.outlineWidth) > 0;
  }), "Sin foco visible de teclado al elegir Landing");
  await quote.getByRole("button", { name: "Agregar sección" }).click();
  await summary.getByText(/2,350/).first().waitFor();
  await quote.getByRole("button", { name: "Quitar sección" }).click();
  await summary.getByText(/2,000/).first().waitFor();
  await quote.locator('label:has(input[value="anticipo"])').click();
  assert(await quote.getByRole("radio", { name: /Anticipo/ }).isChecked());
  await summary.getByText(/1,000/).first().waitFor();
  const href = await summary.getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
  assert.equal(new URL(href).hostname, "wa.me");
  assert.match(new URL(href).searchParams.get("text"), /1,000/);
  await checkQuoteControls(page);
}

async function send(page, text) {
  const input = page.locator("#beth-message");
  await input.fill(text);
  await input.press("Enter");
}

async function checkPages(page, width) {
  const drawer = page.locator("#bf-nav");
  const mobile = width < 1024;
  const menu = mobile ? drawer : page.locator(".studio-desktop");
  const openPage = async (href) => {
    if (mobile) await page.locator(".bf-actions .bf-menu").click();
    await menu.locator('a[href="' + href + '"]').click();
    await page.waitForURL(origin + href);
    await page.locator("main h1").waitFor();
    await page.waitForFunction(() => window.scrollY < 2);
    assert.equal(await page.locator("main h1").count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, href);
  };

  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  const fab = page.locator('.fab-slot-beth button[aria-hidden="false"]');
  await fab.click({ trial: true });
  if (mobile) assert((await fab.boundingBox()).y < 60);
  // Un flotante puede tapar el centro del botón aunque ambos sean visibles.
  const up = page.locator("#site-footer").getByRole("button", { name: "Volver arriba" });
  assert(await up.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  }), "Acceso de Beth encima de Volver arriba");
  await up.click();
  await page.waitForFunction(() => window.scrollY < 2);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await openPage("/contacto");
  assert.equal(await page.locator("#faq").count(), 1);
  await page.locator("#faq summary").first().click();
  await page.locator("#faq details[open] p").waitFor();

  const chat = page.locator("#beth-chat-panel");
  await fab.click();
  await send(page, "Oye, ¿quién es Bryan?");
  await chat.getByRole("log").getByText(/Bryan Fernando López/).waitFor();
  await chat.getByRole("button", { name: "Quedarme aquí" }).waitFor();
  await checkAnchor(page, "/conoceme#bryan");
  await chat.waitFor({ state: "hidden" });
  await page.locator('#bryan img[alt*="Bryan"]').waitFor();
  assert.match(await page.locator("#bryan").innerText(), /2018/);
  await page.locator('#bryan a[href="#historia"]').click();
  await checkAnchor(page, "/conoceme#historia");
  await page.locator('#historia a[href="#presencia"]').click();
  await checkAnchor(page, "/conoceme#presencia");
  const france = page.locator('#presencia button[aria-controls="presence-planet"]')
    .filter({ hasText: "Francia" });
  await france.click();
  assert.equal(await france.getAttribute("aria-pressed"), "true");
  await page.locator('#presence-planet [data-code="FR"][aria-pressed="true"]').waitFor({ state: "attached" });

  for (const id of ["bryan", "historia", "presencia", "proceso", "stack"]) {
    assert.equal(await page.locator("main #" + id).count(), 1, id);
  }

  await openPage("/casos");
  await page.locator("#indice .case-card").first().waitFor();
  for (const slug of ["gemevi-vercel-app", "duraza-vercel-app"]) {
    assert.equal(await page.locator("#proyecto-" + slug).count(), 1);
  }
  await page.locator('.studio-dial-links a[href="#showreel"]').click();
  await page.waitForURL("**/casos#showreel");
  await page.locator("#showreel").waitFor();
  await page.locator('.studio-dial-links a[href="#indice"]').click();
  await page.locator("#indice").waitFor();
  await page.locator("#indice .case-card").first().click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });

  await openPage("/beth");
  await page.locator('#beth-chat-inline [role="region"]').waitFor();
  assert.equal(await chat.count(), 1);
  assert.equal(await fab.count(), 0);
  const log = chat.getByRole("log");
  await log.getByText(/Bryan Fernando López/).waitFor();
  await send(page, "Quiero hablar con Bryan");
  await chat.getByRole("button", { name: "Quedarme aquí" }).click();
  await chat.getByRole("button", { name: "Quedarme aquí" }).waitFor({ state: "hidden" });
  await send(page, "Quiero cotizar una tienda con pagos y 2 secciones adicionales, con anticipo");
  await log.getByText(/9,200 MXN/).waitFor();
  assert.equal(new URL(page.url()).pathname, "/beth");
  await chat.getByRole("button", { name: /Ver mi cotización/ }).click();
  await checkAnchor(page, "/crear-web#configurador");
  await page.locator("#cotizador-resumen").getByText(/9,200/).first().waitFor();
  await page.locator('#configurador input[value="full"]:checked').waitFor({ state: "attached" });
  assert.equal(await page.locator('#configurador input[role="switch"]:checked').count(), 2);
  await page.locator('#pago input[value="anticipo"]:checked').waitFor({ state: "attached" });
  assert.equal(await chat.count(), 0);
}

async function checkNavigation(width) {
  const page = await visit(width, "reduce");
  assert.equal(await page.locator(".bf-pause").count(), 0);
  if (width === 320) {
    // Comprobar los dos enlaces antes de que el navegador desplace la página.
    for (const [w, h] of [[320, 568], [360, 640], [375, 667], [414, 736]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => document.fonts.ready);
      const visible = await page.locator(".bf-ctas a").evaluateAll((links) =>
        links.length === 2 && links.every((link) => {
          const box = link.getBoundingClientRect();
          return box.bottom <= innerHeight && box.right <= innerWidth &&
            link.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        })
      );
      assert(visible, "Acciones de Inicio fuera de pantalla en " + w + " × " + h);
    }
    await page.setViewportSize({ width, height: 844 });
  }
  // El cotizador completo es el tercer capítulo de la portada.
  const sections = await page.locator("main section[id]").evaluateAll((items) => items.map((el) => el.id));
  assert.deepEqual(sections, ["home", "precios", "configurador", "estudio"]);
  await openHomeQuote(page, page.locator('#home a[href="#configurador"]'));
  const drawer = page.locator("#bf-nav");
  const trigger = page.locator(".bf-actions .bf-menu");
  const services = page.locator(".studio-services button");
  // El panel lateral se abre y devuelve el foco también en escritorio.
  await trigger.click();
  await drawer.waitFor();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  assert(await trigger.evaluate((el) => el === document.activeElement));
  await trigger.click();
  await drawer.locator('.studio-secondary a[href="#configurador"]').click();
  await drawer.waitFor({ state: "hidden" });
  await checkAnchor(page, "/#configurador");
  if (width < 1024) {
    await trigger.click();
    await drawer.locator("summary").click();
    await drawer.locator('a[href="#precios"]').click();
    await drawer.waitFor({ state: "hidden" });
  } else {
    await services.click();
    await page.keyboard.press("Escape");
    assert.equal(await services.getAttribute("aria-expanded"), "false");
    await services.click();
    await page.locator('#studio-links a[href="#precios"]').click();
  }
  await checkAnchor(page, "/#precios");
  await openHomeQuote(page, page.locator('#precios a[href="#configurador"]'));
  await page.locator('#configurador a[href="#estudio"]').click();
  await page.waitForURL((url) => url.hash === "#estudio");
  await page.locator(".bf-paths button").click();
  const chat = page.locator("#beth-chat-panel");
  await chat.getByRole("button", { name: /Cuánto cuesta/ }).click();
  await chat.getByRole("log").getByText(/2,000/).first().waitFor();
  assert.equal(await chat.getByRole("button", { name: "Quedarme aquí" }).count(), 0);
  await page.keyboard.press("Escape");
  await chat.waitFor({ state: "hidden" });

  await checkPlans(page);
  await checkPages(page, width);
  await page.goto(origin + "/crear-web#configurador", { waitUntil: "domcontentloaded" });
  await checkAnchor(page, "/crear-web#configurador");
  await checkQuoteControls(page);
  await page.close();
}

try {
  await Promise.all([checkCarousel(), checkNavigation(320), checkNavigation(1440)]);
  assert.deepEqual(errors, []);
  console.log("Teléfono, menú, teclado, contacto, proyectos, mapa, guía de Beth y cotización verificados.");
} finally {
  await browser.close();
}
