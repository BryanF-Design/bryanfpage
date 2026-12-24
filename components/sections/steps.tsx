import type { CSSProperties } from "react";

/** Pasos en escalera. Solo para secuencias reales: por eso van numerados. */
export function Steps({ label, items }: { label: string; items: { title?: string; body: string }[] }) {
  return (
    <ol aria-label={label} className="steps" style={{ "--n": items.length } as CSSProperties}>
      {items.map((s, i) => (
        <li key={s.body} style={{ "--i": i } as CSSProperties}>
          <span aria-hidden className="display-hit steps__n">
            {i + 1}
          </span>
          <div>
            {s.title && <h3 className="display-title t-h4 mb-1.5">{s.title}</h3>}
            <p>{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
