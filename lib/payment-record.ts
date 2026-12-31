import Stripe from "stripe";
import { isCurrency } from "./currency";
import { makeFolio, mercadoMethod, type OrderConfirmation } from "./notify";

export type Provider = OrderConfirmation["provider"];
type State = "paid" | "pending" | "failed" | "not_found";
export type PaymentRecord = {
  state: State;
  amount?: number;
  currency?: string;
  paymentId?: string;
  // Los campos de la operación completa son privados. Nunca devolver este objeto al navegador.
  order?: OrderConfirmation;
};

export function validReference(provider: unknown, ref: string): provider is Provider {
  if (provider === "stripe") return /^cs_(test|live)_[a-zA-Z0-9]{10,180}$/.test(ref);
  return provider === "mercadopago" && /^bf-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(ref);
}

export function publicStatus({ state, amount, currency, paymentId, order }: PaymentRecord) {
  return { state, amount, currency, paymentId, folio: order ? makeFolio(order.reference) : undefined };
}

function validCharge(amount: number | undefined, currency?: string): amount is number {
  return typeof amount === "number" && Number.isFinite(amount) && amount > 0 && isCurrency(currency);
}

export function stripeRecord(session: Stripe.Checkout.Session): PaymentRecord {
  if (!session.id || session.metadata?.flow !== "fast-track") return { state: "not_found" };
  const amount = session.amount_total != null ? session.amount_total / 100 : undefined;
  const currency = session.currency?.toUpperCase();
  if (session.payment_status !== "paid") {
    return { state: session.status === "expired" ? "failed" : "pending", amount, currency };
  }
  if (!currency || !validCharge(amount, currency)) return { state: "not_found" };
  return { state: "paid", amount, currency, order: {
    provider: "stripe", amount, currency, reference: session.id,
    providerId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
    customerEmail: session.customer_details?.email || session.customer_email,
    customerName: session.customer_details?.name,
    customerPhone: session.customer_details?.phone,
    description: session.metadata.concepto || "Proyecto web",
    modalidad: session.metadata.modalidad,
    projectTotal: Number(session.metadata.montoProyecto) || undefined,
  } };
}

type MarketPayment = {
  id?: number | string;
  external_reference?: string;
  status?: string;
  currency_id?: string;
  transaction_amount?: number;
  date_approved?: string;
  description?: string;
  payment_method_id?: string;
  payment_type_id?: string;
  metadata?: Record<string, unknown>;
  payer?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: { area_code?: string; number?: string };
  };
};

export function mercadoRecord(payment: MarketPayment): PaymentRecord {
  if (!validReference("mercadopago", payment.external_reference ?? "")) return { state: "not_found" };
  const amount = payment.transaction_amount;
  const currency = payment.currency_id?.toUpperCase();
  const paymentId = payment.id != null ? String(payment.id) : undefined;
  if (payment.status !== "approved") {
    const pending = ["pending", "in_process", "authorized"].includes(payment.status ?? "");
    return { state: pending ? "pending" : "failed", amount, currency, paymentId };
  }
  if (!paymentId || !/^\d{1,24}$/.test(paymentId) || !currency || !validCharge(amount, currency)) {
    return { state: "not_found" };
  }
  const payer = payment.payer;
  const phone = payer?.phone;
  return { state: "paid", amount, currency, paymentId, order: {
    provider: "mercadopago", amount, currency, reference: paymentId, providerId: paymentId,
    customerName: [payer?.first_name, payer?.last_name].filter(Boolean).join(" "),
    customerEmail: payer?.email,
    customerPhone: phone?.number ? [phone.area_code, phone.number].filter(Boolean).join(" ") : null,
    method: mercadoMethod(payment.payment_type_id, payment.payment_method_id),
    description: String(payment.metadata?.concepto || payment.description || "Proyecto web"),
    modalidad: payment.metadata?.modalidad?.toString(),
    projectTotal: payment.metadata?.moneda === currency ? Number(payment.metadata?.total_proyecto) || undefined : undefined,
    paidAt: payment.date_approved,
  } };
}

// La página de regreso y el brief contrastan la referencia con el proveedor.
// Solo los webhooks originan comprobantes. Una consulta de estado no envía correo.
export async function lookupPayment(provider: Provider, ref: string): Promise<PaymentRecord> {
  if (process.env.VERCEL_ENV === "preview" || !validReference(provider, ref)) return { state: "not_found" };
  if (provider === "stripe") {
    if (!process.env.STRIPE_SECRET) throw Error("not_configured");
    const stripe = new Stripe(process.env.STRIPE_SECRET, { timeout: 9000, maxNetworkRetries: 0 });
    const session = await stripe.checkout.sessions.retrieve(ref);
    return session.id === ref ? stripeRecord(session) : { state: "not_found" };
  }

  if (!process.env.MP_ACCESS_TOKEN) throw Error("not_configured");
  const url = "https://api.mercadopago.com/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(ref);
  const res = await fetch(url, {
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(9000),
    headers: { Authorization: "Bearer " + process.env.MP_ACCESS_TOKEN },
  });
  if (!res.ok) throw Error("provider_error");
  const data = await res.json() as { results?: MarketPayment[] };
  const payments = (data.results ?? []).filter(item => item.external_reference === ref);
  const latest = payments.find(item => item.status === "approved") || payments[0];
  return latest ? mercadoRecord(latest) : { state: "not_found" };
}
