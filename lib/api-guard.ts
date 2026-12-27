import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";

type Bucket = { expires: number; hits: number[] };
const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 5000;
let nextSweep = 0;

// Sliding windows for the local process. Rejected requests never extend
// the lockout and never grow an array. Each key has its own expiration.
export function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
  now = Date.now()
) {
  if (now >= nextSweep) {
    for (const [id, bucket] of buckets) if (bucket.expires <= now) buckets.delete(id);
    nextSweep = now + 30_000;
  }
  const bucket = buckets.get(key);
  if (!bucket && buckets.size >= MAX_TRACKED_KEYS) {
    return { ok: false, remaining: 0, retryAfter: 30 };
  }
  const hits = (bucket?.hits ?? []).filter((t) => t > now - windowMs);
  if (hits.length >= limit) {
    return { ok: false, remaining: 0, retryAfter: Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000)) };
  }
  hits.push(now);
  buckets.set(key, { expires: now + windowMs, hits });
  return { ok: true, remaining: limit - hits.length, retryAfter: 0 };
}

// Vercel overwrites x-real-ip. On self-hosted installations an operator
// must opt in and have the trusted reverse proxy replace this header.
export function getClientIp(req: NextRequest) {
  if (process.env.VERCEL !== "1" && process.env.TRUST_PROXY_IP !== "1") return "local";
  const ip = req.headers.get("x-real-ip")?.trim() ?? "";
  if (ip.includes("%")) return "unknown";
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6) return "unknown";
  const normalized = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  if (normalized.startsWith("::ffff:")) return normalized;
  // One bucket per IPv6 /64, even if the network rotates device addresses.
  const [left, right] = normalized.split("::");
  const a = left ? left.split(":") : [];
  const b = right ? right.split(":") : [];
  return [...a, ...Array(8 - a.length - b.length).fill("0"), ...b].slice(0, 4).join(":");
}

// Browser CSRF check. Budgets and server-side validation also apply to
// non-browser callers, for whom these headers are not proof of identity.
export function isSameOrigin(req: NextRequest): boolean {
  const source = req.headers.get("origin") || req.headers.get("referer");
  const host = req.headers.get("host")?.toLowerCase();
  const site = req.headers.get("sec-fetch-site");
  if (!source || !host || (site && site !== "same-origin")) return false;
  try {
    const url = new URL(source);
    if (url.username || url.password || url.host !== host) return false;
    if (process.env.VERCEL === "1") return url.protocol === "https:";
    return url.protocol === req.nextUrl.protocol && ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

export function tooManyRequests(retryAfter = 60) {
  return NextResponse.json({ error: "Demasiadas solicitudes. Intenta más tarde." }, {
    status: 429, headers: { "Retry-After": String(retryAfter) },
  });
}

export function forbidden() {
  return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
}

export function unavailable() {
  return NextResponse.json({ error: "Servicio no disponible por el momento." }, { status: 503 });
}

function invalid(status = 400) {
  return NextResponse.json({ error: "Solicitud no válida." }, { status });
}

// Cap actual bytes before parsing, including streamed bodies with no length.
export async function readJson(req: Request, maxBytes = 16_384): Promise<Record<string, unknown> | NextResponse> {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return invalid(415);
  }
  const body = await readText(req, maxBytes);
  if (body instanceof NextResponse) return body;
  try {
    const data = JSON.parse(body);
    return data && typeof data === "object" && !Array.isArray(data) ? data : invalid();
  } catch {
    return invalid();
  }
}

// Firmas de proveedores y JSON pasan por el mismo límite real de bytes.
export async function readText(req: Request, maxBytes: number): Promise<string | NextResponse> {
  if (Number(req.headers.get("content-length")) > maxBytes) return invalid(413);
  const reader = req.body?.getReader();
  if (!reader) return invalid();
  let size = 0;
  let body = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return invalid(413);
      }
      body += decoder.decode(value, { stream: true });
    }
    return body + decoder.decode();
  } catch {
    return invalid();
  } finally {
    reader.releaseLock();
  }
}
