import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

type CardProps = ComponentPropsWithoutRef<"section"> & {
  as?: "div" | "section";
};

// Adapted from the shadcn/ui Card for semantic sections and the app's theme tokens.
export function Card({ as: Element = "div", className, ...props }: CardProps) {
  return (
    <Element
      data-slot="card"
      className={cn("rounded-xl border shadow-sm card", className)}
      {...props}
    />
  );
}
