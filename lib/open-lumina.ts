/** Abre el chat de Lumina desde cualquier parte (lo escucha LuminaChat; si
 *  todavía no se descarga, LuminaHost guarda el mensaje y lo repite). */
export function openLuminaChat(message?: string) {
  window.dispatchEvent(new CustomEvent("lumina:open", { detail: { message } }));
}
