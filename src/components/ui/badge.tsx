"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors",
  {
    variants: {
      variant: {
        default: "bg-secondary text-secondary-foreground border-border/50",
        primary: "bg-primary/15 text-primary border-primary/25",
        success: "bg-success/15 text-success border-success/25",
        warning: "bg-warning/15 text-warning border-warning/25",
        destructive: "bg-destructive/15 text-destructive border-destructive/25",
        processing: "bg-primary/15 text-primary border-primary/25",
        premium: "bg-premium/15 text-premium border-premium/25",
        outline: "bg-transparent text-foreground border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            variant === "success" && "bg-success",
            variant === "destructive" && "bg-destructive",
            variant === "warning" && "bg-warning",
            variant === "processing" && "bg-primary animate-pulse",
            variant === "premium" && "bg-premium",
            (!variant || variant === "default" || variant === "outline" || variant === "primary") && "bg-current"
          )}
        />
      )}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
