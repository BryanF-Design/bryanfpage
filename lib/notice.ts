import { CARD } from "./contact-card";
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
  team?: boolean;
  title: string;
  folio?: string;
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

export function thanks(name?: string | null) {
  const first = name?.trim().split(/\s+/)[0];
  return first && first.length < 26 && /^[\p{L}\p{M}'’-]+$/u.test(first) ? "Gracias, " + first + "." : "Gracias por confiar en nosotros.";
}

const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;table-layout:fixed"';
const mono = "font:700 12px/1.5 'Courier New',monospace;letter-spacing:1px;text-transform:uppercase";
const wrap = "overflow-wrap:anywhere;word-break:break-word";

// HTML para clientes de correo. La información y las acciones siguen visibles
// con las imágenes bloqueadas, sin estilos de cabecera o en texto plano.
export function renderNotice({ team, title, folio, summary, pending, sections, next, link }: Notice) {
  const lines = ["BryanF Design", title, summary];
  if (folio) lines.push("Folio · " + folio);
  lines.push("", next);
  if (link) lines.push(link.text + " · " + link.href);

  const details = sections.map(([heading, fields], index) => {
    lines.push("", heading);
    const rows = fields.map(([label, value]) => {
      if (!value) return "";
      lines.push(label + " · " + value);
      const long = value.length > 66 || value.includes("\n") || label.length > 26;
      const border = "border-bottom:1px solid #e3e3e9;vertical-align:top";
      const key = "color:#515160;font-size:14px;line-height:1.5;" + wrap;
      const data = "color:#17171f;font-size:15px;line-height:1.5;font-weight:500;" + wrap;
      return long ? `<tr><td colspan="2" style="${border};padding:12px 0">
        <div style="${key};margin-bottom:5px">${escape(label)}</div><div style="${data}">${escape(value)}</div></td></tr>`
        : `<tr><td width="38%" style="${border};${key};width:38%;padding:11px 9px 11px 0">${escape(label)}</td>
          <td width="62%" style="${border};${data};width:62%;padding:11px 0;text-align:right">${escape(value)}</td></tr>`;
    }).join("");
    return `<h2 style="margin:26px 0 5px;color:#15141c;font-size:19px;line-height:1.35;letter-spacing:-.45px">
      <span style="${mono};color:#6141b2;background-color:#ede8ff;padding:4px 8px;border-radius:20px;vertical-align:2px">${String(index+1).padStart(2, "0")}</span>&nbsp; ${escape(heading)}</h2>
      <table ${table}>${rows}</table>`;
  }).join("");
  const accent = pending ? "#ffdf92" : "#bafb36";
  const footer = team
    ? "Aviso interno de BryanF Design. Conserva los datos del cliente en el equipo."
    : "Puedes responder a este correo o escribirme directamente.";
  lines.push("", footer);
  if (!team) lines.push(CARD.fullName, CARD.email, "WhatsApp · " + CARD.phoneLabel + " · " + CARD.whatsapp);
  const html = `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${escape(title)} · BryanF Design</title></head>
<body style="margin:0;padding:0;background-color:#f0f0f4;font-family:Arial,Helvetica,sans-serif;color:#16161d">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(title)} · ${escape(summary)}${folio ? " · " + escape(folio) : ""}</div>
<table ${table}><tr><td align="center" style="padding:18px 9px 26px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<div style="max-width:600px;margin:0 auto;text-align:left;font-family:Arial,Helvetica,sans-serif">
<table ${table}>
<tr><td bgcolor="#111116" style="background-color:#111116;border-radius:22px 22px 0 0;padding:18px 6% 25px">
  <table ${table}><tr>
    <td style="width:58%;padding-bottom:16px"><img alt="BryanF Design" src="${CARD.website}/img/brand/logo-light.png" width="122" height="43" style="display:block;color:white;font:bold 15px Arial;max-width:100%;height:auto;border:0"></td>
    <td align="right" style="padding-bottom:12px"><img alt="" src="${CARD.website}/img/brand/firma/v03/orbita.png" width="94" height="79" style="display:block;max-width:100%;height:auto;border:0"></td>
  </tr></table>
  <div style="height:1px;line-height:1px;background-color:#41414b;font-size:1px">&nbsp;</div>
  <h1 style="font-family:Arial,Helvetica,sans-serif;color:#fff;font-size:25px;line-height:1.16;letter-spacing:-.8px;margin:22px 0 7px">${escape(title)}</h1>
  <div style="font:italic 32px/1.14 Georgia,'Times New Roman',serif;letter-spacing:-.55px;color:${accent};${wrap}">${escape(summary)}</div>
  ${folio ? `<p style="margin:16px 0 0;${mono};letter-spacing:.45px;color:#e3d9ff">Folio &nbsp;${escape(folio)}</p>` : ""}
</td></tr>
<tr><td bgcolor="${pending ? "#fff2d5" : "#eee9ff"}" style="padding:20px 6%;border-bottom:1px dashed ${pending ? "#a47932" : "#9b8fbe"}">
  <p style="margin:0 0 6px;${mono};color:${pending ? "#6e4208" : "#503498"}">${team ? "Para el equipo" : pending ? "Revisión bancaria" : "Siguiente paso"}</p>
  <p style="margin:0;color:#24212d;font-size:15px;line-height:1.55;${wrap}">${escape(next)}</p>
  ${link ? `<p style="margin:16px 0 0"><a href="${escape(link.href)}" style="display:inline-block;padding:15px 21px;background-color:#bafb36;border:1px solid #8ea94b;border-radius:32px;color:#101015;text-decoration:none;font:bold 15px/1.3 Arial,sans-serif">${escape(link.text)} &nbsp; &rarr;</a></p>` : ""}
</td></tr>
<tr><td bgcolor="#ffffff" style="background-color:#fff;padding:1px 6% 24px">${details}</td></tr>
<tr><td bgcolor="#16161c" style="padding:23px 6% 25px;background-color:#16161c;color:#f8f8fa;border-radius:0 0 22px 22px">
  <p style="margin:0 0 8px;${mono};color:#d5c8ff">${team ? "Aviso del estudio" : "Contacto directo"}</p>
  ${!team ? '<p style="margin:0 0 8px;font:italic 27px/1.15 Georgia,serif;color:#bafb36">Bryan F.</p>' : ""}
  <p style="margin:0;color:#f6f6f3;font-size:14px;line-height:1.55">${footer}</p>
  ${!team ? `<p style="margin:10px 0 0;font-size:15px;line-height:1.65;${wrap}">
    <a href="${CARD.whatsapp}" style="color:#bafb36;font-weight:bold;text-decoration:underline">WhatsApp · ${CARD.phoneLabel}</a><br>
    <a href="mailto:${CARD.email}" style="color:#ffffff;text-decoration:underline">${CARD.email}</a></p>` : ""}
</td></tr>
</table></div>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return { html, text: lines.join("\n") };
}
