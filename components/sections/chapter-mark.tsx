import { cn } from "@/lib/utils";

interface ChapterMarkProps {
  /** Se conservan por compatibilidad con las llamadas existentes. */
  kanji?: string;
  romaji?: string;
  index?: number;
  total?: number;
  /** Nombre de la sección. */
  label: string;
  className?: string;
}

/** Nombre de sección. Sin número: las secciones no son una secuencia. */
export function ChapterMark({ label, className }: ChapterMarkProps) {
  return (
    <div className={cn("flex", className)}>
      <span className="eyebrow">{label}</span>
    </div>
  );
}
