import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-floor-border bg-floor-panel/90 p-4 shadow-command backdrop-blur",
        className
      )}
      {...props}
    />
  );
}

export function Kicker({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "font-command text-xs font-bold uppercase tracking-[0.28em] text-floor-gold",
        className
      )}
      {...props}
    />
  );
}
