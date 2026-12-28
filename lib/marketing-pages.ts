/** Una lista cerrada evita medir rutas nuevas, datos de clientes y retornos de pago. */
export const MARKETING_PAGES = [
  "/", "/contacto", "/crear-web", "/conoceme", "/casos",
  "/desarrollo-web-mexico", "/diseno-web-mexico", "/diseno-ux-ui-mexico",
  "/mantenimiento-web-mexico", "/paginas-web-para-negocios", "/software-a-medida-mexico",
];

export function publicPage(pathname: string) {
  if (!MARKETING_PAGES.includes(pathname)) return null;
  return pathname === "/" ? "inicio" : pathname.slice(1);
}

// Aceptamos enlaces de campaña y del cotizador, pero nunca copiamos sus valores al marco.
export function safeQuery(params: Pick<URLSearchParams, "keys">) {
  for (const key of params.keys()) {
    if (!/^(utm_[a-z_]+|fbclid|gclid|gbraid|wbraid|msclkid|intro|plan|modules|sections|mode|currency)$/i.test(key)) return false;
  }
  return true;
}
