import { checkRateLimit } from "@vercel/firewall";
import { NextRequest, NextResponse } from "next/server";
import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson } from "@/lib/api-guard";
import { buildSystemPrompt } from "@/lib/beth-prompt";
import { parseChat } from "@/lib/beth-protocol";
import { LOCALE_META } from "@/lib/i18n/locales";

export const runtime = "nodejs";
const minute = 60_000;
const model = "gpt-6-luna";

function guide(retryAfter?: number) {
  return NextResponse.json({ mode: "guide" }, {
    status: retryAfter ? 429 : 200,
    headers: retryAfter ? { "Retry-After": String(retryAfter) } : {},
  });
}

// El visitante sigue con la guía. Nunca registrar preguntas, respuestas, IP,
// claves ni el cuerpo de error del proveedor.
function providerFailure(reason: number | "incomplete" | "timeout" | "unavailable") {
  console.warn("[Beth] Guía local", { model, reason });
  return guide();
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbidden();
  const ip = getClientIp(req);
  const burst = rateLimit(`beth:burst:${ip}`, { limit: 6, windowMs: 5 * minute });
  if (!burst.ok) return guide(burst.retryAfter);

  const body = await readJson(req, 20_480);
  if (body instanceof NextResponse) return body;
  const chat = parseChat(body);
  if (!chat) return NextResponse.json({ error: "Conversación no válida." }, { status: 400 });

  const key = process.env.OPENAI_API_KEY;
  if (!key || process.env.BETH_GUIDE_ONLY === "1") return guide();
  try {
    // Vercel enforces a shared per-IP window between cold starts. A missing
    // rule or unavailable firewall must not open up the paid API.
    if (process.env.VERCEL === "1") {
      const live = process.env.VERCEL_ENV === "production";
      const host = live ? "www.bryanfdesign.com" : process.env.VERCEL_URL;
      if (ip === "unknown" || !host || (!live && !/^[\w.-]+\.vercel\.app$/.test(host))) return guide();
      const headers = new Headers({ host, "x-real-ip": req.headers.get("x-real-ip")! });
      const auth = req.cookies.get("_vercel_jwt")?.value;
      if (!live && auth) headers.set("cookie", `_vercel_jwt=${auth}`);
      const decision = await checkRateLimit("beth-openai-v1", { headers, timeout: 1800 });
      if (decision.rateLimited) return guide(3600);
      if (decision.error) return guide();
    }
    const hourly = rateLimit(`beth:hour:${ip}`, { limit: 20, windowMs: 60 * minute });
    if (!hourly.ok) return guide(hourly.retryAfter);
    // Additional per-process ceiling, including retries and provider failures.
    const daily = rateLimit("beth:all", { limit: 120, windowMs: 24 * 60 * minute });
    if (!daily.ok) return guide(daily.retryAfter);
  } catch {
    // Un error del limitador tampoco debe permitir una llamada de pago.
    return guide();
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(13_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        store: false,
        // Luna razona por defecto. Reservar los 320 tokens para el texto y las acciones.
        reasoning_effort: "none",
        max_completion_tokens: 320,
        messages: [
          { role: "developer", content: buildSystemPrompt(LOCALE_META[chat.locale].name, chat.section,
            chat.messages.filter(m => m.role === "user").map(m => m.content).join(" ")) },
          ...chat.messages,
        ],
      }),
    });
    if (!response.ok) return providerFailure(response.status);
    const data = await response.json();
    const choice = data?.choices?.[0];
    const reply = choice?.message?.content;
    // Un mensaje cortado podría dejar una cotización o una acción a medias.
    if (choice?.finish_reason !== "stop" || choice.message?.refusal || typeof reply !== "string" || !reply.trim()) {
      return providerFailure("incomplete");
    }
    // Exclude provider identifiers, token counts, error traces and metadata.
    return NextResponse.json({ choices: [{ message: { content: reply } }] });
  } catch (error) {
    return providerFailure(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "unavailable");
  }
}
