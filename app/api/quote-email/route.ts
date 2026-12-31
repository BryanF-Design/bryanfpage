import { NextRequest, NextResponse } from "next/server";

import { forbidden, getClientIp, isSameOrigin, rateLimit, readJson, tooManyRequests } from "@/lib/api-guard";
import { checkout } from "@/lib/checkout";
import { formatMoney, getUsdMxnRate, mxnToUsd } from "@/lib/currency";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { notificationEmail, sendMail, senderEmail } from "@/lib/mailer";
import { renderNotice, type Rows } from "@/lib/notice";
import { buildQuoteLinesMxn } from "@/lib/quote";
import { getSiteUrl } from "@/lib/site-url";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

/**
 * Envía la cotización del configurador al correo del visitante (y una copia
 * a Bryan, que es un prospecto). El total se recompone en el servidor desde
 * el catálogo, igual que en los cobros: nunca se confía en lo que mande el
 * navegador. Sale por Gmail API (o Resend de respaldo, ver lib/mailer.ts).
 */
export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ error: "Vista previa. No se realizan cobros ni envíos." }, { status: 403 });
  }
  if (!isSameOrigin(req)) return forbidden();
  const { ok } = rateLimit(`quote-email:${getClientIp(req)}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!ok) return tooManyRequests();

  const body = await readJson(req);
  if (body instanceof NextResponse) return body;
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (email.length > 200 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const quote = checkout(body);
  if (!quote) return NextResponse.json({ ok: false, error: "invalid_quote" }, { status: 400 });
  const { currency, modalidad, selection, projectTotal: total, payable: payNow } = quote;
  const rate = getUsdMxnRate(process.env.NEXT_PUBLIC_USD_MXN_RATE);
  const rest = Math.max(0, total - payNow);

  // Nombres de las partidas en español (el correo sale en español).
  const t = DICTIONARIES.es.configurator;
  const label = (id: string) => {
    const [kind, value] = id.split(":");
    if (kind === "plan") return t.plans[value as keyof typeof t.plans]?.name ?? value;
    if (kind === "module") return t.modules[value as keyof typeof t.modules] ?? value;
    return t.additionalSectionsLabel(Number(value) || 0);
  };
  const money = (mxn: number) => formatMoney(currency === "MXN" ? mxn : mxnToUsd(mxn, rate), currency);
  const lines = buildQuoteLinesMxn(selection).map((line) => ({ name: label(line.id), price: money(line.price) }));

  const params = new URLSearchParams({ plan: selection.planId, mode: modalidad, currency });
  if (selection.moduleIds.length) params.set("modules", selection.moduleIds.join(","));
  if (selection.sections) params.set("sections", String(selection.sections));
  const resumeUrl = `${getSiteUrl()}/crear-web?${params.toString()}#configurador`;

  const payLine =
    modalidad === "anticipo"
      ? t.todayAdvance(formatMoney(payNow, currency), formatMoney(rest, currency))
      : t.todayFull(formatMoney(payNow, currency));

  const rows = lines.map(({ name, price }): Rows[number] => [name, price]);
  const summary = formatMoney(total, currency);
  const details: Rows = [[t.totalProject, summary], ["Forma de pago", payLine]];
  const quoteCopy = renderNotice({
    title: "Tu cotización", summary,
    sections: [["Tu selección", rows], ["Inversión", details]],
    next: "Gracias por pensar en el estudio para tu proyecto. Guardé tu selección en este enlace para que puedas revisarla, ajustarla o continuar con el pago. El precio se actualiza al abrir el cotizador.",
    link: { href: resumeUrl, text: "Retomar mi cotización" },
  });

  const sent = await sendMail({
    to: email,
    subject: "Tu cotización de BryanF Design",
    ...quoteCopy,
    replyTo: senderEmail(),
  });
  if (!sent.ok) {
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  // Copia para Bryan: alguien pidió su cotización (prospecto).
  await sendMail({
    to: notificationEmail(),
    subject: `Cotización enviada a ${email}`,
    ...renderNotice({
      team: true, title: "Cotización enviada", summary,
      sections: [["Contacto", [["Correo", email]]], ["Selección", rows], ["Inversión", details]],
      next: "Se envió el enlace para retomar su selección. El pago sigue sin confirmar.",
      link: { href: resumeUrl, text: "Ver la cotización" },
    }),
    replyTo: email,
  });

  return NextResponse.json({ ok: true });
}
