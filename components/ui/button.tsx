"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Botón del sistema. El principal es un bloque lima cuyo canto derecho lleva
 * el corte de 17° del logo; al pasar el cursor el corte se cierra. Los
 * secundarios van en contorno recto, para que solo haya una acción principal
 * a la vista.
 */
const buttonVariants = cva("btn group", {
  variants: {
    variant: {
      default: "",
      ink: "btn-navy",
      white: "btn-ice",
      outline: "btn-line",
      secondary: "btn-line",
      ghost: "btn-line border-transparent",
      destructive: "btn-line",
      link: "btn-line border-transparent underline underline-offset-4",
    },
    size: {
      default: "",
      sm: "btn-sm",
      lg: "btn-lg",
      icon: "size-12 px-0",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = "Button";

/** Flecha de salida: solo en enlaces que llevan a otro lugar. */
function ButtonArrow({ className }: { className?: string; tone?: string }) {
  return <ArrowUpRight aria-hidden className={cn("nudge h-[1.1em] w-[1.1em] shrink-0 transition-transform duration-200", className)} />;
}

export { Button, ButtonArrow, buttonVariants };
