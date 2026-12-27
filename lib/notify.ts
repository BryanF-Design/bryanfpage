/**
 * NOTIFICACIONES DE PEDIDO (correo transaccional).
 *
 * Se usa desde los webhooks de pago cuando una transacción se confirma del lado
 * del servidor: avisa al equipo (venta nueva) y, si tenemos el correo del
 * cliente, le manda su comprobante con folio y próximos pasos.
 *
 * El folio se deriva de la referencia del pago (id de sesión/pago), así que es
 * estable: si el webhook se reintrega, el mismo pago produce el mismo folio.
 */

import { getSiteUrl } from "./site-url";

import { notificationEmail, sendMail } from "./mailer";

export interface OrderConfirmation {
  provider: "stripe" | "mercadopago";
  /** Monto cobrado ahora, en la moneda de `currency`. */
  amount: number;
  currency: string;
  /** Referencia del proveedor (checkout session id / payment id). */
  reference: string;
  description?: string;
  customerEmail?: string | null;
  customerName?: string | null;
  modalidad?: string | null;
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(currency === "USD" ? "en-US" : "es-MX", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  } catch {
    return `${amount} ${currency}`;
  }
}

function escapeHtml(text: unknown) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Folio estable a partir de la referencia del proveedor. */
export function makeFolio(reference: string): string {
  const tail = reference.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  return `BF-${tail || Date.now().toString(36).toUpperCase()}`;
}

function sendEmail(to: string, subject: string, html: string) {
  return sendMail({ to, subject, html });
}

const PROVIDER_LABEL: Record<OrderConfirmation["provider"], string> = {
  stripe: "Tarjeta (Stripe)",
  mercadopago: "Mercado Pago",
};

/**
 * Envía el aviso interno (siempre) y, si hay correo del cliente, su comprobante.
 * No lanza: devuelve el estado para que el webhook responda 200 igualmente.
 */
export async function sendOrderConfirmation(
  order: OrderConfirmation
): Promise<{ folio: string; internal: boolean; customer: boolean }> {
  const folio = makeFolio(order.reference);
  const amount = formatMoney(order.amount, order.currency);
  const method = PROVIDER_LABEL[order.provider];
  const brief = `${getSiteUrl()}/gracias`;

  const internalHtml = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#171717;">
      <h2 style="margin:0 0 8px;">Pago confirmado ✅</h2>
      <p style="margin:0 0 16px;">Se confirmó un pago desde el cotizador.</p>
      <ul style="margin:0 0 14px;padding-left:18px;">
        <li><strong>Folio:</strong> ${folio}</li>
        <li><strong>Monto cobrado:</strong> ${amount}</li>
        <li><strong>Método:</strong> ${escapeHtml(method)}</li>
        <li><strong>Modalidad:</strong> ${escapeHtml(order.modalidad || "Sin dato")}</li>
        <li><strong>Concepto:</strong> ${escapeHtml(order.description || "Proyecto web")}</li>
        <li><strong>Cliente:</strong> ${escapeHtml(order.customerName || "Sin dato")} ${
    order.customerEmail ? `(${escapeHtml(order.customerEmail)})` : ""
  }</li>
        <li><strong>Referencia:</strong> ${escapeHtml(order.reference)}</li>
      </ul>
    </div>`;

  const internalRes = await sendEmail(
    notificationEmail(),
    `Pago confirmado ${folio} · ${amount}`,
    internalHtml
  );

  let customerOk = false;
  if (order.customerEmail) {
    const customerHtml = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#171717;">
        <h2 style="margin:0 0 8px;">¡Gracias por tu compra!</h2>
        <p style="margin:0 0 16px;">Recibimos tu pago. Este es tu comprobante.</p>
        <ul style="margin:0 0 14px;padding-left:18px;">
          <li><strong>Folio:</strong> ${folio}</li>
          <li><strong>Monto pagado:</strong> ${amount}</li>
          <li><strong>Concepto:</strong> ${escapeHtml(order.description || "Proyecto web")}</li>
        </ul>
        <p style="margin:0 0 16px;">Siguiente paso: completa tu briefing para arrancar tu
          proyecto en <a href="${brief}" style="color:#5b8a00;">${brief}</a>.</p>
        <p style="margin:0;color:#666;">¿Dudas? Escríbenos por WhatsApp al +52 56 6301 2505.</p>
      </div>`;
    const customerRes = await sendEmail(
      order.customerEmail,
      `Tu comprobante ${folio} · BryanF Design`,
      customerHtml
    );
    customerOk = customerRes.ok;
  }

  return { folio, internal: internalRes.ok, customer: customerOk };
}
