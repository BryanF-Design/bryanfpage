import { getSiteUrl } from "./site-url";
import { notificationEmails, senderEmail, validEmail } from "./mailer";
import { deliver, modeLabel, money, renderNotice, thanks, type Rows } from "./notice";

export interface OrderConfirmation {
  provider: "stripe" | "mercadopago";
  amount: number;
  currency: string;
  /** ID de la sesión de Stripe o del pago de Mercado Pago. Nunca se publica la sesión. */
  reference: string;
  providerId?: string | null;
  description?: string;
  method?: string;
  customerEmail?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  modalidad?: string | null;
  projectTotal?: number;
  paidAt?: string;
}

export function makeFolio(reference: string) {
  return "BF-" + reference.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
}

export function mercadoMethod(type?: string, method?: string) {
  const labels = new Map([
    ["credit_card", "Tarjeta de crédito"], ["debit_card", "Tarjeta de débito"],
    ["prepaid_card", "Tarjeta de prepago"], ["bank_transfer", "Transferencia bancaria"],
    ["account_money", "Saldo"], ["ticket", "Pago en efectivo"],
  ]);
  return ["Mercado Pago", labels.get(type ?? ""), method?.replaceAll("_", " ").toUpperCase()]
    .filter(Boolean).join(" · ");
}

export async function sendOrderConfirmation(order: OrderConfirmation) {
  const folio = makeFolio(order.reference);
  const amount = money(order.amount, order.currency);
  const provider = order.provider === "stripe" ? "Tarjeta · Stripe" : "Mercado Pago";
  const email = order.customerEmail?.trim();
  const hasEmail = Boolean(email && validEmail(email));
  const total = order.projectTotal;
  const payment: Rows = [
    ["Importe cobrado", amount],
    ["Método", order.method || provider],
    ["Modalidad", modeLabel(order.modalidad)],
    ["Concepto", order.description || "Proyecto web"],
    ["Total cotizado", total && total >= order.amount ? money(total, order.currency) : undefined],
    ["Saldo del proyecto", total && total >= order.amount ? money(total - order.amount, order.currency) : undefined],
    ["Confirmación · CDMX", order.paidAt && Number.isFinite(Date.parse(order.paidAt))
      ? new Date(order.paidAt).toLocaleString("es-MX", { timeZone: "America/Mexico_City", dateStyle: "medium", timeStyle: "short" })
      : undefined],
    ["Referencia del proveedor", order.providerId],
  ];
  const contact: Rows = [
    ["Nombre", order.customerName || "No proporcionado por la pasarela"],
    ["Correo", hasEmail ? email : "Sin correo válido. Contactar al cliente para compartir su comprobante."],
    ["Teléfono", order.customerPhone || "No proporcionado por la pasarela"],
  ];
  const key = order.provider + ":" + order.reference;
  const params = new URLSearchParams({ provider: order.provider, folio });
  const internal = renderNotice({
    team: true, title: "Pago confirmado", summary: amount, folio, sections: [["Pago recibido", payment], ["Cliente", contact]],
    next: "Registra este pago una sola vez en el panel. Usa el folio para relacionarlo con el brief del cliente.",
  });
  const messages = notificationEmails().map(to => deliver(key + ":team", {
    to, subject: `Pago confirmado · ${folio} · ${amount}`, ...internal, replyTo: hasEmail ? email : undefined,
  }));
  if (email && hasEmail) {
    const receipt = renderNotice({
      title: "Recibimos tu pago", summary: amount, folio, sections: [["Tu comprobante", payment], ["Tus datos", contact]],
      next: thanks(order.customerName) + " Me alegra que trabajemos juntos. Cuéntame tu idea en el brief. Si necesitas una pausa, puedes retomarlo durante 7 días en el mismo navegador con el guardado activo. Si ya lo enviaste, conserva tu comprobante.",
      link: { text: "Abrir mi brief", href: getSiteUrl() + "/gracias?" + params + "#briefing" },
    });
    messages.push(deliver(key + ":customer", {
      to: email, subject: `Tu comprobante · ${folio} · BryanF Design`, ...receipt, replyTo: senderEmail(),
    }));
  }
  const results = await Promise.all(messages);
  return {
    folio,
    ok: results.length > 0 && results.every(r => r.ok),
    duplicate: results.every(r => r.duplicate),
  };
}
