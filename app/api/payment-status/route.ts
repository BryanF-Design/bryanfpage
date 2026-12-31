import { NextRequest, NextResponse } from "next/server";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests } from "@/lib/api-guard";
import { lookupPayment, publicStatus, validReference } from "@/lib/payment-record";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  if (!isSameOrigin(req)) return forbidden();
  const { ok } = rateLimit(`payment-status:${getClientIp(req)}`, { limit: 20, windowMs: 5 * 60 * 1000 });
  if (!ok) return tooManyRequests();

  const body = await readJson(req);
  if (body instanceof NextResponse) return body;
  const ref = typeof body.ref === "string" ? body.ref : "";
  if (!validReference(body.provider, ref)) {
    return NextResponse.json({ error: "invalid_ref" }, { status: 400 });
  }
  try {
    const payment = await lookupPayment(body.provider, ref);
    return NextResponse.json(publicStatus(payment), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "not_configured") {
      return NextResponse.json({ error: "not_configured" }, { status: 503 });
    }
    return NextResponse.json({ error: "lookup_failed" }, { status: 502 });
  }
}
