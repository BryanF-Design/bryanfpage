import { ArrowUpRight } from "lucide-react";

/** Marca de sección: el japonés es gráfico; quien da el nombre es `label`. */
export function Mark({ jp, label }: { jp: string; label: string }) {
  return (
    <p className="tn-mark">
      <span aria-hidden lang="ja" className="tn-jp">
        {jp}
      </span>
      <span>{label}</span>
    </p>
  );
}

/** Flecha en círculo lima de los botones `.tn-btn`. */
export function BtnArrow() {
  return (
    <i aria-hidden>
      <ArrowUpRight className="h-4 w-4" />
    </i>
  );
}
