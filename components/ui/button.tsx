"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

// En este sitio una píldora es siempre algo que se presiona. `default` usa los
// tokens de la superficie: lima con tinta sobre blanco o paneles oscuros,
// tinta con lima dentro de un panel lima.
const buttonVariants = cva(
  // La base vive en `.btn` (app/globals.css): la misma píldora en cada
  // botón sin repetir ~470 caracteres de clases en el HTML de cada uno.
  "btn group",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:brightness-95",
        ink: "bg-ink text-white hover:bg-ink-soft",
        white:
          "bg-white text-ink ring-1 ring-inset ring-ink/20 hover:bg-white/90",
        outline:
          "border-[1.5px] border-foreground/70 bg-transparent text-foreground hover:border-foreground hover:bg-foreground/[0.06]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-foreground/80 hover:bg-foreground/[0.06] hover:text-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-6 text-[0.9375rem]",
        sm: "h-10 px-4 text-sm",
        lg: "h-14 px-7 text-base",
        icon: "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

/**
 * Flecha de un botón que lleva a otra pantalla del sitio (→). Para lo que abre
 * otro sitio se usa `external` (↗). WhatsApp y el chat llevan su propio icono,
 * no una flecha. `tone` se conserva por compatibilidad con las llamadas.
 */
function ButtonArrow({
  className,
  external = false,
}: {
  className?: string;
  tone?: "outline" | "lime" | "ink" | "white";
  external?: boolean;
}) {
  const Icon = external ? ArrowUpRight : ArrowRight;
  return (
    <span aria-hidden className={cn("btn-arrow", className, "bg-transparent text-current")}>
      <Icon className="h-5 w-5" />
    </span>
  );
}

export { Button, ButtonArrow, buttonVariants };
