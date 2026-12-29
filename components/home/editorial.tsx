import "./editorial.css";

// Una pausa tipográfica dentro del título traducido. Nunca reconstruye la frase.
export function EditorialLine({ text, tail = 1 }: { text: string; tail?: number }) {
  let at = text.length;
  for (let i = 0; i < tail; i++) {
    at = text.lastIndexOf(" ", at - 1);
    if (at <= 0) return text;
  }
  return <>{text.slice(0, at + 1)}<i className="bf-hand">{text.slice(at + 1)}</i></>;
}

// Dibujo original para la llamada a contacto. La curva sigue la dirección de lectura.
export function ContactArrow() {
  return (
    <svg className="bf-route" viewBox="0 0 158 152" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 128C59 128 51 27 109 27V4L155 41 109 78V55C68 55 76 137 2 137Z" fill="currentColor" />
      <path d="M4 134C77 134 68 91 109 112V99L135 122 109 144V131C76 111 63 139 4 134Z"
        stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
