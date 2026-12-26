import { ArrowDown, ArrowUpRight, ArrowRight } from "lucide-react";
import styles from "./story-arrow.module.css";

/** El círculo indica cuánto avanzaste. La dirección distingue entre
 *  continuar en esta página, abrir otro destino y cambiar la selección. */
export function StoryArrow({
  direction = "out",
  progress = 1,
}: {
  direction?: "out" | "down" | "next";
  progress?: number;
}) {
  const Icon = direction === "down" ? ArrowDown : direction === "next" ? ArrowRight : ArrowUpRight;
  return (
    <span className={styles.arrow} data-direction={direction} aria-hidden="true">
      <svg className={styles.ring} viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="23" opacity=".24" />
        <circle cx="24" cy="24" r="23" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} />
      </svg>
      <Icon size={22} className={styles.glyph} strokeWidth={1.85} />
    </span>
  );
}
