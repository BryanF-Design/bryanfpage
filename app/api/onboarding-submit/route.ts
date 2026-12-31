import { NextRequest, NextResponse } from "next/server";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests } from "@/lib/api-guard";
import { parseBrief, sendBrief } from "@/lib/brief";

export const runtime = "nodejs";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  if (!isSameOrigin(req)) return forbidden();
  const budget = rateLimit(`onboarding-submit:${getClientIp(req)}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!budget.ok) return tooManyRequests(budget.retryAfter);
  // 3 MiB en base64, más el formulario. Por debajo del límite de Vercel.
  const body = await readJson(req, 4_400_000);
  if (body instanceof NextResponse) return body;
  const result = parseBrief(body);
  if (!result.brief) return NextResponse.json({ error: result.error }, { status: 400 });
  try {
    const delivery = await sendBrief(result.brief);
    if (delivery.ok) return NextResponse.json(delivery, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    console.error("No se pudo completar el envío del brief.");
  }
  return NextResponse.json({ error: "No se pudo confirmar el envío. Reintenta o escríbenos por WhatsApp." }, { status: 502 });
}
