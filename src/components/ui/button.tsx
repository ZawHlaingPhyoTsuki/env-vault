import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "destructive";
type Size = "sm" | "md" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground border border-input hover:bg-accent hover:border-ring/60",
  secondary:
    "bg-secondary text-secondary-foreground border border-input hover:bg-accent hover:text-accent-foreground",
  ghost:
    "bg-transparent text-muted-foreground border border-transparent hover:bg-accent hover:text-foreground",
  destructive:
    "bg-transparent text-destructive border border-destructive/50 hover:bg-destructive/10",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[12px]",
  md: "h-9 px-3 text-[13px]",
  icon: "h-8 w-8 p-0",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,border-color] duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-1 focus-visible:outline-ring focus-visible:outline-offset-1",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = "Button";
