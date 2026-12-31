import { createHash, randomUUID } from "node:crypto";
import { checkout } from "./checkout";
import { type MailAttachment, notificationEmails, senderEmail, validEmail } from "./mailer";
import { deliver, modeLabel, money, renderNotice, thanks, type Rows } from "./notice";
import { makeFolio } from "./notify";
import { lookupPayment, validReference } from "./payment-record";

const fields = {
  fullName: "Nombre", businessName: "Negocio", contactPhone: "WhatsApp", contactEmail: "Correo",
  secondaryContact: "Contacto secundario", services: "Tipo de proyecto", projectBrief: "Descripción",
  mainGoal: "Objetivos", sections: "Secciones", style: "Estilo visual", deadline: "Plazo preferido",
  materials: "Materiales", references: "Referencias", notes: "Notas adicionales",
};
const required = ["fullName", "businessName", "contactPhone", "contactEmail", "projectBrief"];
const longFields = new Set(["projectBrief", "references", "notes", "mainGoal"]);
const maxBytes = 3 * 1024 * 1024;
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

function readFiles(raw: unknown): MailAttachment[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > 5) return null;
  const files: MailAttachment[] = [];
  let total = 0;
  for (const entry of raw) {
    const { base64 } = record(entry);
    if (typeof base64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;
    const bytes = Buffer.from(base64, "base64");
    total += bytes.length;
    if (total > maxBytes || bytes.toString("base64") !== base64) return null;
    const type = bytes.subarray(0, 5).toString() === "%PDF-" ? "pdf"
      : bytes.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpg"
      : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
      : bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
    if (!type) return null;
    files.push({
      filename: "brief-" + (files.length + 1) + "." + type, content: base64,
      type: type === "pdf" ? "application/pdf" : type === "jpg" ? "image/jpeg" : "image/" + type,
    });
  }
  return files;
}

export function parseBrief(body: Record<string, unknown>) {
  const raw = record(body.form);
  const form: Record<string, string> = {};
  for (const name of Object.keys(fields)) {
    const value = raw[name];
    if (typeof value !== "string") continue;
    if (value.length > (longFields.has(name) ? 4000 : 500)) return { error: "Revisa la longitud de tus respuestas." };
    form[name] = value.trim();
  }
  if (required.some(key => !form[key])) return { error: "Completa el contacto, el correo y la descripción." };
  if (!validEmail(form.contactEmail)) return { error: "Correo no válido." };
  const attachments = readFiles(body.attachments);
  if (!attachments) return { error: "Usa un PDF, JPG, PNG o WebP de hasta 3 MB." };
  const payment = record(body.payment);
  const selected = payment.method || body.paymentMethod;
  const rawMethod = typeof selected === "string" ? selected.toLowerCase() : "";
  const method = ["transfer", "spei", "bank_transfer"].includes(rawMethod) ? "transfer"
    : ["stripe", "mercadopago"].includes(rawMethod) ? rawMethod : "";
  const ref = typeof body.paymentRef === "string" ? body.paymentRef.slice(0, 200) : "";
  const reported = typeof payment.folio === "string" && /^BF-[A-Z0-9]{1,8}$/.test(payment.folio) ? payment.folio : undefined;
  // Los importes, el estado y las partidas declarados por el navegador nunca se usan.
  const selection = method === "transfer" && body.quote ? record(body.quote) : undefined;
  const quote = selection ? checkout({ selection: selection.selection, modalidad: selection.modalidad, currency: "MXN" }) : null;
  if (selection && !quote) return { error: "Revisa tu selección de transferencia en el cotizador." };
  const submission = typeof body.submissionId === "string" && /^[a-f0-9-]{36}$/i.test(body.submissionId)
    ? body.submissionId : randomUUID();
  const id = createHash("sha256").update(JSON.stringify([submission, form, attachments, method, ref, reported, quote])).digest("hex");
  const folio = (method === "transfer" ? "BF-SPEI-" : "BF-B-") + id.slice(0, 10).toUpperCase();
  return { brief: { form, attachments, method, ref, reported, quote, id, folio } };
}
type Brief = NonNullable<ReturnType<typeof parseBrief>["brief"]>;

async function paymentRows({ method, ref, quote, form, reported }: Brief, teamOnly: Rows): Promise<Rows> {
  if (method === "transfer") {
    return [
      ["Método", "Transferencia bancaria · SPEI"],
      ["Estado", "Pendiente de verificación bancaria"],
      ["Servicio", quote?.concepto], ["Modalidad", quote && modeLabel(quote.modalidad)],
      ["Total cotizado", quote && money(quote.projectTotal, "MXN")],
      ["Importe a transferir", quote && money(quote.payable, "MXN")],
    ];
  }
  const platform = method === "stripe" ? "Tarjeta · Stripe" : method === "mercadopago" ? "Mercado Pago" : "Sin seleccionar";
  if (validReference(method, ref)) {
    const payment = await lookupPayment(method, ref).catch(() => null);
    const order = payment?.order;
    // Un brief puede tener un contacto distinto del pagador. En ese caso, pedir
    // revisión sin enviar datos del pago a una dirección diferente.
    if (order && order.customerEmail?.trim().toLowerCase() === form.contactEmail.toLowerCase()) {
      return [
        ["Método", order.method || platform], ["Estado", "Pago confirmado por la pasarela"],
        ["Folio de pago", makeFolio(order.reference)], ["Importe cobrado", money(order.amount, order.currency)],
        ["Modalidad", modeLabel(order.modalidad)], ["Servicio", order.description],
      ];
    }
    if (order) teamOnly.push(["Folio para cotejar con el pagador", makeFolio(order.reference)]);
  }
  return [["Método indicado", platform], ["Estado", "Revisar el pago por separado"], ["Folio indicado", reported]];
}

export async function sendBrief(brief: Brief) {
  const { form, attachments, method, id, folio } = brief;
  const transfer = method === "transfer";
  const answers = Object.entries(fields).map(([key, label]): Rows[number] => [label, form[key]]);
  const teamOnly: Rows = [];
  const payment = await paymentRows(brief, teamOnly);
  const summary = transfer ? "SPEI · Pendiente de verificación" : "Brief recibido";
  const sections: [string, Rows][] = [
    ["Contacto", answers.slice(0, 5)], ["Proyecto", answers.slice(5)], ["Pago", payment],
  ];
  if (attachments.length) payment.push(["Archivos recibidos", attachments.map(a => a.filename).join(", ")]);
  const internal = renderNotice({
    team: true, title: "Nuevo brief", summary, folio, pending: transfer,
    sections: teamOnly.length ? [...sections, ["Revisión interna", teamOnly]] : sections,
    next: transfer
      ? "Registra el brief como pendiente en el panel. Comprueba el abono en el banco antes de marcarlo como pagado. Un comprobante adjunto por sí solo no confirma el depósito."
      : "Actualiza el panel con este folio. Si hay pago, vincula su comprobante sin duplicar la venta.",
  });
  const subject = [transfer ? "Brief · SPEI pendiente" : "Nuevo brief", folio,
    form.businessName.replace(/[\r\n]/g, " ").slice(0, 70)].join(" · ");
  const [primary, ...team] = notificationEmails();
  const notify = (to: string) => deliver("brief:team:" + id, {
    to, subject, ...internal, attachments, replyTo: form.contactEmail,
  });
  if (!primary || !(await notify(primary)).ok) return { ok: false as const };
  const customer = renderNotice({
    title: "Tu copia del brief", summary, folio, pending: transfer, sections,
    next: thanks(form.fullName) + " " + (transfer
      ? (attachments.length ? "Tu comprobante quedó adjunto al aviso del estudio. " : "Si ya transferiste, responde con tu comprobante. ") +
        "El estudio revisará el abono en el banco. Este correo solo confirma la recepción del brief."
      : "Voy a leer tus respuestas para preparar nuestra primera conversación. Si quieres cambiar o agregar algo, responde a este correo con tu folio. Tu comprobante de pago llega por separado."),
  });
  const [copy, ...others] = await Promise.all([
    deliver("brief:customer:" + id, {
      to: form.contactEmail, ...customer, replyTo: senderEmail(),
      subject: `Tu brief${transfer ? " · SPEI pendiente" : ""} · ${folio} · BryanF Design`,
    }),
    ...team.map(notify),
  ]);
  // Un error de copia no invalida lo que ya aceptó el buzón principal.
  if (others.some(r => !r.ok)) console.error("Aviso adicional pendiente para el brief", folio);
  return { ok: true as const, folio, customerCopy: copy.ok, pendingCopies: !copy.ok || others.some(r => !r.ok) };
}
