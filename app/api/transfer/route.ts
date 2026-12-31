import { NextResponse, type NextRequest } from "next/server";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests, unavailable } from "@/lib/api-guard";
import { checkout } from "@/lib/checkout";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbidden();
  const window = rateLimit(`transfer:${getClientIp(req)}`, { limit: 5, windowMs: 10 * 60_000 });
  if (!window.ok) return tooManyRequests(window.retryAfter);
  const body = await readJson(req, 2048);
  if (body instanceof NextResponse) return body;
  const quote = checkout(body);
  if (!quote || quote.currency !== "MXN") return NextResponse.json({ error: "Cotización no válida." }, { status: 400 });
  // Recuperar solo la cotización del brief sin consultar ni exponer la cuenta.
  if (body.summaryOnly === true) {
    const { concepto, modalidad, projectTotal, payable } = quote;
    return NextResponse.json({ concepto, modalidad, projectTotal, payable }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const raw = process.env.BFD_TRANSFER_DETAILS;
  if (!raw || process.env.VERCEL_ENV === "preview") return unavailable();
  try {
    const { banco, titular, cuenta, clabe, swift } = JSON.parse(raw);
    if (![banco, titular, cuenta, clabe, swift].every((v) => typeof v === "string" && v.trim())
        || !/^\d{18}$/.test(clabe)) return unavailable();
    return NextResponse.json({ banco, titular, cuenta, clabe, swift }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return unavailable();
  }
}
