import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests, unavailable } from "@/lib/api-guard";
import { checkout } from "@/lib/checkout";
import { getSiteUrl } from "@/lib/site-url";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  try {
    if (!isSameOrigin(req)) return forbidden();

    const { ok } = rateLimit(`stripe-checkout:${getClientIp(req)}`, {
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
    if (!ok) return tooManyRequests();

    const body = await readJson(req);
    if (body instanceof NextResponse) return body;
    const quote = checkout(body);
    if (!quote) return NextResponse.json({ error: "Revisa tu cotización y vuelve a intentarlo." }, { status: 400 });
    if (!process.env.STRIPE_SECRET) return unavailable();
    const { selection, projectTotal, payable, modalidad, currency, descripcion } = quote;
    const siteUrl = getSiteUrl();

    const stripe = new Stripe(process.env.STRIPE_SECRET);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      phone_number_collection: { enabled: true },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: payable * 100,
            product_data: { name: descripcion },
          },
        },
      ],
      metadata: {
        concepto: quote.concepto,
        modalidad,
        montoProyecto: String(projectTotal),
        montoCliente: String(projectTotal),
        moneda: currency,
        plan: selection.planId,
        modules: selection.moduleIds.join(","),
        sections: String(selection.sections),
        flow: "fast-track",
      },
      // value/currency/session_id: /gracias registra la compra en GA4 (purchase).
      // {CHECKOUT_SESSION_ID} lo sustituye Stripe al redirigir.
      success_url: `${siteUrl}/gracias?status=success&provider=stripe&value=${payable}&currency=${currency}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/gracias?status=cancel&provider=stripe`,
    });

    // sessionId: el configurador lo usa para "Verificar pago" (/api/payment-status).
    return NextResponse.json({ checkoutUrl: session.url, sessionId: session.id, amount: payable, currency });
  } catch (error) {
    console.error("Stripe checkout error:");
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con tarjeta. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
