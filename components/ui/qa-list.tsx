"use client";

import * as Accordion from "@radix-ui/react-accordion";

/**
 * Preguntas y respuestas. La respuesta siempre está en el HTML (la lee el
 * buscador y Ctrl+F del navegador en Chrome); la "/" lima o azul se endereza
 * cuando la pregunta está abierta. `idPrefix` permite enlazar una pregunta.
 */
export function QaList({
  items,
  defaultOpen = 0,
  heading: Heading = "h3",
}: {
  items: { title: string; content: string }[];
  /** Índice que inicia abierto; `null` para ninguno. */
  defaultOpen?: number | null;
  heading?: "h2" | "h3";
}) {
  return (
    <Accordion.Root type="multiple" defaultValue={defaultOpen === null ? [] : [String(defaultOpen)]}>
      {items.map((item, i) => (
        <Accordion.Item key={item.title} value={String(i)} className="qa">
          <Accordion.Header asChild>
            <Heading>
              <Accordion.Trigger className="qa__trigger">
                {item.title}
                <span aria-hidden className="qa__mark" />
              </Accordion.Trigger>
            </Heading>
          </Accordion.Header>
          <Accordion.Content forceMount className="qa__content">
            <div className="qa__clip">
              <p className="qa__body">{item.content}</p>
            </div>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
