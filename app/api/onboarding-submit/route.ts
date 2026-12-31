import { NextRequest, NextResponse } from "next/server";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests } from "@/lib/api-guard";

import { sendMail, notificationEmails } from "@/lib/mailer";

export const runtime = "nodejs";

const FIELD_MAX = 500;
const LONG_FIELD_MAX = 4000;
const LONG_FIELDS = new Set(["projectBrief", "references"]);
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

function clampField(value: unknown, key: string) {
  const max = LONG_FIELDS.has(key) ? LONG_FIELD_MAX : FIELD_MAX;
  return String(value ?? "").trim().slice(0, max);
}

function formatMoney(value: unknown) {
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  } catch {
    return `${value || 0} MXN`;
  }
}

function escapeHtml(text: unknown) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  try {
    if (!isSameOrigin(req)) return forbidden();

    const { ok } = rateLimit(`onboarding-submit:${getClientIp(req)}`, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!ok) return tooManyRequests();

    const body = await readJson(req, 4 * 1024 * 1024);
    if (body instanceof NextResponse) return body;

    const rawForm =
      body.form && typeof body.form === "object"
        ? (body.form as Record<string, unknown>)
        : {};
    const form = Object.fromEntries(
      Object.entries(rawForm).filter(([, v]) => typeof v === "string").map(([k, v]) => [k, clampField(v, k)])
    ) as Record<string, string>;
    const action = "Briefing del cliente";
    const totals =
      body.totals && typeof body.totals === "object"
        ? (body.totals as Record<string, unknown>)
        : {};
    const summaryItems = Array.isArray(body.summaryItems)
      ? (body.summaryItems as Array<Record<string, unknown>>).slice(0, 30).filter(i => i && typeof i === "object")
      : [];
    const payment =
      body.payment && typeof body.payment === "object"
        ? (body.payment as Record<string, unknown>)
        : {};
    const coupon =
      body.coupon && typeof body.coupon === "object"
        ? (body.coupon as Record<string, unknown>)
        : {};
    const attachments = Array.isArray(body.attachments)
      ? (body.attachments as Array<Record<string, unknown>>).slice(0, 5)
      : [];

    const requiredFields = ["fullName", "businessName", "contactPhone"];
    const missing = requiredFields.filter(
      (field) => !String(form[field] || "").trim()
    );
    if (missing.length) {
      return NextResponse.json(
        { error: "Faltan datos de contacto." },
        { status: 400 }
      );
    }
    if (form.contactEmail && !EMAIL_RE.test(form.contactEmail)) {
      return NextResponse.json(
        { error: "Correo no válido." },
        { status: 400 }
      );
    }

    const internalRecipients = notificationEmails();

    const summaryHtml = summaryItems
      .map(
        (item) =>
          `<li><strong>${escapeHtml(
            item.source || "Módulo"
          )}</strong> - ${formatMoney(item.price || 0)}</li>`
      )
      .join("");

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:720px;margin:0 auto;color:#171717;">
        <h2 style="margin:0 0 12px;">Nuevo onboarding de proyecto</h2>
        <p style="margin:0 0 16px;">Información del cliente. Confirma el pago con el proveedor antes de comenzar.</p>
        <h3 style="margin:18px 0 8px;">Acción solicitada</h3>
        <p style="margin:0 0 8px;"><strong>${escapeHtml(action)}</strong></p>
        <h3 style="margin:18px 0 8px;">Datos de contacto</h3>
        <ul style="margin:0 0 14px;padding-left:18px;">
          <li><strong>Nombre:</strong> ${escapeHtml(form.fullName)}</li>
          <li><strong>Negocio:</strong> ${escapeHtml(form.businessName)}</li>
          <li><strong>WhatsApp:</strong> ${escapeHtml(form.contactPhone)}</li>
          <li><strong>Correo:</strong> ${escapeHtml(form.contactEmail || "No compartido")}</li>
          <li><strong>Contacto secundario:</strong> ${escapeHtml(form.secondaryContact || "No compartido")}</li>
        </ul>
        <h3 style="margin:18px 0 8px;">Proyecto</h3>
        <ul style="margin:0 0 14px;padding-left:18px;">
          <li><strong>Productos/servicios:</strong> ${escapeHtml(form.services || "No especificado")}</li>
          <li><strong>Descripción:</strong> ${escapeHtml(form.projectBrief || "No especificado")}</li>
          <li><strong>Objetivos:</strong> ${escapeHtml(form.mainGoal || "No especificado")}</li>
          <li><strong>Referencias:</strong> ${escapeHtml(form.references || "No especificado")}</li>
        </ul>
        <h3 style="margin:18px 0 8px;">Cotización declarada por el cliente</h3>
        <ul style="margin:0 0 14px;padding-left:18px;">
          <li><strong>Total proyecto:</strong> ${formatMoney(totals.projectTotal || 0)}</li>
          <li><strong>Pago ahora:</strong> ${formatMoney(totals.payableNow || 0)}</li>
          <li><strong>Método:</strong> ${escapeHtml(payment.method || "pendiente")}</li>
          <li><strong>Estado reportado:</strong> ${escapeHtml(payment.status || "No indicado; verificar con el proveedor")}</li>
          <li><strong>Cupón:</strong> ${escapeHtml(coupon.code || "Sin cupón")}</li>
        </ul>
        <h3 style="margin:18px 0 8px;">Servicios seleccionados</h3>
        <ul style="margin:0 0 14px;padding-left:18px;">${summaryHtml || "<li>Sin extras</li>"}</ul>
      </div>
    `;

    // El formulario público no adjunta archivos. Para los clientes que
    // envían material sólo se aceptan PDF, JPEG, PNG y WebP identificables.
    const files = [];
    for (const file of attachments) {
      if (!file || typeof file.base64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(file.base64)) {
        return NextResponse.json({ error: "Adjunto inválido." }, { status: 400 });
      }
      const bytes = Buffer.from(file.base64, "base64");
      const type = bytes.subarray(0, 5).toString() === "%PDF-" ? "pdf"
        : bytes.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpg"
        : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
        : bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
      if (!type || bytes.length > MAX_ATTACHMENT_BYTES) {
        return NextResponse.json({ error: "Usa un PDF, JPG, PNG o WebP de hasta 3 MB." }, { status: 400 });
      }
      files.push({
        filename: "brief-" + (files.length + 1) + "." + type,
        content: file.base64,
        type: type === "pdf" ? "application/pdf" : type === "jpg" ? "image/jpeg" : "image/" + type,
      });
    }
    const result = await sendMail({
      to: internalRecipients, html,
      subject: "Briefing BryanF Design · " + form.businessName.replace(/[\r\n]/g, " ").slice(0, 90),
      attachments: files,
      replyTo: form.contactEmail || undefined,
    });
    if (!result.ok) {
      return NextResponse.json(
        { error: "No se pudo enviar el briefing. Intenta de nuevo o escríbenos por WhatsApp." },
        { status: 502 }
      );
    }

    if (form.contactEmail) {
      const customerHtml = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:720px;margin:0 auto;color:#171717;">
          <h2 style="margin:0 0 12px;">Recibimos el brief de ${escapeHtml(form.businessName)}</h2>
          <p style="margin:0 0 16px;">Te enviamos una copia para que tengas a la mano la información que compartiste.</p>
          <h3>Datos del proyecto</h3>
          <ul>
            <li><strong>Nombre:</strong> ${escapeHtml(form.fullName)}</li>
            <li><strong>Negocio:</strong> ${escapeHtml(form.businessName)}</li>
            <li><strong>WhatsApp:</strong> ${escapeHtml(form.contactPhone)}</li>
            <li><strong>Correo:</strong> ${escapeHtml(form.contactEmail)}</li>
            <li><strong>Servicios:</strong> ${escapeHtml(form.services || "No especificado")}</li>
            <li><strong>Descripción:</strong> ${escapeHtml(form.projectBrief || "No especificado")}</li>
            <li><strong>Objetivos:</strong> ${escapeHtml(form.mainGoal || "No especificado")}</li>
            <li><strong>Referencias:</strong> ${escapeHtml(form.references || "No especificado")}</li>
          </ul>
          ${payment.method ? `<h3>Pago reportado</h3><p>${escapeHtml(payment.method)} · ${formatMoney(totals.payableNow || 0)} · ${escapeHtml(payment.status || "pendiente de revisión")}. Esta copia no confirma el pago.</p>` : ""}
          <p>Gracias por confiar en BryanF Design. Te contactaré para revisar los siguientes pasos.</p>
        </div>`;
      const customerResult = await sendMail({
        to: form.contactEmail,
        html: customerHtml,
        subject: "Copia de tu brief · BryanF Design",
      });
      if (!customerResult.ok) {
        return NextResponse.json({ error: "Recibimos el brief, pero no pudimos enviarte la copia. Escríbenos por WhatsApp." }, { status: 502 });
      }
    }

    return NextResponse.json({ ok: true, customerCopy: Boolean(form.contactEmail) });
  } catch (error) {
    console.error("Onboarding submit error:");
    return NextResponse.json(
      { error: "No se pudo enviar el briefing. Intenta de nuevo o escríbenos por WhatsApp." },
      { status: 500 }
    );
  }
}
