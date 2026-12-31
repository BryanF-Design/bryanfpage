// El retorno se limpia en el <head> antes de cargar medición. La URL no certifica pagos.
(() => {
  "use strict";
  const form = document.getElementById("graciasBriefForm");
  const submit = document.getElementById("graciasSubmitBtn");
  const message = document.getElementById("graciasStatus");
  const method = document.getElementById("gb-method");
  const file = document.getElementById("gb-receipt");
  const step = document.getElementById("paymentStep");
  const hero = document.querySelector(".gracias-hero__sub");
  const params = paymentReturn;
  const source = params.get("provider") || params.get("source") ||
    (params.has("session_id") ? "stripe" : params.has("external_reference") ? "mercadopago" : "");
  let provider = ["stripe", "mercadopago", "transfer"].includes(source) ? source : "";
  const ref = provider === "stripe" ? params.get("session_id") :
    provider === "mercadopago" ? params.get("external_reference") : "";
  let reported = /^BF-[A-Z0-9]{1,8}$/.test(params.get("folio")) ? params.get("folio") : "";
  const status = params.get("status");
  let quote = provider === "transfer" && params.has("plan") ? {
    selection: {
      planId: params.get("plan"),
      moduleIds: (params.get("modules") || "").split(",").filter(Boolean),
      sections: Number(params.get("sections") || "0"),
    },
    modalidad: params.get("mode"),
  } : undefined;
  const price = (amount, currency) => "$" + amount.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + currency;
  const post = (path, body) => fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify(body), signal: window.AbortSignal?.timeout?.(45000),
  });
  function track(name, details) {
    if (window.__bfdNoTrack) return;
    try { if (typeof gtag === "function") gtag("event", name, details); } catch { /* Medición opcional. */ }
    try { window.clarity?.("event", name); } catch { /* Medición opcional. */ }
  }
  track("thank_you_view", { payment_provider: provider || "sin_dato" });

  async function trackPurchase(amount, currency) {
    if (window.__bfdNoTrack) return;
    const bytes = new TextEncoder().encode(provider + ":" + ref);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const txId = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    const key = "bfd-purchase-" + txId;
    try { if (localStorage.getItem(key) === "1") return; } catch { /* Sin almacenamiento. */ }
    track("purchase", {
      transaction_id: txId, currency, value: amount, payment_type: provider,
      items: [{ item_id: "proyecto-web", item_name: "Proyecto web BryanF Design", quantity: 1, price: amount }],
    });
    try { localStorage.setItem(key, "1"); } catch { /* GA4 también deduplica por txId. */ }
  }

  let verifiedFolio;
  function updatePayment(state, details, paidAmount) {
    const paid = Boolean(paidAmount);
    document.getElementById("gb-state").textContent = state;
    document.getElementById("gb-details").textContent = details;
    document.getElementById("gb-payment").dataset.paid = String(paid);
    step.classList.toggle("done", paid);
    step.querySelector(".gracias-step__dot").textContent = paid ? "✓" : "1";
    step.querySelector(".gracias-step__label").textContent = paid ? "Pagado" : "Pago";
    hero.dataset.paid = String(paid);
    hero.textContent = method.value ? state + ". " + details : "Puedes enviar el brief antes de pagar. La confirmación de pago llega por separado.";
    if (paid && verifiedFolio) {
      hero.textContent = state + " · " + paidAmount;
      const reference = document.createElement("span");
      reference.textContent = "Folio " + verifiedFolio;
      hero.append(reference);
    }
  }

  let revision = 0;
  async function checkMethod() {
    const current = ++revision;
    const transfer = method.value === "transfer";
    document.getElementById("gb-receipt-field").hidden = !transfer;
    if (transfer) {
      const title = "SPEI pendiente de verificación";
      const instruction = "El estudio confirmará el pago al revisar el abono en el banco.";
      updatePayment(title, instruction);
      if (!quote) {
        updatePayment(title, "Si aún no tienes el importe o los datos bancarios, pídelos al estudio antes de transferir. " + instruction);
        return;
      }
      const response = await post("/api/transfer", { ...quote, currency: "MXN", summaryOnly: true });
      if (!response.ok) {
        if (current === revision) updatePayment(title, "No pudimos consultar la cotización. Revísala antes de transferir.");
        return;
      }
      const info = await response.json();
      if (current !== revision || !Number.isFinite(info.payable)) return;
      const mode = info.modalidad === "anticipo" ? "Anticipo" : "Pago completo";
      updatePayment(title, info.concepto + " · " + mode + " de " + price(info.payable, "MXN") + ". " + instruction);
      return;
    }
    file.value = "";
    const unmatched = "Puedes enviar el brief. La confirmación de pago llega por separado.";
    if (!method.value) return updatePayment("Método por definir", "Puedes completar el brief antes de elegir cómo pagar.");
    if (method.value !== provider) return updatePayment("Pago sin verificar", unmatched);
    if (["cancel", "failure"].includes(status)) return updatePayment("Pago no completado", unmatched);
    if (!ref) return updatePayment(reported ? "Folio indicado · " + reported : "Pago sin verificar", unmatched);
    updatePayment(status === "pending" ? "Pago en proceso" : "Verificando el pago", unmatched);
    const response = await post("/api/payment-status", { provider, ref });
    const payment = response.ok ? await response.json() : {};
    if (current !== revision) return;
    const { state, amount, currency, folio } = payment;
    if (state === "paid" && Number.isFinite(amount) && amount > 0 && ["MXN", "USD"].includes(currency)) {
      verifiedFolio = folio;
      method.disabled = true;
      const paidAmount = price(amount, currency);
      updatePayment("Pago confirmado", [paidAmount, folio].filter(Boolean).join(" · ") + ". Completa tu brief.", paidAmount);
      trackPurchase(amount, currency).catch(() => {});
    } else {
      const title = state === "pending" ? "Pago en proceso" : state === "failed" ? "Pago no completado" : "Pago sin verificar";
      updatePayment(title, unmatched);
    }
  }

  const check = () => {
    const task = checkMethod();
    const current = revision;
    const resume = document.getElementById("gb-resume");
    resume.disabled = Boolean(ref && method.value === provider);
    task.catch(() => {
      if (current !== revision) return;
      if (method.value === "transfer") {
        updatePayment("SPEI pendiente de verificación", "No pudimos consultar el importe. Confírmalo con el estudio antes de transferir.");
      } else {
        updatePayment("Pago sin verificar", "La consulta no está disponible. Todavía puedes enviar tu brief.");
      }
    }).finally(() => {
      if (current !== revision) return;
      resume.disabled = false;
      draft.refresh();
    });
  };
  method.value = provider;
  const draft = drafts();
  method.addEventListener("change", check);
  check();

  // Un borrador por proyecto. Una visita solo muestra las fechas, nunca los datos
  // de contacto de otra persona sin una acción explícita para retomar.
  function drafts() {
    const byId = id => document.getElementById("gb-" + id);
    const box = byId("saves"), remember = byId("remember"), status = byId("saved");
    const choices = byId("drafts"), previous = byId("old"), forget = byId("forget");
    const start = byId("start-label"), bar = byId("progress");
    const controls = Array.from(form.querySelectorAll("input[name]:not([type=file]),textarea[name],select[name]"))
      .filter(el => el !== method);
    const required = controls.filter(el => el.required);
    const prefix = "bfd-brief-v1:", off = "bfd-brief-off", week = 7 * 86400000;
    let active, lastField, timer, ended = false;
    function cancelSave() {
      clearTimeout(timer);
      timer = undefined;
    }
    function progress() {
      const complete = required.filter(el => el.value.trim() && el.validity.valid).length;
      bar.max = required.length;
      bar.value = complete;
      byId("progress-text").textContent = complete + " de " + required.length + " datos esenciales";
    }
    // Guardar exclusivamente identificadores de catálogo. El servidor valida
    // la selección y recalcula el importe cuando se retoma una transferencia.
    function selection(value) {
      const { planId, moduleIds, sections } = value?.selection || {};
      const code = s => typeof s === "string" && /^[a-z][a-z-]{0,30}$/.test(s);
      if (code(planId) && Array.isArray(moduleIds) && moduleIds.length <= 12 && moduleIds.every(code)
        && Number.isSafeInteger(sections) && ["anticipo", "liquidacion"].includes(value?.modalidad)) {
        return { selection: { planId, moduleIds, sections }, modalidad: value.modalidad };
      }
    }
    function unavailable() {
      cancelSave();
      remember.checked = false;
      status.textContent = "No pudimos guardar cambios en este navegador. Puedes completar y enviar tu brief en esta página.";
    }
    function read(key) {
      if (!key.startsWith(prefix)) return;
      let draft;
      try { draft = JSON.parse(localStorage.getItem(key)); } catch { /* Registro incompleto. */ }
      if (!draft?.answers || typeof draft.answers !== "object" || !Number.isFinite(draft.time)
          || Date.now() - draft.time >= week || draft.time > Date.now() + 60000) {
        localStorage.removeItem(key);
        return;
      }
      if (provider && draft.method && draft.method !== provider) return;
      if (quote && JSON.stringify(selection(quote)) !== JSON.stringify(selection(draft.quote))) return;
      if ((verifiedFolio || reported) && draft.folio && (verifiedFolio || reported) !== draft.folio) return;
      return draft;
    }
    function list() {
      if (ended || active) return;
      try {
        const available = [];
        for (const key of Object.keys(localStorage).filter(k => k.startsWith(prefix))) {
          const item = read(key);
          if (item) available.push({ key, time: item.time });
        }
        const format = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });
        choices.replaceChildren(...available.sort((a, b) => b.time - a.time).map(({ key, time }, i) =>
          new Option((i + 1) + " · " + format.format(time), key)));
        previous.hidden = !available.length;
        start.textContent = previous.hidden ? "Ir al briefing" : "Ver mi borrador";
      } catch { unavailable(); }
    }
    const announce = text => { if (status.textContent !== text) status.textContent = text; };
    function save() {
      cancelSave();
      if (ended || !remember.checked) return;
      try {
        const answers = Object.fromEntries(controls.filter(el => el.value).map(el => [el.name, el.value]));
        if (!Object.keys(answers).length && !file.files.length) {
          if (active) localStorage.removeItem(active);
          active = null;
          forget.hidden = true;
          announce("");
          list();
          return;
        }
        const key = active || prefix + (crypto.randomUUID?.() || Date.now() + "-" + Math.random());
        localStorage.setItem(key, JSON.stringify({
          time: Date.now(), answers, field: lastField, method: method.value,
          cursor: controls.find(el => el.name === lastField)?.selectionStart,
          quote: method.value === "transfer" ? selection(quote) : undefined,
          folio: method.value === provider ? verifiedFolio || reported || undefined : undefined,
        }));
        active = key;
        previous.hidden = true;
        forget.hidden = false;
        start.textContent = "Seguir con mi brief";
        announce("Avance guardado. Vuelve a esta página para continuar.");
      } catch { unavailable(); }
    }
    function changed(event) {
      if (ended) return;
      if (controls.includes(event.target)) lastField = event.target.name;
      progress();
      cancelSave();
      if (event.type !== "input") save();
      else if (remember.checked) timer = setTimeout(save, 250);
    }
    function flush() { if (timer || (active && controls.includes(document.activeElement))) save(); }
    function remove() {
      cancelSave();
      if (active) localStorage.removeItem(active);
      active = null;
      forget.hidden = true;
      list();
    }
    function turnOff() {
      try {
        remove();
        localStorage.setItem(off, "1");
        remember.checked = false;
        announce("Guardado desactivado. Puedes seguir escribiendo en esta página.");
      } catch { unavailable(); }
    }
    remember.addEventListener("change", () => {
      if (!remember.checked) return turnOff();
      try { localStorage.removeItem(off); save(); } catch { unavailable(); }
    });
    forget.addEventListener("click", () => {
      if (!confirm("¿Borrar el borrador de este navegador y dejar de guardar? Tus respuestas seguirán en esta página.")) return;
      turnOff();
      remember.focus();
    });
    byId("delete").addEventListener("click", () => {
      if (!choices.value || !confirm("¿Eliminar este borrador del navegador?")) return;
      try {
        localStorage.removeItem(choices.value);
        list();
        announce("Borrador eliminado.");
        (previous.hidden ? remember : choices).focus();
      } catch { unavailable(); }
    });
    byId("resume").addEventListener("click", () => {
      try {
        const item = read(choices.value);
        if (!item) { list(); announce("Este borrador ya no está disponible."); return; }
        cancelSave();
        active = choices.value;
        for (const el of controls) {
          const value = item.answers[el.name];
          el.value = typeof value === "string" ? value.slice(0, el.maxLength > 0 ? el.maxLength : 100) : "";
        }
        if (!provider && ["stripe", "mercadopago", "transfer"].includes(item.method)) {
          provider = item.method;
          method.value = provider;
          // El folio sirve para cotejar. Un borrador nunca confirma un cobro.
          if (/^BF-[A-Z0-9]{1,8}$/.test(item.folio)) reported = item.folio;
        }
        if (provider === "transfer" && !quote) quote = selection(item.quote);
        previous.hidden = true;
        forget.hidden = false;
        lastField = controls.find(el => el.name === item.field)?.name;
        progress();
        check();
        start.textContent = "Seguir con mi brief";
        announce(method.value === "transfer" ? "Borrador recuperado. Si tenías un comprobante, vuelve a adjuntarlo." : "Borrador recuperado.");
        const target = controls.find(el => el.name === lastField) || required.find(el => !el.value) || controls[0];
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", behavior: "instant" });
        if (target.selectionStart != null) {
          const cursor = Number.isInteger(item.cursor) && item.cursor >= 0 ? item.cursor : target.value.length;
          target.setSelectionRange(cursor, cursor);
        }
      } catch { unavailable(); }
    });
    window.addEventListener("storage", event => {
      if (ended) return;
      if (!event.key || event.key === active || (event.key === off && event.newValue)) {
        cancelSave();
        active = null;
        forget.hidden = true;
        remember.checked = false;
        announce("El borrador cambió en otra pestaña. Pausamos el guardado aquí.");
      } else if (event.key.startsWith(prefix)) list();
    });
    form.addEventListener("input", changed);
    form.addEventListener("change", changed);
    form.addEventListener("focusout", event => {
      if (active && controls.includes(event.target)) changed(event);
    });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
    bar.parentElement.hidden = false;
    box.hidden = false;
    progress();
    try { remember.checked = localStorage.getItem(off) !== "1"; list(); } catch { unavailable(); }
    return {
      refresh() {
        if (active && verifiedFolio) save();
        else list();
      },
      finish() {
        ended = true;
        try { remove(); box.hidden = true; } catch {
          announce("Recibimos tu brief. Borra los datos del navegador para eliminar la copia local.");
        }
        start.textContent = "Ver mi brief";
      },
    };
  }

  function statusMessage(text, state) {
    message.dataset.state = state;
    message.textContent = text;
    if (state !== "sending") message.focus();
  }

  function readReceipt(receipt) {
    if (receipt.size > 3 * 1024 * 1024 || !receipt.size ||
        !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(receipt.type)) {
      throw Error("Usa un PDF, JPG, PNG o WebP de hasta 3 MB.");
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(Error("No pudimos leer el archivo. Selecciónalo de nuevo."));
      reader.onload = () => resolve({ base64: reader.result.split(",")[1] });
      reader.readAsDataURL(receipt);
    });
  }

  // Guardar solo en la memoria de esta página el último envío. Si falla alguna
  // copia, se reintenta con el mismo ID sin volver a enviar las aceptadas.
  let payload;
  let received = false;
  const selected = id => {
    const el = document.getElementById(id);
    return el.value ? el.selectedOptions[0].textContent.trim() : "";
  };

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    if (!received && ![data.fullName, data.businessName, data.phone, data.email, data.projectIdea].every(v => v?.trim())) {
      statusMessage("Completa los campos marcados con asterisco.", "error");
      return;
    }
    submit.disabled = true;
    const fields = Array.from(form.querySelectorAll("input:enabled, textarea:enabled, select:enabled"));
    for (const input of fields) input.disabled = true;
    function unlock() {
      for (const input of fields) {
        if (input !== method || document.getElementById("gb-payment").dataset.paid !== "true") input.disabled = false;
      }
      submit.disabled = false;
    }
    statusMessage(received ? "Reintentando copias pendientes…" : "Enviando tu brief…", "sending");
    if (!received) {
      const transfer = method.value === "transfer";
      const attached = transfer && file.files[0];
      // Mantener el ID si se perdió la respuesta de red.
      const submissionId = payload?.submissionId || crypto.randomUUID?.();
      const answers = {
        fullName: data.fullName, businessName: data.businessName, contactPhone: data.phone, contactEmail: data.email,
        projectBrief: data.projectIdea, services: selected("gb-type"), mainGoal: data.goal,
        sections: data.sections, style: selected("gb-style"), deadline: selected("gb-deadline"),
        references: data.references, materials: selected("gb-materials"), notes: data.notes,
      };
      try {
        payload = {
          submissionId, form: answers, paymentRef: method.value === provider ? ref : "",
          payment: { method: method.value, folio: method.value === provider ? reported : "" },
          quote: transfer ? quote : undefined,
          attachments: attached ? [await readReceipt(attached)] : [],
        };
      } catch (error) {
        statusMessage(error.message, "error");
        unlock();
        return;
      }
    }
    try {
      const response = await post("/api/onboarding-submit", payload);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        const detail = response.status === 413 ? "El archivo es demasiado grande. Usa uno de hasta 3 MB." : result.error;
        statusMessage((received ? "Tu brief ya se recibió. Faltan copias. " : "") +
          (detail || "Inténtalo de nuevo o escríbenos por WhatsApp."), "error");
        unlock();
        return;
      }
      if (!received) {
        track("brief_submit", { project_type: data.projectType || "sin_dato",
          payment_provider: payload.payment.method || "sin_dato", method: "gracias_form" });
        received = true;
        draft.finish();
        const briefStep = document.getElementById("briefStep"), reviewStep = document.getElementById("reviewStep");
        briefStep.classList.replace("active", "done");
        briefStep.removeAttribute("aria-current");
        briefStep.querySelector(".gracias-step__dot").textContent = "✓";
        reviewStep.classList.add("active");
        reviewStep.setAttribute("aria-current", "step");
        hero.textContent = "Gracias por contarme tu idea. Ya recibimos tu brief " + result.folio + ". " +
          (payload.payment.method === "transfer" ? "La transferencia queda pendiente de verificación." : "Revisaré tu proyecto y te contactaré.");
        document.getElementById("gb-progress-text").textContent = "Brief recibido · " + result.folio;
      }
      const copy = result.customerCopy ? "Enviamos una copia a " + payload.form.contactEmail.trim() + "." : "La copia para tu correo está pendiente.";
      const bank = payload.payment.method === "transfer" ? " El pago SPEI queda pendiente de verificación." : "";
      const pending = result.pendingCopies ? " Puedes reintentar los avisos pendientes sin volver a llenar el formulario." : "";
      submit.textContent = result.pendingCopies ? "Reintentar copias pendientes" : "Brief enviado";
      submit.disabled = !result.pendingCopies;
      statusMessage("Recibimos tu brief · " + result.folio + ". " + copy + bank + pending, result.pendingCopies ? "pending" : "success");
      if (!result.pendingCopies) payload = undefined;
    } catch {
      statusMessage(received ? "Ya recibimos el brief. Vuelve a intentar las copias pendientes." :
        "No se confirmó el envío. Reintenta o escríbenos por WhatsApp.", "error");
      unlock();
    }
  });
})();
