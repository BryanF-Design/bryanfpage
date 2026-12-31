import { createHash } from "node:crypto";
import { sendMail, type MailMessage } from "./mailer";

// Una entrega por operación, destinatario y tipo de mensaje. En una instancia caliente
// se comparte incluso el envío en curso. Las entregas fallidas sí se pueden reintentar.
const deliveries = new Map<string, Promise<boolean>>();

export async function deliver(key: string, message: MailMessage & { to: string }) {
  const id = createHash("sha256").update(key + "\0" + message.to.toLowerCase()).digest("hex");
  const pending = deliveries.get(id);
  if (pending) return { ok: await pending, duplicate: true };
  if (deliveries.size >= 4096) deliveries.delete(deliveries.keys().next().value!);
  const result = sendMail({ ...message, idempotencyKey: id }).then(r => r.ok);
  deliveries.set(id, result);
  const ok = await result;
  if (!ok && deliveries.get(id) === result) deliveries.delete(id);
  return { ok, duplicate: false };
}

export function money(amount: number, currency: string) {
  return "$" + amount.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + currency;
}

export function modeLabel(mode?: string | null) {
  return mode === "anticipo" ? "Anticipo" : mode === "liquidacion" ? "Pago completo" : "Sin especificar";
}

export type Rows = [string, string | undefined | null][];
type Notice = {
  title: string;
  folio: string;
  summary: string;
  pending?: boolean;
  sections: [string, Rows][];
  next: string;
  link?: { href: string; text: string };
};

function escape(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;").replace(/\r?\n/g, "<br>");
}

// No se inserta HTML procedente de formularios o pasarelas. Los mismos campos
// alimentan el mensaje de texto para que una copia sin estilos conserve los datos.
export function renderNotice({ title, folio, summary, pending, sections, next, link }: Notice) {
  const lines = ["BryanF Design", title, folio, summary];
  const details = sections.map(([heading, fields]) => {
    lines.push("", heading);
    const rows = fields.map(([label, value]) => {
      if (!value) return "";
      lines.push(label + " · " + value);
      return `<tr><td style="border-bottom:1px solid #e3e4e7;padding:10px 0">
        <div style="font-size:13px;color:#51545c;line-height:1.4">${escape(label)}</div>
        <div style="font-size:16px;color:#151519;line-height:1.45;overflow-wrap:anywhere;word-break:break-word">${escape(value)}</div>
      </td></tr>`;
    }).join("");
    return `<h2 style="margin:24px 0 2px;font-size:18px;color:#18181c">${escape(heading)}</h2>
      <table role="presentation" width="100%" style="width:100%;border-collapse:collapse;table-layout:fixed">${rows}</table>`;
  }).join("");
  lines.push("", next);
  if (link) lines.push(link.text + " · " + link.href);
  const html = `<!doctype html><html lang="es-MX"><body style="margin:0;background:#eff0f3">
  <div style="max-width:600px;margin:0 auto;padding:20px 10px;font-family:Arial,Helvetica,sans-serif">
    <div style="background:#101014;color:#fff;border-radius:20px 20px 0 0;padding:24px">
      <p style="margin:0 0 24px;font-size:16px;font-weight:bold">BryanF <span style="color:#bafb36">Design</span></p>
      <p style="margin:0 0 8px;font:14px monospace;color:#d4c9ff">${escape(folio)}</p>
      <h1 style="font-size:28px;line-height:1.15;margin:0 0 10px;color:#fff">${escape(title)}</h1>
      <p style="color:${pending ? "#ffe092" : "#bafb36"};margin:0;line-height:1.45;font-size:18px;font-weight:bold">${escape(summary)}</p>
    </div>
    <div style="background:#fff;padding:1px 24px 24px;border-radius:0 0 20px 20px">
      ${details}
      <p style="margin:22px 0 0;font-size:15px;line-height:1.55;color:#303139">${escape(next)}</p>
      ${link ? `<p style="margin:16px 0 0"><a style="display:inline-block;color:#111216;background:#bafb36;border-radius:30px;padding:14px 22px;text-decoration:none;font-weight:bold" href="${escape(link.href)}">${escape(link.text)}</a></p>` : ""}
    </div>
  </div></body></html>`;
  return { html, text: lines.join("\n") };
}
