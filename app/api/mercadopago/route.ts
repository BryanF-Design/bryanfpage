import { NextRequest, NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests, unavailable } from "@/lib/api-guard";
import { randomUUID } from "node:crypto";
import { getUsdMxnRate, usdToMxn } from "@/lib/currency";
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

    const { ok } = rateLimit(`mercadopago:${getClientIp(req)}`, {
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
    if (!ok) return tooManyRequests();

    const body = await readJson(req);
    if (body instanceof NextResponse) return body;
    const quote = checkout(body);
    if (!quote) return NextResponse.json({ error: "Revisa tu cotización y vuelve a intentarlo." }, { status: 400 });
    if (!process.env.MP_ACCESS_TOKEN) return unavailable();
    const { payable, modalidad, currency, descripcion } = quote;
    const siteUrl = getSiteUrl();

    const client = new MercadoPagoConfig({
      accessToken: process.env.MP_ACCESS_TOKEN,
    });
    const preference = new Preference(client);

    const externalReference = "bf-" + randomUUID();

    const createPreference = (unitPrice: number, currencyId: "MXN" | "USD") =>
      preference.create({
        body: {
          items: [
            {
              id: "bryanf-servicio",
              title: descripcion,
              quantity: 1,
              unit_price: unitPrice,
              currency_id: currencyId,
            },
          ],
          back_urls: {
            // value/currency: /gracias registra la compra en GA4 (purchase);
            // Mercado Pago agrega payment_id y external_reference al volver.
            success: `${siteUrl}/gracias?status=success&provider=mercadopago&value=${unitPrice}&currency=${currencyId}`,
            failure: `${siteUrl}/gracias?status=failure&provider=mercadopago`,
            pending: `${siteUrl}/gracias?status=pending&provider=mercadopago`,
          },
          auto_return: "approved",
          // El webhook confirma el pago del lado del servidor (idempotencia +
          // correo). external_reference correlaciona la preferencia con el pago.
          notification_url: `${siteUrl}/api/mercadopago-webhook`,
          external_reference: externalReference,
          metadata: {
            modalidad, concepto: quote.concepto, moneda: currencyId,
            total_proyecto: currencyId === currency ? quote.projectTotal
              : usdToMxn(quote.projectTotal, getUsdMxnRate(process.env.USD_MXN_RATE)),
          },
        },
      });

    // USD solo funciona en cuentas de países que lo permiten; si Mercado Pago
    // lo rechaza, se cobra el equivalente redondeado en MXN — el flujo de
    // pago nunca se rompe por la moneda elegida.
    let chargedCurrency: "MXN" | "USD" = currency;
    let chargedAmount = payable;
    let result;
    if (currency === "USD") {
      try {
        result = await createPreference(payable, "USD");
      } catch {
        chargedCurrency = "MXN";
        chargedAmount = usdToMxn(payable, getUsdMxnRate(process.env.USD_MXN_RATE));
        result = await createPreference(chargedAmount, "MXN");
      }
    } else {
      result = await createPreference(payable, "MXN");
    }

    return NextResponse.json({
      preferenceId: result.id,
      // externalReference: el configurador lo usa para "Verificar pago".
      externalReference,
      initPoint: result.init_point || result.sandbox_init_point || "",
      amount: chargedAmount,
      currency: chargedCurrency,
    });
  } catch (error) {
    console.error("Mercado Pago error:");
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con Mercado Pago. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
