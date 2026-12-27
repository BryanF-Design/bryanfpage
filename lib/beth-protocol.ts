import { isLocale, type Locale } from "./i18n/locales";

// Only conversational text is sent by the browser. Model options, the
// catalogue and instructions belong exclusively to the server.
export type Turn = { role: "user" | "assistant"; content: string };
const MAX_TURNS = 10;
const MAX_HISTORY = 4800;
export const MAX_QUESTION = 2000;
const sections = new Set([
  "home", "precios", "configurador", "pago", "estudio", "servicios-entrada",
  "indice", "casos-de-estudio", "beth", "bryan", "proceso", "stack", "presencia", "faq", "site-footer",
]);

export function requestHistory(messages: Turn[]): Turn[] {
  const recent: Turn[] = [];
  let budget = MAX_HISTORY;
  for (let i = messages.length - 1; i >= 0 && recent.length < MAX_TURNS; i--) {
    const { role, content } = messages[i];
    if (content.length > budget) break;
    recent.unshift({ role, content });
    budget -= content.length;
  }
  return recent;
}

export function parseChat(body: Record<string, unknown>): {
  locale: Locale; section: string; messages: Turn[];
} | null {
  if (Object.keys(body).some((key) => !["messages", "locale", "section"].includes(key))) return null;
  const { messages, locale = "es", section } = body;
  if (typeof locale !== "string" || !isLocale(locale)) return null;
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_TURNS) return null;
  const turns: Turn[] = [];
  let length = 0;
  for (const message of messages) {
    if (!message || typeof message !== "object" || Object.keys(message).length !== 2) return null;
    const { role, content } = message;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || !content.trim() || content.includes("\u0000")) return null;
    if (role === "user" && content.length > MAX_QUESTION) return null;
    if (turns.at(-1)?.role === role) return null;
    length += content.length;
    if (length > MAX_HISTORY) return null;
    turns.push({ role, content: redactContacts(content) });
  }
  if (turns.at(-1)?.role !== "user") return null;
  return { messages: turns, locale, section: typeof section === "string" && sections.has(section) ? section : "inicio" };
}

// Las preguntas no necesitan datos de contacto ni números de pago. Se
// recortan antes de guardarlas en la pestaña y antes de enviar el historial.
export function redactContacts(text: string) {
  return text
    .replace(/[^\s@]{1,130}@[^\s@]{1,120}\.[a-z]{2,20}\b/gi, "[correo]")
    .replace(/(?:\+?\d[ .()-]*){9,19}/g, "[número] ")
    .replace(/\b(?:clave|password|contrase[nñ]a|cvv|cvc|nip)\s*(?:es|:|=)\s*\S+/gi, "[privado]")
    .trim();
}
