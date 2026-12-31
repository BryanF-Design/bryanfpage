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
  const provider = ["stripe", "mercadopago", "transfer"].includes(source) ? source : "";
  const ref = provider === "stripe" ? params.get("session_id") :
    provider === "mercadopago" ? params.get("external_reference") : "";
  const reported = /^BF-[A-Z0-9]{1,8}$/.test(params.get("folio")) ? params.get("folio") : "";
  const status = params.get("status");
  const quote = provider === "transfer" && params.has("plan") ? {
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

  function updatePayment(state, details, paid = false) {
    document.getElementById("gb-state").textContent = state;
    document.getElementById("gb-details").textContent = details;
    document.getElementById("gb-payment").dataset.paid = String(paid);
    step.classList.toggle("done", paid);
    step.querySelector(".gracias-step__dot").textContent = paid ? "✓" : "1";
    step.querySelector(".gracias-step__label").textContent = paid ? "Pagado" : "Pago";
    hero.textContent = state + ". " + details;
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
    if (method.value !== provider || !provider) return updatePayment("Pago sin verificar", unmatched);
    if (["cancel", "failure"].includes(status)) return updatePayment("Pago no completado", unmatched);
    if (!ref) return updatePayment(reported ? "Folio indicado · " + reported : "Pago sin verificar", unmatched);
    updatePayment(status === "pending" ? "Pago en proceso" : "Verificando el pago", unmatched);
    const response = await post("/api/payment-status", { provider, ref });
    const payment = response.ok ? await response.json() : {};
    if (current !== revision) return;
    const { state, amount, currency, folio } = payment;
    if (state === "paid" && Number.isFinite(amount) && amount > 0 && ["MXN", "USD"].includes(currency)) {
      method.disabled = true;
      updatePayment("Pago confirmado", [price(amount, currency), folio].filter(Boolean).join(" · ") + ". Completa tu brief.", true);
      trackPurchase(amount, currency).catch(() => {});
    } else {
      const title = state === "pending" ? "Pago en proceso" : state === "failed" ? "Pago no completado" : "Pago sin verificar";
      updatePayment(title, unmatched);
    }
  }

  const check = () => {
    const task = checkMethod();
    const current = revision;
    task.catch(() => {
      if (current === revision && method.value !== "transfer") {
        updatePayment("Pago sin verificar", "La consulta no está disponible. Todavía puedes enviar tu brief.");
      }
    });
  };
  method.value = provider;
  method.addEventListener("change", check);
  check();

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
