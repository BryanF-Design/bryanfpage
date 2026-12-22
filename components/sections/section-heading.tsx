import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { ChapterMark } from "@/components/sections/chapter-mark";

interface SectionChapter {
  /** Se conservan por compatibilidad con las llamadas existentes. */
  kanji?: string;
  romaji?: string;
  /** Posición dentro del recorrido. */
  index: number;
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "center" | "left";
  className?: string;
  /** `xl` para cabeceras que ocupan su propio panel. */
  size?: "lg" | "xl";
  chapter?: SectionChapter;
}

/**
 * Cabecera de sección: nombre (opcional), titular y bajada. La clase
 * va en el elemento externo para que funcione como celda de una retícula.
 */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
  size = "lg",
  chapter,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 md:gap-5",
        align === "center" ? "mx-auto max-w-3xl items-center text-center" : "items-start",
        className
      )}
    >
      {eyebrow && chapter ? (
        <ChapterMark
          label={eyebrow}
          index={chapter.index}
          className={align === "center" ? "justify-center" : undefined}
        />
      ) : (
        eyebrow && (
          <span className="eyebrow">{eyebrow}</span>
        )
      )}
      <div data-fx="up" className="max-w-full">
        <h2
          className={cn(
            "display-title max-w-4xl text-balance text-foreground",
            size === "xl"
              ? "text-[clamp(2.6rem,6.4vw,5.75rem)]"
              : "text-[clamp(2.25rem,4.6vw,4.25rem)]"
          )}
        >
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
          {subtitle}
        </p>
      )}
    </div>
  );
}

/**
 * Cabecera de las secciones del inicio: titular a la izquierda y, si la hay,
 * la salida de la sección a la derecha, sobre la misma línea base.
 */
export function HomeHeading({
  id,
  title,
  action,
  children,
  className,
}: {
  id: string;
  title: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 md:mb-12", className)}>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
        <h2 id={id} className="display-title max-w-[19ch] text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[0.98] text-foreground">
          {title}
        </h2>
        {action && <div className="shrink-0 md:pb-2">{action}</div>}
      </div>
      {children}
    </div>
  );
}
