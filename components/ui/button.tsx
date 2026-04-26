import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "success";
  size?: "sm" | "md" | "lg";
};

const variants = {
  primary: "border-floor-gold bg-floor-gold text-black hover:bg-[#E5C85E]",
  secondary: "border-floor-border bg-floor-panel text-floor-text hover:border-floor-gold/70",
  danger: "border-floor-danger bg-floor-danger text-white hover:bg-red-800",
  ghost: "border-transparent bg-transparent text-floor-muted hover:text-floor-text",
  success: "border-floor-success bg-floor-success text-black hover:bg-lime-600"
};

const sizes = {
  sm: "min-h-10 px-3 text-xs",
  md: "min-h-12 px-4 text-sm",
  lg: "min-h-14 px-5 text-base"
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl border font-command font-bold uppercase tracking-[0.18em] transition active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
