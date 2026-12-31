import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { readText, unavailable } from "@/lib/api-guard";

import { stripeRecord } from "@/lib/payment-record";
import { sendOrderConfirmation } from "@/lib/notify";

export const runtime = "nodejs";
// El cuerpo crudo es obligatorio para verificar la firma de Stripe: nada de
// caché ni de parseo previo.
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeKey = process.env.STRIPE_SECRET;
  if (!secret || !stripeKey) {
    return unavailable();
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Sin firma" }, { status: 400 });

  const raw = await readText(req, 524_288);
  if (raw instanceof NextResponse) return raw;
  const stripe = new Stripe(stripeKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (err) {
    // Firma inválida: nunca reintentar ni procesar.
    console.error("Stripe webhook signature error:");
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return NextResponse.json({ received: true, ignored: true });
  }
  const { order } = stripeRecord(event.data.object);
  if (!order) return NextResponse.json({ received: true, ignored: true });

  // Un mismo checkout puede producir dos eventos distintos. Reintentar solo
  // los destinatarios pendientes, sin confirmar al proveedor antes de tiempo.
  if (Number.isFinite(event.created)) order.paidAt = new Date(event.created * 1000).toISOString();
  const result = await sendOrderConfirmation(order);
  if (!result.ok) return unavailable();
  return NextResponse.json({ received: true, duplicate: result.duplicate });
}
