"use client";

import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface MotionAccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

/**
 * Todas las respuestas viajan en el HTML inicial. El navegador gestiona
 * teclado y apertura incluso antes de la hidratación o sin JavaScript.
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
  const group = useId();

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {items.map((item) => (
        <details
          key={item.id}
          name={group}
          open={defaultOpen === item.id}
          className="faq-row group/acc rounded-card bg-mint px-3.5 ring-1 ring-ink/[0.05] transition-colors duration-300 open:bg-lime open:ring-0 sm:px-5 lg:px-6 [&:not([open]):hover]:bg-lime-soft/70"
        >
          <summary className="cursor-pointer list-none rounded-2xl text-ink [&::-webkit-details-marker]:hidden">
            <h3 className="flex min-h-[4.5rem] items-center justify-between gap-3 py-3.5 text-left sm:gap-4 md:min-h-[5.25rem]">
              <span className="flex flex-1 items-center gap-3 sm:gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-xs font-bold tabular-nums text-ink/75 ring-1 ring-ink/[0.06] transition-colors duration-300 group-open/acc:bg-ink group-open/acc:text-lime group-open/acc:ring-0 md:size-11 md:text-sm">
                  {item.id.padStart(2, "0")}
                </span>
                <span className="faq-q display-title text-pretty text-[1.0625rem] leading-[1.15] tracking-[-0.02em] sm:text-[1.25rem] lg:text-[1.5rem]">
                  {item.title}
                </span>
              </span>
              <span
                aria-hidden
                className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_6px_16px_-10px_hsl(var(--ink)/0.5)] ring-1 ring-ink/[0.07] transition-colors duration-300 group-open/acc:bg-ink group-open/acc:text-lime group-open/acc:ring-0 md:size-11"
              >
                <span className="absolute block h-[2.25px] w-[1.1rem] rounded-full bg-current" />
                <span className="absolute block h-[1.1rem] w-[2.25px] rounded-full bg-current transition-transform duration-300 group-open/acc:rotate-90 motion-reduce:transition-none" />
              </span>
            </h3>
          </summary>
          <div className="pb-5 pl-12 pr-1 text-[0.9375rem] leading-relaxed text-ink/80 sm:pl-[3.25rem] md:pb-7 md:pl-[3.75rem] md:pr-16 md:text-base">
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}
