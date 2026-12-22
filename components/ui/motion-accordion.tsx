"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useReducedMotionPreference } from "@/lib/motion-preference";
import { cn } from "@/lib/utils";

export interface MotionAccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

/**
 * Acordeón: una respuesta abierta a la vez. La fila abierta lleva la barra
 * lima; el "+" se vuelve "−". Botones nativos con aria-expanded/aria-controls.
 */
export function MotionAccordion({
  items,
  defaultOpen,
  className,
}: {
  items: MotionAccordionItem[];
  defaultOpen?: string;
  className?: string;
}) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const reduce = useReducedMotionPreference();
  const base = useId();

  return (
    <div className={cn("w-full border-t-2 border-ink", className)}>
      {items.map((item) => {
        const isOpen = open === item.id;
        const btnId = `${base}-b-${item.id}`;
        const panelId = `${base}-p-${item.id}`;
        return (
          <div key={item.id} className="border-b border-ink/20">
            <h3>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="group/acc flex min-h-[4.5rem] w-full items-center gap-4 py-4 text-left text-ink"
              >
                <span
                  aria-hidden
                  className={cn("slash h-6 rounded-[1px] transition-[width] duration-200", isOpen ? "w-2" : "w-0")}
                />
                <span className={cn("flex-1 text-pretty text-xl font-semibold leading-snug md:text-[1.375rem]", !isOpen && "-ml-4")}>
                  {item.title}
                </span>
                <span aria-hidden className="relative grid size-6 shrink-0 place-items-center">
                  <span className="absolute h-[2.5px] w-5 bg-current" />
                  <span
                    className={cn(
                      "absolute h-5 w-[2.5px] bg-current transition-transform duration-200",
                      isOpen && "rotate-90"
                    )}
                  />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  key="panel"
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="max-w-[60ch] pb-6 pl-6 pr-6 text-lg leading-relaxed text-ink/85">{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
