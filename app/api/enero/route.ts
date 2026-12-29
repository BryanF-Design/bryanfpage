import { NextResponse, type NextRequest } from "next/server";
import { getClientIp, isSameOrigin, rateLimit, readJson } from "@/lib/api-guard";
import { eligiblePlan, januaryQuote, januaryWindow } from "@/lib/january-offer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function respond(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      "CDN-Cache-Control": "no-store",
      "Vercel-CDN-Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

// El cliente no decide la fecha ni suministra precios. Solo se muestra la ventana vigente.
export function GET(req: NextRequest) {
  if (req.nextUrl.search) return respond(null, 400);
  return respond(januaryWindow(Date.now()));
}

// Operación sin efectos externos. La recepción del mensaje en el chat del estudio formaliza la solicitud.
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req) || req.nextUrl.search || process.env.VERCEL_ENV === "preview") return respond(null, 403);
  const budget = rateLimit("enero-quote:" + getClientIp(req), { limit: 12, windowMs: 60_000 });
  if (!budget.ok) {
    const response = respond(null, 429);
    response.headers.set("Retry-After", String(budget.retryAfter));
    return response;
  }
  const body = await readJson(req, 128);
  if (body instanceof NextResponse) return respond(null, body.status);
  if (Object.keys(body).length !== 1 || !eligiblePlan(body.plan)) return respond(null, 400);
  // Validar después de leer el cuerpo para que una petición lenta no prolongue la vigencia.
  const quote = januaryQuote(body.plan, Date.now());
  return quote ? respond(quote) : respond(null, 410);
}
